import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "../src/context/AuthProvider";
import { useTheme } from "../src/theme";
import { LoadingState } from "../src/components/ui";

/**
 * Entry gate.
 *
 * Decides between the public portfolio (tabs) and the admin area based on the
 * restored session, so a returning admin lands straight on their dashboard —
 * exactly like the web app's ProtectedRoute behaves.
 */
export default function Index() {
  const { initializing, isAuthenticated } = useAuth();
  const { colors } = useTheme();

  if (initializing) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <LoadingState label="Starting up…" />
      </View>
    );
  }

  return (
    <Redirect href={isAuthenticated ? "/(app)/(admin)" : "/(app)/(tabs)"} />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center" },
});
