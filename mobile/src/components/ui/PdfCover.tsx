import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as FileSystem from "expo-file-system";
import { useTheme } from "../../theme";

/**
 * PDF cover thumbnail — the mobile twin of `frontend/src/components/PdfCover.jsx`.
 *
 * The website renders page 1 of the PDF as a real cover so a marksheet or a
 * book is recognisable at a glance, instead of showing a generic "PDF" glyph.
 *
 * On Android the cheapest way to do the same without a rasterising dependency
 * is to host the file in a WebView that renders only the first page and is
 * scaled/cropped to the card's preview strip. If the PDF cannot be rendered
 * (corrupt file, no PDF support in the WebView) it falls back to the labelled
 * placeholder, so one bad file never breaks the grid — same contract as the web.
 */
export function PdfCover({
  url,
  height = 170,
  borderRadius = 0,
}: {
  url: string | null;
  height?: number;
  borderRadius?: number;
}) {
  const { colors, spacing, typography } = useTheme();
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    setLocalUri(null);

    if (!url) {
      setState("failed");
      return;
    }

    (async () => {
      try {
        if (url.startsWith("file://")) {
          if (!cancelled) setLocalUri(url);
          return;
        }
        const raw = decodeURIComponent(
          url.split("?")[0].split("/").pop() ?? "",
        );
        const safe = (raw || "cover.pdf").replace(/[^\w.\-]/g, "_");
        const target = `${FileSystem.cacheDirectory}pdf-cover-${safe}`;

        const info = await FileSystem.getInfoAsync(target);
        if (info.exists) {
          if (!cancelled) setLocalUri(target);
          return;
        }
        const res = await FileSystem.downloadAsync(url, target);
        if (res.status !== 200) throw new Error("download");
        if (!cancelled) setLocalUri(res.uri);
      } catch {
        if (!cancelled) setState("failed");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  /* ---- Fallback: the labelled placeholder (web's `state === 'failed'`) ---- */
  if (state === "failed") {
    return (
      <View
        style={[
          styles.placeholder,
          {
            height,
            backgroundColor: colors.surface,
            borderRadius,
            gap: spacing.xs,
          },
        ]}
      >
        <Ionicons
          name="document-text-outline"
          size={30}
          color={colors.accent}
        />
        <Text
          style={[typography.monoXs, { color: colors.muted, letterSpacing: 2 }]}
        >
          PDF
        </Text>
      </View>
    );
  }

  if (!localUri) {
    return (
      <View
        style={[
          styles.placeholder,
          { height, backgroundColor: colors.surface, borderRadius },
        ]}
      >
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  /*
   * The WebView is deliberately larger than the visible strip and scaled down,
   * so page 1 is shown from the TOP (a cover crop) rather than the whole page
   * squeezed into a thin band. `pointerEvents="none"` keeps card taps working.
   */
  return (
    <View
      style={[
        styles.host,
        {
          height,
          backgroundColor: colors.white,
          borderRadius,
          overflow: "hidden",
        },
      ]}
      pointerEvents="none"
    >
      <WebView
        source={{ uri: localUri }}
        originWhitelist={["*"]}
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        // Zoom out so a full A4 page fits the strip's width; the strip then
        // crops everything below the top of the page.
        scalesPageToFit={false}
        setBuiltInZoomControls={false}
        style={{
          backgroundColor: colors.white,
          opacity: 0.9,
          height: height * 3,
          width: "100%",
        }}
        onLoadEnd={() => setState("ready")}
        onError={() => setState("failed")}
        onHttpError={() => setState("failed")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { width: "100%" },
  placeholder: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
});
