import React, { useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { MIN_TOUCH } from "../../theme/metrics";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";

interface Props extends Omit<PressableProps, "style" | "children"> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Renders the brand gradient (used for primary CTAs, matching the web). */
  gradient?: boolean;
}

/**
 * The single button used everywhere. Variants map to the web app's button
 * styles: primary = brand gradient pill, outline = bordered pill, etc.
 */
export function Button({
  label,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  loading = false,
  fullWidth = false,
  style,
  gradient,
  disabled,
  ...rest
}: Props) {
  const { colors, radius, spacing, typography, shadows } = useTheme();

  const heights: Record<ButtonSize, number> = { sm: 38, md: 46, lg: 54 };
  const fontSizes: Record<ButtonSize, number> = { sm: 13, md: 15, lg: 16 };
  const iconSizes: Record<ButtonSize, number> = { sm: 16, md: 18, lg: 20 };
  const isGradient = gradient ?? variant === "primary";

  const bg =
    variant === "danger"
      ? colors.dangerSoft
      : variant === "outline" || variant === "ghost"
        ? "transparent"
        : colors.primary;

  const fg =
    variant === "danger"
      ? colors.danger
      : isGradient
        ? colors.white
        : variant === "secondary"
          ? colors.text
          : variant === "outline" || variant === "ghost"
            ? colors.text
            : colors.white;

  const borderColor =
    variant === "outline"
      ? colors.borderStrong
      : variant === "danger"
        ? colors.danger + "55"
        : isGradient
          ? "transparent"
          : colors.border;

  const isDisabled = disabled || loading;

  // Spring press-scale — a small, dependency-free motion cue that the button
  // was pressed. Purely visual; `onPress` handling is untouched.
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.96,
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

  return (
    <Animated.View style={{ transform: [{ scale }], width: fullWidth ? "100%" : undefined }}>
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      onPressIn={(e) => {
        if (!isDisabled) pressIn();
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!isDisabled) pressOut();
        rest.onPressOut?.(e);
      }}
      style={({ pressed }) => [
        styles.base,
        {
          height: Math.max(heights[size], MIN_TOUCH),
          paddingHorizontal: spacing.xl,
          borderRadius: radius.pill,
          backgroundColor: isGradient ? "transparent" : bg,
          borderWidth: variant === "ghost" ? 0 : StyleSheet.hairlineWidth,
          borderColor,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          width: fullWidth ? "100%" : undefined,
          ...(variant === "ghost" ? {} : shadows.sm),
        },
        style,
      ]}
    >
      {/* Gradient layer (kept behind the content so text stays crisp) */}
      {isGradient ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: radius.pill,
              backgroundColor: colors.gradientFrom,
              // A horizontal two-stop brand gradient. Using a solid overlay plus
              // a translucent secondary layer keeps it dependency-free.
              borderWidth: 0,
            },
          ]}
        >
          <View
            style={{
              flex: 1,
              borderRadius: radius.pill,
              backgroundColor: colors.gradientTo,
              opacity: 0.55,
            }}
          />
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons name={icon} size={iconSizes[size]} color={fg} />
          ) : null}
          <Text
            style={[
              typography.bodyStrong,
              { color: fg, fontSize: fontSizes[size] },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
          {iconRight ? (
            <Ionicons name={iconRight} size={iconSizes[size]} color={fg} />
          ) : null}
        </View>
      )}
    </Pressable>
    </Animated.View>
  );
}

/** Compact square icon button (e.g. table row actions). */
export function IconButton({
  icon,
  onPress,
  color,
  size = 20,
  accessibilityLabel,
  disabled,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  color?: string;
  size?: number;
  accessibilityLabel: string;
  disabled?: boolean;
}) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          borderRadius: radius.md,
          backgroundColor: pressed ? colors.surfaceStrong : "transparent",
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  content: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: "center",
    justifyContent: "center",
  },
});
