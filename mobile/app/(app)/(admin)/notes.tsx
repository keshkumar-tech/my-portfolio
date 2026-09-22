import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { noteFoldersApi, notesApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { downloadFile } from "../../../src/utils/download";
import { useAsync } from "../../../src/hooks/useAsync";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useDebouncedValue } from "../../../src/hooks/useCommon";
import { useAuth } from "../../../src/context/AuthProvider";
import { useToast } from "../../../src/context/ToastProvider";
import { useTheme } from "../../../src/theme";
import {
  ActionMenu,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  DocumentViewer,
  EmptyState,
  ErrorState,
  FilePickerField,
  Input,
  ListSkeleton,
  SearchBar,
  SectionTitle,
  Select,
  TextArea,
  buildFormData,
} from "../../../src/components/ui";
import type { PickedFile } from "../../../src/components/ui";
import type { Note, NoteFolder } from "../../../src/types";

/** Extensions the in-app viewer can render, mirroring the web's viewers. */
const VIEWABLE_EXT = ["pdf", "xlsx", "xls", "csv", "png", "jpg", "jpeg", "webp", "gif"];

type Mode = "folders" | "notes";

/**
 * Development Notes admin — mobile equivalent of `/admin/notes`.
 *
 * The website has a folder tree with a note editor. On mobile that becomes a
 * drill-down browser: a list of folders, tap to enter, breadcrumb to go back,
 * plus unfiled notes at the root. All operations are preserved:
 * create/rename/delete folders, create/edit/delete notes, file attachments,
 * and the "extract ZIP into notes" action.
 */
export default function AdminNotes() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();
  const toast = useToast();

  /** Breadcrumb of folders we have descended into. */
  const [trail, setTrail] = useState<NoteFolder[]>([]);
  const currentFolder = trail.length ? trail[trail.length - 1] : null;

  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query);

  const [folderSheet, setFolderSheet] = useState(false);
  const [editingFolder, setEditingFolder] = useState<NoteFolder | null>(null);
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState<string | null>(null);

  const [noteSheet, setNoteSheet] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [noteForm, setNoteForm] = useState({
    title: "",
    content: "",
    folder: null as number | null,
  });
  const [noteFile, setNoteFile] = useState<PickedFile | null>(null);
  const [noteErrors, setNoteErrors] = useState<Record<string, string | null>>(
    {},
  );

  const [pendingDeleteFolder, setPendingDeleteFolder] =
    useState<NoteFolder | null>(null);
  const [pendingDeleteNote, setPendingDeleteNote] = useState<Note | null>(null);
  const [busyFile, setBusyFile] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("notes");
  /** Note whose attachment is open in the in-app viewer. */
  const [viewing, setViewing] = useState<Note | null>(null);
  /** Note whose content is open in the inline code editor. */
  const [editingContent, setEditingContent] = useState<Note | null>(null);
  const [contentDraft, setContentDraft] = useState("");
  const [contentSaving, setContentSaving] = useState(false);

  /* ---------- data ---------- */
  const foldersState = useAsync(
    useCallback(() => noteFoldersApi.list("null"), []),
    [],
    { fallbackMessage: "We could not load the note folders." },
  );

  const notesState = useAsync(
    useCallback(
      () => notesApi.list(currentFolder ? currentFolder.id : "null"),
      [currentFolder?.id],
    ),
    [currentFolder?.id],
    { fallbackMessage: "We could not load the notes." },
  );

  const allFolders = foldersState.data ?? [];

  /** Children of the folder we are currently inside. */
  const childFolders = useMemo(() => {
    const parentId = currentFolder ? currentFolder.id : null;
    const q = debounced.trim().toLowerCase();
    return allFolders.filter((f) => {
      if (f.parent !== parentId) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q);
    });
  }, [allFolders, currentFolder, debounced]);

  /** Unfiled notes at the root — the notes endpoint filters by folder already. */
  const notes = useMemo(() => {
    const list = notesState.data ?? [];
    const q = debounced.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.content || "").toLowerCase().includes(q),
    );
  }, [notesState.data, debounced]);

  const refreshAll = useCallback(() => {
    foldersState.refresh({ silent: true });
    notesState.refresh({ silent: true });
  }, [foldersState, notesState]);

  const { busy, run } = useCrudActions({ afterSuccess: refreshAll });

  /* ---------- folder actions ---------- */
  const openCreateFolder = () => {
    setEditingFolder(null);
    setFolderName("");
    setFolderError(null);
    setFolderSheet(true);
  };

  const openRenameFolder = (folder: NoteFolder) => {
    setEditingFolder(folder);
    setFolderName(folder.name);
    setFolderError(null);
    setFolderSheet(true);
  };

  const saveFolder = async () => {
    if (!folderName.trim()) {
      setFolderError("A folder name is required.");
      return;
    }
    const body: Partial<NoteFolder> = {
      name: folderName.trim(),
      parent: currentFolder ? currentFolder.id : null,
    };
    const result = await run(
      () =>
        editingFolder
          ? noteFoldersApi.update(editingFolder.id, { name: folderName.trim() })
          : noteFoldersApi.create(body),
      editingFolder ? "Folder renamed." : "Folder created.",
    );
    if (result) setFolderSheet(false);
  };

  const confirmDeleteFolder = async () => {
    if (!pendingDeleteFolder) return;
    const target = pendingDeleteFolder;
    const result = await run(
      () => noteFoldersApi.remove(target.id),
      "Folder deleted.",
    );
    if (result !== null) setPendingDeleteFolder(null);
  };

  /* ---------- note actions ---------- */
  const openCreateNote = () => {
    setEditingNote(null);
    setNoteForm({ title: "", content: "", folder: currentFolder?.id ?? null });
    setNoteFile(null);
    setNoteErrors({});
    setNoteSheet(true);
  };

  const openEditNote = (note: Note) => {
    setEditingNote(note);
    setNoteForm({
      title: note.title,
      content: note.content || "",
      folder: note.folder ?? null,
    });
    setNoteFile(null);
    setNoteErrors({});
    setNoteSheet(true);
  };

  const saveNote = async () => {
    const next: Record<string, string | null> = {};
    if (!noteForm.title.trim()) next.title = "A title is required.";
    setNoteErrors(next);
    if (Object.keys(next).length) return;

    const fields: Record<string, string | number | null> = {
      title: noteForm.title.trim(),
      content: noteForm.content,
      folder: noteForm.folder,
    };
    const body = noteFile
      ? buildFormData(fields, { field: "file", file: noteFile })
      : fields;

    const result = await run(
      () =>
        editingNote
          ? notesApi.update(editingNote.id, body as never)
          : notesApi.create(body as never),
      editingNote ? "Note updated." : "Note created.",
    );
    if (result) setNoteSheet(false);
  };

  const confirmDeleteNote = async () => {
    if (!pendingDeleteNote) return;
    const target = pendingDeleteNote;
    const result = await run(() => notesApi.remove(target.id), "Note deleted.");
    if (result !== null) setPendingDeleteNote(null);
  };

  const extractZip = (note: Note) => {
    Alert.alert(
      "Extract ZIP into notes",
      `"${note.title}" will be unpacked into folders and notes under the current location, and the ZIP entry itself will be removed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Extract",
          onPress: () =>
            run(
              () => notesApi.extractZip(note.id),
              "ZIP extracted into notes.",
            ),
        },
      ],
    );
  };

  /**
   * Open — renders the note's attachment INSIDE the app.
   *
   * The web opens PDFs and spreadsheets in dedicated viewers rather than
   * handing the file to the OS, so the mobile app now does the same instead of
   * popping the share sheet (the reported "why does it share?" gap).
   * Anything the viewer cannot render falls back to the system handler.
   */
  const openNote = (note: Note) => {
    const url = mediaUrl(note.file);
    if (!url) {
      toast.error("This note has no attached file.");
      return;
    }
    const ext = (note.file ?? "").split(".").pop()?.toLowerCase() ?? "";
    if (VIEWABLE_EXT.includes(ext)) {
      setViewing(note);
      return;
    }
    // PDFs open via the OS as an absolute last resort.
    Linking.openURL(url).catch(() =>
      toast.error("Could not open the file. Please try again."),
    );
  };

  /** Download — saves a copy, mirroring the web's download button. */
  const downloadNote = async (note: Note) => {
    const url = mediaUrl(note.file);
    if (!url) {
      toast.error("This note has no attached file.");
      return;
    }
    setBusyFile(note.id);
    try {
      const result = await downloadFile(url, {
        fallbackName: note.file?.split("/").pop() || note.title || "note",
        dialogTitle: note.title,
      });
      if (result) toast.success(`Saved ${result.name}`);
      else toast.error("Could not download the file. Please try again.");
    } finally {
      setBusyFile(null);
    }
  };

  const openNoteContent = (note: Note) => {
    setEditingContent(note);
    setContentDraft(note.content || "");
  };

  const saveNoteContent = async () => {
    if (!editingContent) return;
    setContentSaving(true);
    try {
      await notesApi.update(editingContent.id, { content: contentDraft });
      toast.success("Note content saved.");
      setEditingContent(null);
      refreshAll();
    } catch {
      toast.error("Could not save note content.");
    } finally {
      setContentSaving(false);
    }
  };

  /* ---------- render ---------- */
  const loading =
    (foldersState.loading && !foldersState.loaded) ||
    (notesState.loading && !notesState.loaded);
  const error = foldersState.error || notesState.error;
  const hasData = !!foldersState.data || !!notesState.data;

  if (loading) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <ListSkeleton count={4} height={90} />
      </View>
    );
  }

  if (error && !hasData) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState
          message={error}
          isNetworkError={
            foldersState.isNetworkError || notesState.isNetworkError
          }
          onRetry={refreshAll}
        />
      </View>
    );
  }

  /**
   * One flat list keeps folders and notes in a single, easily scrollable
   * surface — the mobile equivalent of the web's two-pane notes browser.
   */
  type Row =
    | { kind: "folder"; folder: NoteFolder }
    | { kind: "note"; note: Note };

  const rows: Row[] = [
    ...(mode === "folders" || mode === "notes"
      ? childFolders.map((f) => ({ kind: "folder" as const, folder: f }))
      : []),
    ...(mode === "notes"
      ? notes.map((n) => ({ kind: "note" as const, note: n }))
      : []),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={rows}
        keyExtractor={(row) =>
          row.kind === "folder" ? `f-${row.folder.id}` : `n-${row.note.id}`
        }
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            <SectionTitle
              title="Development Notes"
              subtitle={`${childFolders.length} folder(s) · ${notes.length} note(s)`}
            />

            {/* Breadcrumb */}
            <View style={styles.breadcrumb}>
              <Pressable
                onPress={() => setTrail([])}
                disabled={trail.length === 0}
                hitSlop={8}
                style={styles.crumb}
              >
                <Ionicons
                  name="home-outline"
                  size={15}
                  color={trail.length ? colors.accent : colors.muted}
                />
                <Text
                  style={[
                    typography.bodySm,
                    { color: trail.length ? colors.accent : colors.muted },
                  ]}
                >
                  Root
                </Text>
              </Pressable>

              {trail.map((folder, index) => (
                <React.Fragment key={folder.id}>
                  <Ionicons
                    name="chevron-forward"
                    size={13}
                    color={colors.muted}
                  />
                  <Pressable
                    onPress={() => setTrail((t) => t.slice(0, index + 1))}
                    disabled={index === trail.length - 1}
                    hitSlop={8}
                  >
                    <Text
                      style={[
                        typography.bodySm,
                        {
                          color:
                            index === trail.length - 1
                              ? colors.text
                              : colors.accent,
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

            {isViewer ? (
              <Banner
                tone="warning"
                icon="eye-outline"
                message="View-only mode — notes cannot be changed."
              />
            ) : (
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <Button
                  label="New Note"
                  icon="add"
                  onPress={openCreateNote}
                  style={{ flex: 1 }}
                />
                <Button
                  label="New Folder"
                  icon="folder-outline"
                  variant="outline"
                  onPress={openCreateFolder}
                  style={{ flex: 1 }}
                />
              </View>
            )}

            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search folders and notes…"
            />

            {/* Show/hide folders toggle — the web has the same two panes */}
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <Button
                label="All"
                size="sm"
                variant={mode === "notes" ? "primary" : "outline"}
                onPress={() => setMode("notes")}
                style={{ flex: 1 }}
              />
              <Button
                label="Folders only"
                size="sm"
                variant={mode === "folders" ? "primary" : "outline"}
                onPress={() => setMode("folders")}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        }
        renderItem={({ item }) =>
          item.kind === "folder" ? (
            <Pressable
              onPress={() => setTrail((t) => [...t, item.folder])}
              accessibilityRole="button"
            >
              <Card
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.md,
                }}
              >
                <View
                  style={[
                    styles.folderIcon,
                    {
                      backgroundColor: colors.warningSoft,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Ionicons name="folder" size={19} color={colors.warning} />
                </View>
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: colors.text, flex: 1 },
                  ]}
                >
                  {item.folder.name}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={colors.muted}
                />
                <ActionMenu
                  actions={[
                    {
                      label: "Rename folder",
                      icon: "create-outline",
                      disabled: isViewer,
                      onPress: () => openRenameFolder(item.folder),
                    },
                    {
                      label: "Delete folder",
                      icon: "trash-outline",
                      destructive: true,
                      disabled: isViewer,
                      onPress: () => setPendingDeleteFolder(item.folder),
                    },
                  ]}
                />
              </Card>
            </Pressable>
          ) : (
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
                  <Ionicons
                    name="document-text-outline"
                    size={17}
                    color={colors.accent}
                  />
                  <Text
                    style={[
                      typography.bodyStrong,
                      { color: colors.text, flex: 1 },
                    ]}
                    numberOfLines={2}
                  >
                    {item.note.title}
                  </Text>
                </View>
                {item.note.file ? <Badge label="File" tone="brand" /> : null}
              </View>

              {item.note.content ? (
                <Text
                  style={[
                    typography.bodySm,
                    { color: colors.muted, lineHeight: 20 },
                  ]}
                  numberOfLines={4}
                >
                  {item.note.content}
                </Text>
              ) : null}

              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {item.note.created_at?.slice(0, 10)}
              </Text>

              <View style={styles.actions}>
                {item.note.file ? (
                  <>
                    {/* Open — renders PDF/Excel/image inside the app. */}
                    <Pressable
                      onPress={() => openNote(item.note)}
                      style={[
                        styles.actionBtn,
                        { borderColor: colors.border, borderRadius: radius.md },
                      ]}
                    >
                      <Ionicons
                        name="eye-outline"
                        size={15}
                        color={colors.accent}
                      />
                      <Text
                        style={[typography.caption, { color: colors.accent }]}
                      >
                        Open
                      </Text>
                    </Pressable>

                    {/* Download — the web's download button. */}
                    <Pressable
                      onPress={() => downloadNote(item.note)}
                      disabled={busyFile === item.note.id}
                      style={[
                        styles.actionBtn,
                        { borderColor: colors.border, borderRadius: radius.md },
                      ]}
                    >
                      {busyFile === item.note.id ? (
                        <ActivityIndicator size="small" color={colors.text} />
                      ) : (
                        <>
                          <Ionicons
                            name="download-outline"
                            size={15}
                            color={colors.text}
                          />
                          <Text
                            style={[typography.caption, { color: colors.text }]}
                          >
                            Download
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </>
                ) : null}

                {item.note.content && !isViewer ? (
                  <Pressable
                    onPress={() => openNoteContent(item.note)}
                    style={[
                      styles.actionBtn,
                      { borderColor: colors.border, borderRadius: radius.md },
                    ]}
                  >
                    <Ionicons name="code-outline" size={15} color={colors.text} />
                    <Text style={[typography.caption, { color: colors.text }]}>
                      Code
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => !isViewer && openEditNote(item.note)}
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
                  <Ionicons
                    name="create-outline"
                    size={15}
                    color={colors.text}
                  />
                  <Text style={[typography.caption, { color: colors.text }]}>
                    Edit
                  </Text>
                </Pressable>

                <View style={{ flex: 1 }} />
                <ActionMenu
                  actions={[
                    {
                      label: "Extract ZIP into notes",
                      icon: "archive-outline",
                      disabled:
                        isViewer ||
                        !(item.note.file || "").toLowerCase().endsWith(".zip"),
                      onPress: () => extractZip(item.note),
                    },
                    {
                      label: "Delete note",
                      icon: "trash-outline",
                      destructive: true,
                      disabled: isViewer,
                      onPress: () => setPendingDeleteNote(item.note),
                    },
                  ]}
                />
              </View>
            </Card>
          )
        }
        ListEmptyComponent={
          <EmptyState
            icon="book-outline"
            title="Nothing here yet"
            message={
              currentFolder
                ? "This folder is empty. Create a note or a sub-folder."
                : "Create your first note to start organising your work."
            }
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={
              (foldersState.loading && foldersState.loaded) ||
              (notesState.loading && notesState.loaded)
            }
            onRefresh={refreshAll}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />

      {/* ---- Folder sheet ---- */}
      <BottomSheet
        visible={folderSheet}
        onClose={() => setFolderSheet(false)}
        title={editingFolder ? "Rename Folder" : "New Folder"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setFolderSheet(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editingFolder ? "Rename" : "Create"}
              onPress={saveFolder}
              loading={busy}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Input
          label="Folder name"
          value={folderName}
          onChangeText={setFolderName}
          placeholder="Backend snippets"
          error={folderError}
          autoFocus
          required
        />
        <Text style={[typography.caption, { color: colors.muted }]}>
          It will be created inside{" "}
          <Text style={{ color: colors.accent }}>
            {currentFolder?.name ?? "Root"}
          </Text>
          .
        </Text>
      </BottomSheet>

      {/* ---- Note sheet ---- */}
      <BottomSheet
        visible={noteSheet}
        onClose={() => setNoteSheet(false)}
        title={editingNote ? "Edit Note" : "New Note"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setNoteSheet(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editingNote ? "Save" : "Create"}
              onPress={saveNote}
              loading={busy}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Input
          label="Title"
          value={noteForm.title}
          onChangeText={(t) => setNoteForm((f) => ({ ...f, title: t }))}
          placeholder="Authentication flow notes"
          error={noteErrors.title}
          required
        />
        <TextArea
          label="Content"
          value={noteForm.content}
          onChangeText={(t) => setNoteForm((f) => ({ ...f, content: t }))}
          placeholder="Write your note…"
          style={{ minHeight: 150 }}
        />
        <Select<number | null>
          label="Folder"
          options={[
            ...allFolders.map((f) => ({
              label: f.name,
              value: f.id as number,
              description: f.parent ? "Sub-folder" : "Root folder",
            })),
          ]}
          value={noteForm.folder}
          onChange={(v) => setNoteForm((f) => ({ ...f, folder: v }))}
          placeholder="No folder (root)"
          allowClear
        />
        <FilePickerField
          label="Attachment"
          mode="document"
          file={noteFile}
          onChange={setNoteFile}
          existingUrl={mediaUrl(editingNote?.file ?? null)}
          hint="Attach any file — a ZIP can later be extracted into notes"
        />
      </BottomSheet>

      <ConfirmDialog
        visible={!!pendingDeleteFolder}
        title="Delete this folder?"
        message={`"${pendingDeleteFolder?.name ?? ""}" and every note inside it will be deleted.`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={confirmDeleteFolder}
        onCancel={() => setPendingDeleteFolder(null)}
      />

      <ConfirmDialog
        visible={!!pendingDeleteNote}
        title="Delete this note?"
        message={`"${pendingDeleteNote?.title ?? ""}" will be permanently removed.`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={confirmDeleteNote}
        onCancel={() => setPendingDeleteNote(null)}
      />

      {/*
        * In-app attachment viewer.
        *
        * Replaces the old share-sheet behaviour: PDFs get page navigation +
        * zoom, spreadsheets are parsed into a scrollable table with sheet tabs,
        * and images get pinch-to-zoom — the same three viewers the web admin
        * swaps between for a note attachment.
        */}
      <DocumentViewer
        visible={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? "Attachment"}
        fileType={
          viewing ? (viewing.file ?? "").split(".").pop() : undefined
        }
        url={viewing ? mediaUrl(viewing.file) : null}
        footer={
          viewing ? (
            <Button
              label="Download"
              icon="download-outline"
              variant="outline"
              loading={busyFile === viewing.id}
              onPress={() => downloadNote(viewing)}
              fullWidth
            />
          ) : undefined
        }
      />

      {/* ---- Inline code editor for note text content ---- */}
      <Modal
        visible={!!editingContent}
        animationType="slide"
        onRequestClose={() => setEditingContent(null)}
        statusBarTranslucent
      >
        <View style={[styles.editorRoot, { backgroundColor: colors.background }]}>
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
              onPress={() => setEditingContent(null)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close editor"
              style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>

            <View style={{ flex: 1, marginHorizontal: spacing.sm }}>
              <Text style={[typography.bodyStrong, { color: colors.text }]} numberOfLines={1}>
                {editingContent?.title ?? "Note"}
              </Text>
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {contentDraft.split('\n').length} line(s)
              </Text>
            </View>

            <Pressable
              onPress={saveNoteContent}
              disabled={contentSaving}
              style={[
                styles.editorBtn,
                {
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  backgroundColor: colors.accent,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <Text style={[typography.bodySm, { color: colors.white }]}>
                {contentSaving ? 'Saving…' : 'Save'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={{ padding: spacing.md }}
            keyboardShouldPersistTaps="always"
          >
            <TextInput
              value={contentDraft}
              onChangeText={setContentDraft}
              editable={!isViewer}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              textAlignVertical="top"
              accessibilityLabel={`Edit ${editingContent?.title}`}
              style={[
                typography.monoSm,
                {
                  color: colors.text,
                  backgroundColor: colors.codeBg,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  borderWidth: StyleSheet.hairlineWidth,
                  padding: spacing.md,
                  minHeight: 360,
                  lineHeight: 19,
                  fontSize: 12,
                },
              ]}
            />
            {isViewer ? (
              <Text style={[typography.monoXs, { color: colors.warning, marginTop: spacing.md }]}>
                View-only mode — editing is disabled.
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  breadcrumb: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  crumb: { flexDirection: "row", alignItems: "center", gap: 4 },
  folderIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    minWidth: 74,
    justifyContent: "center",
  },
});
