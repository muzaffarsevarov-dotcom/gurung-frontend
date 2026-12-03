"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, getErrorMessage } from "@/lib/api";

interface QueryState<T> {
  key: string;
  data: T | undefined;
  error: ApiError | null;
}

export interface ApiQueryResult<T> {
  data: T | undefined;
  error: ApiError | null;
  isLoading: boolean;
  /** Re-runs the request (e.g. a Retry button). */
  reload: () => void;
  /** Replaces the cached data locally, for optimistic updates. */
  setData: (updater: (previous: T | undefined) => T | undefined) => void;
}

function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError({ message: getErrorMessage(error), kind: "network" });
}

/**
 * Loads data through `src/lib/api` with cancellation, loading and error state.
 * `key` identifies the request: when it changes the query runs again. Pass `null` to skip.
 */
export function useApiQuery<T>(key: string | null, fetcher: (signal: AbortSignal) => Promise<T>): ApiQueryResult<T> {
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<QueryState<T>>({ key: "", data: undefined, error: null });
  const requestKey = key === null ? null : `${key}#${nonce}`;

  useEffect(() => {
    if (requestKey === null) return;
    const controller = new AbortController();
    fetcher(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ key: requestKey, data, error: null });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({ key: requestKey, data: previous.data, error: toApiError(error) }));
      });
    return () => controller.abort();
    // The fetcher is intentionally keyed by `key`, so inline arrow functions do not refetch every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);
  const setData = useCallback(
    (updater: (previous: T | undefined) => T | undefined) =>
      setState((previous) => ({ ...previous, data: updater(previous.data) })),
    [],
  );

  const settled = state.key === requestKey;
  // Keep showing data while reloading the same query, but never another query's data.
  const sameQuery = key !== null && state.key.startsWith(`${key}#`);
  return {
    data: sameQuery ? state.data : undefined,
    error: settled ? state.error : null,
    isLoading: requestKey !== null && !settled,
    reload,
    setData,
  };
}
