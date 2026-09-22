import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { faqsApi } from "../../../src/api";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useAuth } from "../../../src/context/AuthProvider";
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
  Input,
  Select,
  TextArea,
} from "../../../src/components/ui";
import type { Faq } from "../../../src/types";

/**
 * FAQs admin — mobile equivalent of the web's `/admin/faqs`.
 *
 * These are the questions rendered in the home page accordion, so everything
 * here is immediately public. Hiding is a soft toggle (is_active) rather than a
 * delete, matching the web manager.
 */
export default function AdminFaqs() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [form, setForm] = useState({
    question: "",
    answer: "",
    order: "0",
    is_active: "yes" as "yes" | "no",
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<Faq | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ question: "", answer: "", order: "0", is_active: "yes" });
    setErrors({});
    setOpen(true);
  };

  const openEdit = (faq: Faq) => {
    setEditing(faq);
    setForm({
      question: faq.question,
      answer: faq.answer,
      order: String(faq.order ?? 0),
      is_active: faq.is_active ? "yes" : "no",
    });
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.question.trim()) next.question = "A question is required.";
    if (!form.answer.trim()) next.answer = "An answer is required.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      question: form.question.trim(),
      answer: form.answer.trim(),
      order: Number(form.order) || 0,
      is_active: form.is_active === "yes",
    };

    const result = await run(
      () => (editing ? faqsApi.update(editing.id, body) : faqsApi.create(body)),
      editing ? "FAQ updated." : "FAQ added.",
    );
    if (result) setOpen(false);
  };

  /** Show/hide without deleting — same soft toggle as the web manager. */
  const toggleActive = (faq: Faq) =>
    run(
      () => faqsApi.update(faq.id, { is_active: !faq.is_active }),
      faq.is_active ? "FAQ hidden from the home page." : "FAQ is now visible.",
    );

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(() => faqsApi.remove(target.id), "FAQ deleted.");
    if (result !== null) setPendingDelete(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <CrudList<Faq>
        key={reloadKey}
        title="FAQs"
        subtitle="Questions shown in the home page accordion"
        // `all` so hidden questions stay listed here and can be re-shown.
        fetcher={() => faqsApi.list(true)}
        keyExtractor={(item) => String(item.id)}
        match={(item, q) =>
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q)
        }
        searchPlaceholder="Search questions…"
        emptyTitle="No FAQs yet"
        emptyMessage="Add the questions visitors usually ask."
        notice={
          isViewer ? (
            <Banner
              tone="warning"
              icon="eye-outline"
              message="View-only mode — FAQs cannot be changed."
            />
          ) : null
        }
        header={
          isViewer ? undefined : (
            <Button label="Add FAQ" icon="add" onPress={openCreate} fullWidth />
          )
        }
        renderItem={(item) => (
          <Card
            variant="vivid"
            accentIndex={0}
            style={{ gap: spacing.sm, opacity: item.is_active ? 1 : 0.6 }}
          >
            <Text style={[typography.bodyStrong, { color: colors.text }]}>
              {item.question}
            </Text>

            {/* Answer preview — the full text is always visible so the admin
                can read exactly what visitors will see. */}
            <Text
              style={[
                typography.bodySm,
                { color: colors.muted, lineHeight: 20 },
              ]}
            >
              {item.answer}
            </Text>

            <View style={styles.rowBetween}>
              <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                <Badge
                  label={item.is_active ? "Visible" : "Hidden"}
                  tone={item.is_active ? "success" : "warning"}
                />
                <Badge label={`order ${item.order}`} />
              </View>
            </View>

            <View style={styles.actions}>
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
                    label: item.is_active
                      ? "Hide from home page"
                      : "Show on home page",
                    icon: item.is_active ? "eye-off-outline" : "eye-outline",
                    disabled: isViewer,
                    onPress: () => toggleActive(item),
                  },
                  {
                    label: "Delete FAQ",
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
        title={editing ? "Edit FAQ" : "New FAQ"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editing ? "Save" : "Add FAQ"}
              onPress={save}
              loading={busy}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Input
          label="Question"
          value={form.question}
          onChangeText={(t) => setForm((f) => ({ ...f, question: t }))}
          placeholder="What services do you offer?"
          error={errors.question}
          required
        />
        <TextArea
          label="Answer"
          value={form.answer}
          onChangeText={(t) => setForm((f) => ({ ...f, answer: t }))}
          placeholder="Write the answer visitors will see when they tap the question."
          error={errors.answer}
          required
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
        <Select<"yes" | "no">
          label="Visibility"
          value={form.is_active}
          onChange={(v) => setForm((f) => ({ ...f, is_active: v }))}
          options={[
            { label: "Visible on home page", value: "yes" },
            { label: "Hidden", value: "no" },
          ]}
        />
      </BottomSheet>

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Delete this FAQ?"
        message={`"${pendingDelete?.question ?? ""}" will be removed from the home page immediately.`}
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
