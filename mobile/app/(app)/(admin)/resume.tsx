import React, { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { resumesApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useAuth } from "../../../src/context/AuthProvider";
import { useToast } from "../../../src/context/ToastProvider";
import { useTheme } from "../../../src/theme";
import { CrudList } from "../../../src/components/CrudList";
import {
  ActionMenu,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  FilePickerField,
  Input,
  SwitchField,
  buildFormData,
} from "../../../src/components/ui";
import type { PickedFile } from "../../../src/components/ui";
import type { Resume } from "../../../src/types";

/**
 * My Resume admin — mobile equivalent of `/admin/resume`.
 *
 * Full CRUD plus download/open. On web the resume opens in a new tab; on
 * Android the correct equivalent is to download the file to the app's cache
 * and hand it to the system share/open sheet, so the user can view it in any
 * PDF app or save it to Drive. `is_primary` marks the CV used by the public
 * "Resume" button, same as the website.
 */
export default function AdminResume() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Resume | null>(null);
  const [form, setForm] = useState({ title: "", is_primary: false });
  const [file, setFile] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<Resume | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [downloading, setDownloading] = useState<number | null>(null);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", is_primary: false });
    setFile(null);
    setErrors({});
    setOpen(true);
  };

  const openEdit = (item: Resume) => {
    setEditing(item);
    setForm({ title: item.title, is_primary: item.is_primary });
    setFile(null);
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.title.trim()) next.title = "A title is required.";
    if (!editing && !file) next.file = "Please choose a PDF or document file.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const fields = { title: form.title.trim(), is_primary: form.is_primary };
    const body = file ? buildFormData(fields, { field: "file", file }) : fields;

    const result = await run(
      () =>
        editing
          ? resumesApi.update(editing.id, body as FormData)
          : resumesApi.create(body as FormData),
      editing ? "Resume updated." : "Resume uploaded.",
    );
    if (result) setOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => resumesApi.remove(target.id),
      "Resume deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  /** Downloads the file then opens the system viewer / share sheet. */
  const openFile = async (item: Resume) => {
    const url = mediaUrl(item.file);
    if (!url) {
      toast.error("This resume has no file attached.");
      return;
    }

    setDownloading(item.id);
    try {
      const target = `${FileSystem.cacheDirectory}${item.file.split("/").pop() ?? "resume"}`;

      // Re-use an already-downloaded copy when the API returns a local uri.
      const downloaded = url.startsWith("file://")
        ? { uri: url, status: 200 }
        : await FileSystem.downloadAsync(url, target);

      if (downloaded.status !== 200) {
        throw new Error(`Download failed (${downloaded.status}).`);
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, {
          mimeType: "application/pdf",
          dialogTitle: item.title,
        });
      } else {
        // No share sheet (rare) — fall back to the system browser.
        await Linking.openURL(url);
      }
    } catch (e) {
      toast.error(
        e instanceof Error && e.message.includes("Download failed")
          ? "Could not download the file. Please try again."
          : "Could not open the file.",
      );
    } finally {
      setDownloading(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <CrudList<Resume>
        key={reloadKey}
        title="My Resume"
        subtitle="CV files offered on the public portfolio"
        fetcher={() => resumesApi.list()}
        keyExtractor={(item) => String(item.id)}
        match={(item, q) => item.title.toLowerCase().includes(q)}
        searchPlaceholder="Search resumes…"
        emptyTitle="No resumes uploaded"
        emptyMessage="Upload a PDF and mark it primary to power the Resume button."
        notice={
          isViewer ? (
            <Banner
              tone="warning"
              icon="eye-outline"
              message="View-only mode — resumes cannot be changed."
            />
          ) : null
        }
        header={
          isViewer ? undefined : (
            <Button
              label="Upload Resume"
              icon="add"
              onPress={openCreate}
              fullWidth
            />
          )
        }
        renderItem={(item) => (
          <Card variant="vivid" accentIndex={0} style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text
                style={[typography.bodyStrong, { color: colors.text, flex: 1 }]}
              >
                {item.title}
              </Text>
              {item.is_primary ? (
                <Badge label="Primary" tone="success" />
              ) : null}
            </View>

            <Text
              style={[typography.monoXs, { color: colors.muted }]}
              numberOfLines={1}
            >
              {item.file.split("/").pop()}
            </Text>
            <Text style={[typography.monoXs, { color: colors.muted }]}>
              Uploaded {item.uploaded_at?.slice(0, 10)}
            </Text>

            <View style={styles.actions}>
              <Pressable
                onPress={() => openFile(item)}
                disabled={downloading === item.id}
                style={[
                  styles.actionBtn,
                  { borderColor: colors.border, borderRadius: radius.md },
                ]}
              >
                {downloading === item.id ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <>
                    <Ionicons
                      name="download-outline"
                      size={15}
                      color={colors.accent}
                    />
                    <Text
                      style={[typography.caption, { color: colors.accent }]}
                    >
                      Open
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => !isViewer && openEdit(item)}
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
                <Ionicons name="create-outline" size={15} color={colors.text} />
                <Text style={[typography.caption, { color: colors.text }]}>
                  Edit
                </Text>
              </Pressable>

              <View style={{ flex: 1 }} />
              <ActionMenu
                actions={[
                  {
                    label: item.is_primary ? "Already primary" : "Make primary",
                    icon: "star-outline",
                    disabled: isViewer || item.is_primary,
                    onPress: () =>
                      run(
                        () => resumesApi.update(item.id, { is_primary: true }),
                        "Primary resume updated.",
                      ),
                  },
                  {
                    label: "Delete resume",
                    icon: "trash-outline",
                    destructive: true,
                    disabled: isViewer,
                    onPress: () => setPendingDelete(item),
                  },
                ]}
              />
            </View>
          </Card>
        )}
      />

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Resume" : "Upload Resume"}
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
          placeholder="Full Stack Developer CV"
          error={errors.title}
          required
        />
        <FilePickerField
          label="Resume file"
          mode="document"
          docTypes={["application/pdf", "*/*"]}
          file={file}
          onChange={setFile}
          existingUrl={mediaUrl(editing?.file ?? null)}
          hint="PDF recommended"
          error={errors.file}
          required={!editing}
        />
        <SwitchField
          label="Primary resume"
          hint="Shown as the default CV on the public site"
          value={form.is_primary}
          onChange={(v) => setForm((f) => ({ ...f, is_primary: v }))}
        />
      </BottomSheet>

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Delete this resume?"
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
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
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
