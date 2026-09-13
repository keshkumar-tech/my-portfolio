import React, { useCallback, useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { linksApi, profileApi } from "../../../src/api";
import { useAsync } from "../../../src/hooks/useAsync";
import { useSiteContent } from "../../../src/hooks/useSiteContent";
import { useToast } from "../../../src/context/ToastProvider";
import { useTheme } from "../../../src/theme";
import {
  Button,
  Card,
  ErrorState,
  Input,
  ListSkeleton,
  SectionTitle,
  TextArea,
} from "../../../src/components/ui";
import type { Profile, SocialLink } from "../../../src/types";

const CONTACT_DEFAULTS = {
  heading: "Get In Touch",
  subheading:
    "Have a project in mind or just want to say hi? Reach out anytime.",
};

/**
 * Contact page — mobile equivalent of `/contact`.
 *
 * Shows the same profile details and social links, and keeps the same message
 * form. Like the website, the form is a local draft (the site itself does not
 * post to a backend endpoint yet), so we surface the same "ready to send"
 * state and additionally offer one-tap email/phone/social handoff — which is
 * the more useful native behaviour.
 */
export default function ContactScreen() {
  const { colors, spacing, typography, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const content = useSiteContent("contact", CONTACT_DEFAULTS);

  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const load = useCallback(async () => {
    const [profileRows, links] = await Promise.all([
      profileApi.list().catch(() => [] as Profile[]),
      linksApi.list().catch(() => [] as SocialLink[]),
    ]);
    return { profile: profileRows[0] ?? null, links };
  }, []);

  const { data, loading, error, isNetworkError, refresh, loaded } = useAsync(
    load,
    [],
  );

  const profile = data?.profile ?? null;
  const links = data?.links ?? [];

  const submit = () => {
    const nextErrors: Record<string, string | null> = {};
    if (!form.name.trim()) nextErrors.name = "Please enter your name.";
    if (!form.email.trim()) nextErrors.email = "Please enter your email.";
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      nextErrors.email = "Please enter a valid email address.";
    if (!form.message.trim()) nextErrors.message = "Please write a message.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    // The website shows the same informational message (no backend endpoint).
    toast.success("Message ready to send — connect this form to an email API.");
  };

  if (loading && !loaded) {
    return (
      <View
        style={[
          styles.flex,
          { backgroundColor: colors.background, padding: spacing.lg },
        ]}
      >
        <View style={{ height: insets.top + spacing.lg }} />
        <ListSkeleton count={2} height={140} />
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

  const email = profile?.email || "you@example.com";
  const phone = profile?.phone || "";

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
      <SectionTitle title={content.heading} subtitle={content.subheading} />

      {/* Contact details — tap to call / email (native improvement) */}
      <Card style={{ gap: spacing.md }}>
        <ContactRow
          icon="mail-outline"
          label={email}
          onPress={
            profile?.email
              ? () => Linking.openURL(`mailto:${profile.email}`).catch(() => {})
              : undefined
          }
        />
        <ContactRow
          icon="call-outline"
          label={phone || "Not provided"}
          onPress={
            phone
              ? () => Linking.openURL(`tel:${phone}`).catch(() => {})
              : undefined
          }
        />
        <ContactRow
          icon="location-outline"
          label={profile?.location || "India"}
        />
        {profile?.github ? (
          <ContactRow
            icon="logo-github"
            label="GitHub profile"
            onPress={() => Linking.openURL(profile.github).catch(() => {})}
          />
        ) : null}
        {profile?.linkedin ? (
          <ContactRow
            icon="logo-linkedin"
            label="LinkedIn profile"
            onPress={() => Linking.openURL(profile.linkedin).catch(() => {})}
          />
        ) : null}
      </Card>

      {/* Social links from the `/links/` endpoint */}
      {links.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.muted }]}>
            Follow me
          </Text>
          <View style={styles.linkWrap}>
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
                <Ionicons name="link-outline" size={16} color={colors.accent} />
                <Text style={[typography.bodySm, { color: colors.text }]}>
                  {link.platform}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Message form — same three fields as the website */}
      <Card style={{ gap: spacing.lg }}>
        <Text style={[typography.h4, { color: colors.text }]}>
          Send a message
        </Text>

        <Input
          label="Your Name"
          placeholder="Jane Doe"
          value={form.name}
          onChangeText={(t) => setForm((f) => ({ ...f, name: t }))}
          error={errors.name}
          required
        />
        <Input
          label="Your Email"
          placeholder="jane@example.com"
          value={form.email}
          onChangeText={(t) => setForm((f) => ({ ...f, email: t }))}
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
          required
        />
        <TextArea
          label="Message"
          placeholder="Tell me about your project…"
          value={form.message}
          onChangeText={(t) => setForm((f) => ({ ...f, message: t }))}
          error={errors.message}
          required
        />

        <Button
          label="Send Message"
          onPress={submit}
          fullWidth
          icon="send-outline"
        />
      </Card>
    </ScrollView>
  );
}

function ContactRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
}) {
  const { colors, typography } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "link" : "text"}
      style={styles.contactRow}
    >
      <Ionicons name={icon} size={19} color={colors.accent} />
      <Text
        style={[typography.body, { color: colors.text, flex: 1 }]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {onPress ? (
        <Ionicons name="open-outline" size={15} color={colors.muted} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  linkWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  socialChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
