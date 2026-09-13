import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authApi } from "../../../src/api";
import { API_BASE_URL, APP_NAME } from "../../../src/config/env";
import { useAuth } from "../../../src/context/AuthProvider";
import { useToast } from "../../../src/context/ToastProvider";
import { useTheme } from "../../../src/theme";
import {
  Button,
  Card,
  Input,
  PasswordInput,
  SectionTitle,
  SwitchField,
} from "../../../src/components/ui";

/**
 * App Settings.
 *
 * Contains the mobile-only preferences (theme) plus the same
 * "change password" capability the web admin has, and an About block showing
 * which backend the app is talking to (useful when switching between the
 * emulator and a LAN address).
 */
export default function SettingsScreen() {
  const { colors, spacing, typography, isDark, toggle, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [submitting, setSubmitting] = useState(false);

  const changePassword = async () => {
    const next: Record<string, string | null> = {};
    if (!currentPassword) next.currentPassword = "Enter your current password.";
    if (!newPassword) next.newPassword = "Enter a new password.";
    else if (newPassword.length < 6)
      next.newPassword = "New password must be at least 6 characters.";
    if (newPassword !== confirmPassword)
      next.confirmPassword = "The two passwords do not match.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      toast.success("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not update the password.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingTop: insets.top + spacing.lg,
        paddingBottom: spacing.huge,
        gap: spacing.xl,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <SectionTitle title="Settings" />

      {/* Appearance */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.label, { color: colors.muted }]}>
          Appearance
        </Text>
        <SwitchField
          label="Dark theme"
          hint={`Currently using the ${mode} theme`}
          value={isDark}
          onChange={toggle}
        />
      </View>

      {/* Change password (same endpoint as the website) */}
      {isAuthenticated ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.muted }]}>
            Security
          </Text>
          <Card style={{ gap: spacing.lg }}>
            <Text style={[typography.h4, { color: colors.text }]}>
              Change password
            </Text>
            <PasswordInput
              label="Current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              error={errors.currentPassword}
              required
            />
            <PasswordInput
              label="New password"
              value={newPassword}
              onChangeText={setNewPassword}
              error={errors.newPassword}
              hint="At least 6 characters"
              required
            />
            <PasswordInput
              label="Confirm new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              error={errors.confirmPassword}
              required
            />
            <Button
              label="Update Password"
              onPress={changePassword}
              loading={submitting}
              fullWidth
              icon="key-outline"
            />
          </Card>
        </View>
      ) : null}

      {/* About */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.label, { color: colors.muted }]}>About</Text>
        <Card style={{ gap: spacing.md }}>
          <InfoRow label="App" value={`${APP_NAME} (Android)`} />
          <InfoRow label="Version" value="1.0.0" />
          <InfoRow
            label="Signed in as"
            value={user?.email ?? "Not signed in"}
          />
          <InfoRow label="Backend" value={API_BASE_URL} />
          <Text
            style={[
              typography.caption,
              { color: colors.muted, lineHeight: 19 },
            ]}
          >
            This app is a client of the same backend and database as the
            website. Everything you change here appears on the website
            immediately, and vice versa.
          </Text>
        </Card>
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          justifyContent: "center",
        }}
      >
        <Ionicons
          name="phone-portrait-outline"
          size={14}
          color={colors.muted}
        />
        <Text style={[typography.monoXs, { color: colors.muted }]}>
          Native Android client
        </Text>
      </View>
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.infoRow}>
      <Text style={[typography.bodySm, { color: colors.muted }]}>{label}</Text>
      <Text
        style={[
          typography.monoSm,
          { color: colors.text, flex: 1, textAlign: "right" },
        ]}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  infoRow: { flexDirection: "row", alignItems: "center", gap: 12 },
});
