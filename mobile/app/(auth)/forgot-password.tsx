import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authApi } from "../../src/api";
import { useTheme } from "../../src/theme";
import { Button, Card, Input, PasswordInput } from "../../src/components/ui";

/**
 * Forgot / Reset password — the mobile equivalent of `/forgot-password`.
 *
 * Two-step flow identical to the website:
 *   step 1: POST /auth/forgot-password/  { email }            -> emails a code
 *   step 2: POST /auth/reset-password/   { email, code, new_password }
 */
export default function ForgotPasswordScreen() {
  const { colors, spacing, typography } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    },
    [],
  );

  const requestCode = async () => {
    setMessage(null);
    if (!email.trim()) {
      setIsError(true);
      setMessage("Please enter your email address.");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.requestPasswordReset(email);
      setStep(2);
      setIsError(false);
      setMessage(
        "Verification code sent to your email (check the server console in dev mode).",
      );
    } catch (e) {
      setIsError(true);
      setMessage(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const resetPassword = async () => {
    setMessage(null);
    if (!code.trim() || !password) {
      setIsError(true);
      setMessage("Enter the verification code and your new password.");
      return;
    }
    if (password.length < 6) {
      setIsError(true);
      setMessage("New password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword(email, code, password);
      setIsError(false);
      setMessage("Password reset successful! Redirecting to login…");
      redirectTimer.current = setTimeout(
        () => router.replace("/(auth)/login"),
        1500,
      );
    } catch (e) {
      setIsError(true);
      setMessage(e instanceof Error ? e.message : "Invalid code");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { padding: spacing.xl, paddingTop: insets.top + spacing.huge },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={{
            alignSelf: "flex-start",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={20} color={colors.muted} />
          <Text style={[typography.bodySm, { color: colors.muted }]}>Back</Text>
        </Pressable>

        <View
          style={{
            alignItems: "center",
            gap: spacing.sm,
            marginVertical: spacing.xxl,
          }}
        >
          <View
            style={[
              styles.logo,
              { backgroundColor: colors.secondary, borderRadius: 22 },
            ]}
          >
            <Ionicons name="key" size={28} color={colors.white} />
          </View>
          <Text style={[typography.h2, { color: colors.text }]}>
            Reset Password
          </Text>
          <Text
            style={[
              typography.bodySm,
              { color: colors.muted, textAlign: "center" },
            ]}
          >
            {step === 1
              ? "We'll email you a verification code"
              : "Enter the code and your new password"}
          </Text>
        </View>

        <Card style={{ gap: spacing.lg }}>
          {message ? (
            <View
              style={[
                styles.msgBox,
                {
                  backgroundColor: isError
                    ? colors.dangerSoft
                    : colors.infoSoft,
                  borderRadius: 12,
                },
              ]}
            >
              <Ionicons
                name={isError ? "alert-circle" : "information-circle"}
                size={17}
                color={isError ? colors.danger : colors.accent}
              />
              <Text
                style={[
                  typography.bodySm,
                  { color: isError ? colors.danger : colors.accent, flex: 1 },
                ]}
              >
                {message}
              </Text>
            </View>
          ) : null}

          {step === 1 ? (
            <>
              <Input
                label="Email"
                icon="mail-outline"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={requestCode}
                required
              />
              <Button
                label="Send Verification Code"
                onPress={requestCode}
                loading={submitting}
                fullWidth
                size="lg"
                icon="send-outline"
              />
            </>
          ) : (
            <>
              <Input
                label="Verification Code"
                icon="shield-checkmark-outline"
                placeholder="6-digit code"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                required
              />
              <PasswordInput
                label="New Password"
                placeholder="At least 6 characters"
                value={password}
                onChangeText={setPassword}
                required
              />
              <Button
                label="Reset Password"
                onPress={resetPassword}
                loading={submitting}
                fullWidth
                size="lg"
                icon="checkmark-done-outline"
              />
              <Pressable
                onPress={requestCode}
                hitSlop={8}
                style={{ alignSelf: "center" }}
              >
                <Text style={[typography.bodySm, { color: colors.accent }]}>
                  Resend code
                </Text>
              </Pressable>
            </>
          )}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, maxWidth: 520, width: "100%", alignSelf: "center" },
  logo: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  msgBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12 },
});
