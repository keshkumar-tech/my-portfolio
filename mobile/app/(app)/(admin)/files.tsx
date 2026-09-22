import React, { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { projectFilesApi, projectsApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useDebouncedValue } from "../../../src/hooks/useCommon";
import { useTheme } from "../../../src/theme";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Pagination,
  PillTabs,
  SearchBar,
  SectionTitle,
  Select,
  usePagination,
} from "../../../src/components/ui";
import type { Project, ProjectFile } from "../../../src/types";

/** Identical to `PAGE_SIZE` in frontend/src/pages/admin/AllFiles.jsx. */
const PAGE_SIZE = 6;

/**
 * All Files admin — the mobile twin of `/admin/files` (AllFiles.jsx).
 *
 * The website has TWO views and this mirrors both:
 *
 *  1. a grid of every project with its file count, and
 *  2. tapping a project lists that project's files (6 per page, paginated),
 *     and tapping a file opens it in the Code Viewer at
 *     `/admin/code-viewer?project=<id>&file=<id>`.
 *
 * The old mobile screen flattened everything into one list with a project
 * dropdown, so "tap a file and it opens in the Code Viewer" — the web's primary
 * affordance — did not exist. That is fixed here.
 */
export default function AdminAllFiles() {
  const { colors, spacing, typography, radius } = useTheme();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState<number | null>(null);
  const [kind, setKind] = useState<"all" | "text" | "binary">("all");
  /** null = the project grid; otherwise the drill-down for that project. */
  const [active, setActive] = useState<Project | null>(null);
  const debounced = useDebouncedValue(query);

  const filesState = useAsync(useAsyncFiles, [], {
    fallbackMessage: "We could not load the files list.",
  });

  const projectsState = useAsync(useAsyncProjects, [], { fallbackMessage: "" });

  const files = filesState.data ?? [];
  const projects = projectsState.data ?? [];

  const projectName = useMemo(() => {
    const map = new Map<number, string>();
    projects.forEach((p) => map.set(p.id, p.title));
    return map;
  }, [projects]);

  /** `countFor(pid)` in AllFiles.jsx. */
  const countFor = useMemo(() => {
    const map = new Map<number, number>();
    files.forEach((f) => map.set(f.project, (map.get(f.project) ?? 0) + 1));
    return map;
  }, [files]);

  const visible = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return files.filter((f) => {
      if (projectFilter !== null && f.project !== projectFilter) return false;
      if (kind === "text" && f.is_binary) return false;
      if (kind === "binary" && !f.is_binary) return false;
      if (!q) return true;
      return (
        f.filename.toLowerCase().includes(q) ||
        f.language.toLowerCase().includes(q) ||
        (projectName.get(f.project) ?? "").toLowerCase().includes(q)
      );
    });
  }, [files, projectFilter, kind, debounced, projectName]);

  const counts = useMemo(
    () => ({
      all: files.length,
      text: files.filter((f) => !f.is_binary).length,
      binary: files.filter((f) => f.is_binary).length,
    }),
    [files],
  );

  /** Web paginates this list at PAGE_SIZE (6) per page. */
  const { page, setPage, totalPages, pageItems } = usePagination(
    visible,
    PAGE_SIZE,
    `${debounced}|${projectFilter}|${kind}`,
  );

  if (filesState.loading && !filesState.loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <ListSkeleton count={5} height={80} />
      </View>
    );
  }

  if (filesState.error && !filesState.data) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState
          message={filesState.error}
          isNetworkError={filesState.isNetworkError}
          onRetry={() => filesState.refresh()}
        />
      </View>
    );
  }

  /* ---- Drill-down: one project's files, 6 per page ---------------- */
  if (active) {
    return (
      <ProjectFilesView
        project={active}
        files={files.filter((f) => f.project === active.id)}
        onBack={() => setActive(null)}
        onOpen={(fileId) =>
          // Web: navigate(`/admin/code-viewer?project=${active.id}&file=${fileId}`)
          router.push(
            `/(app)/(admin)/code-viewer?project=${active.id}&file=${fileId}` as never,
          )
        }
        refreshing={filesState.loading && filesState.loaded}
        onRefresh={() => filesState.refresh({ silent: true })}
      />
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={pageItems}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingBottom: spacing.huge,
      }}
      ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
          <SectionTitle
            title="All Files"
            subtitle={`${visible.length} of ${files.length} code files`}
          />

          {/* Web: the project grid is the entry point. Tapping a project
              drills into its files — same two-step flow as AllFiles.jsx. */}
          <Text style={[typography.label, { color: colors.muted }]}>
            Browse by project
          </Text>
          <View style={styles.projectGrid}>
            {projects.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => setActive(p)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${p.title}, ${countFor.get(p.id) ?? 0} files`}
                style={({ pressed }) => [
                  styles.projectTile,
                  {
                    backgroundColor: pressed ? colors.surfaceStrong : colors.surface,
                    borderColor: colors.border,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderRadius: radius.lg,
                    padding: spacing.md,
                  },
                ]}
              >
                <Ionicons name="folder" size={22} color={colors.accent} />
                <Text
                  style={[typography.bodyStrong, { color: colors.text }]}
                  numberOfLines={2}
                >
                  {p.title}
                </Text>
                <Text style={[typography.monoXs, { color: colors.muted }]}>
                  {countFor.get(p.id) ?? 0} files
                </Text>
              </Pressable>
            ))}
            {projects.length === 0 ? (
              <Text style={[typography.bodySm, { color: colors.muted }]}>
                No projects yet.
              </Text>
            ) : null}
          </View>

          <Text style={[typography.label, { color: colors.muted }]}>
            All files
          </Text>

          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search filename, language or project…"
          />

          <Select<number | null>
            label="Project"
            options={projects.map((p) => ({ label: p.title, value: p.id }))}
            value={projectFilter}
            onChange={setProjectFilter}
            placeholder="All projects"
            allowClear
          />

          <PillTabs
            tabs={[
              { label: "All", value: "all" as const, count: counts.all },
              { label: "Text", value: "text" as const, count: counts.text },
              {
                label: "Binary",
                value: "binary" as const,
                count: counts.binary,
              },
            ]}
            value={kind}
            onChange={setKind}
          />
        </View>
      }
      ListFooterComponent={
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      }
      renderItem={({ item }) => (
        <Card variant="vivid" accentIndex={0} style={{ gap: spacing.sm }}>
          <View style={styles.rowBetween}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                flex: 1,
              }}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: item.is_binary
                      ? colors.warningSoft
                      : colors.infoSoft,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Ionicons
                  name={item.is_binary ? "image-outline" : "code-slash-outline"}
                  size={16}
                  color={item.is_binary ? colors.warning : colors.accent}
                />
              </View>
              <Text
                style={[typography.bodyStrong, { color: colors.text, flex: 1 }]}
                numberOfLines={1}
              >
                {item.filename}
              </Text>
            </View>
            <Badge
              label={item.language}
              tone={item.is_binary ? "warning" : "brand"}
            />
          </View>

          <View style={styles.metaRow}>
            <Ionicons
              name="folder-open-outline"
              size={13}
              color={colors.muted}
            />
            <Text
              style={[typography.caption, { color: colors.muted, flex: 1 }]}
              numberOfLines={1}
            >
              {projectName.get(item.project) ?? `Project #${item.project}`}
            </Text>
          </View>

          {!item.is_binary && item.content ? (
            <Text
              style={[typography.monoXs, { color: colors.muted }]}
              numberOfLines={2}
            >
              {item.content
                .slice(0, 120)
                .split(String.fromCharCode(10))
                .join(" ")}
            </Text>
          ) : (
            <Text style={[typography.caption, { color: colors.muted }]}>
              Binary file — open it in the Code Viewer to download.
            </Text>
          )}
        </Card>
      )}
      ListEmptyComponent={
        <EmptyState
          icon="documents-outline"
          title={
            files.length === 0 ? "No files extracted yet" : "No matching files"
          }
          message={
            files.length === 0
              ? "Upload a source ZIP to a project, then use “Extract ZIP” to populate the Code Viewer."
              : "Try another filter or clear the search."
          }
        />
      }
      refreshControl={
        <RefreshControl
          refreshing={filesState.loading && filesState.loaded}
          onRefresh={() => filesState.refresh({ silent: true })}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* Drill-down — "<Project> — Files", the second view in AllFiles.jsx   */
/* ------------------------------------------------------------------ */

function ProjectFilesView({
  project,
  files,
  onBack,
  onOpen,
  refreshing,
  onRefresh,
}: {
  project: Project;
  files: ProjectFile[];
  onBack: () => void;
  onOpen: (fileId: number) => void;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  const { page, setPage, totalPages, pageItems } = usePagination(
    files,
    PAGE_SIZE,
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={pageItems}
      keyExtractor={(f) => String(f.id)}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}
      ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
          {/* Web: "← Back to All Files" */}
          <Pressable
            onPress={onBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back to all files"
            style={({ pressed }) => [
              styles.backLink,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Ionicons name="arrow-back" size={15} color={colors.accent} />
            <Text style={[typography.monoSm, { color: colors.accent }]}>
              {" "}Back to All Files
            </Text>
          </Pressable>

          {/* Web: `<h1>{active.title} — Files</h1>` */}
          <SectionTitle
            title={`${project.title} — Files`}
            subtitle={`${files.length} file(s) · tap one to open it in the Code Viewer`}
          />
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onOpen(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.filename} in the Code Viewer`}
          style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}
        >
          <Card variant="vivid" accentIndex={1} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: item.is_binary ? colors.warningSoft : colors.infoSoft,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Ionicons
                name={item.is_binary ? "image-outline" : "code-slash"}
                size={18}
                color={item.is_binary ? colors.warning : colors.accent}
              />
            </View>

            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={[typography.bodyStrong, { color: colors.text }]}
                numberOfLines={1}
              >
                {item.filename}
              </Text>
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {item.is_binary
                  ? "Binary — opens in the Code Viewer"
                  : `${item.language} · ${item.content.split(String.fromCharCode(10)).length} lines`}
              </Text>
            </View>

            <Badge
              label={item.language}
              tone={item.is_binary ? "warning" : "brand"}
            />
            <Ionicons name="chevron-forward" size={15} color={colors.muted} />
          </Card>
        </Pressable>
      )}
      ListEmptyComponent={
        <EmptyState
          icon="documents-outline"
          title="No files in this project yet"
          message="Upload a source ZIP on the Projects screen, then use “Extract ZIP” to populate the Code Viewer."
        />
      }
      ListFooterComponent={
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    />
  );
}

/* Kept outside the component so the fetcher identity stays stable. */
const useAsyncFiles = () => projectFilesApi.list();
const useAsyncProjects = () => projectsApi.list().catch(() => [] as Project[]);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  backLink: { flexDirection: "row", alignItems: "center", gap: 4 },
  projectGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  projectTile: {
    width: "47%",
    flexGrow: 1,
    gap: 4,
  },
  iconWrap: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
