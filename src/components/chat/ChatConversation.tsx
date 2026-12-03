"use client";

import { AlertCircle, RotateCcw, SendHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/context/ToastContext";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatDate, formatTime } from "@/lib/utils";
import type { ChatMessage, UserSummary } from "@/types";

const POLL_INTERVAL_MS = 4000;
const MAX_LENGTH = 2000;

interface PendingMessage {
  localId: string;
  body: string;
  status: "sending" | "failed";
  createdAt: string;
}

interface ChatConversationProps {
  threadId: string;
  viewerId: string;
  recipient: UserSummary;
  /** Pre-filled text for a brand-new conversation, e.g. the post's title. */
  initialDraft?: string;
  className?: string;
}

/** Message history + composer for one thread. Polls for new messages while mounted. */
export function ChatConversation({ threadId, viewerId, recipient, initialDraft = "", className }: ChatConversationProps) {
  const toast = useToast();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [draftSeeded, setDraftSeeded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load + poll. Pauses while the tab is hidden.
  useEffect(() => {
    let cancelled = false;
    let controller = new AbortController();

    async function load() {
      if (document.visibilityState === "hidden") return;
      controller.abort();
      controller = new AbortController();
      try {
        const result = await api.chat.listMessages(threadId, controller.signal);
        if (cancelled) return;
        setMessages(result);
        setLoadError(null);
      } catch (error) {
        if (cancelled || controller.signal.aborted) return;
        setLoadError(getErrorMessage(error));
      }
    }

    void load();
    const timer = setInterval(() => void load(), POLL_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [threadId, reloadNonce]);

  // Seed the composer with post context once, only when the thread is empty.
  useEffect(() => {
    if (draftSeeded || messages === null) return;
    const timer = setTimeout(() => {
      if (messages.length === 0 && initialDraft) setDraft(initialDraft);
      setDraftSeeded(true);
    }, 0);
    return () => clearTimeout(timer);
  }, [messages, draftSeeded, initialDraft]);

  // Keep the newest message in view.
  const messageCount = (messages?.length ?? 0) + pending.length;
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messageCount]);

  const send = useCallback(
    async (body: string, localId: string) => {
      setPending((current) => [
        ...current.filter((item) => item.localId !== localId),
        { localId, body, status: "sending", createdAt: new Date().toISOString() },
      ]);
      try {
        const message = await api.chat.sendMessage(threadId, { body });
        setMessages((current) => (current ? [...current.filter((item) => item.id !== message.id), message] : [message]));
        setPending((current) => current.filter((item) => item.localId !== localId));
      } catch (error) {
        setPending((current) =>
          current.map((item) => (item.localId === localId ? { ...item, status: "failed" } : item)),
        );
        toast.error("Message not sent", getErrorMessage(error));
      }
    },
    [threadId, toast],
  );

  function handleSubmit(event?: FormEvent) {
    event?.preventDefault();
    const body = draft.trim();
    if (body === "" || body.length > MAX_LENGTH) return;
    setDraft("");
    void send(body, `local-${Date.now()}`);
    textareaRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSubmit();
    }
  }

  let lastDay = "";

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
        {messages === null && !loadError ? (
          <div className="space-y-3" aria-label="Loading messages">
            <Skeleton className="h-10 w-2/3 rounded-2xl" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
            <Skeleton className="h-10 w-3/5 rounded-2xl" />
          </div>
        ) : null}

        {loadError && messages === null ? (
          <ErrorState title="Could not load messages" message={loadError} onRetry={() => setReloadNonce((n) => n + 1)} />
        ) : null}

        {messages !== null && messages.length === 0 && pending.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
            <Avatar name={recipient.fullName} src={recipient.avatarUrl} size="lg" />
            <p className="font-medium text-slate-900">Start a conversation with {recipient.fullName}</p>
            <p className="max-w-xs text-sm text-slate-500">Say hello and explain what you would like to discuss.</p>
          </div>
        ) : null}

        {messages?.map((message) => {
          const mine = message.senderId === viewerId;
          const day = formatDate(message.createdAt);
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={message.id}>
              {showDay ? <p className="my-3 text-center text-xs font-medium text-slate-400">{day}</p> : null}
              <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap",
                    mine ? "rounded-br-md bg-indigo-600 text-white" : "rounded-bl-md bg-slate-100 text-slate-900",
                  )}
                >
                  {message.body}
                  <span className={cn("mt-0.5 block text-right text-[11px]", mine ? "text-indigo-200" : "text-slate-400")}>
                    {formatTime(message.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {pending.map((item) => (
          <div key={item.localId} className="flex flex-col items-end gap-1">
            <div
              className={cn(
                "max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap text-white",
                item.status === "failed" ? "bg-rose-500" : "bg-indigo-400",
              )}
            >
              {item.body}
            </div>
            {item.status === "failed" ? (
              <button
                type="button"
                onClick={() => void send(item.body, item.localId)}
                className="flex min-h-[44px] items-center gap-1 text-xs font-medium text-rose-600"
              >
                <AlertCircle className="size-3.5" aria-hidden /> Not sent. Tap to retry
                <RotateCcw className="size-3.5" aria-hidden />
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">Sending…</span>
            )}
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-slate-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <label htmlFor={`composer-${threadId}`} className="sr-only">
          Message {recipient.fullName}
        </label>
        <textarea
          id={`composer-${threadId}`}
          ref={textareaRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={MAX_LENGTH}
          placeholder={`Message ${recipient.fullName}…`}
          className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:text-sm"
          style={{ fieldSizing: "content" } as React.CSSProperties}
        />
        <Button
          type="submit"
          disabled={draft.trim() === ""}
          className="size-11 shrink-0 rounded-xl px-0"
          aria-label="Send message"
        >
          <SendHorizontal className="size-5" aria-hidden />
        </Button>
      </form>
    </div>
  );
}
