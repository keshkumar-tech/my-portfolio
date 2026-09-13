import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation dialog for destructive actions.
 *
 * The web app opens a centered modal ("Are you sure you want to logout?").
 * This is the native Alert-style equivalent, and it is also used before every
 * delete so data is never removed by an accidental tap.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  const { colors, radius, spacing, typography, shadows } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={[styles.root, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />

        <View
          style={[
            styles.box,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radius.xxl,
              padding: spacing.xxl,
              ...shadows.lg,
            },
          ]}
        >
          <View
            style={[
              styles.icon,
              {
                backgroundColor: destructive
                  ? colors.dangerSoft
                  : colors.infoSoft,
                borderRadius: radius.pill,
              },
            ]}
          >
            <Ionicons
              name={destructive ? "trash-outline" : "help-circle-outline"}
              size={26}
              color={destructive ? colors.danger : colors.accent}
            />
          </View>

          <Text
            style={[typography.h4, { color: colors.text, textAlign: "center" }]}
          >
            {title}
          </Text>
          {message ? (
            <Text
              style={[
                typography.bodySm,
                { color: colors.muted, textAlign: "center", lineHeight: 20 },
              ]}
            >
              {message}
            </Text>
          ) : null}

          <View
            style={[styles.actions, { gap: spacing.md, marginTop: spacing.sm }]}
          >
            <Pressable
              onPress={onCancel}
              disabled={loading}
              style={({ pressed }) => [
                styles.btn,
                {
                  borderColor: colors.borderStrong,
                  borderRadius: radius.pill,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                {cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              disabled={loading}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: destructive ? colors.danger : colors.accent,
                  borderColor: destructive ? colors.danger : colors.accent,
                  borderRadius: radius.pill,
                  opacity: loading ? 0.6 : pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[typography.bodyStrong, { color: colors.white }]}>
                {loading ? "Working…" : confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  box: {
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { flexDirection: "row", alignSelf: "stretch" },
  btn: {
    flex: 1,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
