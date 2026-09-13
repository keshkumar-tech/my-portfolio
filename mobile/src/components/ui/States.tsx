import React from "react";
import {
  ActivityIndicator,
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

/** Skeleton block for list/card placeholders (keeps the UI from flashing). */
export function Skeleton({
  height = 80,
  style,
}: {
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        {
          height,
          backgroundColor: colors.surface,
          borderRadius: radius.xl,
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
});
