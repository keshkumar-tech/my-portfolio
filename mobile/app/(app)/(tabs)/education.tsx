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
import { educationApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useTheme } from "../../../src/theme";
import {
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  SectionTitle,
} from "../../../src/components/ui";
import type { Education } from "../../../src/types";

const EDUCATION_DEFAULTS = {
  heading: "Education",
  subheading: "My academic background, from school to graduation.",
};

/** Combine the two year fields into one readable period. */
function periodOf(item: Education): string {
  if (item.start_year && item.end_year)
    return `${item.start_year} — ${item.end_year}`;
  return item.start_year || item.end_year || "";
}

/** Education page — mobile equivalent of `/education`. */
export default function EducationScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const content = useSiteContent("education", EDUCATION_DEFAULTS);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => educationApi.list(),
    [],
  );

  const items = data ?? [];

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <View style={{ height: insets.top + spacing.lg }} />
        <ListSkeleton count={3} height={120} />
      </View>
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
          icon="school-outline"
          title="No education added yet"
          message="Qualifications added from the admin panel will appear here."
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
                      backgroundColor: colors.accent,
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

              <Card
                variant="vivid"
                accentIndex={index}
                style={{ flex: 1, gap: spacing.xs }}
              >
                <View style={styles.rowBetween}>
                  <Text style={[typography.monoXs, { color: colors.accent }]}>
                    {String(index + 1).padStart(2, "0")}
                  </Text>
                  {periodOf(item) ? (
                    <Text style={[typography.monoXs, { color: colors.muted }]}>
                      {periodOf(item)}
                    </Text>
                  ) : null}
                </View>

                <Text style={[typography.h4, { color: colors.text }]}>
                  {item.degree}
                </Text>
                <Text style={[typography.bodySm, { color: colors.accent }]}>
                  {item.institute}
                </Text>

                {item.board || item.location ? (
                  <Text style={[typography.monoXs, { color: colors.muted }]}>
                    {[item.board, item.location].filter(Boolean).join(" · ")}
                  </Text>
                ) : null}

                {item.score ? (
                  <View
                    style={[
                      styles.scorePill,
                      {
                        backgroundColor: colors.surfaceStrong,
                        borderRadius: radius.pill,
                        alignSelf: "flex-start",
                      },
                    ]}
                  >
                    <Text style={[typography.caption, { color: colors.text }]}>
                      {item.score}
                    </Text>
                  </View>
                ) : null}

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
  scorePill: { paddingHorizontal: 10, paddingVertical: 4 },
});
