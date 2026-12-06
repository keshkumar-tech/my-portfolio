import React, { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { profileApi, resumesApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useTheme } from "../../../src/theme";
import { Button, Card, ListSkeleton, ErrorState } from "../../../src/components/ui";
import { ResumeDownloadModal } from "../../../src/components/ResumeDownloadModal";
import type { Profile, Resume } from "../../../src/types";

const ABOUT_DEFAULTS = {
  page_heading: "About Me",
  intro_line: "Full Stack Developer | Angular, React, Python (Django), MySQL",
  paragraph_1:
    "I'm Kesh Kumar, a Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile applications using Angular, React, React Native, TypeScript, Python (Django), PHP and MySQL.",
  paragraph_2:
    "At Vartulz Technologies Pvt. Ltd. (Mar 2025 – Present), I work across 5 live client projects — Carsauda (web & mobile, 1.3 lakh+ vehicle listings and 880+ individual users), EBCAS Government Portal, Workians Reality, IPL QR Code System and Bimabachat — validating features with manual and Playwright testing, shipping via GitLab branch workflows, and building Python automation for 8 insurer portals.",
  paragraph_3:
    "Previously, during my 6-month internship at Urgent IT Solution (Apr 2024 – Oct 2024), I built 4 client websites from scratch deployed on cPanel and handled on-page SEO ranking the site in the top 3 in Noida. B.Tech CSE, AKTU Lucknow (2025, CGPA: 7.99).",
};

/** About page — mobile equivalent of `/about`. */
export default function AboutScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const content = useSiteContent("about", ABOUT_DEFAULTS);
  const [showResumeModal, setShowResumeModal] = useState(false);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    async () => {
      const [profiles, resumes] = await Promise.all([
        profileApi.list().catch(() => [] as Profile[]),
        resumesApi.list().catch(() => [] as Resume[]),
      ]);
      return { profile: profiles[0] ?? null, resumes };
    },
    [],
  );

  const profile = data?.profile ?? null;
  const resumes = data?.resumes ?? [];
  const primaryResume = resumes.find((r) => r.is_primary) || resumes[0] || null;
  const resumeUrl = mediaUrl(
    primaryResume?.file || "/media/resumes/Kesh_Kumar_Full_Stack_Developer.pdf",
  );
  const resumeTitle =
    primaryResume?.title || "Kesh Kumar — Full Stack Developer Resume";
  const avatarUrl = mediaUrl(profile?.avatar ?? null);

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <View style={{ height: insets.top + spacing.lg }} />
        <ListSkeleton count={3} height={120} />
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
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingTop: insets.top + spacing.xl,
        paddingBottom: spacing.huge,
        gap: spacing.xl,
        width: "100%",
        maxWidth: isTablet ? 860 : undefined,
        alignSelf: "center",
      }}
    >
      {/* Profile card (web uses a tilting gradient card; here a gradient border) */}
      <View
        style={[
          styles.gradientBorder,
          {
            borderRadius: radius.xxl + 4,
            backgroundColor: colors.gradientFrom,
          },
        ]}
      >
        <Card
          variant="vivid"
          accentIndex={0}
          style={{
            alignItems: "center",
            gap: spacing.md,
            paddingVertical: spacing.xxl,
          }}
        >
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
              <Ionicons name="person" size={48} color={colors.muted} />
            )}
          </View>
          <Text style={[typography.h2, { color: colors.text }]}>
            {profile?.full_name || "Kesh Kumar"}
          </Text>
          <Text style={[typography.monoSm, { color: colors.accent }]}>
            {profile?.tagline || content.intro_line}
          </Text>

          {profile?.location ? (
            <View style={styles.metaRow}>
              <Ionicons
                name="location-outline"
                size={15}
                color={colors.muted}
              />
              <Text style={[typography.caption, { color: colors.muted }]}>
                {profile.location}
              </Text>
            </View>
          ) : null}

          {resumeUrl ? (
            <Button
              label="Download Resume"
              icon="download-outline"
              onPress={() => setShowResumeModal(true)}
              style={{ marginTop: spacing.xs }}
            />
          ) : null}
        </Card>
      </View>

      <View style={{ gap: spacing.md }}>
        <Text style={[typography.h2, { color: colors.text }]}>
          {content.page_heading}
        </Text>
        {[content.paragraph_1, content.paragraph_2, content.paragraph_3].map(
          (p, i) => (
            <Text
              key={i}
              style={[typography.body, { color: colors.muted, lineHeight: 24 }]}
            >
              {p}
            </Text>
          ),
        )}
      </View>

      {profile ? (
        <Card variant="vivid" accentIndex={1} style={{ gap: spacing.md }}>
          <Text style={[typography.h4, { color: colors.text }]}>
            At a glance
          </Text>
          <DetailRow
            icon="calendar-outline"
            label="Years of experience"
            value={`${profile.years_experience}`}
          />
          <DetailRow
            icon="people-outline"
            label="Clients satisfied"
            value={`${profile.clients_satisfied}`}
          />
          {profile.phone ? (
            <DetailRow
              icon="call-outline"
              label="Phone"
              value={profile.phone}
            />
          ) : null}
          {profile.email ? (
            <DetailRow
              icon="mail-outline"
              label="Email"
              value={profile.email}
            />
          ) : null}
        </Card>
      ) : null}

      <ResumeDownloadModal
        visible={showResumeModal}
        resumeUrl={resumeUrl}
        resumeTitle={resumeTitle}
        onClose={() => setShowResumeModal(false)}
      />
    </ScrollView>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={16} color={colors.accent} />
      <Text style={[typography.bodySm, { color: colors.muted, flex: 1 }]}>
        {label}
      </Text>
      <Text
        style={[typography.bodySm, { color: colors.text }]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gradientBorder: { padding: 2 },
  avatarWrap: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
  },
  avatar: { width: "100%", height: "100%" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});
