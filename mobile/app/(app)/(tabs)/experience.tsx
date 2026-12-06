import React from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { experienceApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useTheme } from "../../../src/theme";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  ExperienceListSkeleton,
  SectionTitle,
} from "../../../src/components/ui";

const EXPERIENCE_DEFAULTS = {
  heading: "Work Experience",
  subheading: "A timeline of the roles and teams I have worked with.",
};

/** Experience page — mobile equivalent of `/experience`. */
export default function ExperienceScreen() {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const content = useSiteContent("experience", EXPERIENCE_DEFAULTS);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => experienceApi.list(),
    [],
  );

  const items = data ?? [];

  if (loading && !loaded) {
    return (
      <ScrollView
        style={[styles.flex, { backgroundColor: colors.background }]}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: spacing.huge,
        }}
        scrollEnabled={false}
      >
        <ExperienceListSkeleton variant="public" count={3} />
      </ScrollView>
    );
  }

  if (error && !data) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, justifyContent: "center" },
        ]}
      >
        <ErrorState
          message={error}
          isNetworkError={isNetworkError}
          onRetry={() => refresh()}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingTop: insets.top + spacing.lg,
        paddingBottom: spacing.huge,
        gap: spacing.lg,
        width: "100%",
        maxWidth: isTablet ? 860 : undefined,
        alignSelf: "center",
      }}
      refreshControl={
        <RefreshControl
          refreshing={loading && loaded}
          onRefresh={() => refresh({ silent: true })}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    >
      <SectionTitle title={content.heading} subtitle={content.subheading} />

      {items.length === 0 ? (
        <EmptyState
          icon="briefcase-outline"
          title="No experience added yet"
          message="Roles added from the admin panel will appear here."
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          {items.map((item, index) => (
            <View key={item.id} style={styles.timelineRow}>
              {/* Timeline rail + dot */}
              <View style={styles.rail}>
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: item.is_current
                        ? colors.success
                        : colors.accent,
                      borderColor: colors.background,
                    },
                  ]}
                />
                {index < items.length - 1 ? (
                  <View
                    style={[styles.line, { backgroundColor: colors.border }]}
                  />
                ) : null}
              </View>

              <Card variant="vivid" accentIndex={index} style={{ flex: 1, gap: spacing.xs }}>
                <View style={styles.rowBetween}>
                  <Text style={[typography.monoXs, { color: colors.accent }]}>
                    {String(index + 1).padStart(2, "0")}
                  </Text>
                  {item.is_current ? (
                    <Badge label="Current" tone="success" />
                  ) : null}
                </View>

                <Text style={[typography.h4, { color: colors.text }]}>
                  {item.role}
                </Text>
                <Text style={[typography.bodySm, { color: colors.accent }]}>
                  {item.company}
                </Text>
                <Text style={[typography.monoXs, { color: colors.muted }]}>
                  {item.start_date} —{" "}
                  {item.is_current ? "Present" : item.end_date || "—"}
                </Text>

                {item.description ? (
                  <Text
                    style={[
                      typography.bodySm,
                      {
                        color: colors.muted,
                        lineHeight: 21,
                        marginTop: spacing.xs,
                      },
                    ]}
                  >
                    {item.description}
                  </Text>
                ) : null}
              </Card>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  timelineRow: { flexDirection: "row", gap: 12 },
  rail: { width: 18, alignItems: "center", paddingTop: 18 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  line: { flex: 1, width: 2, marginTop: 4 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
});
