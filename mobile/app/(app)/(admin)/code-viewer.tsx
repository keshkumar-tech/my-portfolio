import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text,
  TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { projectFilesApi, projectFoldersApi, projectsApi } from '../../../src/api';
import { mediaUrl } from '../../../src/config/env';
import { useAsync } from '../../../src/hooks/useAsync';
import { useDebouncedValue } from '../../../src/hooks/useCommon';
import { useAuth } from '../../../src/context/AuthProvider';
import { useToast } from '../../../src/context/ToastProvider';
import { downloadFile } from '../../../src/utils/download';
import { Badge, Button, Card, EmptyState, ErrorState, ListSkeleton, Pagination,
  SearchBar, SectionTitle, usePagination } from '../../../src/components/ui';
import { useTheme } from '../../../src/theme';
import type { Project, ProjectFile, ProjectFolder } from '../../../src/types';

/** Same grid density as the web's `md:grid-cols-3`. */
const PROJECT_PAGE_SIZE = 9;
/** Same as AllFiles.jsx's PAGE_SIZE. */
const FILE_PAGE_SIZE = 6;

/**
 * Code Viewer admin — mobile equivalent of `/admin/code-viewer`.
 *
 * The website shows a file tree plus a syntax-highlighted code pane. On a phone
 * that becomes: pick a project → browse its folders (drill-down with a
 * breadcrumb) → open a file in a scrollable monospace viewer. Binary files are
 * offered for download instead of being rendered, exactly as on the web.
 *
 * The File content is read from the existing `/project-files/` payload — the
 * same data the website's editor loads.
 */
export default function AdminCodeViewer() {
  const { colors, spacing, typography, radius } = useTheme();
  const toast = useToast();
  const router = useRouter();
  const { isViewer } = useAuth();

  // Deep-link support, exactly like the web's useSearchParams:
  //   ?project=<id>            -> open that project (Dashboard "Top projects")
  //   ?project=<id>&file=<id>  -> and open that file (All Files drill-down)
  const params = useLocalSearchParams<{ project?: string; file?: string }>();

  const [projectId, setProjectId] = useState<number | null>(null);
  const [trail, setTrail] = useState<ProjectFolder[]>([]);
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query);
  const [openFile, setOpenFile] = useState<ProjectFile | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [syntaxEnabled, setSyntaxEnabled] = useState(true);
  const [newFileName, setNewFileName] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [editorMsg, setEditorMsg] = useState('');

  const currentFolder = trail.length ? trail[trail.length - 1] : null;

  const projectsState = useAsync(
    useCallback(() => projectsApi.list(), []),
    [],
    { fallbackMessage: 'We could not load the projects.' },
  );

  // Folders and files for the selected project.
  const foldersState = useAsync(
    useCallback(
      () => (projectId ? projectFoldersApi.list(projectId) : Promise.resolve([])),
      [projectId],
    ),
    [projectId],
    { fallbackMessage: 'We could not load the folders.' },
  );

  const filesState = useAsync(
    useCallback(
      () => (projectId ? projectFilesApi.list(projectId) : Promise.resolve([])),
      [projectId],
    ),
    [projectId],
    { fallbackMessage: 'We could not load the files.' },
  );

  const projects = projectsState.data ?? [];
  const allFolders = foldersState.data ?? [];
  const allFiles = filesState.data ?? [];

  /* ---- Deep-link handling (mirrors the web's two useEffects) ------- */

  // ?project=<id> — open it as soon as the project list has loaded.
  const deepLinkProjectId = params.project ? Number(params.project) : null;
  const deepLinkApplied = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!deepLinkProjectId || !projects.length) return;
    // Guard so a re-render does not reset the user's browsing position.
    const key = `p:${deepLinkProjectId}`;
    if (deepLinkApplied.current === key) return;
    deepLinkApplied.current = key;

    const match = projects.find((p) => p.id === deepLinkProjectId);
    if (match) {
      setProjectId(match.id);
      setTrail([]);
      setQuery('');
    }
  }, [deepLinkProjectId, projects]);

  // ?file=<id> — once the tree is loaded, locate the file, reveal its folder
  // chain in the breadcrumb and open it. The web does the same in one step via
  // a flat file list; here we also expand the folders so it is visible.
  const deepLinkFileId = params.file ? Number(params.file) : null;
  const deepLinkFileApplied = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!deepLinkFileId || !allFiles.length) return;
    const key = `f:${deepLinkFileId}`;
    if (deepLinkFileApplied.current === key) return;

    const match = allFiles.find((f) => f.id === deepLinkFileId);
    if (!match) return;
    deepLinkFileApplied.current = key;

    // Rebuild the breadcrumb trail from the file's folder upwards.
    if (match.folder != null) {
      const byId = new Map(allFolders.map((f) => [f.id, f]));
      const rebuilt: ProjectFolder[] = [];
      let cursor: ProjectFolder | undefined = byId.get(match.folder);
      while (cursor) {
        rebuilt.unshift(cursor);
        cursor = cursor.parent != null ? byId.get(cursor.parent) : undefined;
      }
      setTrail(rebuilt);
    }

    setOpenFile(match);
  }, [deepLinkFileId, allFiles, allFolders]);

  const childFolders = useMemo(() => {
    const parentId = currentFolder ? currentFolder.id : null;
    const q = debounced.trim().toLowerCase();
    return allFolders.filter((f) => {
      if (f.parent !== parentId) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q);
    });
  }, [allFolders, currentFolder, debounced]);

  const childFiles = useMemo(() => {
    const folderId = currentFolder ? currentFolder.id : null;
    const q = debounced.trim().toLowerCase();
    return allFiles.filter((f) => {
      if (f.folder !== folderId) return false;
      if (!q) return true;
      return f.filename.toLowerCase().includes(q);
    });
  }, [allFiles, currentFolder, debounced]);

  const refreshAll = useCallback(() => {
    foldersState.refresh({ silent: true });
    filesState.refresh({ silent: true });
  }, [foldersState, filesState]);

  /** Resets the browse position whenever the project changes. */
  const selectProject = (id: number | null) => {
    setProjectId(id);
    setTrail([]);
    setQuery('');
  };

  const browseFolder = (path: ProjectFolder[]) => {
    // ProjectFolder has no path field, so walk up via `parent` to build the trail.
    if (path.length === 0) {
      setTrail([]);
      return;
    }
    const byId = new Map(allFolders.map((f) => [f.id, f]));
    const rebuilt: ProjectFolder[] = [];
    let cursor: ProjectFolder | undefined = path[path.length - 1];
    while (cursor) {
      rebuilt.unshift(cursor);
      cursor = cursor.parent != null ? byId.get(cursor.parent) : undefined;
    }
    setTrail(rebuilt);
  };

  /**
   * Download a file, matching the web Code Viewer's download action.
   *
   * Text files fall back to writing their CONTENT to disk when the backend has
   * no `uploaded_file` — most extracted source files only carry `content`, and
   * the web's `downloadUrl()` behaves the same way.
   */
  const download = async (file: ProjectFile) => {
    setDownloading(true);
    try {
      const url = mediaUrl(file.uploaded_file);

      const result = url
        ? await downloadFile(url, {
            fallbackName: file.filename,
            dialogTitle: file.filename,
          })
        : await saveTextContent(file);

      if (!result) {
        toast.error('Could not download the file. Please try again.');
        return;
      }
      toast.success(`Saved ${result.name}`);
    } finally {
      setDownloading(false);
    }
  };

  /** Writes a text file's `content` to disk and opens the system save sheet. */
  const saveTextContent = async (
    file: ProjectFile,
  ): Promise<{ uri: string; name: string } | null> => {
    try {
      const name = file.filename || 'file.txt';
      const target = `${FileSystem.cacheDirectory}${name}`;
      await FileSystem.writeAsStringAsync(target, file.content ?? '');
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(target, { dialogTitle: name });
      }
      return { uri: target, name };
    } catch {
      return null;
    }
  };

  /** Persists an edited file, the same PATCH the web editor issues. */
  const saveEdit = async (
    file: ProjectFile,
    content: string,
  ): Promise<ProjectFile | null> => {
    try {
      const updated = await projectFilesApi.update(file.id, { content });
      filesState.setData((prev) =>
        (prev ?? []).map((f) => (f.id === file.id ? { ...f, content } : f)),
      );
      setOpenFile((prev) =>
        prev && prev.id === file.id ? { ...prev, content } : prev,
      );
      return updated ?? { ...file, content };
    } catch {
      return null;
    }
  };

  const createFile = async () => {
    if (!newFileName.trim() || !projectId) return;
    try {
      const { data } = await projectFilesApi.create({
        project: projectId,
        filename: newFileName.trim(),
        content: '',
        language: 'text',
      });
      filesState.setData((prev) => (prev ?? []).concat(data));
      setOpenFile(data);
      setNewFileName('');
      setEditorMsg('File created.');
      setTimeout(() => setEditorMsg(''), 2000);
    } catch (e) {
      setEditorMsg(e instanceof Error ? e.message : 'Could not create file.');
    }
  };

  const runExtract = async () => {
    if (!projectId) return;
    setExtracting(true);
    setEditorMsg('');
    try {
      const { data } = await projectsApi.extractZip(projectId);
      setEditorMsg(data.detail ?? 'ZIP extracted.');
      refreshAll();
      setOpenFile(null);
    } catch (e) {
      setEditorMsg(e instanceof Error ? e.message : 'Extraction failed.');
    } finally {
      setExtracting(false);
      setTimeout(() => setEditorMsg(''), 3000);
    }
  };

  /**
   * A `?project=` / `?file=` deep-link is still resolving.
   *
   * Without this the screen falls through to the project grid for one render
   * (projectId is null until the project list arrives), which is why arriving
   * from All Files landed on the Code Viewer home page instead of the file.
   */
  const resolvingDeepLink =
    projectId === null && (deepLinkProjectId !== null || deepLinkFileId !== null);

  const loading =
    (projectsState.loading && !projectsState.loaded) ||
    (projectId !== null && filesState.loading && !filesState.loaded) ||
    resolvingDeepLink;

  if (loading) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background, padding: spacing.lg }]}>
        <ListSkeleton count={4} height={90} />
      </View>
    );
  }

  if (projectsState.error && !projectsState.data) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState
          message={projectsState.error}
          isNetworkError={projectsState.isNetworkError}
          onRetry={() => projectsState.refresh()}
        />
      </View>
    );
  }

  /* ---- No project selected: the web's project-card grid ------------- */
  // The website lists EVERY project here. The old mobile screen hid them
  // behind a fixed-height dropdown, which is why projects appeared to be
  // "missing" — this list is the full `/projects/` payload, paginated.
  // Skipped while a deep-link resolves (see `resolvingDeepLink` above).
  if (projectId === null && !resolvingDeepLink) {
    return (
      <ProjectsGrid
        projects={projects}
        loading={projectsState.loading}
        onRefresh={() => projectsState.refresh({ silent: true })}
        onOpen={selectProject}
        query={query}
        setQuery={setQuery}
      />
    );
  }

  type Row = { kind: 'folder'; folder: ProjectFolder } | { kind: 'file'; file: ProjectFile };

  const rows: Row[] = [
    ...childFolders.map((f) => ({ kind: 'folder' as const, folder: f })),
    ...childFiles.map((f) => ({ kind: 'file' as const, file: f })),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={rows}
        keyExtractor={(row) =>
          row.kind === 'folder' ? `f-${row.folder.id}` : `x-${row.file.id}`
        }
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            {/* Web header: "← All Projects | <project title>" */}
            <Pressable
              onPress={() => selectProject(null)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Back to all projects"
              style={({ pressed }) => [
                styles.backLink,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <Ionicons name="arrow-back" size={15} color={colors.accent} />
              <Text style={[typography.monoSm, { color: colors.accent }]}>
                All Projects
              </Text>
            </Pressable>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
              <SectionTitle
                title={projects.find((p) => p.id === projectId)?.title ?? 'Code Viewer'}
                subtitle={`${childFolders.length} folder(s) · ${childFiles.length} file(s) here`}
                style={{ flex: 1 }}
              />
              {!!editorMsg && (
                <Text style={[typography.monoXs, { color: colors.accent }]}>
                  {editorMsg}
                </Text>
              )}
            </View>

            <>
                {/* Breadcrumb */}
                <View style={styles.breadcrumb}>
                  <Pressable onPress={() => setTrail([])} hitSlop={8} style={styles.crumb}>
                    <Ionicons
                      name="home-outline"
                      size={15}
                      color={trail.length ? colors.accent : colors.text}
                    />
                    <Text
                      style={[
                        typography.bodySm,
                        { color: trail.length ? colors.accent : colors.text },
                      ]}
                    >
                      Root
                    </Text>
                  </Pressable>
                  {trail.map((folder, index) => (
                    <React.Fragment key={folder.id}>
                      <Ionicons name="chevron-forward" size={13} color={colors.muted} />
                      <Pressable
                        onPress={() => browseFolder(trail.slice(0, index + 1))}
                        disabled={index === trail.length - 1}
                        hitSlop={8}
                      >
                        <Text
                          style={[
                            typography.bodySm,
                            {
                              color:
                                index === trail.length - 1 ? colors.text : colors.accent,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {folder.name}
                        </Text>
                      </Pressable>
                    </React.Fragment>
                  ))}
                </View>

                <SearchBar
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search this folder…"
                />

                {!isViewer && (
                  <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 140 }}>
                      <TextInput
                        value={newFileName}
                        onChangeText={setNewFileName}
                        placeholder="new_file.js"
                        autoCapitalize="none"
                        style={[
                          typography.monoSm,
                          {
                            color: colors.text,
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            borderRadius: radius.md,
                            borderWidth: StyleSheet.hairlineWidth,
                            padding: spacing.sm,
                          },
                        ]}
                      />
                    </View>
                    <Button
                      label="Create"
                      icon="add"
                      onPress={createFile}
                      disabled={!newFileName.trim()}
                      style={{ alignSelf: 'flex-end' }}
                    />
                    {projects.find((p) => p.id === projectId)?.zip_file && (
                      <Button
                        label={extracting ? 'Extracting…' : 'Extract ZIP'}
                        icon="archive-outline"
                        onPress={runExtract}
                        loading={extracting}
                        variant="outline"
                        style={{ alignSelf: 'flex-end' }}
                      />
                    )}
                    <Button
                      label={syntaxEnabled ? 'Syntax: ON' : 'Syntax: OFF'}
                      icon="code-outline"
                      onPress={() => setSyntaxEnabled((v) => !v)}
                      variant={syntaxEnabled ? 'primary' : 'outline'}
                      style={{ alignSelf: 'flex-end' }}
                    />
                  </View>
                )}
            </>
          </View>
        }
        renderItem={({ item }) =>
          item.kind === 'folder' ? (
            <Pressable onPress={() => browseFolder([...trail, item.folder])}>
              <Card variant="vivid" accentIndex={0} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View
                  style={[
                    styles.iconWrap,
                    { backgroundColor: colors.warningSoft, borderRadius: radius.md },
                  ]}
                >
                  <Ionicons name="folder" size={18} color={colors.warning} />
                </View>
                <Text style={[typography.bodyStrong, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                  {item.folder.name}
                </Text>
                <Ionicons name="chevron-forward" size={17} color={colors.muted} />
              </Card>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setOpenFile(item.file)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.file.filename}`}
            >
              <Card variant="vivid" accentIndex={1} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View
                  style={[
                    styles.iconWrap,
                    {
                      backgroundColor: item.file.is_binary ? colors.dangerSoft : colors.infoSoft,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Ionicons
                    name={item.file.is_binary ? 'image-outline' : 'code-slash-outline'}
                    size={17}
                    color={item.file.is_binary ? colors.danger : colors.accent}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[typography.bodyStrong, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.file.filename}
                  </Text>
                  <Text style={[typography.monoXs, { color: colors.muted }]}>
                    {item.file.is_binary
                      ? 'Binary'
                      : `${item.file.content.split(String.fromCharCode(10)).length} lines`}
                  </Text>
                </View>
                <Badge label={item.file.language} tone="brand" />
              </Card>
            </Pressable>
          )
        }
        ListEmptyComponent={
          projectId ? (
            <EmptyState
              icon="code-slash-outline"
              title={allFiles.length === 0 ? 'No files extracted yet' : 'This folder is empty'}
              message={
                allFiles.length === 0
                  ? 'Upload a source ZIP on the Projects screen, then use “Extract ZIP” to fill the Code Viewer.'
                  : 'Go back up the breadcrumb to find the files.'
              }
            />
          ) : (
            <EmptyState
              icon="folder-open-outline"
              title="Pick a project"
              message="Select a project above to browse its folders and files."
            />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={
              projectId !== null && filesState.loading && filesState.loaded
            }
            onRefresh={refreshAll}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />

      {/* ---- Full-screen code editor (web's editor pane) ---- */}
      <CodeEditorModal
        file={openFile}
        canEdit={!isViewer}
        downloading={downloading}
        onClose={() => setOpenFile(null)}
        onDownload={download}
        onSave={saveEdit}
      />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Code editor — the web CodeViewer's editable pane                    */
/* ------------------------------------------------------------------ */

/**
 * Full-screen editor for one file.
 *
 * The web shows the file tree on the left and the code pane (with a Save
 * button) on the right. On a phone the code gets the whole screen, because a
 * side-by-side split is unusable at this width — but every capability is kept:
 *
 *   - the whole file content, in a monospace multiline editable field
 *   - line numbers, so positions in the file are meaningful
 *   - Save (PATCH /project-files/:id/) — disabled until something changes
 *   - Download (works for binary files and for text files with no upload)
 *   - read-only for the viewer role, exactly like the web's `!isViewer` guards
 */
function CodeEditorModal({
  file,
  canEdit,
  downloading,
  onClose,
  onDownload,
  onSave,
}: {
  file: ProjectFile | null;
  canEdit: boolean;
  downloading: boolean;
  onClose: () => void;
  onDownload: (file: ProjectFile) => void;
  onSave: (file: ProjectFile, content: string) => Promise<ProjectFile | null>;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  // Reload the draft whenever a different file is opened.
  React.useEffect(() => {
    setDraft(file?.content ?? '');
  }, [file?.id, file?.content]);

  const dirty = !!file && draft !== (file.content ?? '');
  const lineCount = useMemo(
    () => draft.split(String.fromCharCode(10)).length,
    [draft],
  );

  const doSave = async () => {
    if (!file || !dirty) return;
    setSaving(true);
    const result = await onSave(file, draft);
    setSaving(false);
    if (result) toast.success('File saved.');
    else toast.error('Could not save the file. Please try again.');
  };

  return (
    <Modal
      visible={!!file}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      hardwareAccelerated
    >
      <View style={[styles.editorRoot, { backgroundColor: colors.background }]}>
        {/* Header: close · filename · meta */}
        <View
          style={[
            styles.editorHeader,
            {
              backgroundColor: colors.card,
              borderBottomColor: colors.border,
              paddingTop: insets.top + spacing.sm,
              paddingHorizontal: spacing.lg,
              paddingBottom: spacing.sm,
            },
          ]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close editor"
            style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>

          <View style={{ flex: 1, marginHorizontal: spacing.sm }}>
            <Text
              style={[typography.bodyStrong, { color: colors.text }]}
              numberOfLines={1}
            >
              {file?.filename ?? ''}
            </Text>
            <Text style={[typography.monoXs, { color: colors.muted }]}>
              {lineCount} line(s) · Updated {file?.updated_at?.slice(0, 10) ?? '—'}
            </Text>
          </View>

          <Badge label={file?.language ?? 'text'} tone="brand" />
        </View>

        {/* Body */}
        {!file ? null : file.is_binary ? (
          <View style={styles.editorCenter}>
            <Ionicons name="document-outline" size={44} color={colors.muted} />
            <Text
              style={[
                typography.bodySm,
                {
                  color: colors.muted,
                  textAlign: 'center',
                  marginTop: spacing.md,
                  lineHeight: 21,
                },
              ]}
            >
              This is a binary file, so it can't be shown as text.{'\n'}
              Use Download to open it in another app.
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={{ padding: spacing.md }}
            keyboardShouldPersistTaps="always"
          >
            {syntaxEnabled && !file.is_binary ? (
              <SyntaxHighlightedCode
                code={draft}
                language={file.language}
                colors={colors}
                typography={typography}
                radius={radius}
                spacing={spacing}
              />
            ) : (
              <View style={styles.editorRow}>
                <View
                  style={[
                    styles.gutter,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  {Array.from({ length: lineCount }).map((_, i) => (
                    <Text
                      key={i}
                      style={[typography.monoXs, { color: colors.muted, textAlign: 'right' }]}
                    >
                      {i + 1}
                    </Text>
                  ))}
                </View>

                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  editable={canEdit}
                  multiline
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  textAlignVertical="top"
                  scrollEnabled={false}
                  accessibilityLabel={`Edit ${file.filename}`}
                  style={[
                    typography.monoSm,
                    styles.editorInput,
                    {
                      color: colors.text,
                      backgroundColor: colors.codeBg,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                      padding: spacing.md,
                    },
                  ]}
                />
              </View>
            )}

            {!canEdit ? (
              <Text
                style={[
                  typography.monoXs,
                  { color: colors.warning, marginTop: spacing.md },
                ]}
              >
                You're in view-only mode — editing is disabled.
              </Text>
            ) : null}
          </ScrollView>
        )}

        {/* Footer: Close · Download · Save (mirrors the web toolbar) */}
        <View
          style={[
            styles.editorFooter,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: insets.bottom + spacing.md,
            },
          ]}
        >
          <Pressable
            onPress={() => file && onDownload(file)}
            disabled={downloading || !file}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.editorBtn,
              {
                borderColor: colors.border,
                borderRadius: radius.md,
                opacity: downloading ? 0.5 : pressed ? 0.7 : 1,
              },
            ]}
          >
            <Ionicons name="download-outline" size={16} color={colors.accent} />
            <Text style={[typography.bodySm, { color: colors.accent }]}>
              Download
            </Text>
          </Pressable>

          {canEdit ? (
            <Pressable
              onPress={doSave}
              disabled={!dirty || saving}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.editorBtn,
                {
                  borderColor: dirty ? colors.accent : colors.border,
                  backgroundColor: dirty ? colors.accent : 'transparent',
                  borderRadius: radius.md,
                  opacity: !dirty ? 0.4 : saving ? 0.7 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {saving ? (
                <Text style={[typography.bodySm, { color: colors.white }]}>
                  Saving…
                </Text>
              ) : (
                <>
                  <Ionicons
                    name="save-outline"
                    size={16}
                    color={dirty ? colors.white : colors.muted}
                  />
                  <Text
                    style={[
                      typography.bodySm,
                      { color: dirty ? colors.white : colors.muted },
                    ]}
                  >
                    {dirty ? 'Save changes' : 'Saved'}
                  </Text>
                </>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Project picker — the web's `grid md:grid-cols-3` of project cards   */
/* ------------------------------------------------------------------ */

/** Renders `in_progress` as `In Progress`, matching the web's status label. */
function statusLabelText(status: string): string {
  return status
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function ProjectsGrid({
  projects,
  loading,
  onRefresh,
  onOpen,
  query,
  setQuery,
}: {
  projects: Project[];
  loading: boolean;
  onRefresh: () => void;
  onOpen: (id: number) => void;
  query: string;
  setQuery: (v: string) => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  const debounced = useDebouncedValue(query);

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.tech_stack ?? '').toLowerCase().includes(q),
    );
  }, [projects, debounced]);

  const { page, setPage, totalPages, pageItems } = usePagination(
    filtered,
    PROJECT_PAGE_SIZE,
    debounced,
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      data={pageItems}
      keyExtractor={(p) => String(p.id)}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}
      ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
          <SectionTitle
            title="Code Viewer"
            subtitle={`${filtered.length} of ${projects.length} project(s) — tap one to browse its source`}
          />
          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search projects or tech…"
          />
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onOpen(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.title} in the code viewer`}
          style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}
        >
          <Card variant="vivid" accentIndex={2} style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: colors.infoSoft, borderRadius: radius.md },
                ]}
              >
                <Ionicons name="code-slash" size={20} color={colors.accent} />
              </View>
              <Badge
                label={item.zip_file ? 'ZIP uploaded' : 'No ZIP'}
                tone={item.zip_file ? 'success' : 'warning'}
              />
            </View>

            <Text
              style={[typography.h4, { color: colors.text }]}
              numberOfLines={2}
            >
              {item.title}
            </Text>

            {item.tech_stack ? (
              <Text
                style={[typography.monoXs, { color: colors.muted }]}
                numberOfLines={1}
              >
                {item.tech_stack}
              </Text>
            ) : null}

            <View style={styles.rowBetween}>
              <Text style={[typography.caption, { color: colors.muted }]}>
                {statusLabelText(item.status)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={[typography.caption, { color: colors.accent }]}>
                  Browse files
                </Text>
                <Ionicons name="arrow-forward" size={13} color={colors.accent} />
              </View>
            </View>
          </Card>
        </Pressable>
      )}
      ListEmptyComponent={
        <EmptyState
          icon="code-slash-outline"
          title={loading ? 'Loading projects…' : 'No projects found'}
          message={
            projects.length === 0
              ? 'Create a project first, then upload a source ZIP to fill the Code Viewer.'
              : 'No project matches that search.'
          }
        />
      }
      ListFooterComponent={
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      }
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={onRefresh}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  backLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editorRoot: { flex: 1 },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  editorCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  editorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  gutter: {
    paddingVertical: 12,
    paddingHorizontal: 6,
    minWidth: 40,
    borderWidth: StyleSheet.hairlineWidth,
  },
  editorInput: {
    flex: 1,
    minHeight: 360,
    borderWidth: StyleSheet.hairlineWidth,
    lineHeight: 19,
    fontSize: 12,
  },
  editorFooter: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  editorBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  breadcrumb: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  crumb: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconWrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  codeScroll: { maxHeight: 420, borderWidth: StyleSheet.hairlineWidth },
  codeLine: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  syntaxRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  syntaxGutter: { minWidth: 36, alignItems: 'flex-end', paddingRight: 8 },
  syntaxCode: { flex: 1 },
});

/* ------------------------------------------------------------------ */
/* Minimal syntax highlighter for mobile preview                       */
/* ------------------------------------------------------------------ */

const KEYWORDS = new Set([
  'const','let','var','function','return','if','else','for','while','class',
  'import','from','export','default','async','await','try','catch','throw',
  'new','this','typeof','instanceof','switch','case','break','continue',
  'def','self','print','None','True','False','elif','except','finally',
  'with','as','yield','lambda','pass','raise','global','nonlocal',
]);

function tokenizeLine(line: string) {
  const tokens: { text: string; type: 'text' | 'keyword' | 'string' | 'comment' }[] = [];
  let i = 0;
  while (i < line.length) {
    if (line.slice(i, i + 2) === '//') {
      tokens.push({ text: line.slice(i), type: 'comment' });
      break;
    }
    if (line[i] === '#') {
      tokens.push({ text: line.slice(i), type: 'comment' });
      break;
    }
    if (['"', "'", '`'].includes(line[i])) {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length && line[j] !== quote) {
        if (line[j] === '\\') j += 2;
        else j += 1;
      }
      tokens.push({ text: line.slice(i, j + 1), type: 'string' });
      i = j + 1;
      continue;
    }
    const wordMatch = line.slice(i).match(/^([a-zA-Z_$][a-zA-Z0-9_$]*)/);
    if (wordMatch) {
      const word = wordMatch[0];
      if (KEYWORDS.has(word)) {
        tokens.push({ text: word, type: 'keyword' });
      } else {
        tokens.push({ text: word, type: 'text' });
      }
      i += word.length;
      continue;
    }
    tokens.push({ text: line[i], type: 'text' });
    i += 1;
  }
  return tokens;
}

function SyntaxHighlightedCode({
  code, language, colors, typography, radius, spacing,
}: {
  code: string;
    language: string;
    colors: Record<string, string>;
    typography: Record<string, any>;
    radius: Record<string, number>;
    spacing: Record<string, number>;
  }) {
  const lines = code.split('\n');
  return (
    <View
      style={[
        styles.codeScroll,
        {
          backgroundColor: colors.codeBg,
          borderColor: colors.border,
          borderRadius: radius.md,
        },
      ]}
    >
      {lines.map((line, idx) => (
        <View key={idx} style={styles.syntaxRow}>
          <View style={[styles.syntaxGutter, { paddingVertical: spacing.xs }]}>
            <Text style={[typography.monoXs, { color: colors.muted }]}>
              {idx + 1}
            </Text>
          </View>
          <View style={styles.syntaxCode}>
            {tokenizeLine(line).map((tok, ti) => (
              <Text
                key={ti}
                style={[
                  typography.monoSm,
                  {
                    color:
                      tok.type === 'keyword'
                        ? colors.accent
                        : tok.type === 'string'
                        ? colors.success
                        : tok.type === 'comment'
                        ? colors.muted
                        : colors.text,
                  },
                ]}
              >
                {tok.text}
              </Text>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
