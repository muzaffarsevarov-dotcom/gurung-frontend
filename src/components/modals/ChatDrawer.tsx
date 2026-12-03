"use client";

import { ExternalLink, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChatConversation } from "@/components/chat/ChatConversation";
import { Avatar } from "@/components/ui/Avatar";
import { useOverlayBehaviour } from "@/components/ui/Modal";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { useAuth } from "@/context/AuthContext";
import { api, getErrorMessage } from "@/lib/api";
import type { ChatThread, PostSummary, UserSummary } from "@/types";

interface ChatDrawerProps {
  open: boolean;
  onClose: () => void;
  recipient: UserSummary;
  /** Links the conversation to a post and pre-fills the first message with its title. */
  post?: PostSummary | null;
}

/** Slide-over chat: full screen on phones, a right-hand panel from `sm` up. */
export function ChatDrawer({ open, onClose, recipient, post = null }: ChatDrawerProps) {
  const { user } = useAuth();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useOverlayBehaviour(open, panelRef, onClose);

  const postId = post?.id;
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api.chat
      .openThread({ recipientId: recipient.id, postId })
      .then((result) => {
        if (cancelled) return;
        setThread(result);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(getErrorMessage(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [open, recipient.id, postId, attempt]);

  if (!open || !user || typeof document === "undefined") return null;

  const activeThread = thread && thread.recipient.id === recipient.id ? thread : null;
  const initialDraft = post ? `Hi ${recipient.fullName.split(" ")[0] ?? ""}! I'm interested in your post “${post.title}”.` : "";

  return createPortal(
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 animate-[fade-in_150ms_ease-out] bg-slate-900/40" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex h-dvh w-full animate-[drawer-in_200ms_ease-out] flex-col bg-white shadow-2xl outline-none sm:max-w-md"
      >
        <header className="flex items-center gap-3 border-b border-slate-200 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <Avatar name={recipient.fullName} src={recipient.avatarUrl} />
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="truncate font-semibold text-slate-900">
              {recipient.fullName}
            </h2>
            <p className="truncate text-xs text-slate-500">{post ? `About: ${post.title}` : `@${recipient.username}`}</p>
          </div>
          {activeThread ? (
            <Link
              href={`/chat?thread=${encodeURIComponent(activeThread.id)}`}
              className="flex size-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Open in full chat"
              title="Open in full chat"
            >
              <ExternalLink className="size-5" aria-hidden />
            </Link>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close chat"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>

        {error && !activeThread ? (
          <div className="p-4">
            <ErrorState title="Chat unavailable" message={error} onRetry={() => setAttempt((n) => n + 1)} />
          </div>
        ) : activeThread ? (
          <ChatConversation
            key={activeThread.id}
            threadId={activeThread.id}
            viewerId={user.id}
            recipient={recipient}
            initialDraft={initialDraft}
          />
        ) : (
          <div className="space-y-3 p-4" aria-label="Opening chat">
            <Skeleton className="h-10 w-2/3 rounded-2xl" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
