import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "../../src/theme";

/**
 * Signed-in application shell.
 *
 *  (tabs)  -> the public portfolio, also available while logged in
 *  (admin) -> the role-aware admin drawer (only reachable when authenticated)
 *
 * Protection is enforced by `<RequireAuth>` inside the admin layout, and
 * ultimately by the backend for every data-changing call.
 */
export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(admin)" />
    </Stack>
  );
}
