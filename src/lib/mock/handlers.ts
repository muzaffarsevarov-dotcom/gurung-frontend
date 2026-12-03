/**
 * Mock implementations of every endpoint in the agreed REST contract.
 * Paths, status codes, validation and response shapes match the real backend.
 */

import type { HttpMethod } from "@/lib/api/client";
import {
  APPLICATION_STATUSES,
  POST_CATEGORIES,
  POST_FORMATS,
  POST_SORTS,
  POST_VISIBILITIES,
  REPORT_ACTIONS,
  REPORT_REASONS,
  REPORT_STATUSES,
  type AdminStats,
  type AuthResponse,
  type UserRole,
  type UserStatus,
} from "@/types";
import {
  createId,
  nowIso,
  type ApplicationRecord,
  type MockDatabase,
  type PostRecord,
  type ReportRecord,
  type ThreadRecord,
  type UserRecord,
} from "./db";
import {
  applicantsCount,
  paginate,
  toApplication,
  toBlockRecord,
  toChatMessage,
  toChatThread,
  toPost,
  toPublicUser,
  toReport,
  toUser,
  visibleMessages,
} from "./serializers";
import {
  EMAIL_PATTERN,
  USERNAME_PATTERN,
  assertValid,
  badRequest,
  conflict,
  forbidden,
  isOneOf,
  notFound,
  readEnum,
  readPositiveInt,
  readString,
  readStringArray,
  readTrimmed,
  unauthorized,
  type Body,
} from "./validation";

export interface MockContext {
  db: MockDatabase;
  params: Record<string, string>;
  query: Record<string, string>;
  body: Body;
  token: string | null;
}

export interface MockRoute {
  method: HttpMethod;
  pattern: string;
  handler: (context: MockContext) => unknown;
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function viewer(context: MockContext): UserRecord | null {
  if (!context.token) return null;
  const session = context.db.sessions.find((candidate) => candidate.token === context.token);
  if (!session) return null;
  const user = context.db.users.find((candidate) => candidate.id === session.userId);
  if (!user || user.status !== "active") return null;
  return user;
}

function requireUser(context: MockContext): UserRecord {
  const user = viewer(context);
  if (!user) throw unauthorized();
  return user;
}

function requireAdmin(context: MockContext): UserRecord {
  const user = requireUser(context);
  if (user.role !== "admin") throw forbidden("Admin access only.");
  return user;
}

function param(context: MockContext, key: string): string {
  return context.params[key] ?? "";
}

function createSession(db: MockDatabase, userId: string): string {
  const token = `mock.${userId}.${createId("jwt")}`;
  db.sessions.push({ token, userId, createdAt: nowIso() });
  return token;
}

function endSessionsFor(db: MockDatabase, userId: string): void {
  db.sessions = db.sessions.filter((session) => session.userId !== userId);
}

function findUser(db: MockDatabase, id: string): UserRecord {
  const user = db.users.find((candidate) => candidate.id === id);
  if (!user) throw notFound("User");
  return user;
}

function findPost(db: MockDatabase, id: string): PostRecord {
  const post = db.posts.find((candidate) => candidate.id === id);
  if (!post) throw notFound("Post");
  return post;
}

function blockedIdsFor(db: MockDatabase, userId: string | null): Set<string> {
  if (!userId) return new Set();
  return new Set(db.blocks.filter((block) => block.blockerId === userId).map((block) => block.blockedId));
}

function suspendedIds(db: MockDatabase): Set<string> {
  return new Set(db.users.filter((user) => user.status === "suspended").map((user) => user.id));
}

/** A post is publicly visible when it is active and its author is not suspended. */
function isPubliclyVisible(db: MockDatabase, post: PostRecord): boolean {
  return post.visibility === "active" && !suspendedIds(db).has(post.authorId);
}

function canSeePost(db: MockDatabase, post: PostRecord, user: UserRecord | null): boolean {
  return isPubliclyVisible(db, post) || user?.role === "admin" || user?.id === post.authorId;
}

function deletePostCascade(db: MockDatabase, postId: string): void {
  db.posts = db.posts.filter((post) => post.id !== postId);
  db.applications = db.applications.filter((application) => application.postId !== postId);
}

/** Keyword search over title, description and tags. Every word must match. */
function matchesKeywords(post: PostRecord, q: string): boolean {
  const words = q.toLowerCase().split(/\s+/).filter((word) => word !== "");
  if (words.length === 0) return true;
  const haystack = [post.title, post.description, ...post.tags].join(" ").toLowerCase();
  return words.every((word) => haystack.includes(word));
}

function byNewest(a: { createdAt: string }, b: { createdAt: string }): number {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

function resolvePendingReports(
  db: MockDatabase,
  predicate: (report: ReportRecord) => boolean,
  action: ReportRecord["resolution"],
): void {
  const timestamp = nowIso();
  for (const report of db.reports) {
    if (report.status === "pending" && predicate(report)) {
      report.status = "resolved";
      report.resolution = action;
      report.resolvedAt = timestamp;
    }
  }
}

function suspendUser(db: MockDatabase, admin: UserRecord, userId: string): void {
  const target = findUser(db, userId);
  if (target.id === admin.id) throw badRequest("You cannot suspend yourself.");
  target.status = "suspended";
  endSessionsFor(db, target.id);
  resolvePendingReports(db, (report) => report.targetUserId === target.id, "suspend_user");
}

function normaliseTags(values: string[], max: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const tag = value.replace(/^#/, "").trim().slice(0, 30);
    const key = tag.toLowerCase();
    if (tag === "" || seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result.slice(0, max);
}

/* ------------------------------------------------------------------ */
/* Post validation (create + update)                                   */
/* ------------------------------------------------------------------ */

type PostFields = Partial<Pick<PostRecord, "title" | "description" | "category" | "format" | "compensation" | "tags">>;

function readPostFields(body: Body, partial: boolean): PostFields {
  const errors: Record<string, string> = {};
  const fields: PostFields = {};

  const title = readString(body, "title");
  if (title !== undefined || !partial) {
    const value = (title ?? "").trim();
    if (value.length < 5) errors.title = "Title must be at least 5 characters.";
    else if (value.length > 120) errors.title = "Title must be at most 120 characters.";
    else fields.title = value;
  }

  const description = readString(body, "description");
  if (description !== undefined || !partial) {
    const value = (description ?? "").trim();
    if (value.length < 20) errors.description = "Description must be at least 20 characters.";
    else if (value.length > 5000) errors.description = "Description must be at most 5000 characters.";
    else fields.description = value;
  }

  if ("category" in body || !partial) {
    const value = readEnum(body, "category", POST_CATEGORIES);
    if (!value) errors.category = "Choose a category.";
    else fields.category = value;
  }

  if ("format" in body || !partial) {
    const value = readEnum(body, "format", POST_FORMATS);
    if (!value) errors.format = "Choose a format.";
    else fields.format = value;
  }

  const compensation = readString(body, "compensation");
  if (compensation !== undefined || !partial) {
    const value = (compensation ?? "").trim();
    if (value.length < 2) errors.compensation = "Describe the compensation or details (e.g. “Free”, “Equity”).";
    else if (value.length > 120) errors.compensation = "Keep this under 120 characters.";
    else fields.compensation = value;
  }

  if ("tags" in body || !partial) {
    const raw = readStringArray(body, "tags") ?? [];
    if (raw.length > 8) errors.tags = "Use at most 8 tags.";
    else fields.tags = normaliseTags(raw, 8);
  }

  assertValid(errors);
  return fields;
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

const authRoutes: MockRoute[] = [
  {
    method: "POST",
    pattern: "/auth/login",
    handler: ({ db, body }): AuthResponse => {
      const email = readTrimmed(body, "email").toLowerCase();
      const password = readString(body, "password") ?? "";
      const errors: Record<string, string> = {};
      if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";
      if (password === "") errors.password = "Enter your password.";
      assertValid(errors);

      const user = db.users.find((candidate) => candidate.email.toLowerCase() === email);
      if (!user || user.password !== password) throw unauthorized("Email or password is incorrect.");
      if (user.status === "suspended") throw forbidden("This account is suspended. Contact support.");
      return { token: createSession(db, user.id), user: toUser(db, user) };
    },
  },
  {
    method: "POST",
    pattern: "/auth/signup",
    handler: ({ db, body }): AuthResponse => {
      const fullName = readTrimmed(body, "fullName");
      const username = readTrimmed(body, "username").toLowerCase();
      const email = readTrimmed(body, "email").toLowerCase();
      const password = readString(body, "password") ?? "";
      const errors: Record<string, string> = {};
      if (fullName.length < 2) errors.fullName = "Enter your full name.";
      else if (fullName.length > 80) errors.fullName = "Name must be at most 80 characters.";
      if (!USERNAME_PATTERN.test(username)) {
        errors.username = "3–24 characters: letters, numbers, dots or underscores.";
      } else if (db.users.some((candidate) => candidate.username.toLowerCase() === username)) {
        errors.username = "This username is taken.";
      }
      if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address.";
      else if (db.users.some((candidate) => candidate.email.toLowerCase() === email)) {
        errors.email = "An account with this email already exists.";
      }
      if (password.length < 8) errors.password = "Password must be at least 8 characters.";
      else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        errors.password = "Use at least one letter and one number.";
      }
      assertValid(errors);

      const user: UserRecord = {
        id: createId("u"),
        email,
        password,
        username,
        fullName,
        headline: "",
        bio: "",
        skills: [],
        location: "",
        telegram: "",
        avatarUrl: "",
        role: "user",
        status: "active",
        createdAt: nowIso(),
      };
      db.users.push(user);
      return { token: createSession(db, user.id), user: toUser(db, user) };
    },
  },
  {
    method: "GET",
    pattern: "/auth/me",
    handler: (context) => toUser(context.db, requireUser(context)),
  },
  {
    method: "POST",
    pattern: "/auth/logout",
    handler: ({ db, token }) => {
      db.sessions = db.sessions.filter((session) => session.token !== token);
      return null;
    },
  },
];

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

const userRoutes: MockRoute[] = [
  {
    method: "PATCH",
    pattern: "/users/me",
    handler: (context) => {
      const user = requireUser(context);
      const { db, body } = context;
      const errors: Record<string, string> = {};

      const fullName = readString(body, "fullName")?.trim();
      if (fullName !== undefined && (fullName.length < 2 || fullName.length > 80)) {
        errors.fullName = "Name must be 2–80 characters.";
      }
      const username = readString(body, "username")?.trim().toLowerCase();
      if (username !== undefined) {
        if (!USERNAME_PATTERN.test(username)) errors.username = "3–24 characters: letters, numbers, dots or underscores.";
        else if (db.users.some((candidate) => candidate.id !== user.id && candidate.username.toLowerCase() === username)) {
          errors.username = "This username is taken.";
        }
      }
      const headline = readString(body, "headline")?.trim();
      if (headline !== undefined && headline.length > 80) errors.headline = "Headline must be at most 80 characters.";
      const bio = readString(body, "bio")?.trim();
      if (bio !== undefined && bio.length > 500) errors.bio = "Bio must be at most 500 characters.";
      const location = readString(body, "location")?.trim();
      if (location !== undefined && location.length > 80) errors.location = "Location must be at most 80 characters.";
      const telegram = readString(body, "telegram")?.trim();
      if (telegram !== undefined && telegram !== "" && !/^@?[A-Za-z0-9_]{5,32}$/.test(telegram)) {
        errors.telegram = "Enter a valid Telegram handle, e.g. @username.";
      }
      const avatarUrl = readString(body, "avatarUrl")?.trim();
      if (avatarUrl !== undefined && avatarUrl !== "" && !/^https?:\/\//i.test(avatarUrl)) {
        errors.avatarUrl = "Avatar must be an http(s) link.";
      }
      const skills = readStringArray(body, "skills");
      if (skills !== undefined && skills.length > 15) errors.skills = "Add at most 15 skills.";
      assertValid(errors);

      if (fullName !== undefined) user.fullName = fullName;
      if (username !== undefined) user.username = username;
      if (headline !== undefined) user.headline = headline;
      if (bio !== undefined) user.bio = bio;
      if (location !== undefined) user.location = location;
      if (telegram !== undefined) user.telegram = telegram === "" || telegram.startsWith("@") ? telegram : `@${telegram}`;
      if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
      if (skills !== undefined) user.skills = normaliseTags(skills, 15);
      return toUser(db, user);
    },
  },
  {
    method: "GET",
    pattern: "/users/me/applications",
    handler: (context) => {
      const user = requireUser(context);
      return context.db.applications
        .filter((application) => application.applicantId === user.id)
        .sort(byNewest)
        .map((application) => toApplication(context.db, application));
    },
  },
  {
    method: "GET",
    pattern: "/users/:id",
    handler: (context) => {
      const user = findUser(context.db, param(context, "id"));
      const current = viewer(context);
      if (user.status === "suspended" && current?.role !== "admin" && current?.id !== user.id) {
        throw notFound("User");
      }
      return toPublicUser(context.db, user);
    },
  },
  {
    method: "GET",
    pattern: "/users/:id/posts",
    handler: (context) => {
      const { db, query } = context;
      const author = findUser(db, param(context, "id"));
      const current = viewer(context);
      const page = readPositiveInt(query.page, 1);
      const limit = readPositiveInt(query.limit, 12, 50);
      const posts = db.posts
        .filter((post) => post.authorId === author.id && canSeePost(db, post, current))
        .sort(byNewest)
        .map((post) => toPost(db, post, current?.id ?? null));
      return paginate(posts, page, limit);
    },
  },
];

/* ------------------------------------------------------------------ */
/* Posts & applications                                                */
/* ------------------------------------------------------------------ */

const postRoutes: MockRoute[] = [
  {
    method: "GET",
    pattern: "/posts",
    handler: (context) => {
      const { db, query } = context;
      const current = viewer(context);
      const blocked = blockedIdsFor(db, current?.id ?? null);
      const q = (query.q ?? "").trim();
      const category = isOneOf(query.category, POST_CATEGORIES) ? query.category : undefined;
      const format = isOneOf(query.format, POST_FORMATS) ? query.format : undefined;
      const sort = isOneOf(query.sort, POST_SORTS) ? query.sort : "newest";
      const page = readPositiveInt(query.page, 1);
      const limit = readPositiveInt(query.limit, 12, 50);

      const filtered = db.posts.filter(
        (post) =>
          isPubliclyVisible(db, post) &&
          !blocked.has(post.authorId) &&
          (query.authorId === undefined || post.authorId === query.authorId) &&
          (category === undefined || post.category === category) &&
          (format === undefined || post.format === format) &&
          matchesKeywords(post, q),
      );

      filtered.sort((a, b) =>
        sort === "most_applied"
          ? applicantsCount(db, b.id) - applicantsCount(db, a.id) || byNewest(a, b)
          : byNewest(a, b),
      );

      return paginate(
        filtered.map((post) => toPost(db, post, current?.id ?? null)),
        page,
        limit,
      );
    },
  },
  {
    method: "POST",
    pattern: "/posts",
    handler: (context) => {
      const user = requireUser(context);
      const fields = readPostFields(context.body, false);
      const timestamp = nowIso();
      const post: PostRecord = {
        id: createId("p"),
        authorId: user.id,
        title: fields.title ?? "",
        description: fields.description ?? "",
        category: fields.category ?? "project",
        format: fields.format ?? "remote",
        compensation: fields.compensation ?? "",
        tags: fields.tags ?? [],
        visibility: "active",
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      context.db.posts.unshift(post);
      return toPost(context.db, post, user.id);
    },
  },
  {
    method: "GET",
    pattern: "/posts/:id",
    handler: (context) => {
      const post = findPost(context.db, param(context, "id"));
      const current = viewer(context);
      if (!canSeePost(context.db, post, current)) throw notFound("Post");
      return toPost(context.db, post, current?.id ?? null);
    },
  },
  {
    method: "PATCH",
    pattern: "/posts/:id",
    handler: (context) => {
      const user = requireUser(context);
      const post = findPost(context.db, param(context, "id"));
      if (post.authorId !== user.id) throw forbidden("Only the author can edit this post.");
      Object.assign(post, readPostFields(context.body, true), { updatedAt: nowIso() });
      return toPost(context.db, post, user.id);
    },
  },
  {
    method: "DELETE",
    pattern: "/posts/:id",
    handler: (context) => {
      const user = requireUser(context);
      const post = findPost(context.db, param(context, "id"));
      if (post.authorId !== user.id) throw forbidden("Only the author can delete this post.");
      deletePostCascade(context.db, post.id);
      return null;
    },
  },
  {
    method: "POST",
    pattern: "/posts/:id/applications",
    handler: (context) => {
      const user = requireUser(context);
      const { db, body } = context;
      const post = findPost(db, param(context, "id"));
      if (!canSeePost(db, post, user)) throw notFound("Post");
      if (post.authorId === user.id) throw badRequest("You cannot apply to your own post.", "own_post");
      if (blockedIdsFor(db, post.authorId).has(user.id)) throw forbidden("You cannot apply to this post.");
      if (db.applications.some((application) => application.postId === post.id && application.applicantId === user.id)) {
        throw conflict("You have already applied to this post.", "already_applied");
      }

      const pitch = readTrimmed(body, "pitch");
      const portfolioUrl = readTrimmed(body, "portfolioUrl");
      const telegram = readTrimmed(body, "telegram");
      const errors: Record<string, string> = {};
      if (pitch.length < 20) errors.pitch = "Tell the author a bit more (at least 20 characters).";
      else if (pitch.length > 2000) errors.pitch = "Keep your pitch under 2000 characters.";
      if (portfolioUrl !== "" && !/^https?:\/\/\S+\.\S+/i.test(portfolioUrl)) {
        errors.portfolioUrl = "Enter a full link starting with https://";
      }
      if (telegram !== "" && !/^@?[A-Za-z0-9_]{5,32}$/.test(telegram)) {
        errors.telegram = "Enter a valid Telegram handle, e.g. @username.";
      }
      assertValid(errors);

      const application: ApplicationRecord = {
        id: createId("a"),
        postId: post.id,
        applicantId: user.id,
        pitch,
        portfolioUrl,
        telegram: telegram === "" || telegram.startsWith("@") ? telegram : `@${telegram}`,
        status: "pending",
        createdAt: nowIso(),
      };
      db.applications.push(application);
      return toApplication(db, application);
    },
  },
  {
    method: "GET",
    pattern: "/posts/:id/applications",
    handler: (context) => {
      const user = requireUser(context);
      const post = findPost(context.db, param(context, "id"));
      if (post.authorId !== user.id && user.role !== "admin") {
        throw forbidden("Only the author can see applications.");
      }
      return context.db.applications
        .filter((application) => application.postId === post.id)
        .sort(byNewest)
        .map((application) => toApplication(context.db, application));
    },
  },
  {
    method: "PATCH",
    pattern: "/applications/:id",
    handler: (context) => {
      const user = requireUser(context);
      const application = context.db.applications.find((candidate) => candidate.id === param(context, "id"));
      if (!application) throw notFound("Application");
      const post = findPost(context.db, application.postId);
      if (post.authorId !== user.id) throw forbidden("Only the post author can update applications.");
      const status = readEnum(context.body, "status", APPLICATION_STATUSES);
      if (!status) throw badRequest("Status must be pending, accepted or declined.");
      application.status = status;
      return toApplication(context.db, application);
    },
  },
  {
    method: "DELETE",
    pattern: "/applications/:id",
    handler: (context) => {
      const user = requireUser(context);
      const application = context.db.applications.find((candidate) => candidate.id === param(context, "id"));
      if (!application) throw notFound("Application");
      if (application.applicantId !== user.id) throw forbidden("You can only withdraw your own application.");
      context.db.applications = context.db.applications.filter((candidate) => candidate.id !== application.id);
      return null;
    },
  },
];

/* ------------------------------------------------------------------ */
/* Moderation: reports & blocks                                        */
/* ------------------------------------------------------------------ */

const moderationRoutes: MockRoute[] = [
  {
    method: "POST",
    pattern: "/reports",
    handler: (context) => {
      const user = requireUser(context);
      const { db, body } = context;
      const targetType = readEnum(body, "targetType", ["post", "user"] as const);
      const targetId = readTrimmed(body, "targetId");
      const reason = readEnum(body, "reason", REPORT_REASONS);
      const details = readTrimmed(body, "details");
      const errors: Record<string, string> = {};
      if (!targetType) errors.targetType = "Invalid report target.";
      if (!reason) errors.reason = "Choose a reason.";
      if (reason === "other" && details.length < 10) errors.details = "Please describe the problem (at least 10 characters).";
      if (details.length > 1000) errors.details = "Details must be at most 1000 characters.";
      assertValid(errors);

      let targetLabel: string;
      let targetUserId: string;
      if (targetType === "post") {
        const post = findPost(db, targetId);
        if (post.authorId === user.id) throw badRequest("You cannot report your own post.", "self_action");
        targetLabel = post.title;
        targetUserId = post.authorId;
      } else {
        const target = findUser(db, targetId);
        if (target.id === user.id) throw badRequest("You cannot report yourself.", "self_action");
        targetLabel = target.fullName;
        targetUserId = target.id;
      }

      const duplicate = db.reports.some(
        (report) =>
          report.reporterId === user.id &&
          report.targetId === targetId &&
          report.targetType === targetType &&
          report.status === "pending",
      );
      if (duplicate) throw conflict("You have already reported this. Our team is reviewing it.", "already_reported");

      const report: ReportRecord = {
        id: createId("r"),
        targetType: targetType ?? "post",
        targetId,
        targetLabel,
        targetUserId,
        reason: reason ?? "other",
        details,
        reporterId: user.id,
        status: "pending",
        resolution: null,
        createdAt: nowIso(),
        resolvedAt: null,
      };
      db.reports.unshift(report);
      return toReport(db, report);
    },
  },
  {
    method: "GET",
    pattern: "/blocks",
    handler: (context) => {
      const user = requireUser(context);
      return context.db.blocks
        .filter((block) => block.blockerId === user.id)
        .sort(byNewest)
        .map((block) => toBlockRecord(context.db, block));
    },
  },
  {
    method: "POST",
    pattern: "/blocks",
    handler: (context) => {
      const user = requireUser(context);
      const target = findUser(context.db, readTrimmed(context.body, "userId"));
      if (target.id === user.id) throw badRequest("You cannot block yourself.", "self_action");
      const existing = context.db.blocks.find((block) => block.blockerId === user.id && block.blockedId === target.id);
      if (existing) return toBlockRecord(context.db, existing);
      const block = { blockerId: user.id, blockedId: target.id, createdAt: nowIso() };
      context.db.blocks.push(block);
      return toBlockRecord(context.db, block);
    },
  },
  {
    method: "DELETE",
    pattern: "/blocks/:userId",
    handler: (context) => {
      const user = requireUser(context);
      const blockedId = param(context, "userId");
      context.db.blocks = context.db.blocks.filter(
        (block) => !(block.blockerId === user.id && block.blockedId === blockedId),
      );
      return null;
    },
  },
];

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */

const adminRoutes: MockRoute[] = [
  {
    method: "GET",
    pattern: "/admin/stats",
    handler: (context): AdminStats => {
      requireAdmin(context);
      const { db } = context;
      return {
        totalUsers: db.users.length,
        suspendedUsers: db.users.filter((user) => user.status === "suspended").length,
        totalPosts: db.posts.length,
        hiddenPosts: db.posts.filter((post) => post.visibility === "hidden").length,
        pendingReports: db.reports.filter((report) => report.status === "pending").length,
        totalApplications: db.applications.length,
      };
    },
  },
  {
    method: "GET",
    pattern: "/admin/reports",
    handler: (context) => {
      requireAdmin(context);
      const status = isOneOf(context.query.status, REPORT_STATUSES) ? context.query.status : undefined;
      return context.db.reports
        .filter((report) => status === undefined || report.status === status)
        .sort(byNewest)
        .map((report) => toReport(context.db, report));
    },
  },
  {
    method: "POST",
    pattern: "/admin/reports/:id/resolve",
    handler: (context) => {
      const admin = requireAdmin(context);
      const { db } = context;
      const report = db.reports.find((candidate) => candidate.id === param(context, "id"));
      if (!report) throw notFound("Report");
      if (report.status !== "pending") throw conflict("This report has already been handled.");
      const action = readEnum(context.body, "action", REPORT_ACTIONS);
      if (!action) throw badRequest("Action must be dismiss, remove_post or suspend_user.");

      if (action === "remove_post") {
        if (report.targetType !== "post") throw badRequest("Only post reports can remove a post.");
        deletePostCascade(db, report.targetId);
        resolvePendingReports(
          db,
          (candidate) => candidate.targetType === "post" && candidate.targetId === report.targetId,
          "remove_post",
        );
      } else if (action === "suspend_user") {
        suspendUser(db, admin, report.targetUserId);
      }

      report.status = "resolved";
      report.resolution = action;
      report.resolvedAt = report.resolvedAt ?? nowIso();
      return toReport(db, report);
    },
  },
  {
    method: "GET",
    pattern: "/admin/posts",
    handler: (context) => {
      const admin = requireAdmin(context);
      const { db, query } = context;
      const q = (query.q ?? "").trim();
      const page = readPositiveInt(query.page, 1);
      const limit = readPositiveInt(query.limit, 20, 100);
      const posts = db.posts
        .filter((post) => {
          if (matchesKeywords(post, q)) return true;
          const author = db.users.find((user) => user.id === post.authorId);
          return q !== "" && (author?.fullName.toLowerCase().includes(q.toLowerCase()) ?? false);
        })
        .sort(byNewest)
        .map((post) => toPost(db, post, admin.id));
      return paginate(posts, page, limit);
    },
  },
  {
    method: "PATCH",
    pattern: "/admin/posts/:id",
    handler: (context) => {
      const admin = requireAdmin(context);
      const post = findPost(context.db, param(context, "id"));
      const visibility = readEnum(context.body, "visibility", POST_VISIBILITIES);
      if (!visibility) throw badRequest("Visibility must be active or hidden.");
      post.visibility = visibility;
      post.updatedAt = nowIso();
      return toPost(context.db, post, admin.id);
    },
  },
  {
    method: "DELETE",
    pattern: "/admin/posts/:id",
    handler: (context) => {
      requireAdmin(context);
      const post = findPost(context.db, param(context, "id"));
      deletePostCascade(context.db, post.id);
      resolvePendingReports(
        context.db,
        (report) => report.targetType === "post" && report.targetId === post.id,
        "remove_post",
      );
      return null;
    },
  },
  {
    method: "GET",
    pattern: "/admin/users",
    handler: (context) => {
      requireAdmin(context);
      const { db, query } = context;
      const q = (query.q ?? "").trim().toLowerCase();
      const page = readPositiveInt(query.page, 1);
      const limit = readPositiveInt(query.limit, 20, 100);
      const users = db.users
        .filter((user) => q === "" || `${user.fullName} ${user.username} ${user.email}`.toLowerCase().includes(q))
        .sort(byNewest)
        .map((user) => toUser(db, user));
      return paginate(users, page, limit);
    },
  },
  {
    method: "PATCH",
    pattern: "/admin/users/:id/role",
    handler: (context) => {
      const admin = requireAdmin(context);
      const target = findUser(context.db, param(context, "id"));
      const role = readEnum<UserRole>(context.body, "role", ["user", "admin"]);
      if (!role) throw badRequest("Role must be user or admin.");
      if (target.id === admin.id) throw badRequest("You cannot change your own role.", "self_action");
      target.role = role;
      return toUser(context.db, target);
    },
  },
  {
    method: "PATCH",
    pattern: "/admin/users/:id/status",
    handler: (context) => {
      const admin = requireAdmin(context);
      const target = findUser(context.db, param(context, "id"));
      const status = readEnum<UserStatus>(context.body, "status", ["active", "suspended"]);
      if (!status) throw badRequest("Status must be active or suspended.");
      if (target.id === admin.id) throw badRequest("You cannot change your own status.", "self_action");
      if (status === "suspended") suspendUser(context.db, admin, target.id);
      else target.status = "active";
      return toUser(context.db, target);
    },
  },
];

/* ------------------------------------------------------------------ */
/* Chat                                                                */
/* ------------------------------------------------------------------ */

const AUTO_REPLIES = [
  "Thanks for your message! I will get back to you shortly.",
  "Hi! Got it, let me check and reply soon.",
  "Thank you for reaching out. Could you share a bit more detail?",
];

function findThreadFor(context: MockContext, user: UserRecord): ThreadRecord {
  const thread = context.db.threads.find((candidate) => candidate.id === param(context, "id"));
  if (!thread || !thread.participantIds.includes(user.id)) throw notFound("Chat");
  return thread;
}

function isBlockedEitherWay(db: MockDatabase, a: string, b: string): boolean {
  return db.blocks.some(
    (block) => (block.blockerId === a && block.blockedId === b) || (block.blockerId === b && block.blockedId === a),
  );
}

/** Mock only: the other person "replies" a few seconds later so chat can be tested alone. */
function scheduleAutoReply(db: MockDatabase, thread: ThreadRecord, senderId: string): void {
  const otherId = thread.participantIds.find((id) => id !== senderId);
  if (!otherId) return;
  const repliedRecently = db.messages.some(
    (message) =>
      message.threadId === thread.id &&
      message.senderId === otherId &&
      Date.now() - Date.parse(message.createdAt) < 2 * 60 * 1000,
  );
  if (repliedRecently) return;
  db.messages.push({
    id: createId("m"),
    threadId: thread.id,
    senderId: otherId,
    body: AUTO_REPLIES[db.messages.length % AUTO_REPLIES.length] ?? "Thanks!",
    createdAt: new Date(Date.now() + 2500).toISOString(),
  });
}

const chatRoutes: MockRoute[] = [
  {
    method: "GET",
    pattern: "/chat/threads",
    handler: (context) => {
      const user = requireUser(context);
      return context.db.threads
        .filter((thread) => thread.participantIds.includes(user.id))
        .map((thread) => toChatThread(context.db, thread, user.id))
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    },
  },
  {
    method: "POST",
    pattern: "/chat/threads",
    handler: (context) => {
      const user = requireUser(context);
      const { db, body } = context;
      const recipient = findUser(db, readTrimmed(body, "recipientId"));
      const postId = readTrimmed(body, "postId") || null;
      if (recipient.id === user.id) throw badRequest("You cannot chat with yourself.", "self_action");
      if (recipient.status !== "active") throw forbidden("This user is not available for chat.");
      if (isBlockedEitherWay(db, user.id, recipient.id)) throw forbidden("You cannot chat with this user.");
      if (postId) findPost(db, postId);

      let thread = db.threads.find(
        (candidate) =>
          candidate.participantIds.includes(user.id) &&
          candidate.participantIds.includes(recipient.id) &&
          candidate.postId === postId,
      );
      if (!thread) {
        thread = {
          id: createId("t"),
          participantIds: [user.id, recipient.id],
          postId,
          createdAt: nowIso(),
          lastReadAt: { [user.id]: nowIso() },
        };
        db.threads.push(thread);
      }
      return toChatThread(db, thread, user.id);
    },
  },
  {
    method: "GET",
    pattern: "/chat/threads/:id",
    handler: (context) => {
      const user = requireUser(context);
      return toChatThread(context.db, findThreadFor(context, user), user.id);
    },
  },
  {
    method: "GET",
    pattern: "/chat/threads/:id/messages",
    handler: (context) => {
      const user = requireUser(context);
      const thread = findThreadFor(context, user);
      thread.lastReadAt[user.id] = nowIso();
      return visibleMessages(context.db, thread.id).map(toChatMessage);
    },
  },
  {
    method: "POST",
    pattern: "/chat/threads/:id/messages",
    handler: (context) => {
      const user = requireUser(context);
      const { db } = context;
      const thread = findThreadFor(context, user);
      const otherId = thread.participantIds.find((id) => id !== user.id) ?? "";
      if (isBlockedEitherWay(db, user.id, otherId)) throw forbidden("You cannot chat with this user.");
      const text = readTrimmed(context.body, "body");
      if (text === "") assertValid({ body: "Message cannot be empty." });
      if (text.length > 2000) assertValid({ body: "Message must be at most 2000 characters." });
      const message = { id: createId("m"), threadId: thread.id, senderId: user.id, body: text, createdAt: nowIso() };
      db.messages.push(message);
      thread.lastReadAt[user.id] = message.createdAt;
      scheduleAutoReply(db, thread, user.id);
      return toChatMessage(message);
    },
  },
];

export const mockRoutes: MockRoute[] = [
  ...authRoutes,
  ...userRoutes,
  ...postRoutes,
  ...moderationRoutes,
  ...adminRoutes,
  ...chatRoutes,
];
