import { useCallback } from "react";
import { siteContentApi } from "../api/resources";
import { useAsync } from "./useAsync";

/**
 * Reads editable text blocks for a page from `/site-content/?page=<page>`.
 *
 * This mirrors the website's `useSiteContent(page, defaults)` hook: the DRF
 * rows override the built-in defaults, so anything the admin edits in
 * "Frontend Content Update" appears in the app too — without a rebuild.
 */
export function useSiteContent<T extends Record<string, string>>(
  page: string,
  defaults: T,
): T {
  const fetcher = useCallback(
    () => siteContentApi.list(page).catch(() => []),
    [page],
  );
  const { data } = useAsync(fetcher, [page], { immediate: true });

  if (!data || !Array.isArray(data)) return defaults;

  const merged = { ...defaults };
  data.forEach((row) => {
    if (row?.key && row.key in merged && typeof row.value === "string") {
      (merged as Record<string, string>)[row.key] = row.value;
    }
  });
  return merged;
}
