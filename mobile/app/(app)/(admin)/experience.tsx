import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { experienceApi } from "../../../src/api";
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
  DatePicker,
  ExperienceListSkeleton,
  Input,
  SwitchField,
  TextArea,
} from "../../../src/components/ui";
import type { Experience } from "../../../src/types";

/** Experience admin — mobile equivalent of `/admin/experience`. */
export default function AdminExperience() {
  const { colors, spacing, typography } = useTheme();
  const { isViewer } = useAuth();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Experience | null>(null);
  const [form, setForm] = useState({
    company: "",
    role: "",
    start_date: null as string | null,
    end_date: null as string | null,
    is_current: false,
    description: "",
    order: "0",
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<Experience | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      company: "",
      role: "",
      start_date: null,
      end_date: null,
      is_current: false,
      description: "",
      order: "0",
    });
    setErrors({});
    setOpen(true);
  };

  const openEdit = (item: Experience) => {
    setEditing(item);
    setForm({
      company: item.company,
      role: item.role,
      start_date: item.start_date,
      end_date: item.end_date,
      is_current: item.is_current,
      description: item.description || "",
      order: String(item.order ?? 0),
    });
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.company.trim()) next.company = "A company name is required.";
    if (!form.role.trim()) next.role = "A role title is required.";
    if (!form.start_date) next.start_date = "A start date is required.";
    if (!form.is_current && !form.end_date)
      next.end_date = "Provide an end date, or mark this as your current role.";
    if (!form.description.trim())
      next.description = "A description is required.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      company: form.company.trim(),
      role: form.role.trim(),
      start_date: form.start_date,
      // The API expects null (not an empty string) when the role is current.
      end_date: form.is_current ? null : form.end_date,
      is_current: form.is_current,
      description: form.description.trim(),
      order: Number(form.order) || 0,
    };

    const result = await run(
      () =>
        editing
          ? experienceApi.update(editing.id, body)
          : experienceApi.create(body),
      editing ? "Experience updated." : "Experience added.",
    );
    if (result) setOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => experienceApi.remove(target.id),
      "Experience deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <CrudList<Experience>
        key={reloadKey}
        title="Experience"
        subtitle="Roles shown on the public Experience timeline"
        fetcher={() => experienceApi.list()}
        keyExtractor={(item) => String(item.id)}
        match={(item, q) =>
          item.company.toLowerCase().includes(q) ||
          item.role.toLowerCase().includes(q) ||
          (item.description || "").toLowerCase().includes(q)
        }
        searchPlaceholder="Search company or role…"
        emptyTitle="No experience yet"
        emptyMessage="Add your first role to build the timeline."
        loadingSkeleton={<ExperienceListSkeleton variant="admin" count={3} />}
        notice={
          isViewer ? (
            <Banner
              tone="warning"
              icon="eye-outline"
              message="View-only mode — experience cannot be changed."
            />
          ) : null
        }
        header={
          isViewer ? undefined : (
            <Button
              label="Add Experience"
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
                {item.role}
              </Text>
              {item.is_current ? (
                <Badge label="Current" tone="success" />
              ) : null}
            </View>
            <Text style={[typography.bodySm, { color: colors.accent }]}>
              {item.company}
            </Text>
            <Text style={[typography.monoXs, { color: colors.muted }]}>
              {item.start_date} —{" "}
              {item.is_current ? "Present" : item.end_date || "—"}
            </Text>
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
                    label: "Delete experience",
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
        title={editing ? "Edit Experience" : "New Experience"}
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
          label="Job title / role"
          value={form.role}
          onChangeText={(t) => setForm((f) => ({ ...f, role: t }))}
          placeholder="Full Stack Developer"
          error={errors.role}
          required
        />
        <Input
          label="Company"
          value={form.company}
          onChangeText={(t) => setForm((f) => ({ ...f, company: t }))}
          placeholder="Acme Corp"
          error={errors.company}
          required
        />
        <DatePicker
          label="Start date"
          value={form.start_date}
          onChange={(v) => setForm((f) => ({ ...f, start_date: v }))}
          error={errors.start_date}
          required
          allowClear={false}
        />
        <SwitchField
          label="I currently work here"
          value={form.is_current}
          onChange={(v) =>
            setForm((f) => ({
              ...f,
              is_current: v,
              end_date: v ? null : f.end_date,
            }))
          }
        />
        {!form.is_current ? (
          <DatePicker
            label="End date"
            value={form.end_date}
            onChange={(v) => setForm((f) => ({ ...f, end_date: v }))}
            error={errors.end_date}
            required
            allowClear={false}
          />
        ) : null}
        <TextArea
          label="Description"
          value={form.description}
          onChangeText={(t) => setForm((f) => ({ ...f, description: t }))}
          placeholder="What did you work on?"
          error={errors.description}
          required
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
        title="Delete this experience?"
        message={`"${pendingDelete?.role ?? ""}" at ${pendingDelete?.company ?? ""} will be removed.`}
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
