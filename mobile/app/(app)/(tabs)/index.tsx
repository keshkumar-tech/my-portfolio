import React, { useCallback, useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  certificatesApi,
  experienceApi,
  linksApi,
  profileApi,
  projectsApi,
  resumesApi,
  skillsApi,
  faqsApi,
} from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useAuth } from "../../../src/context/AuthProvider";
import { useTheme } from "../../../src/theme";
import {
  AccentIcon,
  Badge,
  Card,
  ErrorState,
  ListSkeleton,
  SectionTitle,
  statusLabel,
  statusTone,
} from "../../../src/components/ui";
import { ResumeDownloadModal } from "../../../src/components/ResumeDownloadModal";
import type {
  Certificate,
  Experience,
  Faq,
  Profile,
  Project,
  Resume,
  Skill,
  SocialLink,
} from "../../../src/types";

function socialIconFor(
  icon?: string,
  platform?: string,
): keyof typeof Ionicons.glyphMap {
  const key = (icon || platform || "").toLowerCase();
  if (key.includes("instagram")) return "logo-instagram";
  if (key.includes("twitter") || key === "x" || key.includes("/ x"))
    return "logo-twitter";
  if (key.includes("linkedin")) return "logo-linkedin";
  if (key.includes("github")) return "logo-github";
  if (key.includes("youtube")) return "logo-youtube";
  if (key.includes("facebook")) return "logo-facebook";
  if (key.includes("whatsapp")) return "logo-whatsapp";
  if (key.includes("website") || key.includes("portfolio"))
    return "globe-outline";
  return "link-outline";
}

/** Same editable defaults as the website's Home page. */
const HOME_DEFAULTS = {
  hero_eyebrow: "Welcome to my portfolio",
  hero_greeting: "Hi, I'm",
  hero_name: "Kesh Kumar",
  hero_roles:
    "Full Stack Developer,Angular & React Developer,Python (Django) & MySQL,React Native Developer",
  hero_description:
    "Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile apps using Angular, React, React Native, TypeScript, Python (Django) and MySQL.",
  about_heading: "About Me",
  about_preview:
    "Full Stack Developer with 2 years of hands-on experience, including a 6-month internship, working across Carsauda web & mobile, EBCAS, Workians, IPL QR, Bimabachat and Python automation for 8 insurer portals.",
  skills_heading: "Skills",
  experience_heading: "Experience",
  projects_heading: "Projects",
  achievements_heading: "Achievements",
  faq_heading: "Frequently Asked Questions",
  faq_subheading:
    "Common questions about my experience, tech stack and recent projects.",
  cta_heading: "Let's build something reliable together",
  cta_text:
    "Looking for a Full Stack Developer or want to discuss a project? Feel free to reach out.",
};

/** Bundles every Home-screen request into one loader so states stay coherent. */
async function loadHome() {
  const [projects, skills, experience, certs, profile, resumes, faqs, links] =
    await Promise.all([
      projectsApi.list().catch(() => [] as Project[]),
      skillsApi.list().catch(() => [] as Skill[]),
      experienceApi.list().catch(() => [] as Experience[]),
      certificatesApi.list().catch(() => [] as Certificate[]),
      profileApi.list().catch(() => [] as Profile[]),
      resumesApi.list().catch(() => [] as Resume[]),
      faqsApi.list().catch(() => [] as Faq[]),
      linksApi.list().catch(() => [] as SocialLink[]),
    ]);
  return { projects, skills, experience, certs, profile, resumes, faqs, links };
}

export default function HomeScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 360;
  const isTablet = width >= 720;
  const skillItemWidth = isTablet ? "31.8%" : "47.5%";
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
  const faqs = data?.faqs ?? [];
  const links = data?.links ?? [];

  // Which FAQ is expanded (null = all closed). Mirrors the web accordion.
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showResumeModal, setShowResumeModal] = useState(false);

  const avatarUrl = mediaUrl(profile?.avatar ?? null);
  const primaryResume = resumes.find((r) => r.is_primary) || resumes[0] || null;
  const resumeUrl = mediaUrl(
    primaryResume?.file || "/media/resumes/Kesh_Kumar_Full_Stack_Developer.pdf",
  );
  const resumeTitle =
    primaryResume?.title || "Kesh Kumar — Full Stack Developer Resume";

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
        paddingBottom: spacing.xxl,
        paddingTop: insets.top + spacing.lg,
        width: "100%",
        maxWidth: isTablet ? 960 : undefined,
        alignSelf: "center",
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
        <View
          style={[
            styles.heroRow,
            isCompact && { flexDirection: "column-reverse", alignItems: "flex-start" },
          ]}
        >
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
                isTablet && { width: 120, height: 120 },
                { borderColor: colors.accent, borderRadius: radius.pill },
              ]}
            />
          ) : null}
        </View>

        {/* Hero actions, mirroring the web's "Download Resume" / contact CTAs */}
        <View style={[styles.heroActions, { marginTop: spacing.lg }]}>
          {resumeUrl ? (
            <Pressable
              onPress={() => setShowResumeModal(true)}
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
                Download Resume
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => router.push("/(app)/(tabs)/contact")}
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
      <View
        style={[
          styles.statsRow,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
        ]}
      >
        <StatCard
          icon="briefcase-outline"
          value={profile?.years_experience ?? 0}
          label="Years Exp."
          accentIndex={0}
        />
        <StatCard
          icon="folder-open-outline"
          value={projects.length}
          label="Projects"
          accentIndex={1}
        />
        <StatCard
          icon="people-outline"
          value={profile?.clients_satisfied ?? 0}
          label="Clients"
          accentIndex={2}
        />
      </View>

      {/* -------- About preview -------- */}
      {/* Photo + a real paragraph + live facts, so the section reads as an
          introduction rather than a single link. */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionTitle title={content.about_heading} />
        <Card variant="vivid" accentIndex={0} style={{ gap: spacing.md }}>
          <View style={styles.aboutRow}>
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={[styles.aboutPhoto, { borderColor: colors.accent }]}
              />
            ) : (
              <View
                style={[
                  styles.aboutPhoto,
                  styles.aboutPhotoEmpty,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="person-outline" size={34} color={colors.muted} />
              </View>
            )}

            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[typography.h4, { color: colors.text }]}>
                {profile?.full_name || "Kesh Kumar"}
              </Text>
              <Text style={[typography.caption, { color: colors.accent }]}>
                {(content.hero_roles || "Full Stack Developer").split(",")[0].trim()}
              </Text>
              {profile?.location ? (
                <Text
                  style={[
                    typography.caption,
                    { color: colors.muted, marginTop: 2 },
                  ]}
                >
                  {profile.location}
                </Text>
              ) : null}
            </View>
          </View>

          <Text
            style={[typography.bodySm, { color: colors.muted, lineHeight: 21 }]}
          >
            {content.about_preview}
          </Text>

          {/* Live numbers rather than filler, mirroring the web section. */}
          <View style={styles.aboutFacts}>
            <Badge label={`${projects.length} projects`} tone="brand" />
            {profile?.years_experience ? (
              <Badge label={`${profile.years_experience}+ yrs experience`} />
            ) : null}
            {skills.length ? (
              <Badge label={`${skills.length} skills`} />
            ) : null}
          </View>

          <Pressable
            onPress={() => router.push("/(app)/(tabs)/about")}
            accessibilityRole="button"
            style={styles.aboutLink}
          >
            <Text style={[typography.bodySm, { color: colors.accent }]}>
              Read full story
            </Text>
            <Ionicons name="arrow-forward" size={15} color={colors.accent} />
          </Pressable>
        </Card>
      </View>

      {/* -------- Skills preview -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionTitle
          title={content.skills_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/skills")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                See all →
              </Text>
            </Pressable>
          }
        />
        <View style={styles.grid}>
          {skills.map((s, i) => (
            <Card
              key={s.id}
              style={[styles.gridItem, { width: skillItemWidth }]}
              variant="vivid"
              accentIndex={i}
            >
              <AccentIcon
                letter={s.name.slice(0, 1)}
                accentIndex={i}
                size={30}
              />
              <Text
                style={[
                  typography.bodyStrong,
                  { color: colors.text, marginTop: 8 },
                ]}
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
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionTitle
          title={content.experience_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/experience")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                Full →
              </Text>
            </Pressable>
          }
        />
        <View style={isTablet ? styles.tabletGrid : { gap: spacing.md }}>
          {experience.map((e, i) => (
            <Card
              key={e.id}
              variant="vivid"
              accentIndex={i}
              style={[{ gap: spacing.xs }, isTablet && { width: "48.8%" }]}
            >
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
                {e.start_date} — {e.is_current ? "Present" : e.end_date}
              </Text>
            </Card>
          ))}
        </View>
      </View>

      {/* -------- Projects preview -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionTitle
          title={content.projects_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/projects")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                All →
              </Text>
            </Pressable>
          }
        />
        <View style={isTablet ? styles.tabletGrid : { gap: spacing.md }}>
          {projects.slice(0, 4).map((p, i) => {
            const thumbUri = mediaUrl(p.thumbnail);
            return (
              <Pressable
                key={p.id}
                onPress={() => router.push("/(app)/(tabs)/projects")}
                style={isTablet ? { width: "48.8%" } : undefined}
              >
                <Card variant="vivid" accentIndex={i} padded={false}>
                  {thumbUri ? (
                    <Image
                      source={{ uri: thumbUri }}
                      style={[
                        styles.projectThumb,
                        { backgroundColor: colors.surface },
                      ]}
                      resizeMode="cover"
                    />
                  ) : null}
                  <View style={{ padding: spacing.lg, gap: spacing.sm }}>
                    <View style={styles.rowBetween}>
                      <AccentIcon accentIndex={i} size={28} letter={String(i + 1)} />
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
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* -------- Achievements preview -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <SectionTitle
          title={content.achievements_heading}
          right={
            <Pressable
              onPress={() => router.push("/(app)/(tabs)/achievements")}
              hitSlop={8}
            >
              <Text style={[typography.bodySm, { color: colors.accent }]}>
                See all →
              </Text>
            </Pressable>
          }
        />
        <View style={isTablet ? styles.tabletGrid : { gap: spacing.md }}>
          {certs.map((c, i) => {
            const uri = mediaUrl(c.image);
            return (
              <Pressable
                key={c.id}
                onPress={() => router.push("/(app)/(tabs)/achievements")}
                style={isTablet ? { width: "48.8%" } : undefined}
              >
                <Card variant="vivid" accentIndex={i} padded={false}>
                  {uri ? (
                    <Image
                      source={{ uri }}
                      style={[
                        styles.certBanner,
                        { backgroundColor: colors.surface },
                      ]}
                      resizeMode="cover"
                    />
                  ) : null}
                  <View style={{ padding: spacing.lg, gap: 4 }}>
                    <Text
                      style={[typography.bodyStrong, { color: colors.text }]}
                      numberOfLines={2}
                    >
                      {c.title}
                    </Text>
                    {c.description ? (
                      <Text
                        style={[typography.caption, { color: colors.accent }]}
                        numberOfLines={2}
                      >
                        {c.description}
                      </Text>
                    ) : null}
                    <Text
                      style={[
                        typography.monoXs,
                        { color: colors.muted, marginTop: 2 },
                      ]}
                    >
                      {c.date}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* -------- Connect & Socials -------- */}
      {links.length > 0 && (
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <SectionTitle title="Connect & Socials" />
          <View style={styles.socialWrap}>
            {links.map((link) => (
              <Pressable
                key={link.id}
                onPress={() => Linking.openURL(link.url).catch(() => {})}
                accessibilityRole="link"
                accessibilityLabel={link.platform}
                style={({ pressed }) => [
                  styles.socialChip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.pill,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={socialIconFor(link.icon, link.platform)}
                  size={16}
                  color={colors.accent}
                />
                <Text style={[typography.bodySm, { color: colors.text }]}>
                  {link.platform}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* -------- FAQs (tap a question to reveal its answer) -------- */}
      {faqs.length > 0 && (
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
          <SectionTitle
            title={content.faq_heading}
            subtitle={content.faq_subheading}
          />
          <View style={{ gap: spacing.md }}>
            {faqs.map((f, i) => {
              const open = openFaq === f.id;
              return (
                <Card key={f.id} variant="vivid" accentIndex={i}>
                  <Pressable
                    onPress={() => setOpenFaq(open ? null : f.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    style={styles.faqHeader}
                  >
                    <Text
                      style={[
                        typography.bodyStrong,
                        { color: colors.text, flex: 1 },
                      ]}
                    >
                      {f.question}
                    </Text>
                    <Ionicons
                      name={open ? "remove-circle" : "add-circle"}
                      size={20}
                      color={colors.accent}
                    />
                  </Pressable>
                  {open ? (
                    <Text
                      style={[
                        typography.bodySm,
                        {
                          color: colors.muted,
                          lineHeight: 21,
                          marginTop: spacing.sm,
                        },
                      ]}
                    >
                      {f.answer}
                    </Text>
                  ) : null}
                </Card>
              );
            })}
          </View>
        </View>
      )}

      {/* -------- Closing CTA Card -------- */}
      <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
        <Card variant="vivid" accentIndex={0} padded={false}>
          <Image
            source={{ uri: mediaUrl("/media/site/cta-workspace.jpg")! }}
            style={[styles.ctaBanner, { backgroundColor: colors.surface }]}
            resizeMode="cover"
          />
          <View style={{ padding: spacing.lg, gap: spacing.sm, alignItems: "center" }}>
            <Text
              style={[
                typography.h3,
                { color: colors.text, textAlign: "center" },
              ]}
            >
              {content.cta_heading}
            </Text>
            <Text
              style={[
                typography.bodySm,
                { color: colors.muted, textAlign: "center", lineHeight: 21 },
              ]}
            >
              {content.cta_text}
            </Text>
            <View style={[styles.ctaButtonsRow, { marginTop: spacing.sm }]}>
              <Pressable
                onPress={() => router.push("/(app)/(tabs)/contact")}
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
                <Ionicons name="mail-outline" size={16} color={colors.white} />
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: colors.white, fontSize: 13 },
                  ]}
                >
                  Send a message
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/(app)/(tabs)/projects")}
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
                <Ionicons
                  name="folder-open-outline"
                  size={16}
                  color={colors.text}
                />
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: colors.text, fontSize: 13 },
                  ]}
                >
                  See my work
                </Text>
              </Pressable>
            </View>
          </View>
        </Card>
      </View>
    </ScrollView>
    <ResumeDownloadModal
      visible={showResumeModal}
      resumeUrl={resumeUrl}
      resumeTitle={resumeTitle}
      onClose={() => setShowResumeModal(false)}
    />
    </View>
  );
}

/* ------------------------------------------------------------------ */

function StatCard({
  icon,
  value,
  label,
  accentIndex = 0,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: number;
  label: string;
  accentIndex?: number;
}) {
  const { colors, radius, spacing, typography } = useTheme();
  return (
    <Card
      variant="vivid"
      accentIndex={accentIndex}
      style={[
        styles.statCard,
        {
          borderRadius: radius.xl,
          padding: spacing.md,
        },
      ]}
    >
      <AccentIcon icon={icon} accentIndex={accentIndex} size={34} />
      <Text style={[typography.h2, { color: colors.text, fontSize: 22 }]}>
        {value}+
      </Text>
      <Text
        style={[typography.monoXs, { color: colors.muted }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Card>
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
  tabletGrid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  techWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  projectThumb: { width: "100%", aspectRatio: 16 / 10 },
  certBanner: { width: "100%", aspectRatio: 16 / 10 },
  socialWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  socialChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  aboutRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  aboutPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
  },
  aboutPhotoEmpty: { alignItems: "center", justifyContent: "center" },
  aboutFacts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  aboutLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 4,
  },
  faqHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  ctaBanner: { width: "100%", aspectRatio: 16 / 9 },
  ctaButtonsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
});
