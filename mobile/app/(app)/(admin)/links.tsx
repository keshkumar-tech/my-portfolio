import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { linksApi } from "../../../src/api";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import { CrudList } from "../../../src/components/CrudList";
import {
  ActionMenu,
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Select,
} from "../../../src/components/ui";

const PLATFORM_OPTIONS = [
  { key: "linkedin", label: "LinkedIn", icon: "logo-linkedin" },
  { key: "github", label: "GitHub", icon: "logo-github" },
  { key: "youtube", label: "YouTube", icon: "logo-youtube" },
  { key: "instagram", label: "Instagram", icon: "logo-instagram" },
  { key: "twitter", label: "Twitter / X", icon: "logo-twitter" },
  { key: "facebook", label: "Facebook", icon: "logo-facebook" },
  { key: "whatsapp", label: "WhatsApp", icon: "logo-whatsapp" },
  { key: "telegram", label: "Telegram", icon: "paper-plane" },
  { key: "dribbble", label: "Dribbble", icon: "basketball" },
  { key: "behance", label: "Behance", icon: "brush" },
  { key: "website", label: "Website / Portfolio", icon: "globe" },
  { key: "custom", label: "Custom", icon: "link" },
];

const iconForPlatform = (iconKey: string) => {
  const found = PLATFORM_OPTIONS.find((p) => p.key === iconKey);
  return found ? found.icon : "link";
};

export default function AdminLinks() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SocialLink | null>(null);
  const [form, setForm] = useState({
    platform: "",
    url: "",
    icon: "",
    order: "0",
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<SocialLink | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const { busy, run } = useCrudActions({
    afterSuccess: () => setReloadKey((k) => k + 1),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ platform: "", url: "", icon: "", order: "0" });
    setErrors({});
    setOpen(true);
  };

  const openEdit = (link: SocialLink) => {
    setEditing(link);
    setForm({
      platform: link.platform,
      url: link.url,
      icon: link.icon || "",
      order: String(link.order ?? 0),
    });
    setErrors({});
    setOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.platform.trim()) next.platform = "A platform name is required.";
    if (!form.url.trim()) next.url = "A URL is required.";
    else if (!/^https?:\/\//i.test(form.url.trim()))
      next.url = "Enter a full URL starting with http:// or https://";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      platform: form.platform.trim(),
      url: form.url.trim(),
      icon: form.icon.trim(),
      order: Number(form.order) || 0,
    };

    const result = await run(
      () =>
        editing ? linksApi.update(editing.id, body) : linksApi.create(body),
      editing ? "Link updated." : "Link added.",
    );
    if (result) setOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(() => linksApi.remove(target.id), "Link deleted.");
    if (result !== null) setPendingDelete(null);
  };

  const platformKey = PLATFORM_OPTIONS.find((p) => p.label.toLowerCase() === form.platform.toLowerCase())?.key || 
    PLATFORM_OPTIONS.find((p) => p.key === form.icon)?.key || "custom";

  const handlePlatformChange = (key: string) => {
    const opt = PLATFORM_OPTIONS.find((p) => p.key === key);
    if (opt) {
      setForm((f) => ({ ...f, platform: opt.label, icon: opt.key }));
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <CrudList<SocialLink>
        key={reloadKey}
        title="All Links"
        subtitle="Social and external links shown on the portfolio"
        fetcher={() => linksApi.list()}
        keyExtractor={(item) => String(item.id)}
        match={(item, q) =>
          item.platform.toLowerCase().includes(q) ||
          item.url.toLowerCase().includes(q)
        }
        searchPlaceholder="Search platform or URL…"
        emptyTitle="No links yet"
        emptyMessage="Add your GitHub, LinkedIn or any other profile link."
        notice={
          isViewer ? (
            <Banner
              tone="warning"
              icon="eye-outline"
              message="View-only mode — links cannot be added, edited or removed."
            />
          ) : null
        }
        header={
          isViewer ? undefined : (
            <Button
              label="Add Link"
              icon="add"
              onPress={openCreate}
              fullWidth
            />
          )
        }
        renderItem={(item) => {
          const platform = PLATFORM_OPTIONS.find((p) => p.key === item.icon);
          return (
            <Card style={{ gap: spacing.sm }}>
              <View style={styles.rowBetween}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    flex: 1,
                  }}
                >
                  <View
                    style={[
                      styles.iconWrap,
                      { backgroundColor: colors.infoSoft },
                    ]}
                  >
                    <Ionicons
                      name={platform?.icon || "link-outline"}
                      size={16}
                      color={colors.accent}
                    />
                  </View>
                  <Text
                    style={[
                      typography.bodyStrong,
                      { color: colors.text, flex: 1 },
                    ]}
                  >
                    {item.platform}
                  </Text>
                </View>
                <Text style={[typography.monoXs, { color: colors.muted }]}>
                  #{item.order}
                </Text>
              </View>

              <Pressable
                onPress={() => Linking.openURL(item.url).catch(() => {})}
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Text
                  style={[typography.bodySm, { color: colors.accent, flex: 1 }]}
                  numberOfLines={1}
                >
                  {item.url}
                </Text>
                <Ionicons name="open-outline" size={13} color={colors.muted} />
              </Pressable>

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
                      label: "Open link",
                      icon: "open-outline",
                      onPress: () => Linking.openURL(item.url).catch(() => {}),
                    },
                    {
                      label: "Delete link",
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
        title={editing ? "Edit Link" : "New Link"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editing ? "Save" : "Add Link"}
              onPress={save}
              loading={busy}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <Select
          label="Platform"
          value={platformKey}
          onChange={handlePlatformChange}
          options={PLATFORM_OPTIONS.map((p) => ({
            label: p.label,
            value: p.key,
            description: p.key === "custom" ? "Enter a custom label below" : undefined,
          }))}
          editable={!isViewer}
        />
        {platformKey === "custom" && (
          <Input
            label="Custom Label"
            value={form.platform}
            onChangeText={(t) => setForm((f) => ({ ...f, platform: t, icon: "custom" }))}
            placeholder="e.g. My Blog"
            error={errors.platform}
            required
          />
        )}
        <Input
          label="URL"
          value={form.url}
          onChangeText={(t) => setForm((f) => ({ ...f, url: t }))}
          placeholder="https://linkedin.com/in/you"
          keyboardType="url"
          autoCapitalize="none"
          error={errors.url}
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
        title="Delete this link?"
        message={`"${pendingDelete?.platform ?? ""}" will be removed from the portfolio.`}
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
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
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
    borderRadius: 8,
  },
});
