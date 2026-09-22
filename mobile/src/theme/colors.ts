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

  // Extended vivid palette — mirrors the web's `@theme` additions so an
  // accent hue means the same colour on both platforms. Used for the colourful
  // per-card accents, icon tiles and progress bars.
  violet: "#8B5CF6",
  fuchsia: "#D946EF",
  cyan: "#22D3EE",
  teal: "#2DD4BF",
  amber: "#FBBF24",
  orange: "#FB7185",
  lime: "#A3E635",
  sky: "#38BDF8",

  white: "#FFFFFF",
  black: "#000",
} as const;

/**
 * Six rotating accent pairs (base + partner) used to give each card in a list
 * its own colour. Dark theme uses the lighter siblings so every hue stays
 * legible against #0F0F1A; light theme uses the saturated originals.
 */
export type AccentPair = { base: string; partner: string; tint: string };

export const darkAccents: readonly AccentPair[] = [
  { base: "#A78BFA", partner: "#F472B6", tint: "rgba(167, 139, 250, 0.14)" },
  { base: "#67E8F9", partner: "#93C5FD", tint: "rgba(103, 232, 249, 0.14)" },
  { base: "#F472B6", partner: "#FCD34D", tint: "rgba(244, 114, 182, 0.14)" },
  { base: "#5EEAD4", partner: "#67E8F9", tint: "rgba(94, 234, 212, 0.14)" },
  { base: "#FDE047", partner: "#FDA4AF", tint: "rgba(253, 224, 71, 0.14)" },
  { base: "#BEF264", partner: "#5EEAD4", tint: "rgba(190, 242, 100, 0.14)" },
] as const;

export const lightAccents: readonly AccentPair[] = [
  { base: "#8B5CF6", partner: "#EC4899", tint: "rgba(139, 92, 246, 0.10)" },
  { base: "#0891B2", partner: "#3B82F6", tint: "rgba(8, 145, 178, 0.10)" },
  { base: "#DB2777", partner: "#D97706", tint: "rgba(219, 39, 119, 0.10)" },
  { base: "#0D9488", partner: "#0891B2", tint: "rgba(13, 148, 136, 0.10)" },
  { base: "#D97706", partner: "#E11D48", tint: "rgba(217, 119, 6, 0.10)" },
  { base: "#65A30D", partner: "#0D9488", tint: "rgba(101, 163, 13, 0.10)" },
] as const;

/** Picks the accent for index `i`, wrapping around the list. */
export function accentAt(i: number, isDark: boolean): AccentPair {
  const list = isDark ? darkAccents : lightAccents;
  return list[((i % list.length) + list.length) % list.length];
}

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
