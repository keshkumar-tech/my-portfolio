import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { skillsApi } from "../../../src/api";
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
} from "../../../src/components/ui";
import type { Skill, SkillCategory } from "../../../src/types";

/** The exact category choices from the Django model. */
const CATEGORY_OPTIONS: { label: string; value: SkillCategory }[] = [
  { label: "Programming Language", value: "language" },
  { label: "Frontend", value: "frontend" },
  { label: "Backend", value: "backend" },
  { label: "Database", value: "database" },
  { label: "Tool / Platform", value: "tool" },
  { label: "Other", value: "other" },
];

/** Skills admin — mobile equivalent of `/admin/skills`. */
export default function AdminSkills() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Skill | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "other" as SkillCategory,
    icon: "",
    proficiency: "80",
    order: "0",
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<Skill | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      category: "other",
      icon: "",
      proficiency: "80",
      order: "0",
    });
    setErrors({});
    setOpen(true);
  };

  const openEdit = (skill: Skill) => {
    setEditing(skill);
    setForm({
      name: skill.name,
      category: skill.category,
      icon: skill.icon || "",
      proficiency: String(skill.proficiency ?? 80),
      order: String(skill.order ?? 0),
    });
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.name.trim()) next.name = "A skill name is required.";
    const proficiency = Number(form.proficiency);
    if (Number.isNaN(proficiency) || proficiency < 0 || proficiency > 100)
      next.proficiency = "Proficiency must be between 0 and 100.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      name: form.name.trim(),
      category: form.category,
      icon: form.icon.trim(),
      proficiency,
      order: Number(form.order) || 0,
    };

    const result = await run(
      () =>
        editing ? skillsApi.update(editing.id, body) : skillsApi.create(body),
      editing ? "Skill updated." : "Skill added.",
    );
    if (result) setOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => skillsApi.remove(target.id),
      "Skill deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <CrudList<Skill>
        key={reloadKey}
        title="Skills"
        subtitle="Technologies shown on the public Skills page"
        fetcher={() => skillsApi.list()}
        keyExtractor={(item) => String(item.id)}
        match={(item, q) =>
          item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
        }
        searchPlaceholder="Search skills…"
        emptyTitle="No skills yet"
        emptyMessage="Add the technologies you work with."
        notice={
          isViewer ? (
            <Banner
              tone="warning"
              icon="eye-outline"
              message="View-only mode — skills cannot be changed."
            />
          ) : null
        }
        header={
          isViewer ? undefined : (
            <Button
              label="Add Skill"
              icon="add"
              onPress={openCreate}
              fullWidth
            />
          )
        }
        renderItem={(item) => {
          const pct = Math.max(0, Math.min(100, item.proficiency));
          return (
            <Card variant="vivid" accentIndex={0} style={{ gap: spacing.sm }}>
              <View style={styles.rowBetween}>
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: colors.text, flex: 1 },
                  ]}
                >
                  {item.name}
                </Text>
                <Text style={[typography.monoSm, { color: colors.accent }]}>
                  {pct}%
                </Text>
              </View>

              <View
                style={[
                  styles.track,
                  {
                    backgroundColor: colors.surface,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${pct}%`,
                      backgroundColor: colors.accent,
                      borderRadius: radius.pill,
                    },
                  ]}
                />
              </View>

              <View style={styles.rowBetween}>
                <Badge
                  label={
                    CATEGORY_OPTIONS.find((c) => c.value === item.category)
                      ?.label ?? item.category
                  }
                  tone="brand"
                />
                <Text style={[typography.monoXs, { color: colors.muted }]}>
                  #{item.order}
                </Text>
              </View>

              <View style={styles.actions}>
                <Pressable
                  onPress={() => !isViewer && openEdit(item)}
                  disabled={isViewer}
                  style={[
                    styles.actionBtn,
                    { borderColor: colors.border, opacity: isViewer ? 0.4 : 1 },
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
                      label: "Delete skill",
                      icon: "trash-outline",
                      destructive: true,
                      disabled: isViewer,
                      onPress: () => setPendingDelete(item),
                    },
                  ]}
                />
              </View>
            </Card>
          );
        }}
      />

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit Skill" : "New Skill"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editing ? "Save" : "Add Skill"}
              onPress={save}
              loading={busy}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Input
          label="Name"
          value={form.name}
          onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
          placeholder="React"
          error={errors.name}
          required
        />
        <Select<SkillCategory>
          label="Category"
          options={CATEGORY_OPTIONS}
          value={form.category}
          onChange={(v) => setForm((f) => ({ ...f, category: v }))}
          required
        />
        <Input
          label="Proficiency (0–100)"
          value={form.proficiency}
          onChangeText={(t) =>
            setForm((f) => ({ ...f, proficiency: t.replace(/[^0-9]/g, "") }))
          }
          keyboardType="number-pad"
          error={errors.proficiency}
          required
        />
        <Input
          label="Icon name"
          value={form.icon}
          onChangeText={(t) => setForm((f) => ({ ...f, icon: t }))}
          placeholder="react, django…"
          hint="Optional"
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
        title="Delete this skill?"
        message={`"${pendingDelete?.name ?? ""}" will no longer appear on the portfolio.`}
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
  track: { height: 6, overflow: "hidden" },
  fill: { height: "100%" },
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
