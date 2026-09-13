import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Secure credential storage.
 *
 * JWT access/refresh tokens go into the Android Keystore-backed
 * SecureStore — never into plain AsyncStorage. A small in-memory cache keeps
 * the axios interceptor synchronous.
 */
const ACCESS_KEY = "auth_access_token";
const REFRESH_KEY = "auth_refresh_token";

let memoryAccess: string | null = null;
let memoryRefresh: string | null = null;

/** SecureStore is unavailable on web; fall back to memory there. */
const secureAvailable = Platform.OS !== "web";

async function setItem(key: string, value: string | null): Promise<void> {
  if (!secureAvailable) return;
  try {
    if (value === null) await SecureStore.deleteItemAsync(key);
    else await SecureStore.setItemAsync(key, value);
  } catch {
    // Keystore failures must never crash the app; the in-memory copy
    // still works for the current session.
  }
}

async function getItem(key: string): Promise<string | null> {
  if (!secureAvailable) return null;
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export const tokenStorage = {
  /** Fast synchronous read used by the request interceptor. */
  getAccessTokenSync(): string | null {
    return memoryAccess;
  },
  getRefreshTokenSync(): string | null {
    return memoryRefresh;
  },

  /** Hydrate the in-memory cache at app start. */
  async load(): Promise<{ access: string | null; refresh: string | null }> {
    const [access, refresh] = await Promise.all([
      getItem(ACCESS_KEY),
      getItem(REFRESH_KEY),
    ]);
    memoryAccess = access;
    memoryRefresh = refresh;
    return { access, refresh };
  },

  async save(access: string, refresh: string): Promise<void> {
    memoryAccess = access;
    memoryRefresh = refresh;
    await Promise.all([
      setItem(ACCESS_KEY, access),
      setItem(REFRESH_KEY, refresh),
    ]);
  },

  async setAccess(access: string): Promise<void> {
    memoryAccess = access;
    await setItem(ACCESS_KEY, access);
  },

  async clear(): Promise<void> {
    memoryAccess = null;
    memoryRefresh = null;
    await Promise.all([setItem(ACCESS_KEY, null), setItem(REFRESH_KEY, null)]);
  },
};
