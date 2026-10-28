import React from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import { mediaUrl } from "../../../src/config/env";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  SectionTitle,
} from "../../../src/components/ui";

/**
 * "More" tab.
 *
 * The website's navbar has 7 links; five of them are bottom tabs. The
 * remaining destinations (/about, /achievements, /contact) plus Settings and
 * the Admin entry point live here so **no route is missing**.
 */
export default function MoreScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, profile, isAuthenticated, isViewer, isAdmin, logout } =
    useAuth();
  const [confirmLogout, setConfirmLogout] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const avatarUrl = mediaUrl(profile?.avatar ?? null);

  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setConfirmLogout(false);
      router.replace("/(app)/(tabs)");
    } finally {
      setLoggingOut(false);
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
    >
      {/* Signed-in identity card (or the Sign-in CTA) */}
      {isAuthenticated && user ? (
        <Card variant="vivid" accentIndex={0} style={{ gap: spacing.md }}>
          <View style={styles.identityRow}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.surface, borderRadius: radius.pill },
              ]}
            >
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
              ) : (
                <Ionicons name="person" size={26} color={colors.muted} />
              )}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={[typography.h4, { color: colors.text }]}
                numberOfLines={1}
              >
                {profile?.full_name || user.username}
              </Text>
              <Text
                style={[typography.caption, { color: colors.muted }]}
                numberOfLines={1}
              >
                {user.email}
              </Text>
            </View>
            <Badge
              label={isViewer ? "Viewer" : "Admin"}
              tone={isViewer ? "warning" : "success"}
            />
          </View>

          {isViewer ? (
            <View
              style={[
                styles.viewerNote,
                {
                  backgroundColor: colors.warningSoft,
                  borderRadius: radius.lg,
                },
              ]}
            >
              <Ionicons name="eye-outline" size={16} color={colors.warning} />
              <Text
                style={[typography.caption, { color: colors.warning, flex: 1 }]}
              >
                You're in view-only mode — you can browse everything, but
                adding, editing, deleting and uploading are disabled.
              </Text>
            </View>
          ) : null}

          <Button
            label="Open Admin Panel"
            icon="shield-checkmark-outline"
            onPress={() => router.push("/(app)/(admin)")}
            fullWidth
          />
        </Card>
      ) : (
        <Card variant="vivid" accentIndex={1} style={{ gap: spacing.md, alignItems: "center" }}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: colors.surface, borderRadius: radius.pill },
            ]}
          >
            <Ionicons name="person-outline" size={30} color={colors.muted} />
          </View>
          <Text
            style={[typography.h4, { color: colors.text, textAlign: "center" }]}
          >
            Sign in to the admin panel
          </Text>
          <Text
            style={[
              typography.bodySm,
              { color: colors.muted, textAlign: "center" },
            ]}
          >
            Manage projects, certificates, notes, documents and access — the
            same account you use on the website.
          </Text>
          <Button
            label="Login"
            icon="log-in-outline"
            onPress={() => router.push("/(auth)/login")}
            fullWidth
          />
        </Card>
      )}

      {/* Remaining website routes */}
      <View style={{ gap: spacing.sm }}>
        <SectionTitle title="Explore" />
        <NavRow
          icon="information-circle-outline"
          label="About Me"
          subtitle="Full story and profile details"
          onPress={() => router.push("/(app)/(tabs)/about")}
        />
        <NavRow
          icon="school-outline"
          label="Education"
          subtitle="10th, 12th and graduation details"
          onPress={() => router.push("/(app)/(tabs)/education")}
        />
        <NavRow
          icon="ribbon-outline"
          label="Certificates & Achievements"
          subtitle="Certifications and milestones"
          onPress={() => router.push("/(app)/(tabs)/achievements")}
        />
        <NavRow
          icon="mail-outline"
          label="Contact"
          subtitle="Reach out and follow my links"
          onPress={() => router.push("/(app)/(tabs)/contact")}
        />
        <NavRow
          icon="settings-outline"
          label="App Settings"
          subtitle="Theme, account and about"
          onPress={() => router.push("/(app)/(tabs)/settings")}
        />
      </View>

      {/* Admin shortcuts, only when logged in */}
      {isAuthenticated ? (
        <View style={{ gap: spacing.sm }}>
          <SectionTitle title="Admin" />
          <NavRow
            icon="grid-outline"
            label="Admin Dashboard"
            onPress={() => router.push("/(app)/(admin)")}
          />
          {isAdmin ? (
            <NavRow
              icon="people-outline"
              label="Manage Access"
              subtitle="Add or remove admin / viewer accounts"
              onPress={() => router.push("/(app)/(admin)/access")}
            />
          ) : null}
          <NavRow
            icon="person-circle-outline"
            label="My Profile Settings"
            onPress={() => router.push("/(app)/(admin)/profile")}
          />
        </View>
      ) : null}

      {isAuthenticated ? (
        <Button
          label="Logout"
          variant="danger"
          icon="log-out"
          onPress={() => setConfirmLogout(true)}
          fullWidth
        />
      ) : null}

      <Text
        style={[
          typography.monoXs,
          { color: colors.muted, textAlign: "center" },
        ]}
      >
        Kesh Portfolio · Android client
      </Text>

      <ConfirmDialog
        visible={confirmLogout}
        title="Are you sure you want to logout?"
        confirmLabel="Logout"
        destructive
        loading={loggingOut}
        onConfirm={doLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </ScrollView>
  );
}

function NavRow({
  icon,
  label,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  onPress: () => void;
}) {
  const { colors, spacing, typography, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.navRow,
        {
          backgroundColor: pressed ? colors.surfaceStrong : colors.surface,
          borderColor: colors.border,
          borderRadius: radius.xl,
          padding: spacing.lg,
        },
      ]}
    >
      <View
        style={[
          styles.navIcon,
          { backgroundColor: colors.infoSoft, borderRadius: radius.md },
        ]}
      >
        <Ionicons name={icon} size={19} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { color: colors.text }]}>{label}</Text>
        {subtitle ? (
          <Text style={[typography.caption, { color: colors.muted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  identityRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: { width: "100%", height: "100%" },
  viewerNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 10,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  navIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
});
