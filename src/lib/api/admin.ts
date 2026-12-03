import type {
  AdminListParams,
  AdminReportParams,
  AdminStats,
  Paginated,
  Post,
  PostVisibility,
  Report,
  ReportAction,
  User,
  UserRole,
  UserStatus,
} from "@/types";
import { apiClient } from "./client";

/** Every /admin endpoint returns 403 unless the signed-in user's role is "admin". */
export const adminApi = {
  /** GET /admin/stats */
  getStats(signal?: AbortSignal): Promise<AdminStats> {
    return apiClient.get<AdminStats>("/admin/stats", { signal });
  },

  /** GET /admin/reports?status=pending|resolved */
  listReports(params: AdminReportParams = {}, signal?: AbortSignal): Promise<Report[]> {
    return apiClient.get<Report[]>("/admin/reports", { query: params, signal });
  },

  /** POST /admin/reports/:id/resolve — dismiss, remove the post, or suspend the user. */
  resolveReport(id: string, action: ReportAction): Promise<Report> {
    return apiClient.post<Report>(`/admin/reports/${encodeURIComponent(id)}/resolve`, { action });
  },

  /** GET /admin/posts — every post, including hidden ones. */
  listPosts(params: AdminListParams = {}, signal?: AbortSignal): Promise<Paginated<Post>> {
    return apiClient.get<Paginated<Post>>("/admin/posts", { query: params, signal });
  },

  /** PATCH /admin/posts/:id — show (active) or hide a post. */
  setPostVisibility(id: string, visibility: PostVisibility): Promise<Post> {
    return apiClient.patch<Post>(`/admin/posts/${encodeURIComponent(id)}`, { visibility });
  },

  /** DELETE /admin/posts/:id */
  deletePost(id: string): Promise<null> {
    return apiClient.delete<null>(`/admin/posts/${encodeURIComponent(id)}`);
  },

  /** GET /admin/users */
  listUsers(params: AdminListParams = {}, signal?: AbortSignal): Promise<Paginated<User>> {
    return apiClient.get<Paginated<User>>("/admin/users", { query: params, signal });
  },

  /** PATCH /admin/users/:id/role — promote or demote. */
  setUserRole(id: string, role: UserRole): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${encodeURIComponent(id)}/role`, { role });
  },

  /** PATCH /admin/users/:id/status — activate or suspend. */
  setUserStatus(id: string, status: UserStatus): Promise<User> {
    return apiClient.patch<User>(`/admin/users/${encodeURIComponent(id)}/status`, { status });
  },
};
