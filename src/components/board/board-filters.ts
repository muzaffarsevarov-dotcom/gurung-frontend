import { POST_CATEGORIES, POST_FORMATS, POST_SORTS, type FilterParams, type PostCategory, type PostFormat, type PostSort } from "@/types";

export interface BoardFilters {
  q: string;
  category: PostCategory | null;
  format: PostFormat | null;
  sort: PostSort;
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

/** Reads filters from the URL, ignoring unknown values. */
export function parseFilters(params: URLSearchParams): BoardFilters {
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    category: oneOf(params.get("category"), POST_CATEGORIES),
    format: oneOf(params.get("format"), POST_FORMATS),
    sort: oneOf(params.get("sort"), POST_SORTS) ?? "newest",
  };
}

/** Writes filters back to a query string; defaults are left out to keep URLs short. */
export function serializeFilters(filters: BoardFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.format) params.set("format", filters.format);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  return params.toString();
}

export function hasActiveFilters(filters: BoardFilters): boolean {
  return filters.q.trim() !== "" || filters.category !== null || filters.format !== null || filters.sort !== "newest";
}

export function toFilterParams(filters: BoardFilters, page: number, limit: number): FilterParams {
  return {
    q: filters.q.trim() || undefined,
    category: filters.category ?? undefined,
    format: filters.format ?? undefined,
    sort: filters.sort,
    page,
    limit,
  };
}
