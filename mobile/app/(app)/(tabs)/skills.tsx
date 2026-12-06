import React, { useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { skillsApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useTheme } from "../../../src/theme";
import {
  AccentBar,
  AccentIcon,
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  PillTabs,
  SectionTitle,
} from "../../../src/components/ui";
import type { Skill, SkillCategory } from "../../../src/types";

const SKILLS_DEFAULTS = {
  heading: "Technical Skills",
  subheading:
    "Languages, frameworks, automation, testing and deployment tools I work with.",
};

/** The exact category labels from the Django `Skill.CATEGORY_CHOICES`. */
const CATEGORY_LABELS: Record<SkillCategory, string> = {
  language: "Programming Language",
  frontend: "Frontend",
  backend: "Backend",
  database: "Database",
  tool: "Tool / Platform",
  other: "Other",
};

type TabValue = "all" | SkillCategory;

/** Skills page — mobile equivalent of `/skills`. */
export default function SkillsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const content = useSiteContent("skills", SKILLS_DEFAULTS);
  const [tab, setTab] = useState<TabValue>("all");

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => skillsApi.list(),
    [],
  );

  const skills = data ?? [];

  const tabs = useMemo(() => {
    const present = Array.from(new Set(skills.map((s) => s.category)));
    return [
      { label: "All", value: "all" as TabValue, count: skills.length },
      ...present.map((c) => ({
        label: CATEGORY_LABELS[c] ?? c,
        value: c as TabValue,
        count: skills.filter((s) => s.category === c).length,
      })),
    ];
  }, [skills]);

  const visible =
    tab === "all" ? skills : skills.filter((s) => s.category === tab);

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <View style={{ height: insets.top + spacing.lg }} />
        <ListSkeleton count={4} height={72} />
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
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.lg,
          width: "100%",
          maxWidth: isTablet ? 960 : undefined,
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
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionTitle title={content.heading} subtitle={content.subheading} />
        </View>

        <PillTabs tabs={tabs} value={tab} onChange={setTab} />

        <View
          style={[
            { paddingHorizontal: spacing.lg, gap: spacing.md },
            isTablet && { flexDirection: "row", flexWrap: "wrap" },
          ]}
        >
          {visible.length === 0 ? (
            <EmptyState
              icon="sparkles-outline"
              title="No skills here yet"
              message="Skills added from the admin panel will appear in this list."
            />
          ) : (
            visible.map((s, i) => (
              <View key={s.id} style={isTablet ? { width: "48.8%" } : undefined}>
                <SkillCard skill={s} accentIndex={i} />
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function SkillCard({ skill, accentIndex }: { skill: Skill; accentIndex: number }) {
  const { colors, spacing, typography } = useTheme();
  const pct = Math.max(0, Math.min(100, skill.proficiency));

  return (
    <Card variant="vivid" accentIndex={accentIndex} style={{ gap: spacing.sm }}>
      <View style={styles.rowBetween}>
        <AccentIcon
          letter={skill.name.slice(0, 1)}
          accentIndex={accentIndex}
          size={34}
        />
        <Text
          style={[
            typography.bodyStrong,
            { color: colors.text, flex: 1, marginLeft: spacing.sm },
          ]}
        >
          {skill.name}
        </Text>
        <Text style={[typography.monoSm, { color: colors.text }]}>{pct}%</Text>
      </View>

      {/* Colourful animated proficiency bar */}
      <AccentBar value={pct} accentIndex={accentIndex} />

      <Text
        style={[
          typography.monoXs,
          { color: colors.muted, textTransform: "uppercase" },
        ]}
      >
        {CATEGORY_LABELS[skill.category] ?? skill.category}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rowBetween: { flexDirection: "row", alignItems: "center", gap: 8 },
});
