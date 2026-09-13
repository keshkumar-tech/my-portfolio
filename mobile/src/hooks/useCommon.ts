import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Debounces any fast-changing value (used for search inputs so we do not fire
 * a request on every keystroke).
 */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

/**
 * Wraps an async action with a `submitting` flag and one-shot error message —
 * used by every create/update/delete form button.
 */
export function useSubmit<TArgs extends unknown[], TResult>(
  action: (...args: TArgs) => Promise<TResult>,
) {
  const [submitting, setSubmitting] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = useCallback(
    async (...args: TArgs): Promise<TResult | null> => {
      setSubmitting(true);
      try {
        return await action(...args);
      } finally {
        if (mounted.current) setSubmitting(false);
      }
    },
    [action],
  );

  return { submit, submitting };
}
