import React from "react";
import { StyleSheet, Text, View, ViewStyle, StyleProp } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { accentAt } from "../../theme/colors";

/**
 * Colourful rounded icon tile — the mobile twin of the web's `.icon-vivid`.
 *
 * Used inside vivid cards to give each item a quick colour-coded marker:
 * either an Ionicons glyph or a single uppercase letter (e.g. a skill's first
 * letter), always on the card's own accent gradient.
 */
export function AccentIcon({
  icon,
  letter,
  accentIndex = 0,
  size = 40,
  style,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  letter?: string;
  accentIndex?: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { isDark, radius } = useTheme();
  const accent = accentAt(accentIndex, isDark);

  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size * 0.34,
          backgroundColor: accent.base,
        },
        style,
      ]}
    >
      {/* Partner-colour overlay: a cheap two-tone gradient without a lib. */}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: size * 0.34,
            backgroundColor: accent.partner,
            opacity: 0.45,
            left: size / 2,
          },
        ]}
      />
      {icon ? (
        <Ionicons name={icon} size={size * 0.5} color="#FFFFFF" />
      ) : (
        <Text style={[styles.letter, { fontSize: size * 0.4 }]}>
          {(letter ?? "?").toUpperCase()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  letter: { color: "#FFFFFF", fontWeight: "800" },
});
