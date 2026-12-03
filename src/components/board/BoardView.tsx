"use client";

import { PlusCircle, RotateCcw, SearchX } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { PostCard } from "@/components/posts/PostCard";
import { PostGridSkeleton } from "@/components/posts/PostGridSkeleton";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useAuth } from "@/context/AuthContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api, getErrorMessage } from "@/lib/api";
import { pluralize } from "@/lib/utils";
import type { Post } from "@/types";
import { hasActiveFilters, parseFilters, serializeFilters, toFilterParams, type BoardFilters } from "./board-filters";
import { SearchFilterBar } from "./SearchFilterBar";

const PAGE_SIZE = 12;

interface ExtraPages {
  key: string;
  items: Post[];
  page: number;
  hasMore: boolean;
}

export function BoardView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, status } = useAuth();
  const filters = parseFilters(new URLSearchParams(searchParams.toString()));
  const filterKey = serializeFilters(filters);
  const [resetSignal, setResetSignal] = useState(0);
  const [extra, setExtra] = useState<ExtraPages | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  // Wait for the session so blocked users' posts and "Applied" badges are right on the first render.
  const queryKey = status === "loading" ? null : `board:${user?.id ?? "guest"}:${filterKey}`;
  const { data, error, isLoading, reload } = useApiQuery(queryKey, (signal) =>
    api.posts.list(toFilterParams(filters, 1, PAGE_SIZE), signal),
  );

  const applyFilters = useCallback(
    (next: BoardFilters) => {
      const query = serializeFilters(next);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const resetFilters = useCallback(() => {
    setResetSignal((value) => value + 1);
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);

  const currentExtra = extra && extra.key === queryKey ? extra : null;
  const items = data ? [...data.items, ...(currentExtra?.items ?? [])] : [];
  const hasMore = currentExtra ? currentExtra.hasMore : (data?.hasMore ?? false);

  async function loadMore() {
    if (!queryKey || isLoadingMore) return;
    const page = (currentExtra?.page ?? 1) + 1;
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const next = await api.posts.list(toFilterParams(filters, page, PAGE_SIZE));
      setExtra({ key: queryKey, items: [...(currentExtra?.items ?? []), ...next.items], page, hasMore: next.hasMore });
    } catch (caught) {
      setMoreError(getErrorMessage(caught));
    } finally {
      setIsLoadingMore(false);
    }
  }

  const filtered = hasActiveFilters(filters);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Board</h1>
          <p className="mt-1 text-sm text-slate-500">
            Collaborations, projects, mentorships, events and tasks from the community.
          </p>
        </div>
        <div className="hidden shrink-0 sm:block">
          <ButtonLink
            href={status === "authenticated" ? "/posts/create" : "/login?next=%2Fposts%2Fcreate"}
            leftIcon={<PlusCircle className="size-4" aria-hidden />}
          >
            Create post
          </ButtonLink>
        </div>
      </div>

      <SearchFilterBar filters={filters} onChange={applyFilters} onReset={resetFilters} resetSignal={resetSignal} />

      <div aria-live="polite" className="min-h-5 text-sm text-slate-500">
        {data && !isLoading ? `${pluralize(data.total, "post")}${filtered ? " match your filters" : ""}` : null}
      </div>

      {isLoading && !data ? (
        <PostGridSkeleton />
      ) : error && !data ? (
        <ErrorState title="Could not load the Board" message={error.message} onRetry={reload} />
      ) : items.length === 0 ? (
        filtered ? (
          <EmptyState
            title="No posts match your filters"
            description="Try a different keyword, or clear the filters to see everything."
            action={
              <Button variant="secondary" onClick={resetFilters} leftIcon={<RotateCcw className="size-4" aria-hidden />}>
                Reset filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<SearchX className="size-6" aria-hidden />}
            title="The Board is empty"
            description="Be the first to share a collaboration, project, mentorship, event or task."
            action={
              <ButtonLink href="/posts/create" leftIcon={<PlusCircle className="size-4" aria-hidden />}>
                Create a post
              </ButtonLink>
            }
          />
        )
      ) : (
        <>
          <div
            className={`grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${isLoading ? "opacity-60" : ""}`}
            aria-busy={isLoading}
          >
            {items.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
          {moreError ? <p className="text-center text-sm text-rose-600">{moreError}</p> : null}
          {hasMore ? (
            <div className="flex justify-center pt-2">
              <Button variant="secondary" onClick={loadMore} isLoading={isLoadingMore} disabled={isLoadingMore}>
                {isLoadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : items.length > PAGE_SIZE ? (
            <p className="pt-2 text-center text-sm text-slate-400">You have reached the end.</p>
          ) : null}
        </>
      )}
    </div>
  );
}
