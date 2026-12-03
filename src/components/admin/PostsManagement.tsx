"use client";

import { Eye, EyeOff, FileSearch, Trash2 } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { CATEGORY_TONES } from "@/components/posts/post-meta";
import { useToast } from "@/context/ToastContext";
import { ApiError, api, getErrorMessage } from "@/lib/api";
import { formatDate, pluralize } from "@/lib/utils";
import { CATEGORY_LABELS, type Post } from "@/types";
import { AdminSearch } from "./AdminSearch";
import { useBusyIds } from "./useBusyIds";
import { useConfirm } from "./useConfirm";
import { usePagedAdminList } from "./usePagedAdminList";

function VisibilityBadge({ post }: { post: Post }) {
  return post.visibility === "active" ? <Badge tone="emerald">Active</Badge> : <Badge tone="amber">Hidden</Badge>;
}

export function PostsManagement({ onChanged }: { onChanged: () => void }) {
  const toast = useToast();
  const list = usePagedAdminList<Post>("admin-posts", (params, signal) => api.admin.listPosts(params, signal));
  const { isBusy, run } = useBusyIds();
  const { pending, ask, close, confirm, isRunning } = useConfirm();

  function toggleVisibility(post: Post) {
    const next = post.visibility === "active" ? "hidden" : "active";
    void run(post.id, async () => {
      try {
        const updated = await api.admin.setPostVisibility(post.id, next);
        list.replaceItem(updated);
        toast.success(next === "hidden" ? "Post hidden from the Board" : "Post is visible again", post.title);
        onChanged();
      } catch (caught) {
        toast.error("Could not update the post", getErrorMessage(caught));
      }
    });
  }

  function askDelete(post: Post) {
    ask({
      title: "Delete this post?",
      description: `“${post.title}” and its ${pluralize(post.applicantsCount, "application")} will be deleted for good. This cannot be undone.`,
      confirmLabel: "Delete post",
      run: () =>
        run(post.id, async () => {
          try {
            await api.admin.deletePost(post.id);
            list.removeItem(post.id);
            toast.success("Post deleted", post.title);
            onChanged();
          } catch (caught) {
            toast.error("Could not delete the post", getErrorMessage(caught));
            if (caught instanceof ApiError && caught.isNotFound) list.removeItem(post.id);
          }
        }),
    });
  }

  function renderActions(post: Post) {
    const busy = isBusy(post.id);
    return (
      <>
        <Button
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => toggleVisibility(post)}
          leftIcon={post.visibility === "active" ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          aria-label={`${post.visibility === "active" ? "Hide" : "Show"} “${post.title}”`}
        >
          {post.visibility === "active" ? "Hide" : "Show"}
        </Button>
        <Button
          variant="danger-outline"
          size="sm"
          disabled={busy}
          onClick={() => askDelete(post)}
          leftIcon={<Trash2 className="size-4" aria-hidden />}
          aria-label={`Delete “${post.title}”`}
        >
          Delete
        </Button>
      </>
    );
  }

  const items = list.data?.items ?? [];

  return (
    <div className="space-y-4">
      <AdminSearch
        label="Search posts"
        placeholder="Title, description, tag or author"
        value={list.search}
        onChange={list.setSearch}
        total={list.data?.total}
        noun={["post", "posts"]}
        isBusy={list.isSearching || (list.isLoading && Boolean(list.data))}
      />

      {list.isLoading && !list.data ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : list.error && !list.data ? (
        <ErrorState message={list.error.message} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="size-6" aria-hidden />}
          title={list.q ? "No posts match your search" : "No posts yet"}
          description={list.q ? "Try another word, or clear the search." : undefined}
        />
      ) : (
        <>
          {/* Phones: one card per post. */}
          <ul className="space-y-3 md:hidden">
            {items.map((post) => (
              <li key={post.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={CATEGORY_TONES[post.category]}>{CATEGORY_LABELS[post.category]}</Badge>
                  <VisibilityBadge post={post} />
                  <span className="ml-auto text-xs text-slate-500">{formatDate(post.createdAt)}</span>
                </div>
                <Link
                  href={`/posts/${post.id}`}
                  className="mt-1 flex min-h-[44px] items-center font-semibold break-words text-slate-900 hover:text-indigo-700"
                >
                  {post.title}
                </Link>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Avatar name={post.author.fullName} src={post.author.avatarUrl} size="sm" />
                  <span className="min-w-0 truncate">{post.author.fullName}</span>
                  <span aria-hidden>·</span>
                  <span className="shrink-0">{pluralize(post.applicantsCount, "applicant")}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  {renderActions(post)}
                </div>
              </li>
            ))}
          </ul>

          {/* Tablet and desktop: table. */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">Post</th>
                  <th scope="col" className="px-4 py-3">Author</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Applicants</th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((post) => (
                  <tr key={post.id} className="align-middle">
                    <td className="max-w-xs px-4 py-3">
                      <Link href={`/posts/${post.id}`} className="line-clamp-2 font-medium text-slate-900 hover:text-indigo-700">
                        {post.title}
                      </Link>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <Badge tone={CATEGORY_TONES[post.category]}>{CATEGORY_LABELS[post.category]}</Badge>
                        <span>{formatDate(post.createdAt)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/users/${post.author.id}`} className="flex items-center gap-2 text-slate-700 hover:text-indigo-700">
                        <Avatar name={post.author.fullName} src={post.author.avatarUrl} size="sm" />
                        <span className="max-w-[10rem] truncate">{post.author.fullName}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <VisibilityBadge post={post} />
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 tabular-nums">{post.applicantsCount}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {renderActions(post)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {list.data?.hasMore ? (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={list.loadMore} disabled={list.isLoading} isLoading={list.isLoading}>
                {list.isLoading ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.title ?? ""}
        description={pending?.description}
        confirmLabel={pending?.confirmLabel ?? "Confirm"}
        isLoading={isRunning}
        onConfirm={() => void confirm()}
        onClose={close}
      />
    </div>
  );
}
