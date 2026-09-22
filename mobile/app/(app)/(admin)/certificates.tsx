import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { certificatesApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import { useToast } from "../../../src/context/ToastProvider";
import { downloadFile } from "../../../src/utils/download";
import { CrudList } from "../../../src/components/CrudList";
import {
  ActionMenu,
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  DatePicker,
  DocumentViewer,
  FilePickerField,
  Input,
  TextArea,
  buildFormData,
} from "../../../src/components/ui";
import type { PickedFile } from "../../../src/components/ui";
import type { Certificate } from "../../../src/types";

/**
 * Certificates & Achievements admin — mobile equivalent of `/admin/certificates`.
 *
 * The backend auto-converts an uploaded PDF to a PNG (see
 * CertificateSerializer._convert_pdf_to_image), so the mobile picker accepts
 * PDFs exactly like the website's file input does.
 */
export default function AdminCertificates() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Certificate | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    date: null as string | null,
    order: "0",
  });
  const [image, setImage] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<Certificate | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  /** Certificate open in the full-size zoom viewer. */
  const [viewing, setViewing] = useState<Certificate | null>(null);
  const [downloading, setDownloading] = useState<number | null>(null);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  /** Certificate image URL (the backend converts uploads to an image). */
  const imageUrl = (item: Certificate) => mediaUrl(item.image);

  /** Download — the web's certificate card offers this alongside Edit. */
  const downloadImage = async (item: Certificate) => {
    setDownloading(item.id);
    try {
      const result = await downloadFile(imageUrl(item), {
        fallbackName: `${item.title}.png`,
        dialogTitle: item.title,
      });
      if (!result) {
        toast.error("Could not download the image. Please try again.");
        return;
      }
      toast.success(`Saved ${result.name}`);
    } finally {
      setDownloading(null);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", description: "", date: null, order: "0" });
    setImage(null);
    setErrors({});
    setOpen(true);
  };

  const openEdit = (item: Certificate) => {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description || "",
      date: item.date,
      order: String(item.order ?? 0),
    });
    setImage(null);
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.title.trim()) next.title = "A title is required.";
    if (!form.date) next.date = "A date is required.";
    if (!editing && !image) next.image = "Please choose an image or PDF.";
    setErrors(next);
    if (Object.keys(next).length) return;

    // The `image` field is required by the model, so it is always sent when a
    // new file was picked; otherwise the existing one is left untouched.
    const fields = {
      title: form.title.trim(),
      description: form.description.trim(),
      date: form.date,
      order: Number(form.order) || 0,
    };
    const body = image
      ? buildFormData(fields, { field: "image", file: image })
      : fields;

    const result = await run(
      () =>
        editing
          ? certificatesApi.update(editing.id, body as FormData)
          : certificatesApi.create(body as FormData),
      editing ? "Certificate updated." : "Certificate added.",
    );
    if (result) setOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => certificatesApi.remove(target.id),
      "Certificate deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <CrudList<Certificate>
        key={reloadKey}
        title="Certificates & Achievements"
        subtitle="Certifications shown on the public Achievements page"
        fetcher={() => certificatesApi.list()}
        keyExtractor={(item) => String(item.id)}
        match={(item, q) =>
          item.title.toLowerCase().includes(q) ||
          (item.description || "").toLowerCase().includes(q) ||
          (item.date || "").includes(q)
        }
        searchPlaceholder="Search certificates…"
        emptyTitle="No certificates yet"
        emptyMessage="Upload your first certificate image or PDF."
        notice={
          isViewer ? (
            <Banner
              tone="warning"
              icon="eye-outline"
              message="View-only mode — certificates cannot be changed."
            />
          ) : null
        }
        header={
          isViewer ? undefined : (
            <Button
              label="Add Certificate"
              icon="add"
              onPress={openCreate}
              fullWidth
            />
          )
        }
        renderItem={(item) => {
          const uri = mediaUrl(item.image);
          return (
            <Card variant="vivid" accentIndex={0} padded={false} style={{ overflow: "hidden" }}>
              {uri ? (
                /* Tapping the preview opens the full-size zoom viewer, which
                   is what the web's certificate card does. */
                <Pressable
                  onPress={() => setViewing(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.title} full size`}
                >
                  <Image
                    source={{ uri }}
                    style={[styles.image, { backgroundColor: colors.surface }]}
                    resizeMode="cover"
                  />
                </Pressable>
              ) : null}
              <View style={{ padding: spacing.lg, gap: spacing.xs }}>
                <Text style={[typography.h4, { color: colors.text }]}>
                  {item.title}
                </Text>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={13}
                    color={colors.accent}
                  />
                  <Text style={[typography.monoXs, { color: colors.accent }]}>
                    {item.date}
                  </Text>
                </View>
                {item.description ? (
                  <Text
                    style={[
                      typography.bodySm,
                      { color: colors.muted, lineHeight: 20 },
                    ]}
                    numberOfLines={3}
                  >
                    {item.description}
                  </Text>
                ) : null}

                <View style={[styles.actions, { marginTop: spacing.sm }]}>
                  {/* View — full-screen zoom (the reported "can't zoom" gap) */}
                  <Pressable
                    onPress={() => setViewing(item)}
                    disabled={!uri}
                    style={[
                      styles.actionBtn,
                      {
                        borderColor: colors.border,
                        borderRadius: radius.md,
                        opacity: uri ? 1 : 0.4,
                      },
                    ]}
                  >
                    <Ionicons
                      name="expand-outline"
                      size={15}
                      color={colors.accent}
                    />
                    <Text
                      style={[typography.caption, { color: colors.accent }]}
                    >
                      View
                    </Text>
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
                        label: "Download image",
                        icon: "download-outline",
                        onPress: () => downloadImage(item),
                      },
                      {
                        label: "Delete certificate",
                        icon: "trash-outline",
                        destructive: true,
                        disabled: isViewer,
                        onPress: () => setPendingDelete(item),
                      },
                    ]}
                  />
                </View>
              </View>
            </Card>
          );
        }}
      />

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Certificate" : "New Certificate"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editing ? "Save" : "Add"}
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
          placeholder="AWS Certified Developer"
          error={errors.title}
          required
        />
        <TextArea
          label="Description"
          value={form.description}
          onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
          placeholder="Optional details"
        />
        <DatePicker
          label="Date"
          value={form.date}
          onChange={(v) => setForm((f) => ({ ...f, date: v }))}
          error={errors.date}
          required
          allowClear={false}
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
          label="Certificate image"
          mode="document"
          docTypes={["image/*", "application/pdf"]}
          file={image}
          onChange={setImage}
          existingUrl={mediaUrl(editing?.image ?? null)}
          hint="Image or PDF — PDFs are converted to an image by the server"
          error={errors.image}
          required={!editing}
        />
      </BottomSheet>

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Delete this certificate?"
        message={`"${pendingDelete?.title ?? ""}" will be removed from the portfolio.`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/*
       * Full-screen zoom viewer.
       * The web shows the certificate image at its natural size in a lightbox so
       * long certificates stay readable; this is the native equivalent
       * (pinch-to-zoom + double-tap + pan).
       */}
      <DocumentViewer
        visible={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? "Certificate"}
        // Certificate images are PNG/JPG on the backend; fileType keeps the
        // viewer on the zoomable image path.
        fileType={
          viewing ? (viewing.image ?? "").split(".").pop() : undefined
        }
        url={viewing ? imageUrl(viewing) : null}
        footer={
          viewing && !isViewer ? (
            <Button
              label="Download"
              icon="download-outline"
              variant="outline"
              loading={downloading === viewing.id}
              onPress={() => downloadImage(viewing)}
              fullWidth
            />
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: "100%", height: 170 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
