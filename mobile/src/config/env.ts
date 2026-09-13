import Constants from "expo-constants";

/**
 * Resolves the backend base URL.
 *
 * Priority:
 *  1. EXPO_PUBLIC_API_URL from the .env file (recommended — set this to your
 *     LAN IP when testing on a physical device).
 *  2. `extra.apiBaseUrl` from app.json.
 *  3. Android emulator default (10.0.2.2 maps to the host's localhost).
 *
 * The backend contract is unchanged: every path is appended to `<base>/api`.
 */
function resolveApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim().replace(/\/+$/, "");

  const fromConfig = Constants.expoConfig?.extra?.apiBaseUrl as
    | string
    | undefined;
  if (fromConfig && fromConfig.trim())
    return fromConfig.trim().replace(/\/+$/, "");

  return "http://10.0.2.2:8000/api";
}

export const API_BASE_URL = resolveApiBaseUrl();

/** Origin without the trailing `/api` — used to build absolute media URLs. */
export const MEDIA_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

/** Turns a relative DRF file path (`/media/x.png`) into an absolute URL. */
export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${MEDIA_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

export const APP_NAME = "Kesh Portfolio";
