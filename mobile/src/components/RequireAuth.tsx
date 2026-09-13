import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/context/AuthProvider";
import { useTheme } from "../../src/theme";
import { LoadingState } from "../../src/components/ui";

/**
 * Route guard — the mobile twin of `frontend/src/components/ProtectedRoute.jsx`.
 *
 * While the stored session is being restored it shows a loader (so a valid
 * session never flashes the login screen), and it redirects to /login when no
 * authenticated user exists.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { initializing, isAuthenticated } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  useEffect(() => {
    if (!initializing && !isAuthenticated) {
      router.replace("/(auth)/login");
    }
  }, [initializing, isAuthenticated, router]);

  if (initializing) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <LoadingState label="Checking your session…" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <LoadingState label="Redirecting to login…" />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center" },
});
