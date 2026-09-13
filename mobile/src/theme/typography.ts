import { Platform, TextStyle } from "react-native";

/**
 * Typography mirroring the website's font stack
 * (Poppins headings / Inter body / JetBrains Mono accents).
 *
 * We use the platform's own high-quality fonts as the closest native
 * equivalents, with the same weights and relative scale as the web app.
 */
const heading = Platform.select({ android: "sans-serif", default: "System" });
const body = Platform.select({ android: "sans-serif", default: "System" });
const mono = Platform.select({ android: "monospace", default: "Courier" });

export const fontFamily = { heading, body, mono };

type Variant =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "body"
  | "bodyStrong"
  | "bodySm"
  | "caption"
  | "label"
  | "mono"
  | "monoSm"
  | "monoXs";

export const typography: Record<Variant, TextStyle> = {
  // Headings — Poppins 700/800 on the web
  h1: {
    fontFamily: heading,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  h2: {
    fontFamily: heading,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  h3: { fontFamily: heading, fontSize: 19, fontWeight: "700" },
  h4: { fontFamily: heading, fontSize: 16, fontWeight: "600" },

  // Body — Inter 400/500/600
  body: { fontFamily: body, fontSize: 15, fontWeight: "400" },
  bodyStrong: { fontFamily: body, fontSize: 15, fontWeight: "600" },
  bodySm: { fontFamily: body, fontSize: 13, fontWeight: "400" },
  caption: { fontFamily: body, fontSize: 12, fontWeight: "400" },

  // Form labels / buttons
  label: {
    fontFamily: body,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.2,
  },

  // Mono accents — JetBrains Mono
  mono: { fontFamily: mono, fontSize: 13, fontWeight: "500" },
  monoSm: { fontFamily: mono, fontSize: 12, fontWeight: "500" },
  monoXs: {
    fontFamily: mono,
    fontSize: 10,
    fontWeight: "500",
    letterSpacing: 0.5,
  },
};
