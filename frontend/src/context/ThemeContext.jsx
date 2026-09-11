import { createContext, useContext, useEffect, useState } from "react";

/**
 * ThemeProvider — supports three modes:
 *   'light'  → always light
 *   'dark'   → always dark  (DEFAULT)
 *   'system' → follow the OS `prefers-color-scheme`
 *
 * The resolved theme is written as a `dark` class on <html>, which is what
 * index.css reads for all its theme tokens. The choice is persisted so it
 * survives reloads.
 */

const ThemeContext = createContext(null);

const STORAGE_KEY = "theme";
const DEFAULT_MODE = "dark";

const systemPrefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;

function applyMode(mode) {
  const root = document.documentElement;
  const isDark = mode === "dark" || (mode === "system" && systemPrefersDark());
  root.classList.toggle("dark", isDark);
  return isDark;
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || DEFAULT_MODE;
    } catch {
      return DEFAULT_MODE;
    }
  });

  // Apply on mount and whenever the mode changes
  useEffect(() => {
    applyMode(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* storage may be unavailable — theme still applies for the session */
    }
  }, [mode]);

  // While in 'system' mode, react live to OS theme changes
  useEffect(() => {
    if (mode !== "system" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyMode("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  const value = {
    mode,
    setMode,
    /** true when the currently rendered theme is dark */
    isDark: mode === "dark" || (mode === "system" && systemPrefersDark()),
    cycle: () =>
      setMode((m) =>
        m === "light" ? "dark" : m === "dark" ? "system" : "light",
      ),
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
};
