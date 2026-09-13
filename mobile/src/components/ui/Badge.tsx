import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../theme";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "brand";

/**
 * Status pill. Tones map to the exact colors the web app uses for project
 * statuses and activity actions:
 *   completed -> green, in_progress -> yellow, active -> accent
 */
export function Badge({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
}) {
  const { colors, radius, typography } = useTheme();

  const map: Record<BadgeTone, { bg: string; fg: string }> = {
    neutral: { bg: colors.surface, fg: colors.muted },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    brand: { bg: colors.infoSoft, fg: colors.accent },
  };
  const c = map[tone];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: c.bg, borderRadius: radius.pill },
      ]}
    >
      {icon}
      <Text
        style={[typography.monoXs, { color: c.fg, textTransform: "uppercase" }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

/** Maps a DRF project status value to a badge tone (same rules as the web). */
export function statusTone(status?: string | null): BadgeTone {
  switch (status) {
    case "completed":
      return "success";
    case "in_progress":
      return "warning";
    case "active":
      return "brand";
    default:
      return "neutral";
  }
}

export function statusLabel(status?: string | null): string {
  if (!status) return "Unknown";
  return status.split("_").join(" ");
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
});
