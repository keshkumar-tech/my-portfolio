import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AccentPair,
  accentAt,
  AppColors,
  darkAccents,
  darkColors,
  lightAccents,
  lightColors,
} from "./colors";
import { motion, radius, shadows, spacing } from "./metrics";
import { typography } from "./typography";

export type ThemeMode = "dark" | "light";

interface ThemeValue {
  mode: ThemeMode;
  colors: AppColors;
  isDark: boolean;
  toggle: () => void;
  setMode: (m: ThemeMode) => void;
  spacing: typeof spacing;
  radius: typeof radius;
  shadows: typeof shadows;
  typography: typeof typography;
  /** The active theme's six rotating accent pairs (see colors.ts). */
  accents: readonly AccentPair[];
  /** Convenience accessor: `accentAt(3)` -> the 4th accent pair, wrapped. */
  accentAt: (i: number) => AccentPair;
  /** Shared animation durations + spring configs. */
  motion: typeof motion;
}

const STORAGE_KEY = "theme_mode";

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Dark is the website's default theme, so it is the app's default too.
  const [mode, setModeState] = useState<ThemeMode>("dark");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "light" || saved === "dark") setModeState(saved);
      })
      .catch(() => {});
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(STORAGE_KEY, m).catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<ThemeValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      colors: mode === "dark" ? darkColors : lightColors,
      toggle,
      setMode,
      spacing,
      radius,
      shadows,
      typography,
      accents: mode === "dark" ? darkAccents : lightAccents,
      accentAt: (i: number) => accentAt(i, mode === "dark"),
      motion,
    }),
    [mode, toggle, setMode],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
