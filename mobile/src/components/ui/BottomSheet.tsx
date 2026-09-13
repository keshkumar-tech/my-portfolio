import React, { useEffect, useRef } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme";
import { useKeyboardHeight } from "../../hooks/useKeyboardHeight";

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Max height as a fraction of the screen. */
  maxHeightRatio?: number;
  scrollable?: boolean;
  footer?: React.ReactNode;
}

/**
 * Mobile replacement for the web app's desktop modals.
 *
 * Slides up from the bottom, respects Android safe areas, and lifts above the
 * keyboard so form fields inside it stay visible.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  maxHeightRatio = 0.9,
  scrollable = true,
  footer,
}: Props) {
  const { colors, radius, spacing, typography, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const translateY = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: visible ? 0 : 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [visible, translateY]);

  const bodyStyle = { padding: spacing.xl, gap: spacing.lg };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      /*
       * IMPORTANT (Android): without `hardwareAccelerated` the sheet's window
       * gets recreated when the soft keyboard appears, which dismissed the
       * modal mid-edit — that was the "tap an input and it goes back" bug.
       */
      hardwareAccelerated
    >
      <View style={styles.root}>
        {/*
         * Scrim — tapping outside closes the sheet (same as the web modal).
         * `pointerEvents="box-none"` on the wrapper below means the scrim only
         * receives taps that are NOT inside the sheet, and it never swallows
         * the first tap on an input (which used to close the sheet instead of
         * focusing the field).
         */}
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onClose}
          accessibilityLabel="Close"
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
          style={styles.kav}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderTopLeftRadius: radius.xxl,
                borderTopRightRadius: radius.xxl,
                maxHeight: `${maxHeightRatio * 100}%`,
                paddingBottom:
                  Math.max(insets.bottom, spacing.lg) + keyboardHeight,
                transform: [
                  {
                    translateY: translateY.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 600],
                    }),
                  },
                ],
                ...shadows.lg,
              },
            ]}
          >
            {/* Grab handle */}
            <View style={styles.handleWrap}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: colors.borderStrong },
                ]}
              />
            </View>

            {title ? (
              <View
                style={[
                  styles.header,
                  {
                    paddingHorizontal: spacing.xl,
                    paddingBottom: spacing.md,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[typography.h3, { color: colors.text, flex: 1 }]}
                  numberOfLines={2}
                >
                  {title}
                </Text>
                <Pressable
                  onPress={onClose}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <Ionicons name="close" size={22} color={colors.muted} />
                </Pressable>
              </View>
            ) : null}

            {scrollable ? (
              <ScrollView
                /*
                 * `always` (not `handled`) so a tap on another input while a
                 * keyboard is open focuses THAT input on the first tap rather
                 * than only dismissing the keyboard. This is what made editing
                 * a second field feel like the sheet was bouncing back.
                 */
                keyboardShouldPersistTaps="always"
                keyboardDismissMode="none"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={bodyStyle}
              >
                {children}
              </ScrollView>
            ) : (
              <View style={bodyStyle}>{children}</View>
            )}

            {footer ? (
              <View
                style={[
                  styles.footer,
                  {
                    padding: spacing.xl,
                    paddingTop: spacing.md,
                    borderTopColor: colors.border,
                    backgroundColor: colors.card,
                  },
                ]}
              >
                {footer}
              </View>
            ) : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  kav: { width: "100%", justifyContent: "flex-end" },
  sheet: {
    width: "100%",
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 6 },
  handle: { width: 40, height: 4, borderRadius: 2 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
});
