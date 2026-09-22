import React, { useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { teamApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useDebouncedValue } from "../../../src/hooks/useCommon";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import {
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  ListSkeleton,
  PasswordInput,
  SearchBar,
  SectionTitle,
  Select,
} from "../../../src/components/ui";
import type { TeamMember, UserRole } from "../../../src/types";

/**
 * Manage Access — mobile equivalent of `/admin/access`.
 *
 * ADMIN-ONLY on the backend (`/team/` returns 403 for a viewer), so the screen
 * guards itself the same way the website's sidebar hides the link. Admins can:
 *  - see every admin/viewer account
 *  - create an account (email, password, full name, role) with the same
 *    validation the API enforces
 *  - remove an account (the API refuses to delete your own)
 */
export default function AdminAccess() {
  const { colors, spacing, typography, radius } = useTheme();
  const { isAdmin, user, isViewer } = useAuth();

  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "viewer" as UserRole,
  });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pendingDelete, setPendingDelete] = useState<TeamMember | null>(null);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => teamApi.list(),
    [],
    { fallbackMessage: "We could not load the accounts." },
  );

  const { busy, run } = useCrudActions({
    afterSuccess: () => refresh({ silent: true }),
  });

  const members = useMemo(() => data ?? [], [data]);

  const visible = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.email.toLowerCase().includes(q) ||
        (m.full_name || "").toLowerCase().includes(q) ||
        m.role.includes(q),
    );
  }, [members, debounced]);

  const counts = useMemo(
    () => ({
      total: members.length,
      admins: members.filter((m) => m.role === "admin").length,
      viewers: members.filter((m) => m.role === "viewer").length,
    }),
    [members],
  );

  const openCreate = () => {
    setForm({ full_name: "", email: "", password: "", role: "viewer" });
    setErrors({});
    setSheetOpen(true);
  };

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.email.trim()) next.email = "An email address is required.";
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      next.email = "Please enter a valid email address.";
    else if (
      members.some(
        (m) => m.email.toLowerCase() === form.email.trim().toLowerCase(),
      )
    )
      next.email = "An account with this email already exists.";
    if (!form.password) next.password = "A password is required.";
    else if (form.password.length < 6)
      next.password = "Password must be at least 6 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const result = await run(
      () =>
        teamApi.create({
          email: form.email.trim().toLowerCase(),
          password: form.password,
          full_name: form.full_name.trim(),
          role: form.role,
        }),
      "Account created.",
    );
    if (result) setSheetOpen(false);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const result = await run(
      () => teamApi.remove(target.user_id),
      "Account removed.",
    );
    if (result !== null) setPendingDelete(null);
  };

  /* ---- Guard: viewers see read-only list instead of lock screen ---- */
  if (!isAdmin && !isViewer) {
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
          <Ionicons name="people-outline" size={30} color={colors.warning} />
        </View>
        <Text
          style={[typography.h4, { color: colors.text, textAlign: "center" }]}
        >
          Only admins can manage access
        </Text>
        <Text
          style={[
            typography.bodySm,
            {
              color: colors.muted,
              textAlign: "center",
              marginTop: spacing.sm,
              lineHeight: 21,
            },
          ]}
        >
          Your account has the viewer role, so accounts, roles and permissions
          are read-only. Ask an administrator if you need this access.
        </Text>
      </View>
    );
  }

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <ListSkeleton count={4} height={88} />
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.huge,
          gap: spacing.lg,
        }}
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => refresh({ silent: true })}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        keyboardShouldPersistTaps="handled"
      >
        <SectionTitle
          title="Manage Access"
          subtitle="Admin and viewer accounts for this backend"
        />

        <View style={styles.statRow}>
          <StatBox
            label="Accounts"
            value={counts.total}
            color={colors.accent}
          />
          <StatBox
            label="Admins"
            value={counts.admins}
            color={colors.success}
          />
          <StatBox
            label="Viewers"
            value={counts.viewers}
            color={colors.warning}
          />
        </View>

        {isAdmin && (
          <Button
            label="Create Account"
            icon="person-add-outline"
            onPress={openCreate}
            fullWidth
          />
        )}

        <Banner
          tone="info"
          icon="shield-checkmark-outline"
          message="Roles are enforced by the backend. A viewer can read every resource but all create, update and delete calls are rejected with 403 — the same rule the website follows."
        />

        {isViewer && (
          <Banner
            tone="warning"
            icon="eye-outline"
            message="You're signed in as a viewer, so accounts and roles are read-only here."
          />
        )}

        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, email or role…"
        />

        {visible.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title={
              members.length === 0 ? "No accounts" : "No matching accounts"
            }
            message={
              members.length === 0
                ? "Create the first account to grant access."
                : "Try a different search term."
            }
          />
        ) : (
          visible.map((member) => {
            const isSelf = member.user_id === user?.id;
            return (
              <Card variant="vivid" accentIndex={0} key={member.id} style={{ gap: spacing.sm }}>
                <View style={styles.rowBetween}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      flex: 1,
                    }}
                  >
                    <View
                      style={[
                        styles.avatar,
                        {
                          backgroundColor:
                            member.role === "admin"
                              ? colors.successSoft
                              : colors.warningSoft,
                          borderRadius: radius.pill,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.bodyStrong,
                          {
                            color:
                              member.role === "admin"
                                ? colors.success
                                : colors.warning,
                          },
                        ]}
                      >
                        {(member.full_name || member.email || "?")
                          .charAt(0)
                          .toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[typography.bodyStrong, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {member.full_name || "Unnamed account"}
                      </Text>
                      <Text
                        style={[typography.caption, { color: colors.muted }]}
                        numberOfLines={1}
                      >
                        {member.email}
                      </Text>
                    </View>
                  </View>

                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    <Badge
                      label={member.role === "admin" ? "Admin" : "Viewer"}
                      tone={member.role === "admin" ? "success" : "warning"}
                    />
                    {isSelf ? <Badge label="You" tone="brand" /> : null}
                  </View>
                </View>

                {isAdmin && !isSelf ? (
                  <Button
                    label="Remove access"
                    variant="danger"
                    size="sm"
                    icon="trash-outline"
                    onPress={() => setPendingDelete(member)}
                  />
                ) : isViewer ? (
                  <Text style={[typography.caption, { color: colors.muted }]}>
                    {isSelf
                      ? "This is your own account."
                      : "Viewers cannot modify accounts."}
                  </Text>
                ) : (
                  <Text style={[typography.caption, { color: colors.muted }]}>
                    This is your own account — it cannot be removed from here.
                  </Text>
                )}
              </Card>
            );
          })
        )}
      </ScrollView>

      {isAdmin && (
        <BottomSheet
          visible={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Create Account"
          footer={
            <View style={{ flexDirection: "row", gap: spacing.md }}>
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => setSheetOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                label="Create"
                onPress={save}
                loading={busy}
                style={{ flex: 1 }}
              />
            </View>
          }
        >
          <Input
            label="Full name"
            value={form.full_name}
            onChangeText={(t) => setForm((f) => ({ ...f, full_name: t }))}
            placeholder="Jane Doe"
            autoCapitalize="words"
          />
          <Input
            label="Email"
            value={form.email}
            onChangeText={(t) => setForm((f) => ({ ...f, email: t }))}
            placeholder="jane@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            required
          />
          <PasswordInput
            label="Password"
            value={form.password}
            onChangeText={(t) => setForm((f) => ({ ...f, password: t }))}
            error={errors.password}
            hint="At least 6 characters"
            required
          />
          <Select<UserRole>
            label="Role"
            options={[
              {
                label: "Admin (full access)",
                value: "admin",
                description: "Can create, edit and delete everything",
              },
              {
                label: "Viewer (read-only)",
                value: "viewer",
                description: "Can browse, but never modify data",
              },
            ]}
            value={form.role}
            onChange={(v) => setForm((f) => ({ ...f, role: v }))}
            required
          />
        </BottomSheet>
      )}

      <ConfirmDialog
        visible={!!pendingDelete}
        title="Remove this account?"
        message={`${pendingDelete?.email ?? ""} will lose access immediately. This cannot be undone.`}
        confirmLabel="Remove"
        destructive
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </View>
  );
}

function StatBox({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <View
      style={[
        styles.statBox,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.xl,
          padding: spacing.md,
        },
      ]}
    >
      <Text style={[typography.h3, { color }]}>{value}</Text>
      <Text style={[typography.caption, { color: colors.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  lockCircle: {
    width: 66,
    height: 66,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  statRow: { flexDirection: "row", gap: 10 },
  statBox: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  avatar: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
});
