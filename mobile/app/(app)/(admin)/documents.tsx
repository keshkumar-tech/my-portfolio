import React, { useCallback, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { documentsApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useAuth } from "../../../src/context/AuthProvider";
import { useToast } from "../../../src/context/ToastProvider";
import { useTheme } from "../../../src/theme";
import { downloadFile } from "../../../src/utils/download";
import { CrudList } from "../../../src/components/CrudList";
import {
  ActionMenu,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  DocumentViewer,
  ErrorState,
  FilePickerField,
  Input,
  ListSkeleton,
  PdfCover,
  PillTabs,
  buildFormData,
} from "../../../src/components/ui";
import type { PickedFile } from "../../../src/components/ui";
import type { PersonalDocument } from "../../../src/types";

const DOCS_PER_PAGE = 6;

/**
 * My Documents admin — mobile equivalent of `/admin/documents`.
 *
 * This resource is ADMIN-ONLY, including reads (the backend returns 403 for
 * viewers). The screen therefore expects that 403 and shows the website's
 * friendly "no authority" message instead of a raw error.
 */
export default function AdminDocuments() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer, isAdmin } = useAuth();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalDocument | null>(null);
  const [form, setForm] = useState({ title: "", description: "", order: "0" });
  const [file, setFile] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<PersonalDocument | null>(
    null,
  );
  const [reloadKey, setReloadKey] = useState(0);
  /** The document currently open in the in-app viewer. */
  const [viewing, setViewing] = useState<PersonalDocument | null>(null);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [docQuery, setDocQuery] = useState("");
  const [docTypeFilter, setDocTypeFilter] = useState<"all" | "pdf" | "image">("all");
  const [docPage, setDocPage] = useState(1);
  const [viewerEditing, setViewerEditing] = useState(false);
  const [viewerTitle, setViewerTitle] = useState("");
  const [viewerDescription, setViewerDescription] = useState("");
  const [viewerFile, setViewerFile] = useState<PickedFile | null>(null);
  const [viewerSaving, setViewerSaving] = useState(false);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  const isImageDoc = (item: PersonalDocument) => {
    if (item.file_type) return item.file_type === "image";
    const name = (item.file ?? "").toLowerCase();
    return [".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg", ".avif"].some((ext) => name.endsWith(ext));
  };

  const docsState = useAsync(
    useCallback(() => documentsApi.list(), [reloadKey]),
    [reloadKey],
    { fallbackMessage: "We could not load documents." },
  );
  const allDocs = docsState.data ?? [];
  const { loading, loaded } = docsState;

  const filteredDocs = useMemo(() => {
    const q = docQuery.trim().toLowerCase();
    return allDocs.filter((d) => {
      const matchesType =
        docTypeFilter === "all" ||
        (docTypeFilter === "image" && isImageDoc(d)) ||
        (docTypeFilter === "pdf" && !isImageDoc(d));
      if (!matchesType) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.description || "").toLowerCase().includes(q)
      );
    });
  }, [allDocs, docQuery, docTypeFilter]);

  const totalDocPages = Math.max(1, Math.ceil(filteredDocs.length / DOCS_PER_PAGE));
  const safeDocPage = Math.min(docPage, totalDocPages);
  const docPageItems = filteredDocs.slice(
    (safeDocPage - 1) * DOCS_PER_PAGE,
    safeDocPage * DOCS_PER_PAGE,
  );
  const pdfCount = allDocs.filter((d) => !isImageDoc(d)).length;
  const imageCount = allDocs.filter((d) => isImageDoc(d)).length;

  const openDoc = (item: PersonalDocument) => {
    if (!docUrl(item)) {
      toast.error("This document has no file attached.");
      return;
    }
    setViewing(item);
    setViewerTitle(item.title);
    setViewerDescription(item.description || "");
    setViewerFile(null);
    setViewerEditing(false);
  };

  const saveViewerEdit = async () => {
    if (!viewing) return;
    setViewerSaving(true);
    try {
      const fields = {
        title: viewerTitle.trim(),
        description: viewerDescription.trim(),
      };
      const body = viewerFile ? buildFormData(fields, { field: "file", file: viewerFile }) : fields;
      await documentsApi.update(viewing.id, body as never);
      toast.success("Document updated.");
      setViewerEditing(false);
      setReloadKey((k) => k + 1);
    } catch {
      toast.error("Could not update document.");
    } finally {
      setViewerSaving(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", description: "", order: "0" });
    setFile(null);
    setErrors({});
    setOpen(true);
  };

  const openEdit = (item: PersonalDocument) => {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description || "",
      order: String(item.order ?? 0),
    });
    setFile(null);
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.title.trim()) next.title = "A title is required.";
    if (!editing && !file) next.file = "Please choose a file to upload.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const fields = {
      title: form.title.trim(),
      description: form.description.trim(),
      order: Number(form.order) || 0,
    };
    const body = file ? buildFormData(fields, { field: "file", file }) : fields;

    const result = await run(
      () =>
        editing
          ? documentsApi.update(editing.id, body as FormData)
          : documentsApi.create(body as FormData),
      editing ? "Document updated." : "Document uploaded.",
    );
    if (result) setOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => documentsApi.remove(target.id),
      "Document deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  /** Absolute URL of a document's file, whichever field carries it. */
  const docUrl = (item: PersonalDocument) =>
    item.preview_url ?? item.file_url ?? mediaUrl(item.file);

  /** Download button — the web's `<a download>` equivalent. */
  const downloadDoc = async (item: PersonalDocument) => {
    setDownloading(item.id);
    try {
      const url = docUrl(item);
      const result = await downloadFile(url, {
        fallbackName: item.file?.split("/").pop() ?? item.title,
        dialogTitle: item.title,
      });
      if (!result) {
        toast.error("Could not download the file. Please try again.");
        return;
      }
      toast.success(`Saved ${result.name}`);
    } finally {
      setDownloading(null);
    }
  };

  /* ---- Viewers are refused by the API; mirror that in the UI ---- */
  if (!isAdmin) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: colors.background, padding: spacing.xl },
        ]}
      >
        <View
          style={[
            styles.lockCircle,
            { backgroundColor: colors.warningSoft, borderRadius: radius.pill },
          ]}
        >
          <Ionicons
            name="lock-closed-outline"
            size={30}
            color={colors.warning}
          />
        </View>
        <Text
          style={[typography.h4, { color: colors.text, textAlign: "center" }]}
        >
          You don't have authority to view these documents
        </Text>
        <Text
          style={[
            typography.bodySm,
            {
              color: colors.muted,
              textAlign: "center",
              lineHeight: 21,
              marginTop: spacing.sm,
            },
          ]}
        >
          Personal documents are private and can only be opened by the super
          admin account. If you need access, ask an administrator to change your
          role.
        </Text>
        {isViewer ? (
          <View style={{ marginTop: spacing.lg, width: "100%" }}>
            <Banner
              tone="warning"
              icon="eye-outline"
              message="Your account is in view-only mode."
            />
          </View>
        ) : null}
      </View>
    );
  }

  if (docsState.loading && !docsState.loaded) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ListSkeleton count={4} height={90} />
      </View>
    );
  }

  if (docsState.error && !allDocs.length) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState
          message={docsState.error}
          isNetworkError={docsState.isNetworkError}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={docPageItems}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            <SectionTitle
              title="My Documents"
              subtitle="Private files — visible to admins only"
            />

            <View style={{ flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" }}>
              <View style={{ flex: 1, minWidth: 140 }}>
                <SearchBar
                  value={docQuery}
                  onChangeText={(t) => { setDocQuery(t); setDocPage(1); }}
                  placeholder="Search documents…"
                />
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center", flexWrap: "wrap" }}>
              <PillTabs
                tabs={[
                  { label: "All", value: "all" as const, count: allDocs.length },
                  { label: "PDFs", value: "pdf" as const, count: pdfCount },
                  { label: "Images", value: "image" as const, count: imageCount },
                ]}
                value={docTypeFilter}
                onChange={(v) => { setDocTypeFilter(v as typeof docTypeFilter); setDocPage(1); }}
              />
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {filteredDocs.length} of {allDocs.length}
              </Text>
            </View>

            <Button
              label="Upload Document"
              icon="add"
              onPress={openCreate}
              fullWidth
            />
          </View>
        }
        renderItem={({ item }) => {
          const uri = mediaUrl(item.file_url ?? item.file);
          return (
            <Card variant="vivid" accentIndex={0} padded={false} style={{ overflow: "hidden" }}>
              {item.file_type === "image" && uri ? (
                <Image
                  source={{ uri }}
                  style={[styles.preview, { backgroundColor: colors.surface }]}
                  resizeMode="cover"
                />
              ) : item.file_type === "pdf" && uri ? (
                <PdfCover url={uri} height={styles.preview.height} />
              ) : (
                <View
                  style={[
                    styles.previewPlaceholder,
                    { backgroundColor: colors.surface, gap: spacing.xs },
                  ]}
                >
                  <Ionicons
                    name="document-outline"
                    size={30}
                    color={colors.accent}
                  />
                  <Badge label={(item.file_type || "file").toUpperCase()} tone="brand" />
                </View>
              )}

              <View style={{ padding: spacing.lg, gap: spacing.xs }}>
                <Text style={[typography.h4, { color: colors.text }]}>
                  {item.title}
                </Text>
                {item.description ? (
                  <Text
                    style={[typography.bodySm, { color: colors.muted }]}
                    numberOfLines={2}
                  >
                    {item.description}
                  </Text>
                ) : null}
                <Text style={[typography.monoXs, { color: colors.muted }]}>
                  {item.file.split("/").pop()} · #{item.order}
                </Text>

                <View style={[styles.actions, { marginTop: spacing.sm }]}>
                  <Pressable
                    onPress={() => openDoc(item)}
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

                  <Pressable
                    onPress={() => downloadDoc(item)}
                    disabled={downloading === item.id}
                    style={[
                      styles.actionBtn,
                      {
                        borderColor: colors.border,
                        borderRadius: radius.md,
                        opacity: downloading === item.id ? 0.5 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="download-outline"
                      size={15}
                      color={colors.text}
                    />
                    <Text
                      style={[typography.caption, { color: colors.text }]}
                    >
                      {downloading === item.id ? "…" : "Download"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => openEdit(item)}
                    style={[
                      styles.actionBtn,
                      { borderColor: colors.border, borderRadius: radius.md },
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

                  <ActionMenu
                    actions={[
                      {
                        label: "Download file",
                        icon: "download-outline",
                        onPress: () => downloadDoc(item),
                      },
                      {
                        label: "Delete document",
                        icon: "trash-outline",
                        destructive: true,
                        onPress: () => setPendingDelete(item),
                      },
                    ]}
                  />
                </View>
              </View>
            </Card>
          );
        }}
        ListFooterComponent={
          totalDocPages > 1 ? (
            <View style={{ marginTop: spacing.lg }}>
              <Pagination
                page={docPage}
                totalPages={totalDocPages}
                onChange={setDocPage}
              />
            </View>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="document-outline"
            title={allDocs.length === 0 ? "No documents yet" : "No matching documents"}
            message={
              allDocs.length === 0
                ? "Upload marksheets, ID cards or any private file."
                : "Try a different search term or filter."
            }
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => documentsApi.list().then(() => setReloadKey((k) => k + 1))}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Document" : "Upload Document"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editing ? "Save" : "Upload"}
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
          placeholder="Aadhaar Card"
          error={errors.title}
          required
        />
        <Input
          label="Description"
          value={form.description}
          onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
          placeholder="Optional note"
        />
        <Input
          label="Display order"
          value={form.order}
          onChangeText={(t) =>
            setForm((f) => ({ ...f, order: t.replace(/[^0-9]/g, "") }))
          }
          keyboardType="number-pad"
        />
        <FilePickerField
          label="Document file"
          mode="document"
          docTypes={["image/*", "application/pdf"]}
          file={file}
          onChange={setFile}
          existingUrl={mediaUrl(editing?.file ?? null)}
          hint="Image or PDF"
          error={errors.file}
          required={!editing}
        />
      </BottomSheet>

      {/* ---- In-app viewer (PDF pages / Excel table / image zoom) ---- */}
      <DocumentViewer
        visible={!!viewing}
        onClose={() => { setViewing(null); setViewerEditing(false); }}
        url={viewing ? docUrl(viewing) : null}
        title={viewing?.title ?? ""}
        fileType={viewing?.file_type}
        footer={
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button
              label="Download"
              icon="download-outline"
              variant="outline"
              onPress={() => viewing && downloadDoc(viewing)}
              loading={!!viewing && downloading === viewing.id}
              style={{ flex: 1 }}
            />
            <Button
              label={viewerEditing ? 'Saving…' : 'Edit'}
              icon={viewerEditing ? 'save-outline' : 'create-outline'}
              onPress={() => {
                if (viewerEditing) {
                  saveViewerEdit();
                } else {
                  setViewerEditing(true);
                }
              }}
              loading={viewerSaving}
              style={{ flex: 1 }}
            />
          </View>
        }
      />

      {/* ---- Inline edit form inside viewer ---- */}
      {viewing && viewerEditing ? (
        <BottomSheet
          visible={viewerEditing}
          onClose={() => setViewerEditing(false)}
          title="Edit Document"
          footer={
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => setViewerEditing(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Save"
                onPress={saveViewerEdit}
                loading={viewerSaving}
                style={{ flex: 1 }}
              />
            </View>
          }
        >
          <Input
            label="Title"
            value={viewerTitle}
            onChangeText={setViewerTitle}
            placeholder="Document title"
            error={!viewerTitle.trim() ? 'Title is required' : undefined}
          />
          <Input
            label="Description"
            value={viewerDescription}
            onChangeText={setViewerDescription}
            placeholder="Optional note"
          />
          <FilePickerField
            label="Replace file (optional)"
            mode="document"
            docTypes={["image/*", "application/pdf"]}
            file={viewerFile}
            onChange={setViewerFile}
            existingUrl={docUrl(viewing)}
            hint="Choose a new PDF or image to replace"
          />
        </BottomSheet>
      ) : null}

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Delete this document?"
        message={`"${pendingDelete?.title ?? ""}" will be permanently removed.`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  lockCircle: {
    width: 66,
    height: 66,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  preview: { width: "100%", height: 170 },
  previewPlaceholder: {
    width: "100%",
    height: 130,
    alignItems: "center",
    justifyContent: "center",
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
