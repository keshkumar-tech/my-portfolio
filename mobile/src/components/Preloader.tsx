import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Stop } from "react-native-svg";
import { useTheme } from "../theme";

const SIZE = 96;
const STROKE = 2.5;
const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/**
 * Branded portfolio launch preloader for the mobile app.
 * Matches the web preloader's KK monogram ring, tabular counter, and
 * smooth upward exit transition.
 */
export function Preloader({ onFinish }: { onFinish?: () => void }) {
  const { colors, typography, radius } = useTheme();
  const [visible, setVisible] = useState(true);
  const [pct, setPct] = useState(0);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const exitOpacity = useRef(new Animated.Value(1)).current;
  const exitTranslateY = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    const id = progressAnim.addListener(({ value }) => {
      setPct(Math.round(value * 100));
    });

    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslateY, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 1150,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      holdTimer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(exitOpacity, {
            toValue: 0,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(exitTranslateY, {
            toValue: -16,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => {
          setVisible(false);
          onFinish?.();
        });
      }, 150);
    });

    return () => {
      if (holdTimer) clearTimeout(holdTimer);
      progressAnim.removeListener(id);
    };
  }, [
    contentOpacity,
    contentTranslateY,
    exitOpacity,
    exitTranslateY,
    onFinish,
    progressAnim,
  ]);

  if (!visible) return null;

  const strokeDashoffset = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0],
  });

  const barScaleX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Animated.View
      pointerEvents="auto"
      accessibilityLabel="Loading portfolio"
      style={[
        StyleSheet.absoluteFillObject,
        styles.overlay,
        {
          backgroundColor: colors.background,
          opacity: exitOpacity,
          transform: [{ translateY: exitTranslateY }],
        },
      ]}
    >
      {/* Subtle ambient glow shapes */}
      <View
        pointerEvents="none"
        style={[
          styles.glowTop,
          { backgroundColor: colors.infoSoft },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.glowBottom,
          { backgroundColor: colors.dangerSoft },
        ]}
      />

      <Animated.View
        style={[
          styles.centerBox,
          {
            opacity: contentOpacity,
            transform: [{ translateY: contentTranslateY }],
          },
        ]}
      >
        {/* Monogram ring */}
        <View style={styles.ringWrap}>
          <Svg width={SIZE} height={SIZE} viewBox="0 0 96 96">
            <Defs>
              <LinearGradient id="mobileRingGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.violet} />
                <Stop offset="0.5" stopColor={colors.secondary} />
                <Stop offset="1" stopColor={colors.cyan} />
              </LinearGradient>
            </Defs>
            <Circle
              cx={48}
              cy={48}
              r={RADIUS}
              fill="none"
              stroke={colors.border}
              strokeWidth={2}
            />
            <G rotation={-90} origin="48, 48">
              <AnimatedCircle
                cx={48}
                cy={48}
                r={RADIUS}
                fill="none"
                stroke="url(#mobileRingGrad)"
                strokeWidth={STROKE}
                strokeLinecap="round"
                strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={strokeDashoffset}
              />
            </G>
          </Svg>

          <Text style={[typography.h2, styles.monogram, { color: colors.accent }]}>
            KK
          </Text>
        </View>

        <Text style={[typography.h3, { color: colors.text, marginTop: 20 }]}>
          Kesh Kumar
        </Text>
        <Text
          style={[
            typography.bodySm,
            { color: colors.muted, marginTop: 4, letterSpacing: 0.4 },
          ]}
        >
          Full Stack Developer
        </Text>

        {/* Progress track */}
        <View style={styles.progressContainer}>
          <View
            style={[
              styles.track,
              { backgroundColor: colors.border, borderRadius: radius.pill },
            ]}
          >
            <Animated.View
              style={[
                styles.fill,
                {
                  backgroundColor: colors.accent,
                  borderRadius: radius.pill,
                  transform: [
                    { translateX: -110 },
                    { scaleX: barScaleX },
                    { translateX: 110 },
                  ],
                },
              ]}
            />
          </View>
          <View style={styles.metaRow}>
            <Text style={[typography.caption, { color: colors.muted }]}>
              Portfolio
            </Text>
            <Text
              style={[
                typography.monoXs,
                { color: colors.text, fontVariant: ["tabular-nums"] },
              ]}
            >
              {String(pct).padStart(2, "0")}%
            </Text>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  glowTop: {
    position: "absolute",
    top: -90,
    left: -90,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  glowBottom: {
    position: "absolute",
    bottom: -90,
    right: -90,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  centerBox: {
    alignItems: "center",
  },
  ringWrap: {
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  monogram: {
    position: "absolute",
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  progressContainer: {
    width: 220,
    marginTop: 26,
  },
  track: {
    height: 2,
    width: 220,
    overflow: "hidden",
  },
  fill: {
    height: 2,
    width: 220,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
});
