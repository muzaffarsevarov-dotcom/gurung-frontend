/**
 * Shared domain types for the Gurung platform.
 * These are the agreed REST API contract: the mock engine (src/lib/mock) and
 * the real backend both return exactly these shapes.
 */

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export type UserRole = "user" | "admin";

export type UserStatus = "active" | "suspended";

/** Full user record. Returned for the signed-in user and to admins. */
export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string;
  /** Short role line shown under the name, e.g. "Frontend Developer". */
  headline: string;
  bio: string;
  skills: string[];
  location: string;
  telegram: string;
  avatarUrl: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  postsCount: number;
  applicationsCount: number;
}

/** Public profile of another user (no email). */
export type PublicUser = Omit<User, "email">;

/** Compact author / participant card embedded in other resources. */
export interface UserSummary {
  id: string;
  username: string;
  fullName: string;
  headline: string;
  avatarUrl: string;
}

/* ------------------------------------------------------------------ */
/* Posts                                                               */
/* ------------------------------------------------------------------ */

export const POST_CATEGORIES = ["collaboration", "project", "mentorship", "event", "task"] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

export const POST_FORMATS = ["remote", "tashkent", "hybrid"] as const;
export type PostFormat = (typeof POST_FORMATS)[number];

export const POST_SORTS = ["newest", "most_applied"] as const;
export type PostSort = (typeof POST_SORTS)[number];

/** Admins can hide a post from the Board without deleting it. */
export const POST_VISIBILITIES = ["active", "hidden"] as const;
export type PostVisibility = (typeof POST_VISIBILITIES)[number];

export interface Post {
  id: string;
  title: string;
  description: string;
  category: PostCategory;
  format: PostFormat;
  compensation: string;
  tags: string[];
  author: UserSummary;
  visibility: PostVisibility;
  applicantsCount: number;
  /** True when the signed-in user has already applied. Always false when signed out. */
  hasApplied: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PostSummary {
  id: string;
  title: string;
  category: PostCategory;
}

/** Board search & filter parameters, mirrored in the URL query string. */
export interface FilterParams {
  q?: string;
  category?: PostCategory;
  format?: PostFormat;
  sort?: PostSort;
  authorId?: string;
  page?: number;
  limit?: number;
}

export interface CreatePostPayload {
  title: string;
  description: string;
  category: PostCategory;
  format: PostFormat;
  compensation: string;
  tags: string[];
}

export type UpdatePostPayload = Partial<CreatePostPayload>;

/* ------------------------------------------------------------------ */
/* Applications                                                        */
/* ------------------------------------------------------------------ */

export const APPLICATION_STATUSES = ["pending", "accepted", "declined"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface Application {
  id: string;
  post: PostSummary;
  applicant: UserSummary;
  pitch: string;
  portfolioUrl: string;
  telegram: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface CreateApplicationPayload {
  pitch: string;
  portfolioUrl?: string;
  telegram?: string;
}

/* ------------------------------------------------------------------ */
/* Moderation                                                          */
/* ------------------------------------------------------------------ */

export const REPORT_REASONS = ["spam", "inappropriate", "fraud", "harassment", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export type ReportTargetType = "post" | "user";

export const REPORT_STATUSES = ["pending", "resolved"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Action an admin takes on a report. */
export const REPORT_ACTIONS = ["dismiss", "remove_post", "suspend_user"] as const;
export type ReportAction = (typeof REPORT_ACTIONS)[number];

export interface Report {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  /** Post title or user name, captured when the report was filed. */
  targetLabel: string;
  /** Author of the reported post, or the reported user. */
  targetUserId: string;
  reason: ReportReason;
  details: string;
  reporter: UserSummary;
  status: ReportStatus;
  resolution: ReportAction | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CreateReportPayload {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string;
}

export interface BlockRecord {
  user: UserSummary;
  blockedAt: string;
}

/* ------------------------------------------------------------------ */
/* Chat                                                                */
/* ------------------------------------------------------------------ */

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  /** The other participant, from the signed-in user's point of view. */
  recipient: UserSummary;
  post: PostSummary | null;
  lastMessage: ChatMessage | null;
  unreadCount: number;
  updatedAt: string;
}

export interface OpenThreadPayload {
  recipientId: string;
  postId?: string;
}

export interface SendMessagePayload {
  body: string;
}

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

export interface AdminStats {
  totalUsers: number;
  suspendedUsers: number;
  totalPosts: number;
  hiddenPosts: number;
  pendingReports: number;
  totalApplications: number;
}

export interface AdminListParams {
  q?: string;
  page?: number;
  limit?: number;
}

export interface AdminReportParams {
  status?: ReportStatus;
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface UpdateProfilePayload {
  fullName?: string;
  username?: string;
  headline?: string;
  bio?: string;
  skills?: string[];
  location?: string;
  telegram?: string;
  avatarUrl?: string;
}

/* ------------------------------------------------------------------ */
/* Generic API shapes                                                  */
/* ------------------------------------------------------------------ */

/** Envelope every successful backend response uses. */
export interface ApiResponse<T> {
  success: true;
  data: T;
  message?: string;
}

/** Body of every non-2xx backend response. */
export interface ApiErrorResponse {
  success: false;
  message: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

/* ------------------------------------------------------------------ */
/* UI labels                                                           */
/* ------------------------------------------------------------------ */

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  collaboration: "Collaboration",
  project: "Project",
  mentorship: "Mentorship",
  event: "Event",
  task: "Task",
};

export const FORMAT_LABELS: Record<PostFormat, string> = {
  remote: "Remote",
  tashkent: "Tashkent",
  hybrid: "Hybrid",
};

export const SORT_LABELS: Record<PostSort, string> = {
  newest: "Newest",
  most_applied: "Most Applied",
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: "Spam",
  inappropriate: "Inappropriate Content",
  fraud: "Fraud / Scam",
  harassment: "Harassment",
  other: "Other",
};

export const REPORT_ACTION_LABELS: Record<ReportAction, string> = {
  dismiss: "Dismissed",
  remove_post: "Post removed",
  suspend_user: "User suspended",
};
