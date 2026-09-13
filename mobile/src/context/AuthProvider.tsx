import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authApi } from "../api/auth";
import { onSessionExpired } from "../api/client";
import { tokenStorage } from "../api/tokenStorage";
import type { AuthUser, Profile } from "../types";

/**
 * Authentication context — the mobile twin of
 * `frontend/src/context/AuthContext.jsx`, with the same role semantics:
 *
 *   isViewer  => role === 'viewer'      (read-only)
 *   isAdmin   => authenticated && !viewer
 *
 * The backend remains the final authority: these flags only drive what the UI
 * offers. Any write by a viewer is still rejected server-side with 403.
 */

interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  initializing: boolean;
  isAuthenticated: boolean;
  isViewer: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const USER_KEY = "auth_user";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [initializing, setInitializing] = useState(true);

  /* ---- Restore session at launch ---------------------------------- */
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { access } = await tokenStorage.load();
        const storedUser = await AsyncStorage.getItem(USER_KEY);

        if (access && storedUser) {
          if (!cancelled) setUser(JSON.parse(storedUser) as AuthUser);
          // Verify the token is still valid and pull the fresh profile.
          try {
            const fresh = await authApi.me();
            if (!cancelled) {
              setProfile(fresh);
              setUser((prev) => (prev ? { ...prev, role: fresh.role } : prev));
            }
          } catch {
            /* 401 is handled by the interceptor -> onSessionExpired */
          }
        } else if (storedUser) {
          // Tokens gone but a stale user row remains: clean up.
          await AsyncStorage.removeItem(USER_KEY);
        }
      } catch {
        /* corrupted storage must not block startup */
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- Forced logout when the refresh token is rejected ------------ */
  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
      setUser(null);
      setProfile(null);
      AsyncStorage.removeItem(USER_KEY).catch(() => {});
    });
    return unsubscribe;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
    // Best-effort profile fetch; a failure here must not block sign-in.
    authApi
      .me()
      .then(setProfile)
      .catch(() => {});
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    await AsyncStorage.removeItem(USER_KEY);
    setUser(null);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      setProfile(await authApi.me());
    } catch {
      /* surfaced via the interceptor */
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const isAuthenticated = !!user;
    const isViewer = user?.role === "viewer";
    return {
      user,
      profile,
      initializing,
      isAuthenticated,
      isViewer,
      isAdmin: isAuthenticated && !isViewer,
      login,
      logout,
      refreshProfile,
    };
  }, [user, profile, initializing, login, logout, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
