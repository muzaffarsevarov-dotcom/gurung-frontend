"use client";

import { ArrowLeft, Ban, CalendarDays, CheckCircle2, FileQuestion, LogIn, MapPin, Send, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChatButton } from "@/components/chat/ChatButton";
import { ApplyModal } from "@/components/modals/ApplyModal";
import { ModerationActions } from "@/components/moderation/ModerationActions";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useAuth } from "@/context/AuthContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import { formatDate, formatRelativeTime, pluralize } from "@/lib/utils";
import { CATEGORY_LABELS, FORMAT_LABELS, type Post, type PostSummary } from "@/types";
import { ApplicantsPanel } from "./ApplicantsPanel";
import { CATEGORY_TONES, FORMAT_TONES } from "./post-meta";

function DetailSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]" aria-label="Loading post">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <Skeleton className="h-5 w-40 rounded-full" />
        <Skeleton className="h-8 w-4/5" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-32 w-full" />
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

/** Apply button in all its states: guest, own post, applied, blocked, ready. */
function ApplyAction({
  post,
  isOwn,
  isBlocked,
  onOpen,
}: {
  post: Post;
  isOwn: boolean;
  isBlocked: boolean;
  onOpen: () => void;
}) {
  const { status } = useAuth();
  const pathname = usePathname();

  if (isOwn) {
    return (
      <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
        This is your post. Applicants are listed below.
      </p>
    );
  }
  if (post.hasApplied) {
    return (
      <Button variant="success" fullWidth size="lg" disabled leftIcon={<CheckCircle2 className="size-5" aria-hidden />}>
        Applied
      </Button>
    );
  }
  if (isBlocked) return null;
  if (status !== "authenticated") {
    return (
      <ButtonLink
        href={`/login?next=${encodeURIComponent(pathname)}`}
        fullWidth
        size="lg"
        leftIcon={<LogIn className="size-5" aria-hidden />}
      >
        Log in to apply
      </ButtonLink>
    );
  }
  return (
    <Button fullWidth size="lg" onClick={onOpen} leftIcon={<Send className="size-5" aria-hidden />}>
      Apply
    </Button>
  );
}

export function PostDetailView({ postId }: { postId: string }) {
  const { user, status } = useAuth();
  const router = useRouter();
  const [applyOpen, setApplyOpen] = useState(false);
  const [blockedOverride, setBlockedOverride] = useState<boolean | null>(null);

  const postQuery = useApiQuery(status === "loading" ? null : `post:${postId}:${user?.id ?? "guest"}`, (signal) =>
    api.posts.getById(postId, signal),
  );
  const post = postQuery.data;
  const isOwn = Boolean(user && post && post.author.id === user.id);
  const blocks = useApiQuery(status === "authenticated" && post && !isOwn ? `my-blocks:${user?.id ?? ""}` : null, (signal) =>
    api.moderation.listBlocked(signal),
  );
  const isBlocked = blockedOverride ?? (post ? (blocks.data?.some((record) => record.user.id === post.author.id) ?? false) : false);

  if (status === "loading" || (postQuery.isLoading && !post)) return <DetailSkeleton />;

  if (postQuery.error?.isNotFound) {
    return (
      <EmptyState
        className="mt-6"
        icon={<FileQuestion className="size-6" aria-hidden />}
        title="Post not found"
        description="It may have been deleted, hidden by moderators, or the link is wrong."
        action={<ButtonLink href="/board">Back to Board</ButtonLink>}
      />
    );
  }
  if (postQuery.error && !post) {
    return <ErrorState title="Could not load this post" message={postQuery.error.message} onRetry={postQuery.reload} />;
  }
  if (!post) return null;

  const summary: PostSummary = { id: post.id, title: post.title, category: post.category };

  function markApplied() {
    postQuery.setData((current) =>
      current
        ? {
            ...current,
            hasApplied: true,
            applicantsCount: current.hasApplied ? current.applicantsCount : current.applicantsCount + 1,
          }
        : current,
    );
  }

  return (
    <div className="space-y-4 pb-20 lg:pb-0">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? router.back() : router.push("/board"))}
        className="-ml-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" aria-hidden /> Back
      </button>

      {isBlocked ? (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="status">
          <Ban className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>You blocked {post.author.fullName}. You cannot apply or message them while they are blocked.</p>
        </div>
      ) : null}

      {post.visibility === "hidden" ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800" role="status">
          This post is hidden from the Board by moderators. Only you and admins can see it.
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={CATEGORY_TONES[post.category]}>{CATEGORY_LABELS[post.category]}</Badge>
            <Badge tone={FORMAT_TONES[post.format]} icon={<MapPin className="size-3" aria-hidden />}>
              {FORMAT_LABELS[post.format]}
            </Badge>
            {post.hasApplied ? (
              <Badge tone="emerald" icon={<CheckCircle2 className="size-3" aria-hidden />}>
                Applied
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-3 text-2xl leading-tight font-bold break-words text-slate-900 sm:text-3xl">{post.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1" title={formatDate(post.createdAt)}>
              <CalendarDays className="size-4" aria-hidden /> Posted {formatRelativeTime(post.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-4" aria-hidden /> {pluralize(post.applicantsCount, "applicant")}
            </span>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-lg bg-indigo-50/60 p-3 sm:p-4">
            <Wallet className="mt-0.5 size-5 shrink-0 text-indigo-600" aria-hidden />
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-indigo-700 uppercase">Compensation / details</p>
              <p className="font-medium break-words text-slate-900">{post.compensation}</p>
            </div>
          </div>

          <div className="mt-5 text-[15px] leading-relaxed break-words whitespace-pre-line text-slate-700">{post.description}</div>

          {post.tags.length > 0 ? (
            <ul className="mt-5 flex flex-wrap gap-x-1.5" aria-label="Tags">
              {post.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    href={`/board?q=${encodeURIComponent(tag)}`}
                    className="group/tag inline-flex min-h-[44px] items-center"
                  >
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-sm text-slate-600 group-hover/tag:bg-indigo-50 group-hover/tag:text-indigo-700">
                      #{tag}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {/* Phones: pinned above the bottom nav so Apply and Chat are always in reach. */}
          <div className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:static lg:z-auto lg:rounded-xl lg:border lg:bg-white lg:p-4">
            <div className="mx-auto flex max-w-6xl gap-2">
              <div className="min-w-0 flex-1">
                <ApplyAction post={post} isOwn={isOwn} isBlocked={isBlocked} onOpen={() => setApplyOpen(true)} />
              </div>
              {!isOwn && !isBlocked ? (
                <ChatButton recipient={post.author} post={summary} className="min-h-[48px] shrink-0" />
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Posted by</p>
            <Link href={`/users/${post.author.id}`} className="mt-2 flex min-h-[44px] items-center gap-3 rounded-lg hover:text-indigo-700">
              <Avatar name={post.author.fullName} src={post.author.avatarUrl} size="lg" />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-slate-900">{post.author.fullName}</span>
                <span className="block truncate text-sm text-slate-500">
                  {post.author.headline || `@${post.author.username}`}
                </span>
              </span>
            </Link>
            {!isOwn ? (
              <ModerationActions
                className="mt-4 border-t border-slate-100 pt-4 [&>button]:flex-1"
                user={post.author}
                reportTarget={{ type: "post", id: post.id, label: post.title }}
                isBlocked={isBlocked}
                onBlockedChange={(blocked) => {
                  setBlockedOverride(blocked);
                  if (blocked) setApplyOpen(false);
                }}
              />
            ) : null}
          </div>
        </aside>
      </div>

      {isOwn ? <ApplicantsPanel postId={post.id} /> : null}

      {applyOpen ? (
        <ApplyModal
          open={applyOpen}
          onClose={() => setApplyOpen(false)}
          post={post}
          onApplied={markApplied}
          onAlreadyApplied={markApplied}
        />
      ) : null}
    </div>
  );
}
