"use client";

import { ArrowLeft, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/context/ToastContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatRelativeTime, truncate } from "@/lib/utils";
import type { ChatThread, User } from "@/types";
import { ChatConversation } from "./ChatConversation";

const THREADS_POLL_MS = 10000;

function ThreadList({ threads, activeId, viewerId }: { threads: ChatThread[]; activeId: string | null; viewerId: string }) {
  return (
    <ul className="divide-y divide-slate-100">
      {threads.map((thread) => {
        const active = thread.id === activeId;
        const last = thread.lastMessage;
        return (
          <li key={thread.id}>
            <Link
              href={`/chat?thread=${encodeURIComponent(thread.id)}`}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={cn("flex min-h-[72px] items-center gap-3 px-4 py-3 transition-colors", active ? "bg-indigo-50" : "hover:bg-slate-50")}
            >
              <Avatar name={thread.recipient.fullName} src={thread.recipient.avatarUrl} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={cn("truncate text-sm", thread.unreadCount > 0 ? "font-bold text-slate-900" : "font-medium text-slate-800")}>
                    {thread.recipient.fullName}
                  </p>
                  <span className="shrink-0 text-[11px] text-slate-400">{formatRelativeTime(thread.updatedAt)}</span>
                </div>
                {thread.post ? <p className="truncate text-xs text-indigo-600">{thread.post.title}</p> : null}
                <div className="flex items-center gap-2">
                  <p className={cn("min-w-0 flex-1 truncate text-sm", thread.unreadCount > 0 ? "text-slate-800" : "text-slate-500")}>
                    {last ? `${last.senderId === viewerId ? "You: " : ""}${truncate(last.body, 80)}` : "No messages yet"}
                  </p>
                  {thread.unreadCount > 0 ? (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-semibold text-white">
                      {thread.unreadCount}
                    </span>
                  ) : null}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** /chat — conversation list + active conversation. Accepts ?thread=, or ?userId=&postId= to open one. */
export function ChatView({ user }: { user: User }) {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();
  const threadParam = searchParams.get("thread");
  const recipientParam = searchParams.get("userId");
  const postParam = searchParams.get("postId");
  const [openError, setOpenError] = useState<string | null>(null);

  const threads = useApiQuery(`threads:${user.id}`, (signal) => api.chat.listThreads(signal));
  const { reload: reloadThreads } = threads;

  // Refresh the list (unread counts, last message) periodically.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") reloadThreads();
    }, THREADS_POLL_MS);
    return () => clearInterval(timer);
  }, [reloadThreads]);

  // ?userId=&postId= → find or create the thread, then switch to ?thread=.
  useEffect(() => {
    if (!recipientParam || threadParam) return;
    let cancelled = false;
    api.chat
      .openThread({ recipientId: recipientParam, postId: postParam ?? undefined })
      .then((thread) => {
        if (cancelled) return;
        reloadThreads();
        router.replace(`/chat?thread=${encodeURIComponent(thread.id)}`, { scroll: false });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = getErrorMessage(error);
        setOpenError(message);
        toast.error("Could not open chat", message);
      });
    return () => {
      cancelled = true;
    };
  }, [recipientParam, postParam, threadParam, router, reloadThreads, toast]);

  // Thread not in the list yet (just created, or deep link): load it directly.
  const listed = threads.data?.find((thread) => thread.id === threadParam) ?? null;
  const direct = useApiQuery(threadParam && threads.data && !listed ? `thread:${threadParam}` : null, (signal) =>
    api.chat.getThread(threadParam ?? "", signal),
  );
  const activeThread = listed ?? direct.data ?? null;
  const showConversationOnMobile = Boolean(threadParam || recipientParam);

  return (
    <div className="flex h-[calc(100dvh-10.5rem-env(safe-area-inset-bottom))] min-h-[420px] overflow-hidden rounded-xl border border-slate-200 bg-white sm:h-[calc(100dvh-11rem-env(safe-area-inset-bottom))] md:h-[calc(100dvh-8.5rem)]">
      <section
        aria-label="Conversations"
        className={cn("flex w-full min-w-0 flex-col border-slate-200 md:w-80 md:shrink-0 md:border-r", showConversationOnMobile && "hidden md:flex")}
      >
        <header className="border-b border-slate-200 px-4 py-3">
          <h1 className="text-lg font-bold text-slate-900">Chat</h1>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {threads.isLoading && !threads.data ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : threads.error && !threads.data ? (
            <div className="p-4">
              <ErrorState message={threads.error.message} onRetry={threads.reload} />
            </div>
          ) : threads.data && threads.data.length > 0 ? (
            <ThreadList threads={threads.data} activeId={threadParam} viewerId={user.id} />
          ) : (
            <div className="p-4">
              <EmptyState
                icon={<MessageCircle className="size-6" aria-hidden />}
                title="No conversations yet"
                description="Open a post or a profile and tap Chat to message someone."
                action={<ButtonLink href="/board">Browse the Board</ButtonLink>}
              />
            </div>
          )}
        </div>
      </section>

      <section
        aria-label="Conversation"
        className={cn("min-w-0 flex-1 flex-col", showConversationOnMobile ? "flex" : "hidden md:flex")}
      >
        {activeThread ? (
          <>
            <header className="flex items-center gap-2 border-b border-slate-200 px-2 py-2 md:px-4">
              <Link
                href="/chat"
                className="flex size-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 md:hidden"
                aria-label="Back to conversations"
              >
                <ArrowLeft className="size-5" aria-hidden />
              </Link>
              <Link href={`/users/${activeThread.recipient.id}`} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3">
                <Avatar name={activeThread.recipient.fullName} src={activeThread.recipient.avatarUrl} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-slate-900">{activeThread.recipient.fullName}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {activeThread.post ? `About: ${activeThread.post.title}` : `@${activeThread.recipient.username}`}
                  </span>
                </span>
              </Link>
              {activeThread.post ? (
                <Link
                  href={`/posts/${activeThread.post.id}`}
                  className="hidden min-h-[44px] shrink-0 items-center rounded-lg px-3 text-sm font-medium text-indigo-600 hover:bg-indigo-50 sm:flex"
                >
                  View post
                </Link>
              ) : null}
            </header>
            <ChatConversation
              key={activeThread.id}
              threadId={activeThread.id}
              viewerId={user.id}
              recipient={activeThread.recipient}
              initialDraft={
                activeThread.post
                  ? `Hi ${activeThread.recipient.fullName.split(" ")[0] ?? ""}! I'm interested in your post “${activeThread.post.title}”.`
                  : ""
              }
            />
          </>
        ) : openError || direct.error ? (
          <div className="p-4">
            <EmptyState
              title="Conversation unavailable"
              description={openError ?? direct.error?.message}
              action={<ButtonLink href="/chat" variant="secondary">Back to conversations</ButtonLink>}
            />
          </div>
        ) : showConversationOnMobile ? (
          <div className="space-y-3 p-4" aria-label="Opening conversation">
            <Skeleton className="h-10 w-2/3 rounded-2xl" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-slate-500">
            <MessageCircle className="size-10 text-slate-300" aria-hidden />
            <p className="font-medium text-slate-700">Select a conversation</p>
            <p className="text-sm">Pick someone on the left to see your messages.</p>
          </div>
        )}
      </section>
    </div>
  );
}
