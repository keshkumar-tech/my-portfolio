import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";

/**
 * Dark/light switch — the mobile twin of `frontend/src/components/ThemeToggle.jsx`.
 *
 * The website puts this in the admin header next to Refresh; the Android
 * dashboard does the same (see the AppShell header actions).
 *
 * Two variants:
 *   "icon"   — a round icon button (dashboard header, tightly packed rows)
 *   "inline" — a labelled pill ("Light"/"Dark"), for headers with room
 */
export function ThemeToggle({
  variant = "icon",
  size = 15,
}: {
  variant?: "icon" | "inline";
  size?: number;
}) {
  const { colors, isDark, toggle, typography, spacing } = useTheme();

  const icon = isDark ? "sunny-outline" : "moon-outline";
  const label = isDark ? "Light" : "Dark";

  if (variant === "inline") {
    return (
      <Pressable
        onPress={toggle}
        accessibilityRole="switch"
        accessibilityState={{ checked: isDark }}
        accessibilityLabel={`Switch to ${label.toLowerCase()} theme`}
        hitSlop={8}
        style={({ pressed }) => [
          styles.inline,
          {
            borderColor: colors.border,
            backgroundColor: pressed ? colors.surfaceStrong : "transparent",
            opacity: pressed ? 0.7 : 1,
            paddingHorizontal: 12,
            paddingVertical: 7,
          },
        ]}
      >
        <Ionicons name={icon} size={size} color={colors.accent} />
        <Text style={[typography.bodySm, { color: colors.text }]}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      accessibilityLabel={`Switch to ${label.toLowerCase()} theme`}
      hitSlop={10}
      style={({ pressed }) => [
        styles.icon,
        {
          borderColor: colors.border,
          backgroundColor: pressed ? colors.surfaceStrong : "transparent",
          opacity: pressed ? 0.7 : 1,
          width: 34,
          height: 34,
        },
      ]}
    >
      <Ionicons name={icon} size={18} color={colors.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
