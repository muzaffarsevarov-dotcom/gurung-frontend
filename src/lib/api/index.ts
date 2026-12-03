import { adminApi } from "./admin";
import { applicationsApi } from "./applications";
import { authApi } from "./auth";
import { chatApi } from "./chat";
import { moderationApi } from "./moderation";
import { postsApi } from "./posts";
import { usersApi } from "./users";

/** Single entry point for every screen: `import { api } from "@/lib/api"`. */
export const api = {
  auth: authApi,
  users: usersApi,
  posts: postsApi,
  applications: applicationsApi,
  moderation: moderationApi,
  admin: adminApi,
  chat: chatApi,
};

export { apiClient, onUnauthorized } from "./client";
export { apiConfig } from "./config";
export { ApiError, getErrorMessage, isApiError } from "./errors";
export { tokenStore } from "./token";
export { adminApi, applicationsApi, authApi, chatApi, moderationApi, postsApi, usersApi };
export type { ApiRequest, HttpMethod, RequestOptions } from "./client";
