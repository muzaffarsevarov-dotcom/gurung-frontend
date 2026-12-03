import type { Application, ApplicationStatus, CreateApplicationPayload } from "@/types";
import { apiClient } from "./client";

export const applicationsApi = {
  /**
   * POST /posts/:postId/applications
   * 400 own post · 409 already applied · 422 validation.
   */
  apply(postId: string, payload: CreateApplicationPayload): Promise<Application> {
    return apiClient.post<Application>(`/posts/${encodeURIComponent(postId)}/applications`, payload);
  },

  /** GET /posts/:postId/applications — applicants on the author's own post. */
  listForPost(postId: string, signal?: AbortSignal): Promise<Application[]> {
    return apiClient.get<Application[]>(`/posts/${encodeURIComponent(postId)}/applications`, { signal });
  },

  /** GET /users/me/applications */
  listMine(signal?: AbortSignal): Promise<Application[]> {
    return apiClient.get<Application[]>("/users/me/applications", { signal });
  },

  /** PATCH /applications/:id — the post author accepts or declines. */
  updateStatus(id: string, status: ApplicationStatus): Promise<Application> {
    return apiClient.patch<Application>(`/applications/${encodeURIComponent(id)}`, { status });
  },

  /** DELETE /applications/:id — the applicant withdraws. */
  withdraw(id: string): Promise<null> {
    return apiClient.delete<null>(`/applications/${encodeURIComponent(id)}`);
  },
};
