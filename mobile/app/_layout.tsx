import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../src/context/AuthProvider";
import { ToastProvider } from "../src/context/ToastProvider";
import { tokenStorage } from "../src/api/tokenStorage";
import { ThemeProvider, useTheme } from "../src/theme";
import { ChatWidget } from "../src/components/ChatWidget";
import { Preloader } from "../src/components/Preloader";

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Inner shell so it can read the theme (must sit inside ThemeProvider). */
function AppShell() {
  const { colors, isDark } = useTheme();
  const [ready, setReady] = useState(false);

  // Hydrate the token cache as early as possible (module scope, so it starts
  // before React even mounts). The axios interceptor reads this in-memory copy,
  // so without it a restored session would fire token-less requests.
  // NOTE: this must NOT gate the first paint — see `ready` below.
  useEffect(() => {
    tokenStorage.load().catch(() => {});
  }, []);

  useEffect(() => {
    // One frame after mount so the first paint is already themed.
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const onLayout = useCallback(async () => {
    if (ready) await SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} onLayout={onLayout}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
        <Stack.Screen name="(app)" options={{ animation: "fade" }} />
      </Stack>

      {/**
       * The AI assistant sits outside the <Stack>, so it survives navigation
       * and stays reachable on every screen — the public tabs, the auth pages
       * and the admin drawer alike.
       */}
      <ChatWidget />
      <Preloader />
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <AppShell />
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
