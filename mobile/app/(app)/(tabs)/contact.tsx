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
import { contactApi, linksApi, profileApi } from "../../../src/api";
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

  // Matches the website's floating WhatsApp shortcut — same number.
  const WHATSAPP_NUMBER = "919569648077";
  const toast = useToast();
  const content = useSiteContent("contact", CONTACT_DEFAULTS);

  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [sending, setSending] = useState(false);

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

  const submit = async () => {
    const nextErrors: Record<string, string | null> = {};
    if (!form.name.trim()) nextErrors.name = "Please enter your name.";
    if (!form.phone.trim())
      nextErrors.phone = "Please enter your WhatsApp number.";
    else if (form.phone.replace(/[^0-9]/g, "").length < 10)
      nextErrors.phone = "Please enter a valid phone number.";
    if (!form.message.trim()) nextErrors.message = "Please write a message.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSending(true);
    try {
      // The backend stores the message and mirrors it to WhatsApp, so the
      // owner is notified on their phone exactly like the website form.
      const result = await contactApi.send({
        name: form.name.trim(),
        phone: form.phone.trim(),
        message: form.message.trim(),
      });
      toast.success(result.detail || "Thanks! Your message has been received.");
      setForm({ name: "", phone: "", message: "" });

      // If WhatsApp delivery was not configured server-side, offer the direct
      // wa.me route so the message still reaches the owner.
      if (!result.whatsapp_sent && result.whatsapp_link) {
        Linking.openURL(result.whatsapp_link).catch(() => {});
      }
    } catch (err) {
      // `http` already converts failures into an ApiError carrying a
      // display-ready message, so there is nothing to unpack here.
      const detail = err instanceof Error ? err.message : "";
      toast.error(detail || "Could not send your message. Please try WhatsApp.");
    } finally {
      setSending(false);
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
      <Card variant="vivid" accentIndex={0} style={{ gap: spacing.md }}>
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
      <Card variant="vivid" accentIndex={1} style={{ gap: spacing.lg }}>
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
        {/* Phone, not email — the enquiry is answered on WhatsApp, so the
            visitor's number is what actually lets the owner reply. */}
        <Input
          label="Your WhatsApp Number"
          placeholder="+91 98765 43210"
          value={form.phone}
          onChangeText={(t) => setForm((f) => ({ ...f, phone: t }))}
          keyboardType="phone-pad"
          autoCapitalize="none"
          error={errors.phone}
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
          label={sending ? "Sending..." : "Send Message"}
          onPress={submit}
          loading={sending}
          fullWidth
          icon="send-outline"
        />

        {/* Direct WhatsApp route — same shortcut as the website. */}
        <Pressable
          onPress={() =>
            Linking.openURL(
              `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                "Hi Kesh! I'd like to talk about a project.",
              )}`,
            ).catch(() => {})
          }
          accessibilityRole="link"
          style={({ pressed }) => [
            styles.waBtn,
            {
              borderRadius: radius.lg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="logo-whatsapp" size={19} color="#fff" />
          <Text style={[typography.bodySm, { color: "#fff", fontWeight: "600" }]}>
            Chat on WhatsApp
          </Text>
        </Pressable>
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
  waBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 13,
    backgroundColor: "#25D366",
    marginTop: 12,
  },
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
