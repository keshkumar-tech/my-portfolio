import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { projectsApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useDebouncedValue } from "../../../src/hooks/useCommon";
import { useTheme } from "../../../src/theme";
import {
  Badge,
  BottomSheet,
  Card,
  EmptyState,
  ErrorState,
  FilterSheet,
  ProjectListSkeleton,
  SearchBar,
  SectionTitle,
  statusLabel,
  statusTone,
} from "../../../src/components/ui";
import type { FilterField } from "../../../src/components/ui/FilterSheet";
import type { Project, ProjectStatus, ProjectType } from "../../../src/types";

const PROJECTS_DEFAULTS = {
  heading: "Projects",
  subheading: "Selected work — tap a project to see the details.",
};

type StatusFilter = "all" | ProjectStatus;
type TypeFilter = "all" | ProjectType;

const typeLabel = (t: ProjectType) => (t === "app" ? "App" : "Web");

/**
 * Projects page — mobile equivalent of `/projects`.
 *
 * Adds client-side search + status filters (equivalent to the desktop filter
 * row) and a detail bottom sheet, so every piece of information and every
 * link (live URL / repo URL) from the website remains reachable.
 */
export default function ProjectsScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const content = useSiteContent("projects", PROJECTS_DEFAULTS);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<Project | null>(null);

  const debouncedQuery = useDebouncedValue(query);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => projectsApi.list(),
    [],
  );

  const projects = useMemo(() => data ?? [], [data]);

  const visible = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const pType = p.project_type ?? "web";
      const matchType = typeFilter === "all" || pType === typeFilter;
      if (!matchType) return false;
      const matchStatus = status === "all" || p.status === status;
      if (!matchStatus) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.tech_stack || "").toLowerCase().includes(q)
      );
    });
  }, [projects, status, typeFilter, debouncedQuery]);

  const activeFilterCount = (status === "all" ? 0 : 1) + (typeFilter === "all" ? 0 : 1);

  const filterFields: FilterField[] = useMemo(
    () => [
      {
        key: "project_type",
        label: "Project type",
        type: "options",
        options: [
          { label: "Web Projects", value: "web" },
          { label: "App Projects", value: "app" },
        ],
      },
      {
        key: "status",
        label: "Status",
        type: "options",
        options: [
          { label: "Active", value: "active" },
          { label: "In Progress", value: "in_progress" },
          { label: "Completed", value: "completed" },
        ],
      },
    ],
    [],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Project; index: number }) => (
      <Pressable
        onPress={() => setSelected(item)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.title}`}
        style={isTablet ? { flex: 1 } : undefined}
      >
        <Card variant="vivid" accentIndex={index} padded={false}>
          {mediaUrl(item.thumbnail) ? (
            <Image
              source={{ uri: mediaUrl(item.thumbnail)! }}
              style={[styles.thumb, { backgroundColor: colors.surface }]}
              resizeMode="cover"
            />
          ) : null}

          <View style={{ padding: spacing.lg, gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <Badge
                label={statusLabel(item.status)}
                tone={statusTone(item.status)}
              />
              <Badge
                label={typeLabel(item.project_type ?? "web")}
                tone={(item.project_type ?? "web") === "app" ? "success" : "brand"}
              />
              {item.zip_file ? <Badge label="ZIP" tone="brand" /> : null}
            </View>

            <Text style={[typography.h4, { color: colors.text }]}>
              {item.title}
            </Text>
            <Text
              style={[
                typography.bodySm,
                { color: colors.muted, lineHeight: 21 },
              ]}
              numberOfLines={3}
            >
              {item.description}
            </Text>

            {item.tech_stack ? (
              <View style={styles.techWrap}>
                {item.tech_stack
                  .split(",")
                  .filter(Boolean)
                  .slice(0, 5)
                  .map((t) => (
                    <Badge key={t} label={t.trim()} />
                  ))}
              </View>
            ) : null}

            <View style={[styles.actions, { marginTop: spacing.xs }]}>
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                View details →
              </Text>
            </View>
          </View>
        </Card>
      </Pressable>
    ),
    [colors.surface, colors.text, colors.muted, colors.accent, spacing, isTablet, typography.h4, typography.bodySm],
  );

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
        <ProjectListSkeleton variant="public" count={3} />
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
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        key={isTablet ? "proj-grid-2" : "proj-grid-1"}
        numColumns={isTablet ? 2 : 1}
        columnWrapperStyle={isTablet ? { gap: spacing.md } : undefined}
        data={visible}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.md,
          width: "100%",
          maxWidth: isTablet ? 960 : undefined,
          alignSelf: "center",
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            <SectionTitle
              title={content.heading}
              subtitle={content.subheading}
            />

            <View
              style={{
                flexDirection: "row",
                gap: spacing.sm,
                alignItems: "center",
              }}
            >
              <View style={{ flex: 1 }}>
                <SearchBar
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search projects or tech…"
                />
              </View>
              <Pressable
                onPress={() => setShowFilters(true)}
                accessibilityRole="button"
                accessibilityLabel="Open filters"
                style={({ pressed }) => [
                  styles.filterBtn,
                  {
                    borderColor: activeFilterCount
                      ? colors.accent
                      : colors.border,
                    borderRadius: radius.lg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="options-outline"
                  size={20}
                  color={activeFilterCount ? colors.accent : colors.muted}
                />
                {activeFilterCount ? (
                  <View
                    style={[
                      styles.dotBadge,
                      { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text style={[typography.monoXs, { color: colors.white }]}>
                      {activeFilterCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            <Text style={[typography.caption, { color: colors.muted }]}>
              {visible.length} of {projects.length} projects
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="folder-open-outline"
            title={
              projects.length === 0 ? "No projects yet" : "No matching projects"
            }
            message={
              projects.length === 0
                ? "Projects added from the admin panel will appear here."
                : "Try clearing the search text or filters."
            }
            actionLabel={projects.length > 0 ? "Reset filters" : undefined}
            onAction={
              projects.length > 0
                ? () => {
                      setQuery("");
                      setStatus("all");
                      setTypeFilter("all");
                    }
                : undefined
            }
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => refresh({ silent: true })}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />

      <FilterSheet
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        fields={filterFields}
        values={{
          status: status === "all" ? null : status,
          project_type: typeFilter === "all" ? null : typeFilter,
        }}
        onApply={(values) => {
          setStatus((values.status as StatusFilter) ?? "all");
          setTypeFilter((values.project_type as TypeFilter) ?? "all");
        }}
      />

      {/* Project detail — replaces the web's project detail modal/page */}
      <BottomSheet
        visible={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.title ?? ""}
        maxHeightRatio={0.9}
      >
        {selected ? (
          <View style={{ gap: spacing.lg }}>
            <View style={styles.rowBetween}>
              <Badge
                label={statusLabel(selected.status)}
                tone={statusTone(selected.status)}
              />
              <Badge
                label={typeLabel(selected.project_type ?? "web")}
                tone={(selected.project_type ?? "web") === "app" ? "success" : "brand"}
              />
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                Created {selected.created_at?.slice(0, 10)}
              </Text>
            </View>

            {mediaUrl(selected.thumbnail) ? (
              <Image
                source={{ uri: mediaUrl(selected.thumbnail)! }}
                style={[
                  styles.detailThumb,
                  { borderRadius: radius.lg, backgroundColor: colors.surface },
                ]}
                resizeMode="cover"
              />
            ) : null}

            <Text
              style={[typography.body, { color: colors.muted, lineHeight: 23 }]}
            >
              {selected.description}
            </Text>

            {selected.tech_stack ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={[typography.label, { color: colors.muted }]}>
                  Tech stack
                </Text>
                <View style={styles.techWrap}>
                  {selected.tech_stack
                    .split(",")
                    .filter(Boolean)
                    .map((t) => (
                      <Badge key={t} label={t.trim()} tone="brand" />
                    ))}
                </View>
              </View>
            ) : null}

            <View style={{ gap: spacing.sm }}>
              {selected.live_url ? (
                <LinkRow
                  icon="globe-outline"
                  label="Open live site"
                  url={selected.live_url}
                />
              ) : null}
              {selected.repo_url ? (
                <LinkRow
                  icon="logo-github"
                  label="View repository"
                  url={selected.repo_url}
                />
              ) : null}
              {selected.zip_file ? (
                <LinkRow
                  icon="download-outline"
                  label="Download source ZIP"
                  url={mediaUrl(selected.zip_file)!}
                />
              ) : null}
              {!selected.live_url &&
              !selected.repo_url &&
              !selected.zip_file ? (
                <Text style={[typography.caption, { color: colors.muted }]}>
                  No links were provided for this project.
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
      </BottomSheet>
    </View>
  );
}

function LinkRow({
  icon,
  label,
  url,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  url: string;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <Pressable
      onPress={() => Linking.openURL(url).catch(() => {})}
      accessibilityRole="link"
      style={({ pressed }) => [
        styles.linkRow,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.md,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Ionicons name={icon} size={18} color={colors.accent} />
      <Text style={[typography.bodySm, { color: colors.text, flex: 1 }]}>
        {label}
      </Text>
      <Ionicons name="open-outline" size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  thumb: { width: "100%", aspectRatio: 16 / 10 },
  detailThumb: { width: "100%", aspectRatio: 16 / 10 },
  techWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 12 },
  filterBtn: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  dotBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
