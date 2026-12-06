import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { chatApi } from "../api";
import { useAuth } from "../context/AuthProvider";
import { useTheme } from "../theme";
import { SupportAvatar } from "./SupportAvatar";
import useVoiceAssistant from "../hooks/useVoiceAssistant";

/**
 * Ask-Me-Anything chat widget — the mobile twin of
 * `frontend/src/components/ChatWidget.jsx`.
 *
 * Same behaviour, same contract:
 *   · a floating launcher button in the bottom-right with the waving support
 *     avatar and a green "available now" dot (clear of the Android tab bar),
 *   · tapping it opens the conversation panel (the web renders an inline card;
 *     a phone needs the full width, so this is a sheet-style modal),
 *   · greeting exactly as the web sends it,
 *   · POST /chat/ with { message, history } — the same endpoint, so the same
 *     trained assistant answers,
 *   · light markdown (**bold** and `code`) rendered instead of shown raw,
 *   · an animated "Thinking..." row while the reply is in flight,
 *   · a curved "ASK ANYTHING ABOUT ME" ring around the launcher,
 *   · voice in (speak your question) and voice out (the reply is read aloud),
 *     so the assistant is usable entirely hands-free.
 *
 * The mobile root layout mounts it outside the routed screens, so it follows
 * the visitor onto every page — the public tabs and the admin drawer alike.
 */

interface Message {
  role: "user" | "assistant";
  content: string;
}

const GREETING =
  "Hi! 👋 Ask me anything about Kesh Kumar — skills, experience, projects, education, certificates, resume, or social links. If something isn't in the portfolio, I'll share his direct contact details.";

const QUICK_PROMPTS = [
  "Carsauda & live projects",
  "Instagram & Twitter links",
  "Tech stack & automation",
  "How to download resume?",
];

/** Renders only the two inline styles the assistant emits: **bold** and `code`. */
function MessageText({ text, color }: { text: string; color: string }) {
  const { colors } = useTheme();

  const parts = useMemo(
    () => String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g),
    [text],
  );

  return (
    /*
     * `flexShrink` + explicit width behaviour matter here.
     *
     * A nested <Text> inside a bubble that only has `maxWidth` lets React
     * Native measure the run as a single unbreakable line on Android, so a
     * long message was clipped at the right edge instead of wrapping onto the
     * next line. Letting the container shrink and the text wrap fixes it.
     */
    <Text
      style={{
        color,
        fontSize: 14,
        lineHeight: 20,
        flexShrink: 1,
      }}
    >
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <Text key={i} style={{ fontWeight: "700", color }}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <Text
              key={i}
              style={{
                fontFamily: "monospace",
                fontSize: 12.5,
                backgroundColor: colors.surfaceStrong,
                color: colors.accent,
              }}
            >
              {part.slice(1, -1)}
            </Text>
          );
        }
        return <Text key={i}>{part}</Text>;
      })}
    </Text>
  );
}

export function ChatWidget() {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 600;
  // Only used to clear the tab bar, which is a different height inside the
  // admin drawer — see `bottomTabBarHeight`.
  const { isAuthenticated } = useAuth();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: GREETING },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const lastSentRef = useRef<string>("");
  // Voice replies are on by default: once the visitor has spoken a question,
  // hearing the answer is the whole point of the hands-free mode.
  const [voiceReplies, setVoiceReplies] = useState(true);
  const scrollRef = useRef<ScrollView>(null);

  const voice = useVoiceAssistant();

  /*
   * The launcher's distance from the bottom edge.
   *
   * On Android the tab bar is NOT part of the safe-area insets, so anchoring
   * to `insets.bottom` alone parks the launcher right on top of the tab
   * labels. `bottomTabBarHeight` clears it explicitly. `min()` matters in
   * landscape, where the 62px bar is taller than the insets.
   */
  const launcherBottom = bottomTabBarHeight(isAuthenticated) + spacing.md;

  // Launcher press feedback + panel pop, matching the web's framer-motion
  // whileTap={{ scale: 0.92 }} / whileHover={{ scale: 1.08 }}.
  const press = useRef(new Animated.Value(1)).current;

  // The mic button and the "Listening..." dot pulse while the microphone is
  // live — the web drives this with the .mic-pulse keyframes.
  const pulse = useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (!voice.listening) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [voice.listening, pulse]);

  const spring = useCallback(
    (toValue: number) =>
      Animated.spring(press, {
        toValue,
        useNativeDriver: true,
        friction: 5,
        tension: 140,
      }).start(),
    [press],
  );

  /**
   * `override` lets the voice path send the spoken sentence straight away,
   * without waiting for React to flush `setInput`.
   */
  const send = async (override?: string) => {
    const text = (typeof override === "string" ? override : input).trim();
    if (!text || loading) return;

    // Guard: if this exact text was just sent, ignore duplicate voice fires.
    if (text === lastSentRef.current) return;
    lastSentRef.current = text;

    // Same payload the web builds: the prior turns plus the new message
    // (the backend appends the final user turn itself).
    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    let reply: string;
    let failed = false;
    try {
      const data = await chatApi.send(text, history);
      reply = data.reply;
    } catch (e) {
      // The web falls back to err.response.data.detail; api layer already
      // turns that into a friendly message, so use it directly.
      failed = true;
      reply =
        e instanceof Error && e.message
          ? e.message
          : "Sorry, something went wrong. Please try again.";
    } finally {
      setLoading(false);
    }

    setMessages((prev) => [...prev, { role: "assistant", content: reply }]);

    // Speak the answer back — but never read an error banner aloud.
    if (voiceReplies && !failed) voice.speak(reply);
  };

  /** Mic button: start/stop listening, then send the transcript. */
  const toggleMic = () => {
    if (voice.listening) {
      voice.stopListening();
      return;
    }
    setInput("");
    voice.startListening({ onFinal: (transcript) => send(transcript) });
  };

  const toggleVoiceReplies = () => {
    if (voiceReplies) voice.stopSpeaking();
    setVoiceReplies((v) => !v);
  };

  /** Closing the panel must also end listening / a read-aloud reply. */
  const closePanel = () => {
    voice.stopListening();
    voice.stopSpeaking();
    setOpen(false);
  };

  return (
    <>
      {/* ---------------- Launcher ---------------- */}
      {/**
       * Bottom-right floating button.
       *
       * The curved "ASK ANYTHING ABOUT ME" ring was removed: it needed a
       * 180px square around a 62px button, which is what kept dragging the
       * launcher to the top of the screen where that box could fit.
       */}
      <Animated.View
        style={[
          styles.launcherWrap,
          {
            bottom: launcherBottom,
            transform: [{ scale: press }],
          },
        ]}
      >
        <Pressable
          onPressIn={() => spring(0.92)}
          onPressOut={() => spring(1)}
          onPress={() => (open ? closePanel() : setOpen(true))}
          accessibilityRole="button"
          accessibilityLabel={
            open
              ? "Close chat"
              : "Ask anything about me — chat with my AI assistant, by typing or by voice"
          }
          style={[styles.launcher, { backgroundColor: colors.gradientFrom }]}
        >
          {open ? (
            <Ionicons name="close" size={24} color={colors.white} />
          ) : (
            <>
              <SupportAvatar size={40} waving />
              {/* “available now” cue — the web's .support-online-dot */}
              <View
                style={[
                  styles.onlineDot,
                  {
                    backgroundColor: colors.success,
                    borderColor: colors.background,
                  },
                ]}
              />
            </>
          )}
        </Pressable>
      </Animated.View>

      {/* ---------------- Conversation panel ---------------- */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={closePanel}
        statusBarTranslucent
        hardwareAccelerated
      >
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {/* Scrim — tapping outside closes, like the web's backdrop. */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closePanel}
            accessibilityLabel="Close chat"
          />

          <View
            style={[
              styles.panel,
              {
                marginTop: insets.top + spacing.lg,
                marginBottom: insets.bottom + spacing.lg,
                marginHorizontal: isWide ? spacing.lg : spacing.sm,
                maxWidth: isWide ? 440 : undefined,
                width: isWide ? "100%" : undefined,
                alignSelf: isWide ? "flex-end" : "stretch",
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: radius.xl,
              },
            ]}
          >
            {/* Header — the web's hero-gradient bar */}
            <View
              style={[
                styles.header,
                {
                  backgroundColor: colors.gradientFrom,
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                },
              ]}
            >
              <View style={styles.headerLeft}>
                <View
                  style={[
                    styles.headerAvatar,
                    { backgroundColor: "rgba(255,255,255,0.2)" },
                  ]}
                >
                  <SupportAvatar size={26} waving={false} />
                </View>
                <View>
                  <Text
                    style={[
                      typography.bodyStrong,
                      { color: colors.white, fontSize: 14 },
                    ]}
                  >
                    Ask Me Anything
                  </Text>
                  <View style={styles.onlineRow}>
                    <Animated.View
                      style={[
                        styles.dot,
                        {
                          backgroundColor: voice.listening
                            ? colors.accent
                            : colors.success,
                          opacity: voice.listening ? pulse : 1,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        typography.monoXs,
                        { color: "rgba(255,255,255,0.8)" },
                      ]}
                    >
                      {voice.listening
                        ? "Listening… speak your question"
                        : "Online · replies in seconds"}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.headerActions}>
                {voiceReplies ? (
                  <Pressable
                    onPress={toggleVoiceReplies}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Turn voice replies off"
                    style={[
                      styles.headerBtn,
                      { backgroundColor: "rgba(255,255,255,0.2)" },
                    ]}
                  >
                    <Ionicons
                      name="volume-high"
                      size={16}
                      color={colors.white}
                    />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={toggleVoiceReplies}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Turn voice replies on"
                    style={styles.headerBtn}
                  >
                    <Ionicons
                      name="volume-mute"
                      size={16}
                      color="rgba(255,255,255,0.65)"
                    />
                  </Pressable>
                )}

                <Pressable
                  onPress={closePanel}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Close chat"
                  style={styles.headerBtn}
                >
                  <Ionicons
                    name="close"
                    size={18}
                    color="rgba(255,255,255,0.85)"
                  />
                </Pressable>
              </View>
            </View>

            {/* Messages */}
            <ScrollView
              ref={scrollRef}
              style={{ backgroundColor: colors.background }}
              contentContainerStyle={{
                padding: spacing.md,
                gap: spacing.md,
              }}
              onContentSizeChange={() =>
                scrollRef.current?.scrollToEnd({ animated: true })
              }
              keyboardShouldPersistTaps="handled"
            >
              {messages.map((m, i) => {
                const isUser = m.role === "user";
                return (
                  <View
                    key={i}
                    style={[
                      styles.bubbleRow,
                      isUser ? styles.rowEnd : styles.rowStart,
                    ]}
                  >
                    {!isUser ? (
                      <View
                        style={[
                          styles.msgAvatar,
                          { backgroundColor: colors.gradientFrom },
                        ]}
                      >
                        <SupportAvatar size={19} waving={false} />
                      </View>
                    ) : null}

                    <View
                      style={[
                        styles.bubble,
                        isUser
                          ? {
                              backgroundColor: colors.gradientFrom,
                              borderBottomRightRadius: 4,
                            }
                          : {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                              borderWidth: StyleSheet.hairlineWidth,
                              borderBottomLeftRadius: 4,
                            },
                      ]}
                    >
                      <MessageText
                        text={m.content}
                        color={isUser ? colors.white : colors.text}
                      />
                    </View>
                  </View>
                );
              })}

              {messages.length === 1 && !loading ? (
                <View style={styles.quickPromptsWrap}>
                  {QUICK_PROMPTS.map((q) => (
                    <Pressable
                      key={q}
                      onPress={() => send(q)}
                      style={({ pressed }) => [
                        styles.quickPromptChip,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.borderStrong,
                          borderRadius: radius.pill,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Text style={[typography.monoXs, { color: colors.accent }]}>
                        {q}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {/* Live (not-yet-final) words while the visitor is speaking. */}
              {voice.listening ? (
                <View style={[styles.bubbleRow, styles.rowEnd]}>
                  <Animated.View
                    style={[
                      styles.bubble,
                      styles.listeningBubble,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.accent,
                        opacity: pulse,
                      },
                    ]}
                  >
                    <Ionicons name="mic" size={13} color={colors.accent} />
                    <Text
                      style={[
                        typography.bodySm,
                        styles.thinkingText,
                        { color: colors.muted, flexShrink: 1 },
                      ]}
                    >
                      {voice.interim || "Listening… speak your question"}
                    </Text>
                  </Animated.View>
                </View>
              ) : null}

              {/* web's "Thinking..." row */}
              {loading ? (
                <View style={[styles.bubbleRow, styles.rowStart]}>
                  <View
                    style={[
                      styles.msgAvatar,
                      { backgroundColor: colors.gradientFrom },
                    ]}
                  >
                    <SupportAvatar size={19} waving={false} />
                  </View>
                  <View
                    style={[
                      styles.bubble,
                      styles.thinking,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderWidth: StyleSheet.hairlineWidth,
                      },
                    ]}
                  >
                    <ActivityIndicator size="small" color={colors.accent} />
                    <Text
                      style={[
                        typography.bodySm,
                        styles.thinkingText,
                        { color: colors.muted },
                      ]}
                    >
                      Thinking...
                    </Text>
                  </View>
                </View>
              ) : null}
            </ScrollView>

            {voice.error ? (
              <Text
                style={[
                  typography.monoXs,
                  { color: colors.warning, paddingHorizontal: spacing.md },
                ]}
                numberOfLines={2}
              >
                {voice.error}
              </Text>
            ) : null}

            {/* Composer */}
            <View
              style={[
                styles.composer,
                {
                  backgroundColor: colors.background,
                  borderTopColor: colors.border,
                  padding: spacing.sm,
                  gap: spacing.sm,
                },
              ]}
            >
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Type your question..."
                placeholderTextColor={colors.muted}
                multiline
                submitBehavior="newline"
                onSubmitEditing={() => send()}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    borderRadius: radius.lg,
                    color: colors.text,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                  },
                ]}
              />
              {/**
               * Voice input. Icons only, so the label carries the meaning for
               * screen readers — same as the web's aria-labelled mic button.
               */}
              <Pressable
                onPress={toggleMic}
                accessibilityRole="button"
                accessibilityLabel={
                  voice.listening ? "Stop listening" : "Ask by voice"
                }
                style={[
                  styles.iconBtn,
                  {
                    borderRadius: radius.lg,
                    borderColor: voice.listening
                      ? colors.danger
                      : colors.border,
                    backgroundColor: voice.listening
                      ? colors.dangerSoft
                      : colors.inputBg,
                  },
                ]}
              >
                <Ionicons
                  name={voice.listening ? "mic-off" : "mic"}
                  size={16}
                  color={voice.listening ? colors.danger : colors.text}
                />
              </Pressable>

              <Pressable
                onPress={() => send()}
                disabled={loading || !input.trim()}
                accessibilityRole="button"
                accessibilityLabel="Send message"
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: colors.gradientFrom,
                    borderRadius: radius.lg,
                    opacity: loading || !input.trim() ? 0.4 : 1,
                  },
                ]}
              >
                <Ionicons name="send" size={16} color={colors.white} />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Launcher geometry                                                          */
/* -------------------------------------------------------------------------- */

/** Diameter of the round launcher button. */
const LAUNCHER_BUTTON = 62;

/**
 * Height of the PUBLIC tab bar, added to `insets.bottom` when nobody is
 * signed in.
 *
 * `(tabs)/_layout.tsx` sizes the bar itself (86 on iOS, 62 on Android) but the
 * tab bar lives INSIDE the tab navigator, and `react-native-safe-area-context`
 * only reports the device's own insets — it knows nothing about the tab bar on
 * Android. Anchoring the launcher to `insets.bottom` alone therefore parked it
 * on top of the tab labels. This mirrors the bar's own Android height so the
 * button floats just above it.
 */
const APPBAR_HEIGHT = Platform.OS === "ios" ? 86 : 62;

/**
 * Vertical room to reserve at the bottom of the launcher.
 *
 * The assistant is mounted in the ROOT layout, so it is also on screen for the
 * auth pages and the admin drawer. Those two keep the admin drawer's own tab
 * bar (`(admin)/_layout.tsx`: 62, 70 while the tab bar is visible), and a signed
 * -in visitor's tab press lands on that drawer rather than the public tabs —
 * hence the switch. `min()` with `insets.bottom` inside the component keeps the
 * Android gesture bar (~48) from winning over the 62px bar.
 */
const bottomTabBarHeight = (isAuthenticated: boolean) =>
  isAuthenticated ? APPBAR_HEIGHT + 8 : APPBAR_HEIGHT;

const styles = StyleSheet.create({
  /*
   * Bottom-right floating launcher — exactly the button's own 62px box.
   *
   * `bottom` is set per-render from safe-area insets + the tab-bar height
   * (see `launcherBottom`); `right` is fixed below.
   */
  launcherWrap: {
    position: "absolute",
    right: 16,
    width: LAUNCHER_BUTTON,
    height: LAUNCHER_BUTTON,
    zIndex: 50,
    elevation: 12,
    shadowColor: "#6D28D9",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    alignItems: "center",
    justifyContent: "center",
  },
  launcher: {
    width: LAUNCHER_BUTTON,
    height: LAUNCHER_BUTTON,
    borderRadius: LAUNCHER_BUTTON / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  onlineDot: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  // The outer wrapper is margin-only; the real card is `panel`.
  panel: {
    height: "78%",
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  onlineRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  headerBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  bubbleRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    // Gives the bubble a bound to shrink into, so long messages wrap instead
    // of pressing against the panel edge and losing their tail.
    width: "100%",
  },
  rowStart: { justifyContent: "flex-start" },
  rowEnd: { justifyContent: "flex-end" },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  bubble: {
    maxWidth: "85%",
    /*
     * `flexShrink: 1` is what actually lets a long message wrap.
     *
     * With only `maxWidth`, the bubble sized itself to the longest word and
     * the assistant's longer replies ran off the right edge of the panel — the
     * last few characters were simply not visible. Shrinking lets the text
     * break onto the next line, so nothing is cut.
     */
    flexShrink: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  thinking: {
    flexDirection: "row",
    alignItems: "center",
  },
  listeningBubble: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: "dashed",
  },
  thinkingText: { marginLeft: 8 },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    maxHeight: 96,
    fontSize: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sendBtn: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtn: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickPromptsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingLeft: 36,
  },
  quickPromptChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
