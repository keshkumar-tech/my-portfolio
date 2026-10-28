import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { educationApi } from "../../../src/api";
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
import type { Education, EducationLevel } from "../../../src/types";

/** Human labels for the level choices (mirror the Django model). */
const LEVEL_OPTIONS: { label: string; value: EducationLevel }[] = [
  { label: "Graduation / B.Tech", value: "graduation" },
  { label: "Class XII (12th)", value: "class12" },
  { label: "Class X (10th)", value: "class10" },
  { label: "Diploma", value: "diploma" },
  { label: "Post Graduation", value: "postgraduation" },
  { label: "Other", value: "other" },
];

const EMPTY_FORM = {
  level: "other" as EducationLevel,
  degree: "",
  institute: "",
  board: "",
  location: "",
  start_year: "",
  end_year: "",
  score: "",
  description: "",
  order: "0",
};

/** Combine the two year fields into one readable period. */
function periodOf(item: Education): string {
  if (item.start_year && item.end_year)
    return `${item.start_year} — ${item.end_year}`;
  return item.start_year || item.end_year || "";
}

/** Education admin — mobile equivalent of `/admin/education`. */
export default function AdminEducation() {
  const { colors, spacing, typography } = useTheme();
  const { isViewer } = useAuth();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Education | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<Education | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setOpen(true);
  };

  const openEdit = (item: Education) => {
    setEditing(item);
    setForm({
      level: item.level,
      degree: item.degree,
      institute: item.institute,
      board: item.board || "",
      location: item.location || "",
      start_year: item.start_year || "",
      end_year: item.end_year || "",
      score: item.score || "",
      description: item.description || "",
      order: String(item.order ?? 0),
    });
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.degree.trim())
      next.degree = "A degree / qualification is required.";
    if (!form.institute.trim())
      next.institute = "An institute name is required.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      level: form.level,
      degree: form.degree.trim(),
      institute: form.institute.trim(),
      board: form.board.trim(),
      location: form.location.trim(),
      start_year: form.start_year.trim(),
      end_year: form.end_year.trim(),
      score: form.score.trim(),
      description: form.description.trim(),
      order: Number(form.order) || 0,
    };

    const result = await run(
      () =>
        editing
          ? educationApi.update(editing.id, body)
          : educationApi.create(body),
      editing ? "Education updated." : "Education added.",
    );
    if (result) setOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => educationApi.remove(target.id),
      "Education deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <CrudList<Education>
        key={reloadKey}
        title="Education"
        subtitle="10th, 12th and graduation shown on the public Education page"
        fetcher={() => educationApi.list()}
        keyExtractor={(item) => String(item.id)}
        match={(item, q) =>
          item.degree.toLowerCase().includes(q) ||
          item.institute.toLowerCase().includes(q) ||
          (item.score || "").toLowerCase().includes(q)
        }
        searchPlaceholder="Search degree or institute…"
        emptyTitle="No education yet"
        emptyMessage="Add your 10th, 12th and graduation details."
        notice={
          isViewer ? (
            <Banner
              tone="warning"
              icon="eye-outline"
              message="View-only mode — education cannot be changed."
            />
          ) : null
        }
        header={
          isViewer ? undefined : (
            <Button
              label="Add Education"
              icon="add"
              onPress={openCreate}
              fullWidth
            />
          )
        }
        renderItem={(item) => (
          <Card variant="vivid" accentIndex={0} style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text style={[typography.h4, { color: colors.text, flex: 1 }]}>
                {item.degree}
              </Text>
              <Badge label={item.level_display} tone="brand" />
            </View>
            <Text style={[typography.bodySm, { color: colors.accent }]}>
              {item.institute}
            </Text>
            {periodOf(item) ? (
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {periodOf(item)}
              </Text>
            ) : null}
            {item.board || item.location ? (
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {[item.board, item.location].filter(Boolean).join(" · ")}
              </Text>
            ) : null}
            {item.score ? (
              <Text style={[typography.bodySm, { color: colors.text }]}>
                {item.score}
              </Text>
            ) : null}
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

            <View style={styles.actions}>
              <Pressable
                onPress={() => !isViewer && openEdit(item)}
                disabled={isViewer}
                style={[
                  styles.actionBtn,
                  { borderColor: colors.border, opacity: isViewer ? 0.4 : 1 },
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
                    label: "Delete education",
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
        title={editing ? "Edit Education" : "New Education"}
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
        <Select
          label="Level"
          options={LEVEL_OPTIONS}
          value={form.level}
          onChange={(v) => setForm((f) => ({ ...f, level: v }))}
        />
        <Input
          label="Degree / Qualification"
          value={form.degree}
          onChangeText={(t) => setForm((f) => ({ ...f, degree: t }))}
          placeholder="B.Tech, Class XII"
          error={errors.degree}
          required
        />
        <Input
          label="Institute / School / University"
          value={form.institute}
          onChangeText={(t) => setForm((f) => ({ ...f, institute: t }))}
          placeholder="Dr. A.P.J. Abdul Kalam Technical University"
          error={errors.institute}
          required
        />
        <Input
          label="Board (optional)"
          value={form.board}
          onChangeText={(t) => setForm((f) => ({ ...f, board: t }))}
          placeholder="CBSE / U.P. Board"
        />
        <Input
          label="Location (optional)"
          value={form.location}
          onChangeText={(t) => setForm((f) => ({ ...f, location: t }))}
          placeholder="Lucknow"
        />
        <Input
          label="Start year"
          value={form.start_year}
          onChangeText={(t) =>
            setForm((f) => ({ ...f, start_year: t.replace(/[^0-9]/g, "") }))
          }
          placeholder="2021"
          keyboardType="number-pad"
        />
        <Input
          label="End year"
          value={form.end_year}
          onChangeText={(t) =>
            setForm((f) => ({ ...f, end_year: t.replace(/[^0-9]/g, "") }))
          }
          placeholder="2025"
          keyboardType="number-pad"
        />
        <Input
          label="Score (CGPA / Percentage)"
          value={form.score}
          onChangeText={(t) => setForm((f) => ({ ...f, score: t }))}
          placeholder="CGPA: 7.99 or 78.4%"
        />
        <TextArea
          label="Description (optional)"
          value={form.description}
          onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
          placeholder="Any extra detail about this qualification"
        />
        <Input
          label="Display order"
          value={form.order}
          onChangeText={(t) =>
            setForm((f) => ({ ...f, order: t.replace(/[^0-9]/g, "") }))
          }
          keyboardType="number-pad"
        />
      </BottomSheet>

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Delete this education entry?"
        message={`"${pendingDelete?.degree ?? ""}" at ${pendingDelete?.institute ?? ""} will be removed.`}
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
    borderRadius: 8,
  },
});
