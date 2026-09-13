import axios, {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";
import { API_BASE_URL } from "../config/env";
import { tokenStorage } from "./tokenStorage";

/**
 * Centralized axios client — the mobile twin of `frontend/src/api/axios.js`.
 *
 *  - one place that knows the base URL
 *  - attaches the JWT to every request
 *  - transparently refreshes an expired access token ONCE per request
 *  - broadcasts a 401 "session expired" event so the UI can return to Login
 *  - converts every failure into a friendly, human-readable message
 *
 * The backend contract is untouched.
 */

/** Thrown for every non-2xx response, carrying a display-ready message. */
export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;
  isPermissionError: boolean;
  isAuthError: boolean;
  raw?: unknown;

  constructor(opts: {
    message: string;
    status?: number;
    isNetworkError?: boolean;
    raw?: unknown;
  }) {
    super(opts.message);
    this.name = "ApiError";
    this.status = opts.status ?? 0;
    this.isNetworkError = opts.isNetworkError ?? false;
    this.isAuthError = this.status === 401;
    this.isPermissionError = this.status === 403;
    this.raw = opts.raw;
  }
}

/* ------------------------------------------------------------------ */
/* Session-expiry broadcast                                            */
/* ------------------------------------------------------------------ */

type SessionListener = () => void;
const sessionListeners = new Set<SessionListener>();

/** Subscribe to forced logouts (refresh token rejected / expired). */
export function onSessionExpired(listener: SessionListener): () => void {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}

function emitSessionExpired() {
  sessionListeners.forEach((l) => {
    try {
      l();
    } catch {
      /* a listener must never break the interceptor */
    }
  });
}

/* ------------------------------------------------------------------ */
/* Error -> friendly message                                           */
/* ------------------------------------------------------------------ */

function messageFromBody(data: unknown): string | null {
  if (!data) return null;

  if (typeof data === "string") {
    // Django's HTML debug page — do not show raw markup to a user.
    if (data.trim().startsWith("<")) return null;
    return data;
  }

  if (typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;

  // DRF's conventional shape
  if (typeof obj.detail === "string") return obj.detail;

  // Field errors: { email: ["Enter a valid email."], ... }
  for (const [field, value] of Object.entries(obj)) {
    const text = Array.isArray(value) ? String(value[0]) : String(value);
    if (!text) continue;
    const label =
      field === "non_field_errors" ? "" : `${humanizeField(field)}: `;
    return `${label}${text}`;
  }
  return null;
}

function humanizeField(field: string): string {
  const spaced = field.split("_").join(" ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  const axiosErr = error as AxiosError;

  if (!axiosErr?.response) {
    // No response at all: offline, DNS failure, timeout, server down.
    // ECONNABORTED is a timeout specifically, and reporting it as "no internet"
    // sent people chasing a connectivity problem that did not exist.
    const isTimeout =
      axiosErr?.code === "ECONNABORTED" ||
      /timeout/i.test(axiosErr?.message ?? "");
    return new ApiError({
      message: isTimeout
        ? "This is taking longer than expected. Please try again."
        : "No internet connection. Please check your connection and try again.",
      isNetworkError: !isTimeout,
      raw: error,
    });
  }

  const { status, data } = axiosErr.response;
  const fromBody = messageFromBody(data);

  if (fromBody) return new ApiError({ message: fromBody, status, raw: data });

  const byStatus: Record<number, string> = {
    400: "Some information was not accepted. Please check the form and try again.",
    401: "Your session has expired. Please sign in again.",
    403: "You're in view-only mode and can't make changes here.",
    404: "We could not find what you were looking for.",
    405: "That action is not allowed.",
    413: "That file is too large to upload.",
    429: "Too many requests. Please wait a moment and try again.",
    500: "Something went wrong on our side. Please try again shortly.",
    502: "The server is temporarily unavailable. Please try again shortly.",
    503: "The service is temporarily unavailable. Please try again shortly.",
  };

  return new ApiError({
    message:
      byStatus[status] ?? `Request failed (${status}). Please try again.`,
    status,
    raw: data,
  });
}

/* ------------------------------------------------------------------ */
/* Client + interceptors                                               */
/* ------------------------------------------------------------------ */

export const client: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { Accept: "application/json" },
});

/*
 * The AI chat needs a much longer budget than 30s.
 *
 * The backend walks a fallback chain of OpenRouter models (see
 * OPENROUTER_MODELS in settings.py) and allows each one 40 seconds, so a
 * request that has to skip a rate-limited model can legitimately take over a
 * minute. At the shared 30s timeout the client gave up while the reply was
 * still being generated, which surfaced to the visitor as the misleading
 * "No internet connection." message — the API was reachable the whole time.
 */
export const CHAT_TIMEOUT_MS = 120000;

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

client.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessTokenSync();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Concurrent 401s share a single refresh round-trip. */
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refresh = tokenStorage.getRefreshTokenSync();
  if (!refresh) throw new Error("no-refresh-token");

  // Bare axios (not `client`) so this call never re-enters the interceptor.
  const { data } = await axios.post(
    `${API_BASE_URL}/auth/refresh/`,
    { refresh },
    { headers: { "Content-Type": "application/json" }, timeout: 20000 },
  );
  const access = data?.access as string | undefined;
  if (!access) throw new Error("no-access-token");

  await tokenStorage.setAccess(access);
  return access;
}

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;

    // 401 -> try exactly one refresh, then replay the original request.
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
          });
        }
        const access = await refreshPromise;
        original.headers.Authorization = `Bearer ${access}`;
        return client(original);
      } catch {
        await tokenStorage.clear();
        emitSessionExpired();
        return Promise.reject(
          new ApiError({
            message: "Your session has expired. Please sign in again.",
            status: 401,
          }),
        );
      }
    }

    return Promise.reject(toApiError(error));
  },
);

/* ------------------------------------------------------------------ */
/* Thin typed helpers                                                  */
/* ------------------------------------------------------------------ */

export const http = {
  get: <T>(url: string, params?: Record<string, unknown>) =>
    client.get<T>(url, { params }).then((r) => r.data),

  post: <T>(
    url: string,
    body?: unknown,
    config?: Parameters<typeof client.post>[2],
  ) => client.post<T>(url, body, config).then((r) => r.data),

  put: <T>(url: string, body?: unknown) =>
    client.put<T>(url, body).then((r) => r.data),

  patch: <T>(
    url: string,
    body?: unknown,
    config?: Parameters<typeof client.patch>[2],
  ) => client.patch<T>(url, body, config).then((r) => r.data),

  delete: <T>(url: string) => client.delete<T>(url).then((r) => r.data),
};

export { API_BASE_URL };
