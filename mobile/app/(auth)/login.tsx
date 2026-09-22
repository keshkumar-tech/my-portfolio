import React, { useState } from "react";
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
import { useAuth } from "../../src/context/AuthProvider";
import { useToast } from "../../src/context/ToastProvider";
import { useTheme } from "../../src/theme";
import { Button, Card, Input, PasswordInput } from "../../src/components/ui";

/**
 * Login screen — the mobile equivalent of `/login`.
 *
 * Uses the SAME endpoint (`POST /auth/login/`) with the same field names, and
 * stores the returned JWT in the Android Keystore via AuthProvider. After a
 * successful sign-in the user lands on the admin dashboard, exactly like the
 * website's `navigate('/admin')`.
 */
export default function LoginScreen() {
  const { colors, spacing, typography } = useTheme();
  const { login } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      router.replace("/(app)/(admin)");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Login failed";
      setError(message);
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
        <View
          style={{
            alignItems: "center",
            gap: spacing.sm,
            marginBottom: spacing.xxl,
          }}
        >
          <View
            style={[
              styles.logo,
              { backgroundColor: colors.gradientFrom, borderRadius: 22 },
            ]}
          >
            <Ionicons name="code-slash" size={30} color={colors.white} />
          </View>
          <Text style={[typography.h2, { color: colors.accent }]}>
            Welcome Back
          </Text>
          <Text
            style={[
              typography.bodySm,
              { color: colors.muted, textAlign: "center" },
            ]}
          >
            Login to access the admin dashboard
          </Text>
        </View>

        <Card variant="vivid" accentIndex={0} style={{ gap: spacing.lg }}>
          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderRadius: 12 },
              ]}
            >
              <Ionicons name="alert-circle" size={17} color={colors.danger} />
              <Text
                style={[typography.bodySm, { color: colors.danger, flex: 1 }]}
              >
                {error}
              </Text>
            </View>
          ) : null}

          <Input
            label="Email"
            icon="mail-outline"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            returnKeyType="next"
            required
          />

          <PasswordInput
            label="Password"
            placeholder="Your password"
            value={password}
            onChangeText={setPassword}
            returnKeyType="done"
            onSubmitEditing={submit}
            required
          />

          <Pressable
            onPress={() => router.push("/(auth)/forgot-password")}
            hitSlop={8}
            style={{ alignSelf: "flex-end" }}
            accessibilityRole="button"
          >
            <Text
              style={[
                typography.bodySm,
                { color: colors.accent, fontWeight: "600" },
              ]}
            >
              Forgot Password?
            </Text>
          </Pressable>

          <Button
            label="Login"
            onPress={submit}
            loading={submitting}
            fullWidth
            size="lg"
            icon="log-in-outline"
          />
        </Card>

        <Pressable
          onPress={() => router.replace("/(app)/(tabs)")}
          hitSlop={8}
          style={{ alignSelf: "center", marginTop: spacing.xl }}
          accessibilityRole="button"
        >
          <Text style={[typography.bodySm, { color: colors.muted }]}>
            ← Back to portfolio
          </Text>
        </Pressable>

        {/* Hint: the real admin row seeded in the backend DB. */}
        <Text
          style={[
            typography.monoXs,
            { color: colors.muted, textAlign: "center", marginTop: spacing.xl },
          ]}
        >
          Admin: skeshkumar918@gmail.com / Admin@123
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
  },
  logo: {
    width: 62,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
  },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12 },
});
