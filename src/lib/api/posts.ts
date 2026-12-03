import type { CreatePostPayload, FilterParams, Paginated, Post, UpdatePostPayload } from "@/types";
import { apiClient } from "./client";

export const postsApi = {
  /**
   * GET /posts — Board feed.
   * Search (title, description, tags), category, format, sort and pagination.
   * Hidden posts, suspended authors and users the viewer blocked are excluded server-side.
   */
  list(params: FilterParams = {}, signal?: AbortSignal): Promise<Paginated<Post>> {
    return apiClient.get<Paginated<Post>>("/posts", { query: params, signal });
  },

  /** GET /posts/:id — 404 for unknown or hidden posts. */
  getById(id: string, signal?: AbortSignal): Promise<Post> {
    return apiClient.get<Post>(`/posts/${encodeURIComponent(id)}`, { signal });
  },

  /** POST /posts — publishes straight to the Board. */
  create(payload: CreatePostPayload): Promise<Post> {
    return apiClient.post<Post>("/posts", payload);
  },

  /** PATCH /posts/:id — author only. */
  update(id: string, payload: UpdatePostPayload): Promise<Post> {
    return apiClient.patch<Post>(`/posts/${encodeURIComponent(id)}`, payload);
  },

  /** DELETE /posts/:id — author only. */
  remove(id: string): Promise<null> {
    return apiClient.delete<null>(`/posts/${encodeURIComponent(id)}`);
  },
};
