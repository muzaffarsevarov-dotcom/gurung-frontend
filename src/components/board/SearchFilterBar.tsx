"use client";

import { RotateCcw, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABELS,
  FORMAT_LABELS,
  POST_CATEGORIES,
  POST_FORMATS,
  POST_SORTS,
  SORT_LABELS,
  type PostCategory,
  type PostFormat,
  type PostSort,
} from "@/types";
import { hasActiveFilters, type BoardFilters } from "./board-filters";

interface SearchFilterBarProps {
  filters: BoardFilters;
  onChange: (next: BoardFilters) => void;
  onReset: () => void;
  /** Changes when filters are reset from outside, so the search box clears too. */
  resetSignal: number;
}

function Pill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
        selected
          ? "border-indigo-600 bg-indigo-600 text-white"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
      )}
    >
      {children}
    </button>
  );
}

const selectClass =
  "min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:w-auto sm:text-sm";

/** Debounced keyword search + category pills + format + sort, all mirrored in the URL. */
export function SearchFilterBar({ filters, onChange, onReset, resetSignal }: SearchFilterBarProps) {
  const [query, setQuery] = useState(filters.q);
  const debouncedQuery = useDebounce(query, 350);
  const filtersRef = useRef(filters);
  const lastReset = useRef(resetSignal);

  useEffect(() => {
    filtersRef.current = filters;
  });

  // Push the debounced keyword to the URL.
  useEffect(() => {
    if (debouncedQuery.trim() !== filtersRef.current.q.trim()) {
      onChange({ ...filtersRef.current, q: debouncedQuery });
    }
  }, [debouncedQuery, onChange]);

  // Clear the box when filters are reset (from here or from the empty state).
  useEffect(() => {
    if (lastReset.current === resetSignal) return;
    lastReset.current = resetSignal;
    const timer = setTimeout(() => setQuery(""), 0);
    return () => clearTimeout(timer);
  }, [resetSignal]);

  const active = hasActiveFilters({ ...filters, q: query });

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="relative">
        <label htmlFor="board-search" className="sr-only">
          Search posts
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          id="board-search"
          type="search"
          enterKeyHint="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search title, description or tags"
          className="min-h-[48px] w-full rounded-lg border border-slate-200 bg-slate-50 pr-12 pl-10 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600"
            aria-label="Clear search"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="-mx-3 overflow-x-auto px-3 sm:-mx-4 sm:px-4" role="group" aria-label="Category">
        <div className="flex min-w-max gap-2 pb-0.5">
          <Pill selected={filters.category === null} onClick={() => onChange({ ...filters, q: query, category: null })}>
            All
          </Pill>
          {POST_CATEGORIES.map((category: PostCategory) => (
            <Pill
              key={category}
              selected={filters.category === category}
              onClick={() => onChange({ ...filters, q: query, category: filters.category === category ? null : category })}
            >
              {CATEGORY_LABELS[category]}
            </Pill>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <div>
          <label htmlFor="board-format" className="sr-only">
            Format
          </label>
          <select
            id="board-format"
            value={filters.format ?? ""}
            onChange={(event) =>
              onChange({ ...filters, q: query, format: (event.target.value || null) as PostFormat | null })
            }
            className={selectClass}
          >
            <option value="">Any format</option>
            {POST_FORMATS.map((format) => (
              <option key={format} value={format}>
                {FORMAT_LABELS[format]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="board-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="board-sort"
            value={filters.sort}
            onChange={(event) => onChange({ ...filters, q: query, sort: event.target.value as PostSort })}
            className={selectClass}
          >
            {POST_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </option>
            ))}
          </select>
        </div>
        {active ? (
          <Button
            variant="ghost"
            onClick={onReset}
            className="col-span-2 sm:col-span-1 sm:ml-auto"
            leftIcon={<RotateCcw className="size-4" aria-hidden />}
          >
            Reset filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
