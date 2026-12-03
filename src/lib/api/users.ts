import type { Application, Paginated, Post, PublicUser, UpdateProfilePayload, User } from "@/types";
import { apiClient } from "./client";

export const usersApi = {
  /** GET /users/:id — public profile. 404 for unknown or suspended users. */
  getById(id: string, signal?: AbortSignal): Promise<PublicUser> {
    return apiClient.get<PublicUser>(`/users/${encodeURIComponent(id)}`, { signal });
  },

  /** PATCH /users/me — edit the signed-in user's profile. */
  updateMe(payload: UpdateProfilePayload): Promise<User> {
    return apiClient.patch<User>("/users/me", payload);
  },

  /** GET /users/:id/posts — posts created by a user. */
  getPosts(id: string, params: { page?: number; limit?: number } = {}, signal?: AbortSignal): Promise<Paginated<Post>> {
    return apiClient.get<Paginated<Post>>(`/users/${encodeURIComponent(id)}/posts`, { query: params, signal });
  },

  /** GET /users/me/applications — applications the signed-in user submitted. */
  getMyApplications(signal?: AbortSignal): Promise<Application[]> {
    return apiClient.get<Application[]>("/users/me/applications", { signal });
  },
};
