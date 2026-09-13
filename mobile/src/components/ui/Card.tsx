import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useTheme } from "../../theme";

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** `glass` mirrors the web's `.glass` surface; `solid` uses the card color. */
  variant?: "glass" | "solid" | "outline";
  padded?: boolean;
}

/** Rounded surface used by every screen — matches the web's `glass` cards. */
export function Card({
  children,
  style,
  variant = "glass",
  padded = true,
}: CardProps) {
  const { colors, radius, spacing } = useTheme();

  const bg =
    variant === "solid"
      ? colors.card
      : variant === "outline"
        ? "transparent"
        : colors.surface;

  return (
    <View
      style={[
        {
          backgroundColor: bg,
          borderRadius: radius.xxl,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: padded ? spacing.lg : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
