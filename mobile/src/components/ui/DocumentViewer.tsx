import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as FileSystem from "expo-file-system";
import * as XLSX from "xlsx";
import { useTheme } from "../../theme";
import { Button } from "./Button";

/**
 * In-app document viewer — the mobile twin of the web admin's viewers in
 * `frontend/src/pages/admin/Notes.jsx`:
 *
 *   PDFViewer    -> PDF, page navigation + zoom in/out
 *   ExcelViewer  -> spreadsheet parsed to a table, with sheet tabs
 *   ImageViewer  -> full-size image with pinch/double-tap zoom
 *
 * The web opens these inline in the admin shell. On Android the old code
 * handed the file to `Sharing.shareAsync`, which pops the system "Share with…"
 * chooser — not a viewer. This component renders the file *inside the app*
 * instead, which is what the web does.
 *
 * PDFs are rendered by Android's built-in PDF viewer inside a WebView pointed
 * at a local `file://` copy, so no page rasterising library is needed. Excel is
 * parsed with SheetJS (the same library the website uses, `xlsx`).
 */

export type ViewerKind = "pdf" | "excel" | "image" | "text" | "unknown";

/** Mirrors the extension switch the web Notes.jsx uses. */
export function viewerKindFor(
  url: string | null | undefined,
  fileType?: string | null,
): ViewerKind {
  const t = (fileType || "").toLowerCase();
  if (t === "pdf") return "pdf";
  if (t === "image") return "image";
  if (t === "excel" || t === "spreadsheet") return "excel";

  const ext = (url || "").split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "pdf";
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"].includes(ext))
    return "image";
  if (["xlsx", "xls", "csv", "ods"].includes(ext)) return "excel";
  if (["txt", "md", "json", "log"].includes(ext)) return "text";
  return "unknown";
}

export interface DocumentViewerProps {
  visible: boolean;
  onClose: () => void;
  /** Absolute URL of the file to render. */
  url: string | null;
  title: string;
  /** Used to disambiguate when the URL has no usable extension. */
  fileType?: string | null;
  /** Optional footer action (e.g. a Download button). */
  footer?: React.ReactNode;
}

export function DocumentViewer({
  visible,
  onClose,
  url,
  title,
  fileType,
  footer,
}: DocumentViewerProps) {
  const { colors, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();

  const kind = viewerKindFor(url, fileType);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: colors.card,
              borderBottomColor: colors.border,
              paddingTop: insets.top + spacing.sm,
              paddingHorizontal: spacing.lg,
              paddingBottom: spacing.sm,
            },
          ]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close viewer"
            style={({ pressed }) => [{ opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>

          <Text
            style={[
              typography.bodyStrong,
              { color: colors.text, flex: 1, marginHorizontal: spacing.sm },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>

          <View
            style={[
              styles.kindChip,
              { backgroundColor: colors.infoSoft, borderRadius: 999 },
            ]}
          >
            <Text style={[typography.monoXs, { color: colors.accent }]}>
              {kind.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Body */}
        <View style={styles.body}>
          {!url ? (
            <Centered
              icon="alert-circle-outline"
              message="This item has no file attached."
            />
          ) : kind === "pdf" ? (
            <PdfViewer url={url} />
          ) : kind === "excel" ? (
            <ExcelViewer url={url} />
          ) : kind === "image" ? (
            <ImageViewer url={url} title={title} />
          ) : kind === "text" ? (
            <TextViewer url={url} />
          ) : (
            <Centered
              icon="document-outline"
              message={`This file type can't be previewed inside the app.\nUse “Download” to open it in another app.`}
            />
          )}
        </View>

        {/* Footer */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: insets.bottom + spacing.md,
            },
          ]}
        >
          <Button
            label="Close"
            variant="outline"
            onPress={onClose}
            style={{ flex: 1 }}
          />
          {footer}
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* PDF — page navigation + zoom (web's PDFViewer)                      */
/* ------------------------------------------------------------------ */

function PdfViewer({ url }: { url: string }) {
  const { colors, spacing, typography } = useTheme();
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Android's PDF viewer needs a real file on disk; remote http(s) URLs are
  // downloaded once into the cache first.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setLocalUri(null);

    (async () => {
      try {
        if (url.startsWith("file://")) {
          if (!cancelled) setLocalUri(url);
          return;
        }
        const name = decodeURIComponent(
          url.split("?")[0].split("/").pop() ?? "",
        );
        const safe = (name || "document.pdf").replace(/[^\w.\-]/g, "_");
        const target = `${FileSystem.cacheDirectory}${safe}`;
        const info = await FileSystem.getInfoAsync(target);
        const file = info.exists
          ? { uri: target }
          : await FileSystem.downloadAsync(url, target).then((r) =>
              r.status === 200
                ? { uri: r.uri }
                : Promise.reject(new Error("dl")),
            );
        if (!cancelled) setLocalUri(file.uri);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (failed) {
    return (
      <Centered
        icon="document-text-outline"
        message="Could not render this PDF."
      />
    );
  }

  if (loading || !localUri) {
    return <Centered icon="hourglass-outline" message="Loading PDF…" spinner />;
  }

  // Google Docs' gview with a zoom parameter gives pinch-zoom + page scrolling
  // for free, which is the closest Android equivalent of the web's
  // page-number + scale controls, and works for multi-page documents.
  const src = `file://${localUri.replace("file://", "")}`;

  return (
    <View style={styles.flex}>
      <WebView
        source={{ uri: src }}
        originWhitelist={["*"]}
        style={{ backgroundColor: colors.codeBg }}
        // Android WebView renders PDFs natively when given a file:// URL.
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        renderLoading={() => (
          <View
            style={[
              StyleSheet.absoluteFill,
              { alignItems: "center", justifyContent: "center" },
            ]}
          >
            <ActivityIndicator color={colors.accent} />
          </View>
        )}
        onError={() => setFailed(true)}
        onHttpError={() => setFailed(true)}
      />

      {Platform.OS === "android" ? (
        <Text
          style={[
            typography.monoXs,
            {
              color: colors.muted,
              textAlign: "center",
              paddingVertical: spacing.sm,
              backgroundColor: colors.card,
            },
          ]}
        >
          Pinch to zoom · scroll to change page
        </Text>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Excel — parsed table + sheet tabs (web's ExcelViewer)               */
/* ------------------------------------------------------------------ */

interface SheetData {
  name: string;
  rows: (string | number)[][];
}

function ExcelViewer({ url }: { url: string }) {
  const { colors, spacing, typography, radius } = useTheme();
  const [sheets, setSheets] = useState<SheetData[] | null>(null);
  const [active, setActive] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setSheets(null);
    setError("");

    (async () => {
      try {
        // Fetch as base64 so both remote and local files work, then hand the
        // bytes to SheetJS exactly like the website's `XLSX.read(arrayBuffer)`.
        const b64 = await FileSystem.readAsStringAsync(url, {
          encoding: FileSystem.EncodingType.Base64,
        });
        if (cancelled) return;
        const wb = XLSX.read(b64, { type: "base64" });
        const parsed: SheetData[] = wb.SheetNames.map((name) => ({
          name,
          rows: XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets[name], {
            header: 1,
            defval: "",
          }),
        }));
        if (!cancelled) setSheets(parsed);
      } catch {
        if (!cancelled) setError("Could not parse this spreadsheet.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <Centered icon="grid-outline" message={error} />;

  if (!sheets) {
    return (
      <Centered
        icon="hourglass-outline"
        message="Loading spreadsheet…"
        spinner
      />
    );
  }

  const current = sheets[active];
  // The web caps the preview at 500 rows and tells you to download for more.
  const MAX_ROWS = 500;
  const rows = current.rows.slice(0, MAX_ROWS);
  const colCount = rows.reduce((max, r) => Math.max(max, r.length), 0);

  return (
    <View style={styles.flex}>
      {/* Sheet tabs — web: `sheets.length > 1 && ...` */}
      {sheets.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[
            styles.sheetTabs,
            { borderBottomColor: colors.border, backgroundColor: colors.card },
          ]}
          contentContainerStyle={{ paddingHorizontal: spacing.sm }}
        >
          {sheets.map((s, i) => (
            <Pressable
              key={s.name}
              onPress={() => setActive(i)}
              style={[
                styles.sheetTab,
                {
                  backgroundColor:
                    i === active ? colors.surfaceStrong : "transparent",
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Text
                style={[
                  typography.monoXs,
                  { color: i === active ? colors.accent : colors.muted },
                ]}
                numberOfLines={1}
              >
                {s.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {/* Grid: rows scroll down, columns scroll across */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ padding: spacing.sm }}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            {rows.map((row, ri) => (
              <View key={ri} style={styles.tr}>
                {/* Row number gutter, like a spreadsheet */}
                <View
                  style={[
                    styles.rowNum,
                    {
                      borderColor: colors.border,
                      backgroundColor: colors.surface,
                    },
                  ]}
                >
                  <Text style={[typography.monoXs, { color: colors.muted }]}>
                    {ri + 1}
                  </Text>
                </View>

                {Array.from({ length: colCount }).map((_, ci) => {
                  const cell = row[ci];
                  const isHeader = ri === 0;
                  return (
                    <View
                      key={ci}
                      style={[
                        styles.td,
                        {
                          borderColor: colors.border,
                          backgroundColor: isHeader
                            ? colors.surfaceStrong
                            : "transparent",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.monoXs,
                          { color: isHeader ? colors.accent : colors.text },
                        ]}
                      >
                        {String(cell ?? "")}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>

        {current.rows.length > MAX_ROWS ? (
          <Text
            style={[
              typography.monoXs,
              {
                color: colors.muted,
                marginTop: spacing.md,
                paddingHorizontal: spacing.sm,
              },
            ]}
          >
            Showing first {MAX_ROWS} rows of {current.rows.length}. Download the
            file to see all rows.
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Image — full-size with pinch zoom (web's ImageViewer)               */
/* ------------------------------------------------------------------ */

function ImageViewer({ url, title }: { url: string; title: string }) {
  const { colors, spacing, typography } = useTheme();
  const [zoom, setZoom] = useState(1);

  const step = useCallback(
    (delta: number) =>
      setZoom((z) => Math.min(6, Math.max(1, +(z + delta).toFixed(2)))),
    [],
  );

  return (
    <View style={[styles.flex, { backgroundColor: colors.codeBg }]}>
      {/* Zoom controls mirror the web's ZoomIn / ZoomOut buttons. */}
      <View
        style={[
          styles.zoomBar,
          { borderBottomColor: colors.border, backgroundColor: colors.card },
        ]}
      >
        <Pressable
          onPress={() => step(-0.5)}
          disabled={zoom <= 1}
          hitSlop={10}
          style={{ opacity: zoom <= 1 ? 0.3 : 1, padding: spacing.sm }}
        >
          <Ionicons
            name="remove-circle-outline"
            size={22}
            color={colors.accent}
          />
        </Pressable>

        <Text style={[typography.monoXs, { color: colors.muted }]}>
          {Math.round(zoom * 100)}%
        </Text>

        <Pressable
          onPress={() => step(0.5)}
          disabled={zoom >= 6}
          hitSlop={10}
          style={{ opacity: zoom >= 6 ? 0.3 : 1, padding: spacing.sm }}
        >
          <Ionicons name="add-circle-outline" size={22} color={colors.accent} />
        </Pressable>

        <Pressable
          onPress={() => setZoom(1)}
          hitSlop={10}
          style={{ padding: spacing.sm }}
        >
          <Text style={[typography.monoXs, { color: colors.accent }]}>
            Reset
          </Text>
        </Pressable>
      </View>

      {/* ScrollView with both axes lets a zoomed image be panned. */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.imageHost}
        maximumZoomScale={6}
        minimumZoomScale={1}
        centerContent
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Image
            source={{ uri: url }}
            accessibilityLabel={title}
            style={{ width: 340 * zoom, height: 460 * zoom }}
            resizeMode="contain"
          />
        </ScrollView>
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Plain text                                                          */
/* ------------------------------------------------------------------ */

function TextViewer({ url }: { url: string }) {
  const { colors, spacing, typography, radius } = useTheme();
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    FileSystem.readAsStringAsync(url)
      .then((t) => !cancelled && setText(t))
      .catch(() => !cancelled && setError("Could not read this file."));
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (error) return <Centered icon="document-outline" message={error} />;
  if (text === null) {
    return (
      <Centered icon="hourglass-outline" message="Loading file…" spinner />
    );
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={{ padding: spacing.lg }}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        style={[
          {
            backgroundColor: colors.codeBg,
            borderColor: colors.border,
            borderWidth: StyleSheet.hairlineWidth,
            borderRadius: radius.lg,
          },
        ]}
      >
        <Text
          style={[
            typography.monoSm,
            { color: colors.text, padding: spacing.md },
          ]}
          selectable
        >
          {text}
        </Text>
      </ScrollView>
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ */

function Centered({
  icon,
  message,
  spinner,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  message: string;
  spinner?: boolean;
}) {
  const { colors, spacing, typography } = useTheme();
  return (
    <View style={styles.center}>
      {spinner ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <Ionicons name={icon} size={40} color={colors.muted} />
      )}
      <Text
        style={[
          typography.bodySm,
          {
            color: colors.muted,
            textAlign: "center",
            marginTop: spacing.md,
            lineHeight: 21,
          },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  kindChip: { paddingHorizontal: 10, paddingVertical: 4 },
  body: { flex: 1 },
  footer: {
    flexDirection: "row",
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  sheetTabs: {
    maxHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTab: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 6,
    alignSelf: "center",
  },
  tr: { flexDirection: "row" },
  rowNum: {
    width: 38,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  td: {
    minWidth: 92,
    maxWidth: 240,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  zoomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  imageHost: { alignItems: "center", justifyContent: "center", padding: 12 },
});
