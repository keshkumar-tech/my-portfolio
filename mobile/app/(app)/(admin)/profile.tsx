import React, { useCallback, useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { profileApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useCrudActions } from "../../../src/hooks/useCrudActions";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import {
  Banner,
  Button,
  Card,
  ErrorState,
  FilePickerField,
  Input,
  ListSkeleton,
  PasswordInput,
  SectionTitle,
  Select,
  buildFormData,
} from "../../../src/components/ui";
import type { PickedFile } from "../../../src/components/ui";
import type { Profile } from "../../../src/types";

/**
 * Profile admin — mobile equivalent of `/admin/profile`.
 *
 * Edits the single Profile row the public site reads (name, avatar, tagline,
 * contact details, social URLs, experience counters). The avatar upload posts
 * the same multipart `avatar` field the website sends.
 */
export default function AdminProfile() {
  const { colors, spacing, typography, radius } = useTheme();
  const { user, isViewer, refreshProfile } = useAuth();

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    useCallback(() => profileApi.list(), []),
    [],
    { fallbackMessage: "We could not load the profile." },
  );

  const [form, setForm] = useState({
    full_name: "",
    tagline: "",
    phone: "",
    location: "",
    github: "",
    linkedin: "",
    years_experience: "0",
    clients_satisfied: "0",
    role: "admin",
  });
  const [avatar, setAvatar] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const profileId = data?.[0]?.id;

  // Seed the form once the row arrives.
  useEffect(() => {
    const p = data?.[0];
    if (!p) return;
    setForm({
      full_name: p.full_name || "",
      tagline: p.tagline || "",
      phone: p.phone || "",
      location: p.location || "",
      github: p.github || "",
      linkedin: p.linkedin || "",
      years_experience: String(p.years_experience ?? 0),
      clients_satisfied: String(p.clients_satisfied ?? 0),
      role: p.role,
    });
  }, [data]);

  const { busy, run } = useCrudActions({
    afterSuccess: () => {
      refresh({ silent: true });
      refreshProfile();
    },
  });

  const save = async () => {
    const next: Record<string, string | null> = {};
    if (!form.full_name.trim()) next.full_name = "Your full name is required.";
    if (form.github && !/^https?:\/\//i.test(form.github))
      next.github = "Enter a full URL starting with http:// or https://";
    if (form.linkedin && !/^https?:\/\//i.test(form.linkedin))
      next.linkedin = "Enter a full URL starting with http:// or https://";
    setErrors(next);
    if (Object.keys(next).length || !profileId) return;

    const fields = {
      full_name: form.full_name.trim(),
      tagline: form.tagline.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      github: form.github.trim(),
      linkedin: form.linkedin.trim(),
      years_experience: Number(form.years_experience) || 0,
      clients_satisfied: Number(form.clients_satisfied) || 0,
      role: form.role,
    };

    const body = avatar
      ? buildFormData(fields, { field: "avatar", file: avatar })
      : fields;

    await run(
      () => profileApi.update(profileId, body as never),
      "Profile saved.",
    );
  };

  const savePassword = async () => {
    setPwMsg('');
    if (!pwForm.current_password) {
      setPwMsg('Current password is required.');
      return;
    }
    if (!pwForm.new_password || pwForm.new_password.length < 6) {
      setPwMsg('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.new_password !== pwForm.confirm) {
      setPwMsg('New password and confirmation do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await profileApi.changePassword(pwForm.current_password, pwForm.new_password);
      setPwMsg('Password updated successfully.');
      setPwForm({ current_password: '', new_password: '', confirm: '' });
    } catch (e) {
      setPwMsg(e instanceof Error ? e.message : 'Failed to update password.');
    } finally {
      setPwSaving(false);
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
        <ListSkeleton count={4} height={90} />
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

  const profile = data?.[0] as Profile | undefined;
  const avatarUrl = mediaUrl(profile?.avatar ?? null);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingBottom: spacing.huge,
        gap: spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <SectionTitle
        title="Profile"
        subtitle="Public details shown across the portfolio"
      />

      {isViewer ? (
        <Banner
          tone="warning"
          icon="eye-outline"
          message="View-only mode — you cannot change the profile with this account."
        />
      ) : null}

      <Card variant="vivid" accentIndex={0} style={{ alignItems: "center", gap: spacing.md }}>
        <View
          style={[
            styles.avatarWrap,
            {
              backgroundColor: colors.surface,
              borderColor: colors.accent,
              borderRadius: radius.pill,
            },
          ]}
        >
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={styles.avatar}
              resizeMode="cover"
            />
          ) : (
            <Text style={[typography.monoSm, { color: colors.muted }]}>
              No avatar
            </Text>
          )}
        </View>
        <Text style={[typography.h4, { color: colors.text }]}>
          {profile?.full_name || "Unnamed"}
        </Text>
        <Text style={[typography.caption, { color: colors.muted }]}>
          {user?.email}
        </Text>
      </Card>

      <Card variant="vivid" accentIndex={1} style={{ gap: spacing.lg }}>
        <Text style={[typography.h4, { color: colors.text }]}>
          Basic details
        </Text>

        <Input
          label="Full name"
          value={form.full_name}
          onChangeText={(t) => setForm((f) => ({ ...f, full_name: t }))}
          error={errors.full_name}
          editable={!isViewer}
          required
        />
        <Input
          label="Tagline"
          value={form.tagline}
          onChangeText={(t) => setForm((f) => ({ ...f, tagline: t }))}
          placeholder="Full Stack Developer"
          editable={!isViewer}
        />
        <Input
          label="Phone"
          value={form.phone}
          onChangeText={(t) => setForm((f) => ({ ...f, phone: t }))}
          keyboardType="phone-pad"
          editable={!isViewer}
        />
        <Input
          label="Location"
          value={form.location}
          onChangeText={(t) => setForm((f) => ({ ...f, location: t }))}
          placeholder="India"
          editable={!isViewer}
        />

        <FilePickerField
          label="Avatar"
          mode="image"
          file={avatar}
          onChange={setAvatar}
          existingUrl={avatarUrl}
          hint="Square images look best"
        />
      </Card>

      <Card variant="vivid" accentIndex={2} style={{ gap: spacing.lg }}>
        <Text style={[typography.h4, { color: colors.text }]}>Links</Text>
        <Input
          label="GitHub URL"
          value={form.github}
          onChangeText={(t) => setForm((f) => ({ ...f, github: t }))}
          placeholder="https://github.com/you"
          keyboardType="url"
          autoCapitalize="none"
          error={errors.github}
          editable={!isViewer}
        />
        <Input
          label="LinkedIn URL"
          value={form.linkedin}
          onChangeText={(t) => setForm((f) => ({ ...f, linkedin: t }))}
          placeholder="https://linkedin.com/in/you"
          keyboardType="url"
          autoCapitalize="none"
          error={errors.linkedin}
          editable={!isViewer}
        />
      </Card>

      <Card variant="vivid" accentIndex={3} style={{ gap: spacing.lg }}>
        <Text style={[typography.h4, { color: colors.text }]}>
          Home page counters
        </Text>
        <Input
          label="Years of experience"
          value={form.years_experience}
          onChangeText={(t) =>
            setForm((f) => ({
              ...f,
              years_experience: t.replace(/[^0-9]/g, ""),
            }))
          }
          keyboardType="number-pad"
          editable={!isViewer}
        />
        <Input
          label="Clients satisfied"
          value={form.clients_satisfied}
          onChangeText={(t) =>
            setForm((f) => ({
              ...f,
              clients_satisfied: t.replace(/[^0-9]/g, ""),
            }))
          }
          keyboardType="number-pad"
          editable={!isViewer}
        />
      </Card>

      {/* Role is only meaningful for the account owner and is an admin lever */}
      <Card variant="vivid" accentIndex={4} style={{ gap: spacing.md }}>
        <Text style={[typography.h4, { color: colors.text }]}>
          Account role
        </Text>
        <Select<"admin" | "viewer">
          label="Role"
          options={[
            { label: "Admin (full access)", value: "admin" },
            { label: "Viewer (read-only)", value: "viewer" },
          ]}
          value={form.role as "admin" | "viewer"}
          onChange={(v) => setForm((f) => ({ ...f, role: v }))}
        />
        <Text style={[typography.caption, { color: colors.muted }]}>
          Role changes are enforced by the backend: a viewer can read everything
          but every write is rejected with 403.
        </Text>
      </Card>

      {!isViewer ? (
        <Card variant="vivid" accentIndex={5} style={{ gap: spacing.md }}>
          <Text style={[typography.h4, { color: colors.text }]}>
            Security — Change Password
          </Text>
          <PasswordInput
            label="Current Password"
            value={pwForm.current_password}
            onChange={(t) => setPwForm((p) => ({ ...p, current_password: t }))}
            editable={!isViewer}
          />
          <PasswordInput
            label="New Password"
            value={pwForm.new_password}
            onChange={(t) => setPwForm((p) => ({ ...p, new_password: t }))}
            editable={!isViewer}
          />
          <PasswordInput
            label="Confirm New Password"
            value={pwForm.confirm}
            onChange={(t) => setPwForm((p) => ({ ...p, confirm: t }))}
            editable={!isViewer}
          />
          {!!pwMsg && (
            <Text style={[
              typography.caption,
              { color: pwMsg.includes('success') ? colors.success : colors.danger }
            ]}>
              {pwMsg}
            </Text>
          )}
          <Button
            label="Update Password"
            icon="save-outline"
            onPress={savePassword}
            loading={pwSaving}
            fullWidth
            variant="outline"
          />
        </Card>
      ) : null}

      {!isViewer ? (
        <Button
          label="Save Profile"
          icon="save-outline"
          onPress={save}
          loading={busy}
          fullWidth
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  avatarWrap: {
    width: 110,
    height: 110,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
  },
  avatar: { width: "100%", height: "100%" },
});
