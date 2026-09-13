import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Speech in / speech out for the "Ask Me Anything" assistant, using only the
 * browser's own Web Speech API (no key, no service, no extra bundle).
 *
 *   · SpeechRecognition → the visitor speaks, we get a transcript
 *   · SpeechSynthesis → the assistant's reply is read aloud
 *
 * Both are Chromium/Safari features. Firefox ships neither, so `supported`
 * stays false there and the widget simply hides the mic/speaker controls —
 * typing keeps working exactly as before.
 */
export default function useVoiceAssistant() {
  const SR =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  // Read inside the recognition callbacks, which are created once per session
  // and would otherwise close over a stale value.
  const listeningRef = useRef(false);

  const recognitionRef = useRef(null);

  // The hooks own the browser objects, so a reply that is still being read
  // aloud has to stop when the widget unmounts or the tab closes.
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          /* already stopped */
        }
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  /* ------------------------------------------------------------------ */
  /* Speech → text                                                       */
  /* ------------------------------------------------------------------ */

  const stopListening = useCallback(() => {
    listeningRef.current = false;
    setListening(false);
    setInterim("");
    const r = recognitionRef.current;
    recognitionRef.current = null;
    if (r) {
      try {
        r.stop();
      } catch {
        /* already stopped */
      }
    }
  }, []);

  /**
   * Starts one listening session. `onFinal(transcript)` fires once, with the
   * recognised sentence, and is not called at all if nothing was heard.
   */
  const startListening = useCallback(
    // Indian English, matching the accent replies are read back in.
    ({ lang = "en-IN", onFinal } = {}) => {
      if (!SR) {
        setError("Voice input is not supported in this browser.");
        return false;
      }
      if (listeningRef.current) {
        stopListening();
        return false;
      }

      setError("");
      const recognition = new SR();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        listeningRef.current = true;
        setListening(true);
      };

      recognition.onresult = (event) => {
        let finalText = "";
        let draft = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) finalText += result[0].transcript;
          else draft += result[0].transcript;
        }
        setInterim(draft);
        if (finalText.trim()) {
          setInterim("");
          if (onFinal) onFinal(finalText.trim());
        }
      };

      recognition.onerror = (event) => {
        listeningRef.current = false;
        setListening(false);
        setInterim("");
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          setError(
            "Microphone access was blocked. Allow it in your browser settings.",
          );
        } else if (event.error === "no-speech") {
          setError("I didn't catch that — try again.");
        } else if (event.error !== "aborted") {
          setError("Voice input failed. Please try again.");
        }
      };

      recognition.onend = () => {
        listeningRef.current = false;
        setListening(false);
        setInterim("");
        recognitionRef.current = null;
      };

      try {
        recognition.start();
        return true;
      } catch {
        listeningRef.current = false;
        setListening(false);
        setError("Voice input is not available right now.");
        return false;
      }
    },
    [SR, stopListening],
  );

  /* ------------------------------------------------------------------ */
  /* Text → speech                                                       */
  /* ------------------------------------------------------------------ */

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  /**
   * Picks the best installed voice for the reply.
   *
   * Indian English first, then Hindi, then whatever the browser offers as its
   * default — never a deliberate en-US pick, which is what made the assistant
   * read in an American accent.
   *
   * The candidate list has to be re-read on every call: Chrome populates
   * `getVoices()` asynchronously and returns an empty array until the engine is
   * ready, and an empty list cached at mount would lock the assistant into the
   * default foreign voice for the rest of the session.
   */
  const pickVoice = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const matches = (v, lang) =>
      (v.lang || "").toLowerCase().replace(/_/g, "-").includes(lang);
    return (
      voices.find((v) => matches(v, "en-in")) ??
      voices.find((v) => matches(v, "hi-in")) ??
      null
    );
  }, []);

  /** Reads `text` aloud. Bold markers and backticks are stripped first. */
  const speak = useCallback(
    (text) => {
      const synth =
        typeof window !== "undefined" ? window.speechSynthesis : null;
      if (!synth || typeof window.SpeechSynthesisUtterance === "undefined")
        return;

      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(
        String(text)
          .replace(/\*\*/g, "")
          .replace(/`/g, "")
          .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""),
      );
      /*
       * `lang` is set as well as `voice`, deliberately.
       *
       * The voice object is only assigned when an Indian one exists; when none
       * does, `lang` still steers the engine's own fallback away from an en-US
       * accent wherever the platform allows it.
       */
      const voice = pickVoice();
      utterance.lang = "en-IN";
      if (voice) utterance.voice = voice;
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      synth.speak(utterance);
    },
    [pickVoice],
  );

  return {
    // Speech synthesis is near-universal, recognition is not — the two are
    // reported separately so the UI can hide only what the browser cannot do.
    supported: Boolean(SR),
    canSpeak:
      typeof window !== "undefined" &&
      Boolean(window.speechSynthesis) &&
      typeof window.SpeechSynthesisUtterance !== "undefined",
    listening,
    speaking,
    interim,
    error,
    clearError: () => setError(""),
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
