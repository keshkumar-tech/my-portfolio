import React, { useCallback } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  certificatesApi,
  experienceApi,
  profileApi,
  projectsApi,
  resumesApi,
  skillsApi,
} from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import {
  Badge,
  Card,
  ErrorState,
  ListSkeleton,
  SectionTitle,
  statusLabel,
  statusTone,
} from "../../../src/components/ui";
import type {
  Certificate,
  Experience,
  Profile,
  Project,
  Resume,
  Skill,
} from "../../../src/types";

/** Same editable defaults as the website's Home page. */
const HOME_DEFAULTS = {
  hero_eyebrow: "Welcome to my portfolio",
  hero_greeting: "Hi, I'm",
  hero_name: "Your Name",
  hero_roles: "Full Stack Developer,React Specialist,Django Developer",
  hero_description:
    "I build fast, scalable, and beautiful web applications from front to back â€” turning ideas into polished digital products.",
  about_heading: "About Me",
  about_preview: "A quick glimpse into who I am and what I do.",
  skills_heading: "Skills",
  experience_heading: "Experience",
  projects_heading: "Projects",
  achievements_heading: "Achievements",
};

/** Bundles every Home-screen request into one loader so states stay coherent. */
async function loadHome() {
  const [projects, skills, experience, certs, profile, resumes] =
    await Promise.all([
      projectsApi.list().catch(() => [] as Project[]),
      skillsApi.list().catch(() => [] as Skill[]),
      experienceApi.list().catch(() => [] as Experience[]),
      certificatesApi.list().catch(() => [] as Certificate[]),
      profileApi.list().catch(() => [] as Profile[]),
      resumesApi.list().catch(() => [] as Resume[]),
    ]);
  return { projects, skills, experience, certs, profile, resumes };
}

export default function HomeScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const content = useSiteContent("home", HOME_DEFAULTS);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    loadHome,
    [],
    { fallbackMessage: "We could not load the portfolio right now." },
  );

  const onRefresh = useCallback(() => refresh({ silent: true }), [refresh]);

  const projects = data?.projects ?? [];
  const skills = (data?.skills ?? []).slice(0, 6);
  const experience = (data?.experience ?? []).slice(0, 4);
  const certs = (data?.certs ?? []).slice(0, 3);
  const profile = data?.profile?.[0] ?? null;
  const resumes = data?.resumes ?? [];

  const avatarUrl = mediaUrl(profile?.avatar ?? null);
  const primaryResume = resumes.find((r) => r.is_primary) || resumes[0] || null;
  const resumeUrl = mediaUrl(primaryResume?.file ?? null);

  const roles = content.hero_roles
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <View style={{ height: insets.top + spacing.lg }} />
        <ListSkeleton count={4} height={100} />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, justifyContent: "center" },
        ]}
      >
        <ErrorState
          message={error}
          isNetworkError={isNetworkError}
          onRetry={() => refresh()}
        />
      </View>
    );
  }

  return (
    // The "Ask Me Anything" launcher floats above every screen, so it now lives
    // in the root layout (`app/_layout.tsx`) rather than on this page.
    <View style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingBottom: spacing.huge,
        paddingTop: insets.top + spacing.lg,
      }}
      refreshControl={
        <RefreshControl
          refreshing={loading && loaded}
          onRefresh={onRefresh}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    >
      {/* -------- Hero -------- */}
      <View style={{ paddingHorizontal: spacing.lg }}>
        <View style={styles.heroRow}>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={[typography.monoSm, { color: colors.accent }]}>
              {content.hero_eyebrow}
            </Text>
            <Text style={[typography.body, { color: colors.muted }]}>
              {content.hero_greeting}
            </Text>
            <Text style={[typography.h1, { color: colors.text }]}>
              {content.hero_name}
            </Text>

            <View style={styles.roles}>
              {roles.map((role) => (
                <Badge key={role} label={role} tone="brand" />
              ))}
            </View>

            <Text
              style={[
                typography.bodySm,
                { color: colors.muted, lineHeight: 21 },
              ]}
            >
              {content.hero_description}
            </Text>
          </View>

          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={[
                styles.avatar,
                { borderColor: colors.accent, borderRadius: radius.pill },
              ]}
            />
          ) : null}
        </View>

        {/* Hero actions, mirroring the web's "Download CV" / contact CTAs */}
        <View style={[styles.heroActions, { marginTop: spacing.lg }]}>
          {resumeUrl ? (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/(app)/(tabs)/more",
                  params: { tab: "resume" },
                })
              }
              style={({ pressed }) => [
                styles.cta,
                {
                  backgroundColor: colors.gradientFrom,
                  borderRadius: radius.pill,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              accessibilityRole="button"
            >
              <Ionicons
                name="download-outline"
                size={17}
                color={colors.white}
              />
              <Text
                style={[
                  typography.bodyStrong,
                  { color: colors.white, fontSize: 13 },
                ]}
              >
                Resume
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => router.push("/(app)/(tabs)/")}
            style={({ pressed }) => [
              styles.cta,
              {
                borderColor: colors.borderStrong,
                borderWidth: StyleSheet.hairlineWidth,
                borderRadius: radius.pill,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="mail-outline" size={17} color={colors.text} />
            <Text
              style={[
                typography.bodyStrong,
                { color: colors.text, fontSize: 13 },
              ]}
            >
              Contact
            </Text>
          </Pressable>

          {isAuthenticated ? (
            <Pressable
              onPress={() => router.push("/(app)/(admin)")}
              style={({ pressed }) => [
                styles.cta,
                {
                  borderColor: colors.accent,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderRadius: radius.pill,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
              accessibilityRole="button"
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={17}
                color={colors.accent}
              />
              <Text
                style={[
                  typography.bodyStrong,
                  { color: colors.accent, fontSize: 13 },
                ]}
              >
                Admin
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* -------- Stats -------- */}
      <View style={[styles.statsRow, { padding: spacing.lg, gap: spacing.md }]}>
        <StatCard
          icon="briefcase-outline"
          value={profile?.years_experience ?? 0}
          label="Years Exp."
        />
        <StatCard
          icon="folder-open-outline"
          value={projects.length}
          label="Projects"
        />
        <StatCard
          icon="people-outline"
          value={profile?.clients_satisfied ?? 0}
          label="Clients"
        />
      </View>

      {/* -------- About preview -------- */}
      <Section
        title={content.about_heading}
        subtitle={content.about_preview}
        onPress={() => router.push("/(app)/(tabs)/about")}
        linkLabel="Read full story"
      />

      {/* -------- Skills preview -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xxl }}>
        <SectionTitle
          title={content.skills_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/skills")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                See all â†’
              </Text>
            </Pressable>
          }
        />
        <View style={styles.grid}>
          {skills.map((s) => (
            <Card key={s.id} style={styles.gridItem} variant="glass">
              <Text
                style={[typography.bodyStrong, { color: colors.text }]}
                numberOfLines={2}
              >
                {s.name}
              </Text>
              <Text
                style={[
                  typography.monoXs,
                  { color: colors.muted, marginTop: 4 },
                ]}
              >
                {s.proficiency}%
              </Text>
            </Card>
          ))}
        </View>
      </View>

      {/* -------- Experience preview -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xxl }}>
        <SectionTitle
          title={content.experience_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/experience")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                Full â†’
              </Text>
            </Pressable>
          }
        />
        <View style={{ gap: spacing.md }}>
          {experience.map((e, i) => (
            <Card key={e.id} variant="glass" style={{ gap: spacing.xs }}>
              <View style={styles.rowBetween}>
                <Text style={[typography.monoXs, { color: colors.accent }]}>
                  {String(i + 1).padStart(2, "0")}
                </Text>
                {e.is_current ? <Badge label="Current" tone="success" /> : null}
              </View>
              <Text style={[typography.h4, { color: colors.text }]}>
                {e.role}
              </Text>
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                {e.company}
              </Text>
              <Text style={[typography.monoXs, { color: colors.muted }]}>
                {e.start_date} â€” {e.is_current ? "Present" : e.end_date}
              </Text>
            </Card>
          ))}
        </View>
      </View>

      {/* -------- Projects preview -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xxl }}>
        <SectionTitle
          title={content.projects_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/projects")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                All â†’
              </Text>
            </Pressable>
          }
        />
        <View style={{ gap: spacing.md }}>
          {projects.slice(0, 4).map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => router.push("/(app)/(tabs)/projects")}
            >
              <Card variant="glass" style={{ gap: spacing.sm }}>
                <View style={styles.rowBetween}>
                  <Text style={[typography.monoXs, { color: colors.accent }]}>
                    {String(i + 1).padStart(2, "0")}
                  </Text>
                  <Badge
                    label={statusLabel(p.status)}
                    tone={statusTone(p.status)}
                  />
                </View>
                <Text style={[typography.h4, { color: colors.text }]}>
                  {p.title}
                </Text>
                <Text
                  style={[typography.bodySm, { color: colors.muted }]}
                  numberOfLines={2}
                >
                  {p.description}
                </Text>
                {p.tech_stack ? (
                  <View style={styles.techWrap}>
                    {p.tech_stack
                      .split(",")
                      .slice(0, 3)
                      .map((t: string) => (
                        <Badge key={t} label={t.trim()} />
                      ))}
                  </View>
                ) : null}
              </Card>
            </Pressable>
          ))}
        </View>
      </View>

      {/* -------- Achievements preview -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xxl }}>
        <SectionTitle
          title={content.achievements_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/achievements")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                See all â†’
              </Text>
            </Pressable>
          }
        />
        <View style={{ gap: spacing.md }}>
          {certs.map((c) => {
            const uri = mediaUrl(c.image);
            return (
              <Card key={c.id} variant="glass" padded={false}>
                <View
                  style={{
                    flexDirection: "row",
                    gap: spacing.md,
                    alignItems: "center",
                  }}
                >
                  {uri ? (
                    <Image
                      source={{ uri }}
                      style={[
                        styles.certThumb,
                        { backgroundColor: colors.surface },
                      ]}
                      resizeMode="cover"
                    />
                  ) : null}
                  <View
                    style={{
                      flex: 1,
                      paddingVertical: spacing.md,
                      paddingRight: spacing.md,
                    }}
                  >
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                      numberOfLines={2}
                    >
                      {c.title}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.muted, marginTop: 2 },
                      ]}
                    >
                      {c.date}
                    </Text>
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      </View>
    </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */

function StatCard({
  icon,
  value,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: number;
  label: string;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.xl,
          padding: spacing.md,
        },
      ]}
    >
      <Ionicons name={icon} size={22} color={colors.accent} />
      <Text style={[typography.h2, { color: colors.text, fontSize: 22 }]}>
        {value}+
      </Text>
      <Text
        style={[typography.monoXs, { color: colors.muted }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

function Section({
  title,
  subtitle,
  onPress,
  linkLabel,
}: {
  title: string;
  subtitle: string;
  onPress: () => void;
  linkLabel: string;
}) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xxl }}>
      <SectionTitle title={title} />
      <Text
        style={[typography.bodySm, { color: colors.muted, lineHeight: 21 }]}
      >
        {subtitle}
      </Text>
      <Pressable
        onPress={onPress}
        hitSlop={8}
        style={{ marginTop: spacing.md }}
      >
        <Text style={[typography.bodySm, { color: colors.accent }]}>
          {linkLabel} â†’
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroRow: { flexDirection: "row", gap: 16, alignItems: "flex-start" },
  avatar: { width: 92, height: 92, borderWidth: 2 },
  roles: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  heroActions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  statsRow: { flexDirection: "row" },
  statCard: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: { width: "47.5%", flexGrow: 1 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  techWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  certThumb: { width: 76, height: 76 },
});
