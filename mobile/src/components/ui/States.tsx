import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  DimensionValue,
  Easing,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../theme";
import { Button } from "./Button";

/* ------------------------------------------------------------------ */
/* Loading                                                             */
/* ------------------------------------------------------------------ */

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xxxl, gap: spacing.md }]}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={[typography.bodySm, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

/** Animated skeleton block for list/card placeholders (keeps the UI from flashing). */
export function Skeleton({
  height = 80,
  width = "100%",
  borderRadius,
  backgroundColor,
  style,
}: {
  height?: DimensionValue;
  width?: DimensionValue;
  borderRadius?: number;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radius } = useTheme();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          height,
          width,
          backgroundColor: backgroundColor ?? colors.surfaceStrong,
          borderRadius: borderRadius ?? radius.xl,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function ListSkeleton({
  count = 4,
  height = 96,
}: {
  count?: number;
  height?: number;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} height={height} />
      ))}
    </View>
  );
}

/** Layout-matched skeleton placeholder for the public and admin project lists. */
export function ProjectListSkeleton({
  count = 3,
  variant = "public",
}: {
  count?: number;
  variant?: "public" | "admin";
}) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      {/* Header + search / filter skeleton */}
      <View style={{ gap: spacing.sm, marginBottom: spacing.xs }}>
        <Skeleton height={26} width="42%" borderRadius={radius.sm} />
        <Skeleton height={14} width="68%" borderRadius={radius.sm} />

        {variant === "admin" ? (
          <Skeleton
            height={44}
            width="100%"
            borderRadius={radius.pill}
            style={{ marginTop: spacing.xs }}
          />
        ) : null}

        <View
          style={{
            flexDirection: "row",
            gap: spacing.sm,
            alignItems: "center",
            marginTop: spacing.xs,
          }}
        >
          <Skeleton height={44} borderRadius={radius.lg} style={{ flex: 1 }} />
          {variant === "public" ? (
            <Skeleton height={44} width={44} borderRadius={radius.lg} />
          ) : null}
        </View>

        {variant === "admin" ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Skeleton height={32} width={74} borderRadius={radius.pill} />
              <Skeleton height={32} width={74} borderRadius={radius.pill} />
              <Skeleton height={32} width={64} borderRadius={radius.pill} />
            </View>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Skeleton height={32} width={62} borderRadius={radius.pill} />
              <Skeleton height={32} width={82} borderRadius={radius.pill} />
              <Skeleton height={32} width={104} borderRadius={radius.pill} />
            </View>
          </View>
        ) : (
          <Skeleton height={12} width="32%" borderRadius={radius.sm} />
        )}
      </View>

      {/* Project card skeletons */}
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.skeletonCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.xxl,
            },
          ]}
        >
          {i === 0 || variant === "admin" ? (
            <Skeleton
              height={variant === "admin" ? 110 : 140}
              width="100%"
              borderRadius={0}
            />
          ) : null}
          <View style={{ padding: spacing.lg, gap: spacing.sm }}>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Skeleton height={22} width={76} borderRadius={radius.pill} />
              <Skeleton height={22} width={54} borderRadius={radius.pill} />
              {variant === "admin" ? (
                <Skeleton height={22} width={60} borderRadius={radius.pill} />
              ) : null}
            </View>

            <Skeleton
              height={20}
              width={i % 2 === 0 ? "68%" : "56%"}
              borderRadius={radius.sm}
            />

            <View style={{ gap: 6, marginTop: 2 }}>
              <Skeleton height={13} width="100%" borderRadius={radius.sm} />
              <Skeleton height={13} width="90%" borderRadius={radius.sm} />
              <Skeleton height={13} width="62%" borderRadius={radius.sm} />
            </View>

            <View
              style={{
                flexDirection: "row",
                gap: 6,
                marginTop: spacing.xs,
                flexWrap: "wrap",
              }}
            >
              <Skeleton height={22} width={58} borderRadius={radius.pill} />
              <Skeleton height={22} width={72} borderRadius={radius.pill} />
              <Skeleton height={22} width={64} borderRadius={radius.pill} />
            </View>

            {variant === "admin" ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm,
                  marginTop: spacing.xs,
                }}
              >
                <Skeleton height={30} width={70} borderRadius={radius.md} />
                <Skeleton height={30} width={66} borderRadius={radius.md} />
              </View>
            ) : (
              <Skeleton
                height={14}
                width={96}
                borderRadius={radius.sm}
                style={{ marginTop: spacing.xs }}
              />
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Layout-matched skeleton placeholder for the public timeline and admin experience lists. */
export function ExperienceListSkeleton({
  count = 3,
  variant = "public",
}: {
  count?: number;
  variant?: "public" | "admin";
}) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      {/* Header skeleton */}
      <View style={{ gap: spacing.sm, marginBottom: spacing.xs }}>
        <Skeleton height={26} width="48%" borderRadius={radius.sm} />
        <Skeleton height={14} width="76%" borderRadius={radius.sm} />

        {variant === "admin" ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
            <Skeleton height={44} width="100%" borderRadius={radius.pill} />
            <Skeleton height={44} width="100%" borderRadius={radius.lg} />
          </View>
        ) : null}
      </View>

      {/* Experience item skeletons */}
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={
            variant === "public"
              ? { flexDirection: "row", gap: 12 }
              : undefined
          }
        >
          {variant === "public" ? (
            <View
              style={{
                width: 18,
                alignItems: "center",
                paddingTop: 18,
              }}
            >
              <Skeleton height={12} width={12} borderRadius={6} />
              {i < count - 1 ? (
                <View
                  style={{
                    flex: 1,
                    width: 2,
                    marginTop: 4,
                    backgroundColor: colors.border,
                  }}
                />
              ) : null}
            </View>
          ) : null}

          <View
            style={[
              styles.skeletonCard,
              {
                flex: variant === "public" ? 1 : undefined,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.xxl,
                padding: spacing.lg,
                gap: spacing.sm,
              },
            ]}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Skeleton
                height={variant === "public" ? 12 : 20}
                width={variant === "public" ? 28 : "62%"}
                borderRadius={radius.sm}
              />
              {i === 0 ? (
                <Skeleton height={22} width={64} borderRadius={radius.pill} />
              ) : null}
            </View>

            {variant === "public" ? (
              <Skeleton
                height={20}
                width={i % 2 === 0 ? "70%" : "60%"}
                borderRadius={radius.sm}
              />
            ) : null}

            <Skeleton
              height={14}
              width={i % 2 === 0 ? "52%" : "44%"}
              borderRadius={radius.sm}
            />
            <Skeleton height={12} width="38%" borderRadius={radius.sm} />

            <View style={{ gap: 6, marginTop: spacing.xs }}>
              <Skeleton height={13} width="100%" borderRadius={radius.sm} />
              <Skeleton height={13} width="86%" borderRadius={radius.sm} />
            </View>

            {variant === "admin" ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm,
                  marginTop: spacing.xs,
                }}
              >
                <Skeleton height={30} width={66} borderRadius={radius.sm} />
              </View>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Empty                                                               */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon = "sparkles-outline",
  title = "Nothing here yet",
  message,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xxxl, gap: spacing.md }]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.surface, borderRadius: radius.pill },
        ]}
      >
        <Ionicons name={icon} size={30} color={colors.accent} />
      </View>
      <Text
        style={[typography.h4, { color: colors.text, textAlign: "center" }]}
      >
        {title}
      </Text>
      {message ? (
        <Text
          style={[
            typography.bodySm,
            { color: colors.muted, textAlign: "center", lineHeight: 20 },
          ]}
        >
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          size="sm"
          style={{ marginTop: spacing.sm }}
        />
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Error / offline                                                     */
/* ------------------------------------------------------------------ */

export function ErrorState({
  message,
  onRetry,
  isNetworkError = false,
}: {
  message: string;
  onRetry?: () => void;
  isNetworkError?: boolean;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <View style={[styles.center, { padding: spacing.xxxl, gap: spacing.md }]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: isNetworkError
              ? colors.warningSoft
              : colors.dangerSoft,
            borderRadius: radius.pill,
          },
        ]}
      >
        <Ionicons
          name={
            isNetworkError ? "cloud-offline-outline" : "alert-circle-outline"
          }
          size={30}
          color={isNetworkError ? colors.warning : colors.danger}
        />
      </View>
      <Text
        style={[typography.h4, { color: colors.text, textAlign: "center" }]}
      >
        {isNetworkError ? "You are offline" : "Something went wrong"}
      </Text>
      <Text
        style={[
          typography.bodySm,
          { color: colors.muted, textAlign: "center", lineHeight: 20 },
        ]}
      >
        {message}
      </Text>
      {onRetry ? (
        <Button
          label="Try again"
          icon="refresh"
          onPress={onRetry}
          size="sm"
          variant="outline"
          style={{ marginTop: spacing.sm }}
        />
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Inline banner                                                       */
/* ------------------------------------------------------------------ */

/** Non-blocking notice, e.g. the web's "view-only mode" banner. */
export function Banner({
  message,
  tone = "info",
  icon,
}: {
  message: string;
  tone?: "info" | "warning" | "danger" | "success";
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  const map = {
    info: {
      bg: colors.infoSoft,
      fg: colors.accent,
      icon: "information-circle" as const,
    },
    warning: {
      bg: colors.warningSoft,
      fg: colors.warning,
      icon: "warning" as const,
    },
    danger: {
      bg: colors.dangerSoft,
      fg: colors.danger,
      icon: "alert-circle" as const,
    },
    success: {
      bg: colors.successSoft,
      fg: colors.success,
      icon: "checkmark-circle" as const,
    },
  }[tone];

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: map.bg,
          borderRadius: radius.lg,
          padding: spacing.md,
        },
      ]}
    >
      <Ionicons
        name={icon ?? map.icon}
        size={17}
        color={map.fg}
        style={{ marginTop: 1 }}
      />
      <Text
        style={[typography.bodySm, { color: map.fg, flex: 1, lineHeight: 19 }]}
      >
        {message}
      </Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Section header                                                      */
/* ------------------------------------------------------------------ */

export function SectionTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={[styles.sectionRow, { marginBottom: spacing.md }]}>
      <View style={{ flex: 1 }}>
        <Text style={[typography.h3, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text
            style={[typography.bodySm, { color: colors.muted, marginTop: 2 }]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  iconCircle: {
    width: 62,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  skeletonCard: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
});
