import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, toApiError } from "../api/client";

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  isNetworkError: boolean;
  /** True once a request has finished at least once (for skeleton logic). */
  loaded: boolean;
  refresh: (opts?: { silent?: boolean }) => Promise<void>;
  /** React 19 `use`-free variant: replace state locally after a mutation. */
  setData: (updater: T | null | ((prev: T | null) => T | null)) => void;
}

/**
 * The single data-fetching primitive used by every screen.
 *
 * Guarantees each API call has a loading state, a success state, an error
 * state and a retry — and that a screen never gets stuck on an infinite
 * loader (every request settles into one of those states).
 */
export function useAsync<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = [],
  options: { immediate?: boolean; fallbackMessage?: string } = {},
): AsyncState<T> {
  const { immediate = true, fallbackMessage } = options;

  const [data, setDataState] = useState<T | null>(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState<string | null>(null);
  const [isNetworkError, setNetworkError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const mounted = useRef(true);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      setNetworkError(false);
      try {
        const result = await fetcherRef.current();
        if (!mounted.current) return;
        setDataState(result);
        setLoaded(true);
      } catch (e) {
        if (!mounted.current) return;
        const apiErr = e instanceof ApiError ? e : toApiError(e);
        setError(apiErr.message || fallbackMessage || "Something went wrong.");
        setNetworkError(apiErr.isNetworkError);
        setLoaded(true);
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [fallbackMessage],
  );

  useEffect(() => {
    if (immediate) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const setData = useCallback(
    (updater: T | null | ((prev: T | null) => T | null)) => {
      setDataState((prev) =>
        typeof updater === "function"
          ? (updater as (p: T | null) => T | null)(prev)
          : updater,
      );
    },
    [],
  );

  return {
    data,
    loading,
    error,
    isNetworkError,
    loaded,
    refresh: run,
    setData,
  };
}
