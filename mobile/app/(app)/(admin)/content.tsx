import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { siteContentApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useDebouncedValue } from "../../../src/hooks/useCommon";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import {
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  ListSkeleton,
  Pagination,
  PillTabs,
  SearchBar,
  SectionTitle,
  TextArea,
  usePagination,
} from "../../../src/components/ui";
import type { SiteContentItem } from "../../../src/types";

/** Same page size the web admin uses for its long lists. */
const PAGE_SIZE = 6;

/** The page list matches SiteContent.page values used by the website. */
const PAGES = [
  { key: "home", label: "Home" },
  { key: "about", label: "About" },
  { key: "skills", label: "Skills" },
  { key: "experience", label: "Experience" },
  { key: "projects", label: "Projects" },
  { key: "achievements", label: "Achievements" },
  { key: "contact", label: "Contact" },
] as const;

type PageKey = (typeof PAGES)[number]["key"];

const PAGE_FIELDS: Record<PageKey, { key: string; label: string; type: "text" | "textarea" }[]> = {
  home: [
    { key: "hero_eyebrow", label: "Hero — small label above the title", type: "text" },
    { key: "hero_greeting", label: "Hero — greeting text", type: "text" },
    { key: "hero_name", label: "Hero — your name (gradient text)", type: "text" },
    { key: "hero_roles", label: "Hero — rotating job titles (comma separated)", type: "text" },
    { key: "hero_description", label: "Hero — description paragraph", type: "textarea" },
    { key: "about_heading", label: '"About Me" preview — heading', type: "text" },
    { key: "about_preview", label: '"About Me" preview — short text', type: "textarea" },
    { key: "skills_heading", label: '"Skills" preview — heading', type: "text" },
    { key: "experience_heading", label: '"Experience" preview — heading', type: "text" },
    { key: "projects_heading", label: '"Projects" preview — heading', type: "text" },
    { key: "achievements_heading", label: '"Achievements" preview — heading', type: "text" },
  ],
  about: [
    { key: "page_heading", label: "Page heading", type: "text" },
    { key: "intro_line", label: "Short tagline under your name (left card)", type: "text" },
    { key: "paragraph_1", label: "Paragraph 1", type: "textarea" },
    { key: "paragraph_2", label: "Paragraph 2", type: "textarea" },
    { key: "paragraph_3", label: "Paragraph 3", type: "textarea" },
  ],
  contact: [
    { key: "heading", label: "Page heading", type: "text" },
    { key: "subheading", label: "Subheading", type: "textarea" },
  ],
  skills: [
    { key: "heading", label: "Page heading", type: "text" },
    { key: "subheading", label: "Subheading", type: "textarea" },
  ],
  experience: [
    { key: "heading", label: "Page heading", type: "text" },
    { key: "subheading", label: "Subheading", type: "textarea" },
  ],
  projects: [
    { key: "heading", label: "Page heading", type: "text" },
    { key: "subheading", label: "Subheading", type: "textarea" },
  ],
  achievements: [
    { key: "heading", label: "Page heading", type: "text" },
    { key: "subheading", label: "Subheading", type: "textarea" },
  ],
};

/**
 * Frontend Content Update — mobile equivalent of `/admin/content`.
 *
 * Lets an admin edit any text block on the public site without touching code.
 * Each row is a `page` + `key` + `value` triple from the SiteContent model, and
 * the app's public screens read these same rows (via useSiteContent), so an
 * edit here is visible on both the website and the app immediately.
 */
export default function AdminContent() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isViewer } = useAuth();

  const [page, setPage] = useState<PageKey | "all">("all");
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<SiteContentItem | null>(null);
  const [form, setForm] = useState({
    page: "home" as PageKey,
    key: "",
    value: "",
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<SiteContentItem | null>(
    null,
  );
  const [reloadKey, setReloadKey] = useState(0);
  const [pageValues, setPageValues] = useState<Record<string, Record<string, string>>>({});
  const [pageSaving, setPageSaving] = useState(false);
  const [pageSaved, setPageSaved] = useState<string | null>(null);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => siteContentApi.list(),
    [reloadKey],
    { fallbackMessage: "We could not load the site content." },
  );

  const { busy, run } = useCrudActions({
    afterSuccess: () => refresh({ silent: true }),
  });

  const items = useMemo(() => data ?? [], [data]);

  // Load page values when switching pages
  useEffect(() => {
    if (page === "all") return;
    const pageItems = items.filter((i) => i.page === page);
    const values: Record<string, string> = {};
    pageItems.forEach((i) => {
      values[i.key] = i.value || "";
    });
    // Pre-fill with placeholders for missing fields
    const fields = PAGE_FIELDS[page] || [];
    fields.forEach((f) => {
      if (!(f.key in values) || !values[f.key]) {
        values[f.key] = "";
      }
    });
    setPageValues((prev) => ({ ...prev, [page]: values }));
  }, [page, items]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((i) => map.set(i.page, (map.get(i.page) ?? 0) + 1));
    return map;
  }, [items]);

  const visible = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return items.filter((i) => {
      if (page !== "all" && i.page !== page) return false;
      if (!q) return true;
      return (
        i.key.toLowerCase().includes(q) ||
        i.page.toLowerCase().includes(q) ||
        (i.value || "").toLowerCase().includes(q)
      );
    });
  }, [items, page, debounced]);

  const {
    page: listPage,
    setPage: setListPage,
    totalPages,
    pageItems,
  } = usePagination(visible, PAGE_SIZE, `${page}|${debounced}`);

  const openCreate = () => {
    setEditing(null);
    setForm({ page: page === "all" ? "home" : page, key: "", value: "" });
    setErrors({});
    setSheetOpen(true);
  };

  const openEdit = (item: SiteContentItem) => {
    setEditing(item);
    setForm({
      page: (item.page as PageKey) ?? "home",
      key: item.key,
      value: item.value || "",
    });
    setErrors({});
    setSheetOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.key.trim()) next.key = "A content key is required.";
    else if (
      !editing &&
      items.some((i) => i.page === form.page && i.key === form.key.trim())
    )
      next.key = "That key already exists for this page.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      page: form.page,
      key: form.key.trim(),
      value: form.value,
    };

    const result = await run(
      () =>
        editing
          ? siteContentApi.update(editing.id, { value: form.value })
          : siteContentApi.create(body),
      editing ? "Content updated." : "Content block added.",
    );
    if (result) setSheetOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => siteContentApi.remove(target.id),
      "Content block deleted.",
    );
    if (result !== null) setPendingDelete(null);
  };

  const savePageContent = async (pageKey: PageKey) => {
    setPageSaving(true);
    setPageSaved(null);
    try {
      const values = pageValues[pageKey] || {};
      const fields = PAGE_FIELDS[pageKey] || [];
      for (const field of fields) {
        const value = values[field.key] || "";
        const existing = items.find((i) => i.page === pageKey && i.key === field.key);
        if (existing) {
          await siteContentApi.update(existing.id, { value });
        } else {
          await siteContentApi.create({ page: pageKey, key: field.key, value });
        }
      }
      setPageSaved(pageKey);
      setPage(pageKey);
      refresh({ silent: true });
      setTimeout(() => setPageSaved(null), 2000);
    } catch {
      // error handled by useCrudActions
    } finally {
      setPageSaving(false);
    }
  };

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <ListSkeleton count={5} height={80} />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ErrorState
          message={error}
          isNetworkError={isNetworkError}
          onRetry={() => refresh()}
        />
      </View>
    );
  }

  const activeFields = PAGE_FIELDS[page === "all" ? "home" : page] ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={pageItems}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
        }}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            <SectionTitle
              title="Frontend Content Update"
              subtitle="Edit public site text without touching code"
            />

            {isViewer ? (
              <Banner
                tone="warning"
                icon="eye-outline"
                message="View-only mode — content cannot be changed."
              />
            ) : (
              <Button
                label="Add Content Block"
                icon="add"
                onPress={openCreate}
                fullWidth
              />
            )}

            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search key, page or value…"
            />

            <PillTabs
              tabs={[
                { label: "All", value: "all" as const, count: items.length },
                ...PAGES.map((p) => ({
                  label: p.label,
                  value: p.key as PageKey,
                  count: counts.get(p.key) ?? 0,
                })),
              ]}
              value={page}
              onChange={setPage}
            />

            {page !== "all" && !isViewer && (
              <Card variant="vivid" accentIndex={0} style={{ gap: spacing.md }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={[typography.h4, { color: colors.text }]}>
                    {PAGES.find((p) => p.key === page)?.label ?? page} Page Content
                  </Text>
                  <Button
                    label={pageSaved === page ? "Saved" : "Save Page"}
                    icon={pageSaved === page ? "checkmark" : "save-outline"}
                    onPress={() => savePageContent(page as PageKey)}
                    loading={pageSaving}
                    size="sm"
                  />
                </View>
                {(pageValues[page] || {}) && Object.keys(pageValues[page] || {}).length === 0 && (
                  <Text style={[typography.caption, { color: colors.muted }]}>
                    Loading page values…
                  </Text>
                )}
                {activeFields.map((field) => {
                  const currentValue = (pageValues[page] || {})[field.key] || "";
                  return (
                    <View key={field.key}>
                      <Text style={[typography.label, { color: colors.muted, marginBottom: spacing.xs }]}>
                        {field.label}
                      </Text>
                      {field.type === "textarea" ? (
                        <TextArea
                          value={currentValue}
                          onChangeText={(t) =>
                            setPageValues((prev) => ({
                              ...prev,
                              [page]: { ...(prev[page] || {}), [field.key]: t },
                            }))
                          }
                          placeholder={field.key}
                          style={{ minHeight: 100 }}
                          editable={!isViewer}
                        />
                      ) : (
                        <Input
                          value={currentValue}
                          onChangeText={(t) =>
                            setPageValues((prev) => ({
                              ...prev,
                              [page]: { ...(prev[page] || {}), [field.key]: t },
                            }))
                          }
                          placeholder={field.key}
                          editable={!isViewer}
                        />
                      )}
                    </View>
                  );
                })}
                {pageSaved === page && (
                  <Text style={[typography.caption, { color: colors.success }]}>
                    Page content saved and published.
                  </Text>
                )}
              </Card>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Card variant="vivid" accentIndex={1} style={{ gap: spacing.sm }}>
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
                    styles.pageBadge,
                    {
                      backgroundColor: colors.infoSoft,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.monoXs,
                      { color: colors.accent, textTransform: "uppercase" },
                    ]}
                  >
                    {item.page}
                  </Text>
                </View>
                <Text
                  style={[typography.monoSm, { color: colors.text, flex: 1 }]}
                  numberOfLines={1}
                >
                  {item.key}
                </Text>
              </View>

              <Pressable
                onPress={() => !isViewer && openEdit(item)}
                disabled={isViewer}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.key}`}
                style={[
                  styles.editBtn,
                  { borderColor: colors.border, opacity: isViewer ? 0.4 : 1 },
                ]}
              >
                <Ionicons name="create-outline" size={15} color={colors.text} />
                <Text style={[typography.caption, { color: colors.text }]}>
                  Edit
                </Text>
              </Pressable>
            </View>

            <Text
              style={[
                typography.bodySm,
                { color: colors.muted, lineHeight: 20 },
              ]}
              numberOfLines={4}
            >
              {item.value || "(empty)"}
            </Text>

            {!isViewer ? (
              <Pressable
                onPress={() => setPendingDelete(item)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                  alignSelf: "flex-start",
                }}
              >
                <Ionicons
                  name="trash-outline"
                  size={14}
                  color={colors.danger}
                />
                <Text style={[typography.caption, { color: colors.danger }]}>
                  Delete
                </Text>
              </Pressable>
            ) : null}
          </Card>
        )}
        ListFooterComponent={
          <Pagination
            page={listPage}
            totalPages={totalPages}
            onChange={setListPage}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="create-outline"
            title={
              items.length === 0 ? "No content blocks" : "No matching content"
            }
            message={
              items.length === 0
                ? "Add a key to override the default text on a public page."
                : "Try another page tab or clear the search."
            }
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => refresh({ silent: true })}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edit Content" : "New Content Block"}
        footer={
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <Button
              label="Cancel"
              variant="outline"
              onPress={() => setSheetOpen(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={editing ? "Save" : "Create"}
              onPress={save}
              loading={busy}
              style={{ flex: 1 }}
            />
          </View>
        }
      >
        <View style={{ gap: spacing.xs }}>
          <Text style={[typography.label, { color: colors.muted }]}>Page</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {PAGES.map((p) => {
              const selected = form.page === p.key;
              return (
                <Pressable
                  key={p.key}
                  onPress={() =>
                    !editing && setForm((f) => ({ ...f, page: p.key }))
                  }
                  disabled={!!editing}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 8,
                    borderRadius: radius.pill,
                    backgroundColor: selected ? colors.accent : colors.surface,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: selected ? colors.accent : colors.border,
                    opacity: editing && !selected ? 0.4 : 1,
                  }}
                >
                  <Text
                    style={[
                      typography.bodySm,
                      { color: selected ? colors.white : colors.text },
                    ]}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Input
          label="Content key"
          value={form.key}
          onChangeText={(t) => setForm((f) => ({ ...f, key: t }))}
          placeholder="hero_name"
          autoCapitalize="none"
          error={errors.key}
          editable={!editing}
          hint={
            editing
              ? "The key cannot be changed after creation."
              : "e.g. hero_name, about_preview"
          }
          required
        />

        <TextArea
          label="Value"
          value={form.value}
          onChangeText={(t) => setForm((f) => ({ ...f, value: t }))}
          placeholder="Hi, I'm Kesh"
          style={{ minHeight: 130 }}
        />
      </BottomSheet>

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Delete this content block?"
        message={`"${pendingDelete?.page}.${pendingDelete?.key ?? ""}" will revert to the built-in default text.`}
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
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pageBadge: { paddingHorizontal: 8, paddingVertical: 4 },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
});
