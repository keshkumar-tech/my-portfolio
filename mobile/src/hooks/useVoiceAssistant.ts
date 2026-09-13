import { useCallback, useEffect, useRef, useState } from "react";
import * as Speech from "expo-speech";
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";

/**
 * Speech in / speech out for the "Ask Me Anything" assistant — the mobile twin
 * of `frontend/src/hooks/useVoiceAssistant.js`.
 *
 * Two native modules do the work:
 *   · expo-speech-recognition → the visitor speaks, we get a transcript
 *   · expo-speech             → the assistant's reply is read aloud
 *
 * Both are pure-native (no network round trip of our own, no extra API key),
 * which is why they are used instead of a WebView-based speech shim.
 *
 * Indian English, not US English. The assistant's text-and-speech contract is
 * the same on web and native, so the whole feature is described once here:
 *   · recognition is pinned to `en-IN` (`expo-speech-recognition` takes any
 *     valid IETF BCP-47 code as its `lang` — see the `lang` argument of
 *     `startListening`),
 *   · playback is resolved to whichever Indian voice the device actually has
 *     installed — see `resolveSpeechVoice`, which falls back to Hindi and then
 *     to the system default rather than reading in a foreign accent.
 *
 * There is deliberately NO hard-coded list of voice identifiers here. Those
 * strings are per-platform (`com.apple.ttsbundle.…` on iOS, engine-specific
 * names on Android), so a list copied from a blog post would match nothing on
 * the phone and would silently degrade to the default US voice — which is
 * exactly the bug being fixed. `Speech.getAvailableVoicesAsync()` is asked what
 * is on THIS device instead.
 *
 *   Reference: expo-speech docs — `language` is "the code of a language that
 *   should be used to read the text, refer to IETF BCP 47 to see valid codes",
 *   and `voice` is "voice identifier", one of `getAvailableVoicesAsync()`.
 *   https://docs.expo.dev/versions/latest/sdk/speech/
 */
export default function useVoiceAssistant() {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");

  // The recognition events fire outside React's render cycle, so the callback
  // they must reach is kept in a ref rather than closed over in the listener.
  const onFinalRef = useRef<((text: string) => void) | null>(null);
  // Guards the state against a late event arriving after a stop/abort.
  const activeRef = useRef(false);
  // Most recent final phrase, and the latest partial, so `end` can recover a
  // transcript that no `result` event ever delivered as final.
  const finalRef = useRef("");
  const lastInterimRef = useRef("");

  /*
   * Which installed voice speaks Indian English, cached for the session.
   * `null` still means "not looked up yet" so a device with genuinely no Indian
   * voice is only enumerated once instead of on every single reply.
   */
  const voiceRef = useRef<Speech.Voice | null | undefined>(undefined);
  const voiceLookupRef = useRef<Promise<Speech.Voice | null> | null>(null);

  const clearError = useCallback(() => setError(""), []);

  /* ------------------------------------------------------------------ */
  /* Speech → text                                                       */
  /* ------------------------------------------------------------------ */

  useSpeechRecognitionEvent("start", () => {
    activeRef.current = true;
    setListening(true);
    setInterim("");
    setError("");
  });

  useSpeechRecognitionEvent("result", (event) => {
    const results = event.results ?? [];

    if (event.isFinal) {
      /*
       * Use ONLY the latest result, not the whole running list.
       *
       * On Android the recogniser keeps a running history and may emit the
       * finalised phrase more than once. Joining every result duplicates the
       * transcript and makes the same question appear 2-3 times in chat.
       * Taking the last entry gives the clean, final text exactly once.
       */
      const last = results[results.length - 1]?.transcript?.trim() ?? "";
      if (last) {
        finalRef.current = last;
        onFinalRef.current?.(last);
      }
      setInterim("");
    } else {
      const interim = results.map((r) => r?.transcript ?? "").join(" ").trim();
      setInterim(interim);
      lastInterimRef.current = interim;
    }
  });

  useSpeechRecognitionEvent("error", (event) => {
    activeRef.current = false;
    setListening(false);
    setInterim("");
    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed"
    ) {
      setError(
        "Microphone access was blocked. Allow it in your device settings.",
      );
    } else if (event.error === "no-speech") {
      setError("I didn't catch that — try again.");
    } else if (event.error !== "aborted") {
      setError("Voice input failed. Please try again.");
    }
  });

  useSpeechRecognitionEvent("end", () => {
    activeRef.current = false;
    setListening(false);
    setInterim("");
    /*
     * Safety net for the Android quirk where a session ends without ever
     * raising a final `result` (short phrases, or a pause the engine treats as
     * end-of-input). Without this the transcript was thrown away and the
     * visitor's question vanished.
     *
     * Guard against duplicate sends: only fire if no final transcript was
     * already delivered by the `result` handler above.
     */
    if (!finalRef.current && lastInterimRef.current) {
      onFinalRef.current?.(lastInterimRef.current);
    }
    finalRef.current = "";
    lastInterimRef.current = "";
  });

  const stopListening = useCallback(() => {
    activeRef.current = false;
    setListening(false);
    setInterim("");
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      // Already stopped — the module throws if there is no live session.
    }
  }, []);

  /**
   * Starts one listening session. `onFinal(transcript)` fires once, with the
   * recognised sentence, and not at all if nothing was heard.
   */
  const startListening = useCallback(
    async ({
      // Indian English: matches the accent the reply is read back in, so a
      // spoken question and a spoken answer use the same model of the language.
      lang = "en-IN",
      onFinal,
    }: { lang?: string; onFinal?: (t: string) => void } = {}) => {
      if (activeRef.current) {
        stopListening();
        return false;
      }

      setError("");
      onFinalRef.current = onFinal ?? null;

      try {
        const permission =
          await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!permission.granted) {
          setError("Microphone permission is needed to ask by voice.");
          return false;
        }

        if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
          setError("Speech recognition isn't available on this device.");
          return false;
        }

        ExpoSpeechRecognitionModule.start({
          lang,
          interimResults: true,
          continuous: false,
          // Stops the recognizer from ending the session during a short pause
          // in the middle of a sentence.
          androidIntentOptions: {
            EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 1800,
            EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 1800,
          },
        });
        return true;
      } catch {
        activeRef.current = false;
        setListening(false);
        setError("Voice input is not available right now.");
        return false;
      }
    },
    [stopListening],
  );

  /* ------------------------------------------------------------------ */
  /* Text → speech                                                       */
  /* ------------------------------------------------------------------ */

  /**
   * Picks the best voice on this device for the reply.
   *
   * Order of preference:
   *   1. Indian English (`en-IN…`) — the accent the assistant should speak in.
   *   2. Hindi (`hi-IN`), because an Indian assistant reading in Hindi is far
   *      closer to what was asked for than an American reading the same words,
   *      and a phone that was set up in India is likely to have it.
   *   3. `null` — let the platform default decide. Better a US voice than
   *      silence when a device carries no Indian voice at all.
   *
   * Languages are compared case-insensitively and the region subtag is matched
   * as a prefix, so `en-IN`, `en_IN` and a hypothetical `en-IN-x-…` all count.
   *
   * The result is memoised in `voiceRef`: iOS fires `voiceschanged` and Android
   * rescans rather than going out to the network here, but the call is still
   * asynchronous and there is no reason to repeat it for every reply.
   */
  const detectResponseLanguage = (text: string): string => {
    const devanagari = (text.match(/[\u0900-\u097F]/g) ?? []).length;
    const latin = (text.match(/[A-Za-z]/g) ?? []).length;
    if (devanagari > latin) return "hi-IN";
    return "en-IN";
  };

  const pickVoiceForLanguage = useCallback(
    async (lang: string): Promise<Speech.Voice | null> => {
      if (voiceRef.current !== undefined) return voiceRef.current;
      if (voiceLookupRef.current) return voiceLookupRef.current;

      const lookup = Speech.getAvailableVoicesAsync()
        .then((voices) => {
          const normalized = (v: Speech.Voice) =>
            (v.language ?? "").toLowerCase().replace(/_/g, "-");

          const byLang = voices.filter((v) => normalized(v).startsWith(lang));

          if (byLang.length) {
            const preferred = byLang.find((v) =>
              /indian|india|en-in|hi-in|hindi/i.test(v.identifier),
            );
            return preferred ?? byLang[0];
          }

          if (lang === "hi-IN") {
            const anyIndian = voices.find((v) =>
              /en-in|hi-in|hindi|indian/i.test(normalized(v)),
            );
            return anyIndian ?? null;
          }

          return null;
        })
        .catch(() => null)
        .then((picked) => {
          voiceRef.current = picked;
          return picked;
        });

      voiceLookupRef.current = lookup;
      return lookup;
    },
    [],
  );

  const stopSpeaking = useCallback(() => {
    Speech.stop();
    setSpeaking(false);
  }, []);

  /** Reads `text` aloud. Bold markers and backticks are stripped first. */
  const speak = useCallback(
    async (text: string) => {
      const clean = String(text)
        .replace(/\*\*/g, "")
        .replace(/`/g, "")
        // Emoji are skipped by the TTS engine anyway, and some voices read them
        // out as their literal names ("waving hand"), so drop them here.
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "");

      Speech.stop();

      const lang = detectResponseLanguage(clean);
      const voice = await pickVoiceForLanguage(lang);

      setSpeaking(true);
      Speech.speak(clean, {
        /*
         * BOTH properties, deliberately.
         *
         * `language` alone is a request the engine may refuse (
         * unmatched language → the device default, which is often en-US), and
         * `voice` alone leaves the language unstated. Sending the pair means
         * the device speaks the matched Indian voice when it has one, and
         * falls back gracefully otherwise.
         */
        language: lang,
        ...(voice ? { voice: voice.identifier } : null),
        rate: 0.9,
        pitch: 0.95,
        onDone: () => setSpeaking(false),
        onStopped: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      });
    },
    [pickVoiceForLanguage],
  );

  // A reply still being read aloud must not outlive the widget.
  useEffect(
    () => () => {
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // No live session.
      }
      Speech.stop();
    },
    [],
  );

  // Warm the voice lookup up once at mount.
  //
  // Enumerating voices costs a native round trip, and the reply arrives at the
  // most visible moment of the whole feature — doing it here means the first
  // answer is already speaking in the matched Indian voice instead of starting
  // in the default accent and swapping part-way through.
  useEffect(() => {
    pickVoiceForLanguage("en-IN").catch(() => {});
  }, [pickVoiceForLanguage]);

  return {
    listening,
    speaking,
    interim,
    error,
    clearError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
