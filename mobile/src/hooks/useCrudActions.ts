import { useCallback, useState } from "react";
import { useToast } from "../context/ToastProvider";
import { ApiError, toApiError } from "../api/client";

/**
 * Wraps create / update / delete for every admin screen.
 *
 * Centralises the parts that must behave identically everywhere:
 *  - friendly error reporting (the same "view-only mode" wording the website
 *    shows when a viewer attempts a write)
 *  - success toasts
 *  - a busy flag so buttons cannot be double-tapped
 *  - an optional `afterSuccess` hook (usually the list's refresh)
 */
export function useCrudActions(options: { afterSuccess?: () => void } = {}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async <T>(
      action: () => Promise<T>,
      successMessage: string,
    ): Promise<T | null> => {
      setBusy(true);
      try {
        const result = await action();
        toast.success(successMessage);
        options.afterSuccess?.();
        return result;
      } catch (e) {
        const err = e instanceof ApiError ? e : toApiError(e);
        toast.error(err.message);
        return null;
      } finally {
        setBusy(false);
      }
    },
    [options, toast],
  );

  return { busy, run };
}
