import type { ChatMessage, ChatThread, OpenThreadPayload, SendMessagePayload } from "@/types";
import { apiClient } from "./client";
import { apiConfig } from "./config";

export const chatApi = {
  /** GET /chat/threads — the signed-in user's conversations, newest first. */
  listThreads(signal?: AbortSignal): Promise<ChatThread[]> {
    return apiClient.get<ChatThread[]>("/chat/threads", { signal });
  },

  /** POST /chat/threads — returns the existing thread for this recipient + post, or creates it. */
  openThread(payload: OpenThreadPayload): Promise<ChatThread> {
    return apiClient.post<ChatThread>("/chat/threads", payload);
  },

  /** GET /chat/threads/:id */
  getThread(threadId: string, signal?: AbortSignal): Promise<ChatThread> {
    return apiClient.get<ChatThread>(`/chat/threads/${encodeURIComponent(threadId)}`, { signal });
  },

  /** GET /chat/threads/:id/messages — oldest first; also marks the thread as read. */
  listMessages(threadId: string, signal?: AbortSignal): Promise<ChatMessage[]> {
    return apiClient.get<ChatMessage[]>(`/chat/threads/${encodeURIComponent(threadId)}/messages`, { signal });
  },

  /** POST /chat/threads/:id/messages */
  sendMessage(threadId: string, payload: SendMessagePayload): Promise<ChatMessage> {
    return apiClient.post<ChatMessage>(`/chat/threads/${encodeURIComponent(threadId)}/messages`, payload);
  },

  /** True when NEXT_PUBLIC_EXTERNAL_CHAT_URL is set and Chat should open that link instead. */
  usesExternalChat(): boolean {
    return apiConfig.externalChatUrl !== "";
  },

  /** Fills {userId}, {postId} and {text} in NEXT_PUBLIC_EXTERNAL_CHAT_URL. */
  buildExternalChatUrl(params: { userId: string; postId?: string; text?: string }): string {
    return apiConfig.externalChatUrl
      .replaceAll("{userId}", encodeURIComponent(params.userId))
      .replaceAll("{postId}", encodeURIComponent(params.postId ?? ""))
      .replaceAll("{text}", encodeURIComponent(params.text ?? ""));
  },

  /** Full-page chat route, pre-linked to a recipient and optional post. */
  buildChatHref(params: { userId: string; postId?: string }): string {
    const search = new URLSearchParams({ userId: params.userId });
    if (params.postId) search.set("postId", params.postId);
    return `/chat?${search.toString()}`;
  },
};
