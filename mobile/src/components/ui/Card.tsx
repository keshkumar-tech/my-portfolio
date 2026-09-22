import React, { useRef } from "react";
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { useTheme } from "../../theme";
import { accentAt } from "../../theme/colors";

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** `glass` mirrors the web's `.glass` surface; `solid` uses the card color. */
  variant?: "glass" | "solid" | "outline" | "vivid";
  padded?: boolean;
  /**
   * Index used to pick one of the six accent hues (see theme/colors.ts) so
   * adjacent cards in a list each get their own colour. Only read when
   * `variant === "vivid"`. Wraps automatically.
   */
  accentIndex?: number;
  /**
   * Enables the press-in scale animation. Defaults to on for `vivid` cards
   * and off otherwise, so existing screens keep their exact current feel.
   */
  pressable?: boolean;
  /** Forwarded to the underlying Pressable when the card is pressable. */
  onPress?: () => void;
  accessibilityLabel?: string;
}

/**
 * Rounded surface used by every screen — matches the web's `glass` cards.
 *
 * The `vivid` variant is the colourful, animated twin of `.card-vivid` on the
 * web: a top accent stripe in the card's own hue, a soft tint wash and a
 * spring press-in scale. The default variants behave exactly as before.
 */
export function Card({
  children,
  style,
  variant = "glass",
  padded = true,
  accentIndex = 0,
  pressable,
  onPress,
  accessibilityLabel,
}: CardProps) {
  const { colors, radius, spacing, isDark, shadows } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const isVivid = variant === "vivid";
  const accent = accentAt(accentIndex, isDark);
  const interactive = pressable ?? isVivid;

  const bg =
    variant === "solid"
      ? colors.card
      : variant === "outline"
        ? "transparent"
        : colors.surface;

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.975,
      friction: 7,
      tension: 90,
      useNativeDriver: true,
    }).start();

  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 70,
      useNativeDriver: true,
    }).start();

  const inner = (
    <>
      {/* Colourful top stripe — the mobile twin of `.card-vivid::before`. */}
      {isVivid ? (
        <View
          pointerEvents="none"
          style={[styles.stripe, { backgroundColor: accent.base }]}
        />
      ) : null}

      {/* Soft tint wash so the card reads as tinted, not just outlined. */}
      {isVivid ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: accent.tint,
              borderTopLeftRadius: radius.xxl,
              borderTopRightRadius: radius.xxl,
            },
          ]}
        />
      ) : null}

      {children}
    </>
  );

  const surfaceStyle: StyleProp<ViewStyle> = [
    {
      backgroundColor: bg,
      borderRadius: radius.xxl,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isVivid ? accent.base : colors.border,
      padding: padded ? spacing.lg : 0,
      overflow: "hidden",
    },
    isVivid ? shadows.sm : null,
    style,
  ];

  if (!interactive) {
    return <View style={surfaceStyle}>{inner}</View>;
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={accessibilityLabel}
        style={surfaceStyle}
      >
        {inner}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stripe: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
});
