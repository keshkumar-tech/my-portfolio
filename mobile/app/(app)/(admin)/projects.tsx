import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { projectsApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useDebouncedValue } from "../../../src/hooks/useCommon";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import {
  ActionMenu,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilePickerField,
  Input,
  Pagination,
  PillTabs,
  ProjectListSkeleton,
  SearchBar,
  SectionTitle,
  TextArea,
  buildFormData,
  statusLabel,
  statusTone,
  usePagination,
} from "../../../src/components/ui";
import type { PickedFile } from "../../../src/components/ui";
import type { Project, ProjectStatus, ProjectType } from "../../../src/types";

type Tab = "all" | ProjectStatus;

/** Web / App split — an independent row of tabs above the status tabs. */
type TypeTab = "all" | ProjectType;

const typeLabel = (t: ProjectType) => (t === "app" ? "App" : "Web");

/** Matches the web's project grid density (md:grid-cols-3). */
const PAGE_SIZE = 6;

interface FormState {
  title: string;
  description: string;
  project_type: ProjectType;
  status: ProjectStatus;
  tech_stack: string;
  live_url: string;
  repo_url: string;
  order: string;
}

const EMPTY_FORM: FormState = {
  title: "",
  description: "",
  project_type: "web",
  status: "active",
  tech_stack: "",
  live_url: "",
  repo_url: "",
  order: "0",
};

/**
 * Projects admin — mobile equivalent of the four web routes:
 *   /admin/projects · /admin/projects/active ·
 *   /admin/projects/in-progress · /admin/projects/completed
 *
 * All four are one screen with status tabs, so the same information and
 * actions stay available without nesting four near-identical screens.
 * Full CRUD: create, edit, delete, thumbnail + ZIP upload, extract-ZIP.
 */
export default function AdminProjects() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();

  // Deep-link support so the Dashboard's "Active / In-Progress / Completed"
  // counters land on the matching tab, exactly like the web's four routes
  // (/admin/projects/active, /admin/projects/in-progress, ...).
  const params = useLocalSearchParams<{ status?: string; type?: string }>();
  const paramTab: Tab =
    params.status === "active" ||
    params.status === "in_progress" ||
    params.status === "completed"
      ? (params.status as ProjectStatus)
      : "all";
  const paramTypeTab: TypeTab =
    params.type === "web" || params.type === "app"
      ? (params.type as ProjectType)
      : "all";

  // Re-sync whenever a new ?status= / ?type= arrives (e.g. tapping a card).
  React.useEffect(() => {
    setTab(paramTab);
  }, [paramTab]);

  React.useEffect(() => {
    setTypeTab(paramTypeTab);
  }, [paramTypeTab]);

  const [tab, setTab] = useState<Tab>(paramTab);
  const [typeTab, setTypeTab] = useState<TypeTab>(paramTypeTab);
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [thumbnail, setThumbnail] = useState<PickedFile | null>(null);
  const [zipFile, setZipFile] = useState<PickedFile | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string | null>>(
    {},
  );

  const [pendingDelete, setPendingDelete] = useState<Project | null>(null);
  const [detail, setDetail] = useState<Project | null>(null);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    useCallback(() => projectsApi.list(), []),
    [],
    { fallbackMessage: "We could not load the projects list." },
  );

  const { busy, run } = useCrudActions({
    afterSuccess: () => refresh({ silent: true }),
  });

  const projects = useMemo(() => data ?? [], [data]);

  const typeOf = (p: Project): ProjectType => p.project_type ?? "web";

  const counts = useMemo(
    () => ({
      all: projects.length,
      active: projects.filter((p) => p.status === "active").length,
      in_progress: projects.filter((p) => p.status === "in_progress").length,
      completed: projects.filter((p) => p.status === "completed").length,
    }),
    [projects],
  );

  const typeCounts = useMemo(
    () => ({
      all: projects.length,
      web: projects.filter((p) => typeOf(p) === "web").length,
      app: projects.filter((p) => typeOf(p) === "app").length,
    }),
    [projects],
  );

  const visible = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return projects.filter((p) => {
      if (typeTab !== "all" && typeOf(p) !== typeTab) return false;
      if (tab !== "all" && p.status !== tab) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.tech_stack || "").toLowerCase().includes(q)
      );
    });
  }, [projects, tab, debounced]);

  /** Web paginates long admin lists; mirror that so the app matches it. */
  const { page, setPage, totalPages, pageItems } = usePagination(
    visible,
    PAGE_SIZE,
    `${typeTab}|${tab}|${debounced}`,
  );

  /* ---------------- form helpers ---------------- */

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setThumbnail(null);
    setZipFile(null);
    setFormErrors({});
    setSheetOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setForm({
      title: project.title,
      description: project.description,
      project_type: project.project_type ?? "web",
      status: project.status,
      tech_stack: project.tech_stack || "",
      live_url: project.live_url || "",
      repo_url: project.repo_url || "",
      order: String(project.order ?? 0),
    });
    setThumbnail(null);
    setZipFile(null);
    setFormErrors({});
    setSheetOpen(true);
  };

  const validate = (): boolean => {
    const next: Record<string, string | null> = {};
    if (!form.title.trim()) next.title = "A title is required.";
    if (!form.description.trim())
      next.description = "A description is required.";
    if (form.live_url && !/^https?:\/\//i.test(form.live_url))
      next.live_url = "Enter a full URL starting with http:// or https://";
    if (form.repo_url && !/^https?:\/\//i.test(form.repo_url))
      next.repo_url = "Enter a full URL starting with http:// or https://";
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (!validate()) return;

    // The API expects multipart whenever a file is attached, JSON otherwise.
    const hasFile = !!thumbnail || !!zipFile;
    const payload = hasFile
      ? buildFormData(
          {
            title: form.title.trim(),
            description: form.description.trim(),
            project_type: form.project_type,
            status: form.status,
            tech_stack: form.tech_stack.trim(),
            live_url: form.live_url.trim(),
            repo_url: form.repo_url.trim(),
            order: Number(form.order) || 0,
          },
          thumbnail
            ? { field: "thumbnail", file: thumbnail }
            : zipFile
              ? { field: "zip_file", file: zipFile }
              : null,
        )
      : null;

    // buildFormData only supports one file at a time; append the second if both
    // were chosen so nothing the admin uploaded is silently dropped.
    if (payload && thumbnail && zipFile) {
      payload.append("zip_file", {
        uri: zipFile.uri,
        name: zipFile.name,
        type: zipFile.mimeType,
      } as unknown as Blob);
    }

    const jsonBody = {
      title: form.title.trim(),
      description: form.description.trim(),
      project_type: form.project_type,
      status: form.status,
      tech_stack: form.tech_stack.trim(),
      live_url: form.live_url.trim(),
      repo_url: form.repo_url.trim(),
      order: Number(form.order) || 0,
    };

    const result = await run(
      () =>
        editing
          ? projectsApi.update(editing.id, (payload ?? jsonBody) as never)
          : projectsApi.create((payload ?? jsonBody) as never),
      editing ? "Project updated." : "Project created.",
    );

    if (result) setSheetOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => projectsApi.remove(target.id),
      "Project deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  const extractZip = (project: Project) => {
    Alert.alert(
      "Extract ZIP",
      `Expand "${project.title}"'s ZIP into files and folders for the Code Viewer? Any previously extracted files for this project will be replaced.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Extract",
          onPress: () =>
            run(
              () => projectsApi.extractZip(project.id),
              "ZIP extracted successfully.",
            ),
        },
      ],
    );
  };

  const renderItem = (project: Project) => (
    <Card variant="vivid" accentIndex={0} padded={false} style={{ overflow: "hidden" }}>
      {mediaUrl(project.thumbnail) ? (
        <Image
          source={{ uri: mediaUrl(project.thumbnail)! }}
          style={[styles.thumb, { backgroundColor: colors.surface }]}
          resizeMode="cover"
        />
      ) : (
        <View
          style={[
            styles.thumbPlaceholder,
            { backgroundColor: colors.surface, gap: spacing.xs },
          ]}
        >
          <Ionicons name="image-outline" size={24} color={colors.muted} />
          <Text style={[typography.monoXs, { color: colors.muted }]}>
            No thumbnail
          </Text>
        </View>
      )}

      <View style={{ padding: spacing.lg, gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            <Badge
              label={statusLabel(project.status)}
              tone={statusTone(project.status)}
            />
            <Badge
              label={typeLabel(typeOf(project))}
              tone={typeOf(project) === "app" ? "success" : "brand"}
            />
            {project.zip_file ? (
              <Badge label="ZIP" tone="brand" />
            ) : (
              <Badge label="No ZIP" tone="warning" />
            )}
          </View>
          <Text style={[typography.monoXs, { color: colors.muted }]}>
            #{project.order}
          </Text>
        </View>

        <Text style={[typography.h4, { color: colors.text }]}>
          {project.title}
        </Text>
        <Text
          style={[typography.bodySm, { color: colors.muted, lineHeight: 20 }]}
          numberOfLines={3}
        >
          {project.description}
        </Text>

        {project.tech_stack ? (
          <View style={styles.techWrap}>
            {project.tech_stack
              .split(",")
              .filter(Boolean)
              .slice(0, 4)
              .map((t) => (
                <Badge key={t} label={t.trim()} />
              ))}
          </View>
        ) : null}

        <View style={[styles.actions, { marginTop: spacing.xs }]}>
          <Pressable
            onPress={() => setDetail(project)}
            style={[
              styles.actionBtn,
              { borderColor: colors.border, borderRadius: radius.md },
            ]}
          >
            <Ionicons name="eye-outline" size={16} color={colors.accent} />
            <Text style={[typography.caption, { color: colors.accent }]}>
              View
            </Text>
          </Pressable>

          <Pressable
            onPress={() => !isViewer && openEdit(project)}
            disabled={isViewer}
            style={[
              styles.actionBtn,
              {
                borderColor: colors.border,
                borderRadius: radius.md,
                opacity: isViewer ? 0.4 : 1,
              },
            ]}
          >
            <Ionicons name="create-outline" size={16} color={colors.text} />
            <Text style={[typography.caption, { color: colors.text }]}>
              Edit
            </Text>
          </Pressable>

          <View style={{ flex: 1 }} />

          <ActionMenu
            actions={[
              {
                label: "Extract ZIP into files",
                icon: "archive-outline",
                disabled: isViewer || !project.zip_file,
                onPress: () => extractZip(project),
              },
              {
                label: "Open live site",
                icon: "globe-outline",
                disabled: !project.live_url,
                onPress: () =>
                  Linking.openURL(project.live_url).catch(() => {}),
              },
              {
                label: "Open repository",
                icon: "logo-github",
                disabled: !project.repo_url,
                onPress: () =>
                  Linking.openURL(project.repo_url).catch(() => {}),
              },
              {
                label: "Delete project",
                icon: "trash-outline",
                destructive: true,
                disabled: isViewer,
                onPress: () => setPendingDelete(project),
              },
            ]}
          />
        </View>
      </View>
    </Card>
  );

  if (loading && !loaded) {
    return (
      <ScrollView
        style={[styles.flex, { backgroundColor: colors.background }]}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
        }}
        scrollEnabled={false}
      >
        <ProjectListSkeleton variant="admin" count={3} />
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={pageItems}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => renderItem(item)}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            <SectionTitle
              title="Projects"
              subtitle={`${visible.length} of ${projects.length} shown`}
            />

            {isViewer ? (
              <Banner
                tone="warning"
                icon="eye-outline"
                message="You're in view-only mode — adding, editing, deleting and uploading are disabled."
              />
            ) : (
              <Button
                label="Add Project"
                icon="add"
                onPress={openCreate}
                fullWidth
              />
            )}

            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search title, description or tech…"
            />

            {/* Web / App split — filters the list below. */}
            <PillTabs
              tabs={[
                { label: "Web", value: "web" as TypeTab, count: typeCounts.web },
                { label: "App", value: "app" as TypeTab, count: typeCounts.app },
                { label: "All", value: "all" as TypeTab, count: typeCounts.all },
              ]}
              value={typeTab}
              onChange={setTypeTab}
            />

            <PillTabs
              tabs={[
                { label: "All", value: "all" as Tab, count: counts.all },
                {
                  label: "Active",
                  value: "active" as Tab,
                  count: counts.active,
                },
                {
                  label: "In Progress",
                  value: "in_progress" as Tab,
                  count: counts.in_progress,
                },
                {
                  label: "Completed",
                  value: "completed" as Tab,
                  count: counts.completed,
                },
              ]}
              value={tab}
              onChange={setTab}
            />
          </View>
        }
        ListFooterComponent={
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="folder-open-outline"
            title={
              projects.length === 0 ? "No projects yet" : "No matching projects"
            }
            message={
              projects.length === 0
                ? 'Tap "Add Project" to create your first one.'
                : "Try another tab or clear the search."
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

      {/* ------------- Create / Edit sheet ------------- */}
      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edit Project" : "New Project"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setSheetOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editing ? "Save Changes" : "Create Project"}
              onPress={save}
              loading={busy}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Input
          label="Title"
          value={form.title}
          onChangeText={(t) => setForm((f) => ({ ...f, title: t }))}
          placeholder="My awesome project"
          error={formErrors.title}
          required
        />
        <TextArea
          label="Description"
          value={form.description}
          onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
          placeholder="What does this project do?"
          error={formErrors.description}
          required
        />

        <View style={{ gap: spacing.xs }}>
          <Text style={[typography.label, { color: colors.muted }]}>
            Project type
          </Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {(["web", "app"] as ProjectType[]).map((t) => {
              const selected = form.project_type === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setForm((f) => ({ ...f, project_type: t }))}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: radius.pill,
                    backgroundColor: selected ? colors.accent : colors.surface,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: selected ? colors.accent : colors.border,
                  }}
                >
                  <Text
                    style={[
                      typography.bodySm,
                      { color: selected ? colors.white : colors.text },
                    ]}
                  >
                    {t === "app" ? "App Project" : "Web Project"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <Text style={[typography.label, { color: colors.muted }]}>
            Status
          </Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {(["active", "in_progress", "completed"] as ProjectStatus[]).map(
              (s) => {
                const selected = form.status === s;
                return (
                  <Pressable
                    key={s}
                    onPress={() => setForm((f) => ({ ...f, status: s }))}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: radius.pill,
                      backgroundColor: selected
                        ? colors.accent
                        : colors.surface,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: selected ? colors.accent : colors.border,
                    }}
                  >
                    <Text
                      style={[
                        typography.bodySm,
                        { color: selected ? colors.white : colors.text },
                      ]}
                    >
                      {statusLabel(s)}
                    </Text>
                  </Pressable>
                );
              },
            )}
          </View>
        </View>

        <Input
          label="Tech stack"
          value={form.tech_stack}
          onChangeText={(t) => setForm((f) => ({ ...f, tech_stack: t }))}
          placeholder="React, Django, MySQL"
          hint="Comma separated"
        />
        <Input
          label="Live URL"
          value={form.live_url}
          onChangeText={(t) => setForm((f) => ({ ...f, live_url: t }))}
          placeholder="https://example.com"
          keyboardType="url"
          autoCapitalize="none"
          error={formErrors.live_url}
        />
        <Input
          label="Repository URL"
          value={form.repo_url}
          onChangeText={(t) => setForm((f) => ({ ...f, repo_url: t }))}
          placeholder="https://github.com/you/project"
          keyboardType="url"
          autoCapitalize="none"
          error={formErrors.repo_url}
        />
        <Input
          label="Display order"
          value={form.order}
          onChangeText={(t) =>
            setForm((f) => ({ ...f, order: t.replace(/[^0-9]/g, "") }))
          }
          keyboardType="number-pad"
          hint="Lower numbers appear first"
        />

        <FilePickerField
          label="Thumbnail"
          mode="image"
          file={thumbnail}
          onChange={setThumbnail}
          existingUrl={mediaUrl(editing?.thumbnail ?? null)}
          hint="Shown on the projects grid"
        />
        <FilePickerField
          label="Source ZIP"
          mode="document"
          docTypes={["application/zip", "application/x-zip-compressed", "*/*"]}
          file={zipFile}
          onChange={setZipFile}
          existingUrl={mediaUrl(editing?.zip_file ?? null)}
          hint="Upload, then use “Extract ZIP” to populate the Code Viewer"
        />
      </BottomSheet>

      {/* ------------- Detail sheet ------------- */}
      <BottomSheet
        visible={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.title ?? ""}
      >
        {detail ? (
          <View style={{ gap: spacing.md }}>
            <Badge
              label={statusLabel(detail.status)}
              tone={statusTone(detail.status)}
            />
            <Text
              style={[typography.body, { color: colors.muted, lineHeight: 22 }]}
            >
              {detail.description}
            </Text>
            <Meta
              label="Project type"
              value={detail.project_type === "app" ? "App Project" : "Web Project"}
            />
            <Meta label="Tech stack" value={detail.tech_stack || "—"} />
            <Meta label="Live URL" value={detail.live_url || "—"} />
            <Meta label="Repository" value={detail.repo_url || "—"} />
            <Meta label="ZIP uploaded" value={detail.zip_file ? "Yes" : "No"} />
            <Meta label="Thumbnail" value={detail.thumbnail ? "Yes" : "No"} />
            <Meta label="Order" value={String(detail.order)} />
            <Meta
              label="Created"
              value={detail.created_at?.slice(0, 19).replace("T", " ") ?? "—"}
            />
            <Meta
              label="Updated"
              value={detail.updated_at?.slice(0, 19).replace("T", " ") ?? "—"}
            />
          </View>
        ) : null}
      </BottomSheet>

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Delete this project?"
        message={`"${pendingDelete?.title ?? ""}" and its extracted files will be permanently removed.`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </View>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.metaRow}>
      <Text style={[typography.bodySm, { color: colors.muted, width: 110 }]}>
        {label}
      </Text>
      <Text
        style={[typography.bodySm, { color: colors.text, flex: 1 }]}
        numberOfLines={3}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  thumb: { width: "100%", height: 150 },
  thumbPlaceholder: {
    width: "100%",
    height: 110,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  techWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  metaRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
});
