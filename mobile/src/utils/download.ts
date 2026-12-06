import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

/**
 * File download / export helper.
 *
 * The web admin uses plain `<a download>` links. On Android there is no such
 * thing, so "Download" means: fetch the bytes into the app's cache, then hand
 * the file to the system's save/share sheet — the idiomatic Android equivalent
 * (the user can pick "Save to Files", Drive, WhatsApp, …).
 *
 * Also used for ZIPs, resumes, certificates, documents, extracted code files —
 * anywhere the website offers a download.
 */

/** Safe filename from a URL (strips query strings, decodes %20, …). */
export function fileNameFromUrl(url: string, fallback = "download"): string {
  const raw = url.split("?")[0].split("/").pop() ?? "";
  const decoded = decodeURIComponent(raw);
  const safe = decoded.replace(/[^\w.\-() ]/g, "_").trim();
  return safe || fallback;
}

export interface DownloadResult {
  uri: string;
  name: string;
}

/**
 * Downloads `url` into the cache and opens the system save/share sheet.
 *
 * @returns the local uri + filename on success, or `null` if the file could not
 *          be fetched (the caller shows a toast).
 *
 * @throws never — all failures are reported as `null` so callers do not need a
 *         try/catch around every usage.
 */
export async function downloadFile(
  url: string | null | undefined,
  opts: { fallbackName?: string; dialogTitle?: string } = {},
): Promise<DownloadResult | null> {
  if (!url) return null;

  const name = fileNameFromUrl(url, opts.fallbackName ?? "download");
  const downloadUrl =
    url.includes("/media/") && !url.includes("download=")
      ? `${url}${url.includes("?") ? "&" : "?"}download=1`
      : url;

  if (Platform.OS === "web") {
    try {
      const response = await fetch(downloadUrl);
      if (!response.ok) return null;
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = name;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      return { uri: downloadUrl, name };
    } catch {
      return null;
    }
  }

  const target = `${FileSystem.cacheDirectory}${name}`;

  try {
    let uri: string;

    if (url.startsWith("file://")) {
      uri = url;
    } else {
      const res = await FileSystem.downloadAsync(downloadUrl, target);
      if (res.status !== 200) return null;
      uri = res.uri;
    }

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        dialogTitle: opts.dialogTitle ?? name,
        mimeType: mimeForName(name),
      });
    }

    return { uri, name };
  } catch {
    return null;
  }
}

/** Best-effort MIME type so Android offers the right apps in the save sheet. */
export function mimeForName(name: string): string | undefined {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf":
      return "application/pdf";
    case "zip":
      return "application/zip";
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case "xls":
      return "application/vnd.ms-excel";
    case "csv":
      return "text/csv";
    case "doc":
      return "application/msword";
    case "docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    default:
      return undefined;
  }
}
