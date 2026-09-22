import React from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { profileApi } from "../../../src/api";
import { mediaUrl } from "../../../src/config/env";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useTheme } from "../../../src/theme";
import { Card, ListSkeleton, ErrorState } from "../../../src/components/ui";
import type { Profile } from "../../../src/types";

const ABOUT_DEFAULTS = {
  page_heading: "About Me",
  intro_line: "I am a Full Stack Developer",
  paragraph_1:
    "I'm a passionate Full Stack Developer with hands-on experience building modern, scalable web applications using React, Django, and MySQL. I enjoy turning complex problems into clean, intuitive digital products — from pixel-perfect interfaces to robust backend architecture.",
  paragraph_2:
    "My approach blends strong engineering fundamentals with an eye for design, ensuring every project I ship is both performant and a pleasure to use. I'm constantly exploring new tools and best practices to stay ahead of the curve in a fast-moving industry.",
  paragraph_3:
    "Beyond code, I care deeply about collaboration, clear communication, and delivering real value to the people I build for — whether that's a startup founder, a small business, or a large team.",
};

/** About page — mobile equivalent of `/about`. */
export default function AboutScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const content = useSiteContent("about", ABOUT_DEFAULTS);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    () => profileApi.list().catch(() => [] as Profile[]),
    [],
  );

  const profile = data?.[0] ?? null;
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
            {profile?.full_name || "Your Name"}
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
