import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import { useTheme } from "../../theme";
import { accentAt } from "../../theme/colors";

/**
 * Colourful, animated proficiency / progress bar — the mobile twin of the
 * web's `.bar-vivid`.
 *
 * The fill is a two-tone accent gradient (two stacked Views, since RN has no
 * CSS gradients without a dependency) and it animates from 0 to `value`% on
 * mount so the bar visibly fills in rather than appearing pre-filled.
 */
export function AccentBar({
  value,
  accentIndex = 0,
  height = 6,
  style,
}: {
  /** 0–100. Values outside the range are clamped. */
  value: number;
  accentIndex?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radius, isDark, motion } = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  const accent = accentAt(accentIndex, isDark);

  // 0 -> 1 progress used to scale the fill horizontally.
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: pct / 100,
      duration: motion.slow,
      useNativeDriver: false,
    }).start();
  }, [pct, progress, motion.slow]);

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: colors.surfaceStrong,
          borderRadius: radius.pill,
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          height: "100%",
          width: progress.interpolate({
            inputRange: [0, 1],
            outputRange: ["0%", "100%"],
          }),
          borderRadius: radius.pill,
          backgroundColor: accent.base,
          overflow: "hidden",
        }}
      >
        {/* Partner-colour half gives the bar a two-tone gradient feel. */}
        <View
          style={{
            flex: 1,
            backgroundColor: accent.partner,
            opacity: 0.5,
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: "100%", overflow: "hidden" },
});
