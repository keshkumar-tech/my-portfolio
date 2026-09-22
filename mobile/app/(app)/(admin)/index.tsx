import React, { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { dashboardApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import {
  AccentIcon,
  Badge,
  BarChart,
  Card,
  CompletionRing,
  DonutChart,
  EmptyState,
  ErrorState,
  HBarChart,
  ListSkeleton,
  ProgressList,
  SectionTitle,
  ThemeToggle,
} from "../../../src/components/ui";
import type { ActivityEntry, DashboardStats } from "../../../src/types";

/**
 * Admin Dashboard — mobile equivalent of `/admin`.
 *
 * Preserves every data point the website's dashboard shows:
 *  - the 4 project status counters
 *  - the content counters (files, notes, note folders, links, skills,
 *    certificates, resumes, experience)
 *  - the account counters (total / admins / viewers)
 *  - the "needs attention" warnings (missing ZIP, missing thumbnail)
 *  - the completion rate
 *  - the recent-activity feed with the per-field change diffs
 *  - the top-projects-by-file-count list
 *  - the tech-stack and skills-by-category distributions
 *
 * Desktop charts become proportional bars, which read better on a phone and
 * keep every number visible without horizontal scrolling.
 */
export default function AdminDashboard() {
  const { colors, spacing, typography, accentAt } = useTheme();
  const router = useRouter();
  const { isViewer, user } = useAuth();
  const [expandedActivity, setExpandedActivity] = useState<number | null>(null);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => dashboardApi.stats(),
    [],
    { fallbackMessage: "We could not load the dashboard statistics." },
  );

  const onRefresh = useCallback(() => refresh({ silent: true }), [refresh]);

  if (loading && !loaded) {
    return (
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
      >
        <ListSkeleton count={5} height={92} />
      </ScrollView>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState
          message={error}
          isNetworkError={isNetworkError}
          onRetry={() => refresh()}
        />
      </View>
    );
  }

  const s = data as DashboardStats;

  /* --- Card definitions: identical labels + destinations as the web --- */

  const primaryCards: {
    label: string;
    value: number;
    icon: keyof typeof Ionicons.glyphMap;
    to: string;
    tone: string;
  }[] = [
    {
      label: "Total Projects",
      value: s.total_projects,
      icon: "folder-open-outline",
      to: "/(app)/(admin)/projects",
      tone: colors.accent,
    },
    {
      label: "Web Projects",
      value: s.total_web_projects ?? 0,
      icon: "globe-outline",
      to: "/(app)/(admin)/projects?type=web",
      tone: colors.info,
    },
    {
      label: "App Projects",
      value: s.total_app_projects ?? 0,
      icon: "phone-portrait-outline",
      to: "/(app)/(admin)/projects?type=app",
      tone: colors.success,
    },
    {
      label: "Code Files",
      value: s.total_files,
      icon: "documents-outline",
      to: "/(app)/(admin)/files",
      tone: colors.info,
    },
    {
      label: "Active",
      value: s.active_projects,
      icon: "checkmark-circle-outline",
      to: "/(app)/(admin)/projects?status=active",
      tone: colors.success,
    },
    {
      label: "In-Progress",
      value: s.in_progress_projects,
      icon: "time-outline",
      to: "/(app)/(admin)/projects?status=in_progress",
      tone: colors.warning,
    },
    {
      label: "Completed",
      value: s.completed_projects,
      icon: "folder-outline",
      to: "/(app)/(admin)/projects?status=completed",
      tone: colors.secondary,
    },
  ];

  const secondaryCards: {
    label: string;
    value: number;
    icon: keyof typeof Ionicons.glyphMap;
    to: string;
  }[] = [
    { label: "Skills", value: s.total_skills, icon: "sparkles-outline", to: "/(app)/(admin)/skills" },
    { label: "Experience", value: s.total_experience, icon: "briefcase-outline", to: "/(app)/(admin)/experience" },
    { label: "Certificates", value: s.total_certificates, icon: "ribbon-outline", to: "/(app)/(admin)/certificates" },
    { label: "Notes", value: s.total_notes, icon: "book-outline", to: "/(app)/(admin)/notes" },
    { label: "Links", value: s.total_links, icon: "link-outline", to: "/(app)/(admin)/links" },
    { label: "Resumes", value: s.total_resumes, icon: "document-text-outline", to: "/(app)/(admin)/resume" },
  ];

  const quickLinks: {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    to: string;
  }[] = [
    { label: "New Project", icon: "add-outline", to: "/(app)/(admin)/projects" },
    { label: "Code Viewer", icon: "code-slash-outline", to: "/(app)/(admin)/code-viewer" },
    { label: "Upload Note", icon: "book-outline", to: "/(app)/(admin)/notes" },
    { label: "Edit Content", icon: "create-outline", to: "/(app)/(admin)/content" },
    { label: "Add Skill", icon: "sparkles-outline", to: "/(app)/(admin)/skills" },
    { label: "Add Link", icon: "link-outline", to: "/(app)/(admin)/links" },
    { label: "Certificates", icon: "ribbon-outline", to: "/(app)/(admin)/certificates" },
    { label: "Profile", icon: "person-outline", to: "/(app)/(admin)/profile" },
  ];

  /* "Needs Attention" rows are tappable, like the web's <Link>. */
  const attention: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    to: string;
  }[] = [];
  if (s.projects_missing_zip > 0)
    attention.push({
      icon: "archive-outline",
      label: `${s.projects_missing_zip} project(s) without a ZIP`,
      to: "/(app)/(admin)/projects",
    });
  if (s.projects_missing_thumb > 0)
    attention.push({
      icon: "image-outline",
      label: `${s.projects_missing_thumb} project(s) without a thumbnail`,
      to: "/(app)/(admin)/projects",
    });

  const statusData = (s.by_status ?? []).map((r) => ({
    label: r.status,
    value: r.count,
  }));

  const techData = (s.tech_stack ?? []).map((t) => ({
    label: t.name,
    value: t.count,
  }));

  const skillCatData = (s.skills_by_category ?? []).map((c) => ({
    label: c.name,
    value: c.count,
  }));

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingBottom: spacing.huge,
        gap: spacing.xl,
      }}
      refreshControl={
        <RefreshControl
          refreshing={loading && loaded}
          onRefresh={onRefresh}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    >
      {/* ---- 1. Header ---- */}
      <SectionTitle
        title="Dashboard Overview"
        subtitle={`Welcome back${user?.username ? `, ${user.username}` : ""} — here's your portfolio at a glance.`}
      />

      <View style={[styles.rowWrap, { gap: spacing.sm, marginTop: -spacing.md }]}>
        <Badge
          label={isViewer ? "Viewer access" : "Super Admin"}
          tone={isViewer ? "warning" : "success"}
        />
        <Pressable
          onPress={() => router.push("/(app)/(admin)/profile" as never)}
          hitSlop={8}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.refreshChip,
            { borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Ionicons name="person-circle-outline" size={15} color={colors.accent} />
          <Text style={[typography.bodySm, { color: colors.text }]}>Profile</Text>
        </Pressable>
        {/* Theme switch sits immediately right of Refresh, matching the web
            admin header (RefreshCw · ThemeToggle). */}
        <Pressable
          onPress={onRefresh}
          disabled={loading}
          hitSlop={8}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.refreshChip,
            { borderColor: colors.border, opacity: loading ? 0.5 : pressed ? 0.6 : 1 },
          ]}
        >
          <Ionicons name="refresh" size={15} color={colors.accent} />
          <Text style={[typography.bodySm, { color: colors.text }]}>Refresh</Text>
        </Pressable>
        <ThemeToggle />
      </View>

      {/* ---- 2. Primary stat cards (tappable) ---- */}
      <View style={styles.grid}>
        {primaryCards.map((c, i) => (
          <StatCard
            key={c.label}
            icon={c.icon}
            value={c.value}
            label={c.label}
            tone={c.tone}
            accentIndex={i}
            onPress={() => router.push(c.to as never)}
          />
        ))}
      </View>

      {/* ---- 3. Secondary stat cards (tappable) ---- */}
      <View style={styles.grid}>
        {secondaryCards.map((c, i) => (
          <StatCard
            key={c.label}
            icon={c.icon}
            value={c.value}
            label={c.label}
            tone={colors.accent}
            accentIndex={i + 1}
            compact
            onPress={() => router.push(c.to as never)}
          />
        ))}
      </View>

      {/* ---- 4. Quick Actions ---- */}
      <Card style={{ gap: spacing.md }}>
        <CardHeading icon="trending-up" title="Quick Actions" />
        <View style={styles.grid}>
          {quickLinks.map((q, i) => (
            <Pressable
              key={q.label}
              onPress={() => router.push(q.to as never)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.quickTile,
                {
                  backgroundColor: pressed
                    ? colors.surfaceStrong
                    : accentAt(i).tint,
                  borderColor: accentAt(i).base,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderRadius: 12,
                  padding: spacing.sm,
                },
              ]}
            >
              <AccentIcon icon={q.icon} accentIndex={i} size={30} />
              <Text
                style={[typography.caption, { color: colors.text, textAlign: "center" }]}
                numberOfLines={2}
              >
                {q.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* ---- 5. Completion rate donut ---- */}
      <Card style={{ gap: spacing.md, alignItems: "center" }}>
        <CardHeading icon="stats-chart" title="Completion Rate" />
        <CompletionRing
          percent={s.completion_rate}
          caption={`${s.completed_projects} of ${s.total_projects} projects done`}
        />
      </Card>

      {/* ---- 6. Projects by Status (pie) ---- */}
      <Card style={{ gap: spacing.md }}>
        <CardHeading icon="folder-open" title="Projects by Status" />
        <DonutChart data={statusData} />
      </Card>

      {/* ---- 7. Status Breakdown (bar) ---- */}
      <Card style={{ gap: spacing.md }}>
        <CardHeading icon="layers" title="Status Breakdown" />
        <BarChart data={statusData} />
      </Card>

      {/* ---- 8a. Top technologies ---- */}
      <Card style={{ gap: spacing.md }}>
        <CardHeading icon="layers" title="Top Technologies" />
        {techData.length ? (
          <ProgressList data={techData} />
        ) : (
          <Text style={[typography.bodySm, { color: colors.muted }]}>
            No tech stack data yet.
          </Text>
        )}
      </Card>

      {/* ---- 8b. Skills by category ---- */}
      <Card style={{ gap: spacing.md }}>
        <CardHeading icon="sparkles" title="Skills by Category" />
        {skillCatData.length ? (
          <HBarChart data={skillCatData} />
        ) : (
          <Text style={[typography.bodySm, { color: colors.muted }]}>
            No skills added yet.
          </Text>
        )}
      </Card>

      {/* ---- 8c. Needs attention + Team access ---- */}
      <Card style={{ gap: spacing.md }}>
        <CardHeading icon="alert-circle" title="Needs Attention" />

        {attention.length === 0 ? (
          <View style={styles.inlineRow}>
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
            <Text style={[typography.bodySm, { color: colors.success }]}>
              Everything looks complete.
            </Text>
          </View>
        ) : (
          attention.map((a) => (
            <Pressable
              key={a.label}
              onPress={() => router.push(a.to as never)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.attentionRow,
                {
                  backgroundColor: colors.warningSoft,
                  borderRadius: 12,
                  padding: spacing.md,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons name={a.icon} size={18} color={colors.warning} />
              <Text style={[typography.bodySm, { color: colors.text, flex: 1 }]}>
                {a.label}
              </Text>
              <Ionicons name="arrow-forward" size={14} color={colors.warning} />
            </Pressable>
          ))
        )}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <CardHeading icon="people" title="Team Access" />
        <View style={styles.teamRow}>
          <TeamStat label="Admins" value={s.total_admins} accentIndex={0} />
          <TeamStat label="Viewers" value={s.total_viewers} accentIndex={1} />
          <TeamStat label="Total" value={s.total_accounts} accentIndex={2} />
        </View>
      </Card>

      {/* ---- 9. Top projects by files ---- */}
      <Card style={{ gap: spacing.md }}>
        <CardHeading icon="folder-open" title="Top Projects by Files" />
        {s.top_projects?.length ? (
          s.top_projects.map((p, i) => (
            <Pressable
              key={p.id}
              // Web: navigate(`/admin/code-viewer?project=${p.id}`)
              onPress={() =>
                router.push(`/(app)/(admin)/code-viewer?project=${p.id}` as never)
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.topProjectRow,
                {
                  backgroundColor: pressed
                    ? colors.surfaceStrong
                    : colors.surface,
                  borderRadius: 12,
                  padding: spacing.md,
                },
              ]}
            >
              <AccentIcon icon="folder-open" accentIndex={i} size={36} />

              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={[typography.bodyStrong, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {p.title}
                </Text>
                <Text style={[typography.monoXs, { color: colors.muted }]}>
                  {p.status} · {p.has_zip ? "ZIP ✓" : "no ZIP"}
                </Text>
              </View>

              <Text style={[typography.monoSm, { color: colors.accent }]}>
                {p.files} files
              </Text>
              <Ionicons name="chevron-forward" size={15} color={colors.muted} />
            </Pressable>
          ))
        ) : (
          <EmptyState icon="folder-open-outline" title="No projects yet" />
        )}
      </Card>

      {/* ---- 10. Recent activity ---- */}
      <View style={{ gap: spacing.sm }}>
        <CardHeading icon="pulse" title="Recent Activity" />
        {s.recent_activity?.length ? (
          <View style={{ gap: spacing.sm }}>
            {s.recent_activity.map((entry, index) => (
              <ActivityCard
                key={`${entry.timestamp}-${index}`}
                entry={entry}
                expanded={expandedActivity === index}
                onToggle={() =>
                  setExpandedActivity(expandedActivity === index ? null : index)
                }
              />
            ))}
          </View>
        ) : (
          <EmptyState
            icon="time-outline"
            title="No activity recorded yet"
            message="Create, edit or delete something and it will show up here."
          />
        )}
      </View>
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ */

/** Shared section heading — the web's `h3` with its leading icon. */
function CardHeading({
  icon,
  title,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
}) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.inlineRow}>
      <Ionicons name={icon} size={17} color={colors.accent} />
      <Text style={[typography.h4, { color: colors.text }]}>{title}</Text>
    </View>
  );
}

/**
 * Stat card. Pressable so tapping it navigates exactly like the web's
 * `<Link to={c.to}>` — the dashboard cards used to be inert Views.
 */
function StatCard({
  icon,
  value,
  label,
  tone,
  onPress,
  compact,
  accentIndex = 0,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: number;
  label: string;
  tone: string;
  onPress: () => void;
  compact?: boolean;
  accentIndex?: number;
}) {
  const { colors, spacing, typography, radius, accentAt } = useTheme();
  const accent = accentAt(accentIndex);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Open.`}
      style={({ pressed }) => [
        styles.metric,
        {
          backgroundColor: pressed ? colors.surfaceStrong : colors.surface,
          // Each metric carries its own accent edge + soft tint.
          borderColor: pressed ? accent.base : accent.base + "66",
          borderRadius: radius.xl,
          borderWidth: StyleSheet.hairlineWidth,
          padding: compact ? spacing.sm : spacing.md,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      <AccentIcon icon={icon} accentIndex={accentIndex} size={compact ? 28 : 34} />
      <Text
        style={[
          compact ? typography.h4 : typography.h3,
          { color: accent.base, fontSize: compact ? 18 : 22 },
        ]}
      >
        {value}
      </Text>
      <Text
        style={[typography.caption, { color: colors.muted, textAlign: "center" }]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function TeamStat({
  label,
  value,
  accentIndex = 0,
}: {
  label: string;
  value: number;
  accentIndex?: number;
}) {
  const { colors, spacing, typography, radius, accentAt } = useTheme();
  const accent = accentAt(accentIndex);
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        gap: 2,
        backgroundColor: accent.tint,
        borderColor: accent.base + "55",
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: radius.md,
        paddingVertical: spacing.sm,
      }}
    >
      <Text style={[typography.h4, { color: accent.base }]}>{value}</Text>
      <Text style={[typography.caption, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

function ActivityCard({
  entry,
  expanded,
  onToggle,
}: {
  entry: ActivityEntry;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();

  const tone =
    entry.action === "added"
      ? "success"
      : entry.action === "deleted"
        ? "danger"
        : "warning";

  const actionColor =
    entry.action === "added"
      ? colors.success
      : entry.action === "deleted"
        ? colors.danger
        : colors.warning;

  const icon =
    entry.action === "added"
      ? "add-circle-outline"
      : entry.action === "deleted"
        ? "trash-outline"
        : "create-outline";

  /** Same icon map as `ACTIVITY_STYLES` in the web Dashboard.jsx. */
  const typeIcon: keyof typeof Ionicons.glyphMap =
    entry.type === "file"
      ? "code-slash"
      : entry.type === "folder" || entry.type === "note_folder"
        ? "folder"
        : entry.type === "note"
          ? "book"
          : entry.type === "resume"
            ? "document-text"
            : entry.type === "certificate"
              ? "ribbon"
              : entry.type === "link"
                ? "link"
                : entry.type === "experience"
                  ? "briefcase"
                  : entry.type === "skill"
                    ? "sparkles"
                    : entry.type === "content"
                      ? "create"
                      : entry.type === "profile"
                        ? "person-circle"
                        : entry.type === "document"
                          ? "lock-closed"
                          : "folder-open";

  return (
    <Card style={{ gap: spacing.sm }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        style={styles.activityHeader}
      >
        <View
          style={[
            styles.activityIcon,
            { backgroundColor: actionColor + "22", borderRadius: radius.md },
          ]}
        >
          <Ionicons name={typeIcon} size={16} color={actionColor} />
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <Text
            style={[typography.bodyStrong, { color: colors.text }]}
            numberOfLines={1}
          >
            {entry.label || entry.type}
          </Text>
          <Text
            style={[typography.caption, { color: colors.muted }]}
            numberOfLines={2}
          >
            {entry.detail}
          </Text>
        </View>

        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <View style={styles.inlineRow}>
            <Ionicons name={icon} size={12} color={actionColor} />
            <Badge label={entry.action} tone={tone as never} />
          </View>
          <Text style={[typography.monoXs, { color: colors.muted }]}>
            {entry.relative}
          </Text>
        </View>

        <Ionicons
          name={expanded ? "chevron-down" : "chevron-forward"}
          size={14}
          color={colors.muted}
        />
      </Pressable>

      <View style={styles.rowBetween}>
        <Text
          style={[typography.monoXs, { color: colors.muted }]}
          numberOfLines={1}
        >
          by {entry.actor} · {entry.type}
        </Text>
        {entry.changes?.length ? (
          <Text
            style={[typography.monoXs, { color: colors.accent }]}
            onPress={onToggle}
          >
            {expanded
              ? "Hide changes"
              : `View ${entry.changes.length} change(s)`}
          </Text>
        ) : null}
      </View>

      {expanded ? (
        entry.changes?.length ? (
          entry.changes.map((c, i) => (
            <View
              key={`${c.field}-${i}`}
              style={[
                styles.changeRow,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.md,
                  padding: spacing.sm,
                },
              ]}
            >
              <Text
                style={[typography.monoXs, { color: colors.muted, width: 86 }]}
                numberOfLines={1}
              >
                {c.field}
              </Text>
              {c.old && c.old !== "—" ? (
                <Text
                  style={[
                    typography.monoXs,
                    {
                      color: colors.danger,
                      flex: 1,
                      textDecorationLine: "line-through",
                    },
                  ]}
                  numberOfLines={2}
                >
                  {c.old}
                </Text>
              ) : null}
              {c.old && c.old !== "—" && c.new && c.new !== "—" ? (
                <Ionicons name="arrow-forward" size={12} color={colors.muted} />
              ) : null}
              {c.new && c.new !== "—" ? (
                <Text
                  style={[typography.monoXs, { color: colors.success, flex: 1 }]}
                  numberOfLines={2}
                >
                  {c.new}
                </Text>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={[typography.monoXs, { color: colors.muted }]}>
            {entry.action === "deleted"
              ? "This item was removed."
              : "No field-level details recorded."}
          </Text>
        )
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: {
    width: "31%",
    flexGrow: 1,
    alignItems: "center",
    gap: 4,
  },
  quickTile: {
    width: "23%",
    flexGrow: 1,
    alignItems: "center",
    gap: 6,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  inlineRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  refreshChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  attentionRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  teamRow: { flexDirection: "row", gap: 10 },
  topProjectRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  topProjectIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  activityHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  activityIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  changeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
