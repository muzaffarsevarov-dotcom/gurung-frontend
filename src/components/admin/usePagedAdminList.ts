"use client";

import { useState } from "react";
import { useApiQuery } from "@/hooks/useApiQuery";
import { useDebounce } from "@/hooks/useDebounce";
import type { Paginated } from "@/types";

export const ADMIN_PAGE_SIZE = 20;

/**
 * Search + "Load more" for the admin lists. The list grows by asking for a bigger
 * first page, so rows already on screen stay put and edits made in place survive.
 */
export function usePagedAdminList<T extends { id: string }>(
  name: string,
  fetchPage: (params: { q: string; page: number; limit: number }, signal: AbortSignal) => Promise<Paginated<T>>,
) {
  const [search, setSearchValue] = useState("");
  const [limit, setLimit] = useState(ADMIN_PAGE_SIZE);
  const q = useDebounce(search.trim(), 300);
  const query = useApiQuery(`${name}:${q}`, (signal) => fetchPage({ q, page: 1, limit }, signal));

  function setSearch(value: string) {
    setSearchValue(value);
    setLimit(ADMIN_PAGE_SIZE);
  }

  function loadMore() {
    setLimit((value) => value + ADMIN_PAGE_SIZE);
    query.reload();
  }

  function replaceItem(item: T) {
    query.setData((previous) =>
      previous ? { ...previous, items: previous.items.map((candidate) => (candidate.id === item.id ? item : candidate)) } : previous,
    );
  }

  function removeItem(id: string) {
    query.setData((previous) =>
      previous
        ? { ...previous, items: previous.items.filter((candidate) => candidate.id !== id), total: Math.max(0, previous.total - 1) }
        : previous,
    );
  }

  return {
    search,
    setSearch,
    q,
    isSearching: search.trim() !== q,
    ...query,
    loadMore,
    replaceItem,
    removeItem,
  };
}
