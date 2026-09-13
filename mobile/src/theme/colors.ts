/**
 * Centralized color system.
 *
 * Values are extracted verbatim from the existing website theme
 * (frontend/src/index.css -> @theme block) so the Android app belongs to
 * exactly the same product. Do NOT invent new colors here.
 */
export const palette = {
  // Brand
  primary: "#6D28D9",
  secondary: "#EC4899",
  accent: "#8B5CF6",
  gradientFrom: "#7C3AED",
  gradientTo: "#EC4899",

  // Status (mirrors tailwind green-400 / yellow-400 / red-400 used on the web)
  success: "#4ADE80",
  successSoft: "rgba(74, 222, 128, 0.15)",
  warning: "#FACC15",
  warningSoft: "rgba(250, 204, 21, 0.15)",
  danger: "#F87171",
  dangerSoft: "rgba(248, 113, 113, 0.12)",
  info: "#8B5CF6",
  infoSoft: "rgba(139, 92, 246, 0.15)",

  white: "#FFFFFF",
  black: "#000",
} as const;

/** Dark theme — the site's default (`.dark` on <html>). */
export const darkColors = {
  background: "#0F0F1A", // --app-bg
  card: "#161625", // --app-card
  text: "#F5F5F7", // --app-text
  muted: "#9CA3AF", // --app-muted

  // Translucent surfaces (dark theme values from index.css)
  surface: "rgba(255, 255, 255, 0.05)",
  surfaceStrong: "rgba(255, 255, 255, 0.10)",
  border: "rgba(255, 255, 255, 0.10)",
  borderStrong: "rgba(255, 255, 255, 0.20)",

  codeBg: "#12121c",
  codePanel: "#181818",

  overlay: "rgba(0, 0, 0, 0.70)",
  inputBg: "rgba(255, 255, 255, 0.05)",

  ...palette,
};

/** Light theme — mirrors `:root` in index.css. */
export const lightColors: typeof darkColors = {
  background: "#F4F5FA",
  card: "#FFFFFF",
  text: "#14141F",
  muted: "#5B6070",

  surface: "rgba(15, 15, 30, 0.04)",
  surfaceStrong: "rgba(15, 15, 30, 0.07)",
  border: "rgba(15, 15, 30, 0.12)",
  borderStrong: "rgba(15, 15, 30, 0.22)",

  codeBg: "#F7F7FB",
  codePanel: "#E6E6EF",

  overlay: "rgba(15, 15, 30, 0.55)",
  inputBg: "rgba(15, 15, 30, 0.04)",

  ...palette,
};

export type AppColors = typeof darkColors;
