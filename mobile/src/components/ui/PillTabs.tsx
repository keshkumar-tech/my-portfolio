import React from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { useTheme } from "../../theme";

export interface PillTab<T extends string> {
  label: string;
  value: T;
  count?: number;
}

/**
 * Horizontally scrollable tab strip.
 *
 * Converts the web app's admin sub-routes (All / Active / In-Progress /
 * Completed projects) and desktop tab bars into a thumb-friendly mobile
 * control that never overflows the screen width.
 */
export function PillTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: PillTab<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors, radius, spacing, typography, shadows } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            onPress={() => onChange(tab.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: active ? colors.accent : colors.surface,
                borderColor: active ? colors.accent : colors.border,
                borderRadius: radius.pill,
                opacity: pressed ? 0.85 : 1,
                // Colour-matched halo on the selected pill, so the active tab
                // reads clearly in both themes without changing its size.
                ...(active ? shadows.sm : null),
              },
            ]}
          >
            <Text
              style={[
                typography.bodySm,
                {
                  color: active ? colors.white : colors.muted,
                  fontWeight: active ? "600" : "400",
                },
              ]}
            >
              {tab.label}
              {typeof tab.count === "number" ? ` (${tab.count})` : ""}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
