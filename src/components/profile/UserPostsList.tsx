"use client";

import { FileText, PlusCircle } from "lucide-react";
import { useState } from "react";
import { PostListItem } from "@/components/posts/PostListItem";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api, getErrorMessage } from "@/lib/api";
import type { Post } from "@/types";

const PAGE_SIZE = 10;

/** A user's posts with "Load more". `isOwn` switches the empty state to a Create CTA. */
export function UserPostsList({ userId, isOwn }: { userId: string; isOwn: boolean }) {
  const { data, error, isLoading, reload } = useApiQuery(`user-posts:${userId}`, (signal) =>
    api.users.getPosts(userId, { page: 1, limit: PAGE_SIZE }, signal),
  );
  const [extra, setExtra] = useState<{ items: Post[]; page: number; hasMore: boolean } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  if (isLoading && !data) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }
  if (error && !data) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return null;

  const items = [...data.items, ...(extra?.items ?? [])];
  const hasMore = extra ? extra.hasMore : data.hasMore;

  async function loadMore() {
    const page = (extra?.page ?? 1) + 1;
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const next = await api.users.getPosts(userId, { page, limit: PAGE_SIZE });
      setExtra((current) => ({ items: [...(current?.items ?? []), ...next.items], page, hasMore: next.hasMore }));
    } catch (caught) {
      setMoreError(getErrorMessage(caught));
    } finally {
      setIsLoadingMore(false);
    }
  }

  if (items.length === 0) {
    return isOwn ? (
      <EmptyState
        icon={<FileText className="size-6" aria-hidden />}
        title="You have not posted yet"
        description="Share a project, task, event or mentorship and people can apply."
        action={
          <ButtonLink href="/posts/create" leftIcon={<PlusCircle className="size-4" aria-hidden />}>
            Create a post
          </ButtonLink>
        }
      />
    ) : (
      <EmptyState icon={<FileText className="size-6" aria-hidden />} title="No posts yet" />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((post) => (
          <PostListItem key={post.id} post={post} />
        ))}
      </div>
      {moreError ? <p className="text-center text-sm text-rose-600">{moreError}</p> : null}
      {hasMore ? (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={loadMore} isLoading={isLoadingMore} disabled={isLoadingMore}>
            Load more
          </Button>
        </div>
      ) : null}
    </div>
  );
}
