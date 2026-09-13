import React, { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

/**
 * SupportAvatar — the friendly face on the chat launcher.
 *
 * Direct port of `frontend/src/components/SupportAvatar.jsx`. The web draws it
 * as inline SVG rather than an image so it stays crisp at any size, needs no
 * extra network request, and picks up the brand gradient behind it. The same
 * reasoning applies here, so this is the identical SVG geometry re-expressed
 * with `react-native-svg`.
 *
 * `waving` triggers the hand animation. The web drives it with the CSS
 * `support-wave-anim` keyframes (2.6s, a gentle 4-swing then rest); the
 * equivalent timing is reproduced with Animated below.
 */
export function SupportAvatar({
  size = 34,
  waving = true,
}: {
  size?: number;
  waving?: boolean;
}) {
  // Rotates the hand group around its wrist — same transformOrigin (52,22)
  // the web uses, expressed as a rotation-origin on the <G>.
  const wave = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!waving) {
      wave.setValue(0);
      return;
    }

    /*
     * Mirrors @keyframes support-wave-anim:
     *   0%,55%,100% -> 0deg   60% -> 16deg   70% -> -10deg
     *   80% -> 14deg          90% -> -6deg
     * i.e. the hand stays still for just over half the cycle, waves four
     * times, then rests again before repeating.
     */
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1430), // 0% -> 55% of 2600ms
        Animated.timing(wave, {
          toValue: 16,
          duration: 130, // 55% -> 60%
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(wave, {
          toValue: -10,
          duration: 260, // 60% -> 70%
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(wave, {
          toValue: 14,
          duration: 260, // 70% -> 80%
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(wave, {
          toValue: -6,
          duration: 260, // 80% -> 90%
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(wave, {
          toValue: 0,
          duration: 260, // 90% -> 100%
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [waving, wave]);

  // react-native-svg animates a <G> through the `rotation` + `origin` props
  // (it cannot wrap an Animated.View, since that is not an SVG node).
  const AnimatedG = Animated.createAnimatedComponent(G);

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      // The web sets `overflow-visible` so the waving hand is not clipped by
      // the 64x64 box; react-native-svg needs it stated explicitly.
      style={{ overflow: "visible" }}
    >
      {/* ----- waving hand (animated while idle) ----- */}
      {waving ? (
        // origin="52, 22" is the SVG equivalent of the web's
        // `transformOrigin: "52px 22px"` — the wrist the hand pivots around.
        <AnimatedG origin="52, 22" rotation={wave}>
          {/* forearm */}
          <Rect x="48" y="18" width="5" height="12" rx="2.5" fill="#F2C9A0" />
          {/* palm */}
          <Circle cx="52" cy="15" r="6.5" fill="#F7D5B0" />
          {/* fingers */}
          <Rect x="47" y="6.5" width="3.4" height="8" rx="1.7" fill="#F7D5B0" />
          <Rect x="51" y="5" width="3.4" height="9.5" rx="1.7" fill="#F7D5B0" />
          <Rect x="55" y="6.5" width="3.4" height="8" rx="1.7" fill="#F7D5B0" />
        </AnimatedG>
      ) : null}

      {/* ----- headset band ----- */}
      <Path
        d="M13 30a19 19 0 0 1 38 0"
        stroke="#1F2937"
        strokeWidth={3.4}
        strokeLinecap="round"
        fill="none"
      />

      {/* ----- hair / back of head ----- */}
      <Path
        d="M15 31c0-9.4 7.6-17 17-17s17 7.6 17 17v7c0 1.6-1.3 3-3 3H18c-1.7 0-3-1.4-3-3v-7Z"
        fill="#2B2B3C"
      />

      {/* ----- face ----- */}
      <Rect x="19" y="21" width="26" height="24" rx="12" fill="#F7D5B0" />

      {/* ----- fringe ----- */}
      <Path
        d="M19 30c0-7.7 5.8-14 13-14s13 6.3 13 14c-3.6-2.4-7.8-3.6-13-3.6S22.6 27.6 19 30Z"
        fill="#2B2B3C"
      />

      {/* ----- eyes ----- */}
      <Circle cx="26.5" cy="32" r="2.1" fill="#1F2430" />
      <Circle cx="37.5" cy="32" r="2.1" fill="#1F2430" />
      {/* eye shine */}
      <Circle cx="27.2" cy="31.3" r="0.7" fill="#FFFFFF" />
      <Circle cx="38.2" cy="31.3" r="0.7" fill="#FFFFFF" />

      {/* ----- friendly smile ----- */}
      <Path
        d="M27.5 38.5c1.4 1.9 3.1 2.9 4.5 2.9s3.1-1 4.5-2.9"
        stroke="#B4583C"
        strokeWidth={1.9}
        strokeLinecap="round"
        fill="none"
      />

      {/* ----- mic boom + earcups ----- */}
      <Path
        d="M45 36c0 4.5-3.7 8-8.2 8"
        stroke="#1F2937"
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx="36.4" cy="44" r="2.3" fill="#1F2937" />

      {/* earcups */}
      <Rect x="10.5" y="28" width="6.5" height="11" rx="3.2" fill="#374151" />
      <Rect x="47" y="28" width="6.5" height="11" rx="3.2" fill="#374151" />

      {/* ----- collar / shoulders ----- */}
      <Path
        d="M17 50.5c2.6-3.6 8-5.8 15-5.8s12.4 2.2 15 5.8v3.5c0 1.4-1.1 2.5-2.5 2.5h-25c-1.4 0-2.5-1.1-2.5-2.5v-3.5Z"
        fill="#4F46E5"
      />
      {/* shirt buttons */}
      <Circle cx="32" cy="50.6" r="1.2" fill="#FFFFFF" opacity={0.85} />
      <Circle cx="32" cy="55" r="1.2" fill="#FFFFFF" opacity={0.85} />
    </Svg>
  );
}
