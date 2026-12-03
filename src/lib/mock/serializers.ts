/**
 * Turns mock database records into the exact response shapes of the REST contract.
 */

import type {
  Application,
  BlockRecord,
  ChatMessage,
  ChatThread,
  Paginated,
  Post,
  PostSummary,
  PublicUser,
  Report,
  User,
  UserSummary,
} from "@/types";
import type {
  ApplicationRecord,
  BlockRecordRow,
  MessageRecord,
  MockDatabase,
  PostRecord,
  ReportRecord,
  ThreadRecord,
  UserRecord,
} from "./db";

export function toUserSummary(user: UserRecord): UserSummary {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    headline: user.headline,
    avatarUrl: user.avatarUrl,
  };
}

export function userSummaryById(db: MockDatabase, id: string): UserSummary {
  const user = db.users.find((candidate) => candidate.id === id);
  return user ? toUserSummary(user) : { id, username: "deleted", fullName: "Deleted user", headline: "", avatarUrl: "" };
}

export function toUser(db: MockDatabase, user: UserRecord): User {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    fullName: user.fullName,
    headline: user.headline,
    bio: user.bio,
    skills: [...user.skills],
    location: user.location,
    telegram: user.telegram,
    avatarUrl: user.avatarUrl,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    postsCount: db.posts.filter((post) => post.authorId === user.id).length,
    applicationsCount: db.applications.filter((application) => application.applicantId === user.id).length,
  };
}

export function toPublicUser(db: MockDatabase, user: UserRecord): PublicUser {
  const full = toUser(db, user);
  return {
    id: full.id,
    username: full.username,
    fullName: full.fullName,
    headline: full.headline,
    bio: full.bio,
    skills: full.skills,
    location: full.location,
    telegram: full.telegram,
    avatarUrl: full.avatarUrl,
    role: full.role,
    status: full.status,
    createdAt: full.createdAt,
    postsCount: full.postsCount,
    applicationsCount: full.applicationsCount,
  };
}

export function toPostSummary(post: PostRecord): PostSummary {
  return { id: post.id, title: post.title, category: post.category };
}

export function postSummaryById(db: MockDatabase, id: string): PostSummary {
  const post = db.posts.find((candidate) => candidate.id === id);
  return post ? toPostSummary(post) : { id, title: "Deleted post", category: "project" };
}

export function applicantsCount(db: MockDatabase, postId: string): number {
  return db.applications.filter((application) => application.postId === postId).length;
}

export function toPost(db: MockDatabase, post: PostRecord, viewerId: string | null): Post {
  return {
    id: post.id,
    title: post.title,
    description: post.description,
    category: post.category,
    format: post.format,
    compensation: post.compensation,
    tags: [...post.tags],
    author: userSummaryById(db, post.authorId),
    visibility: post.visibility,
    applicantsCount: applicantsCount(db, post.id),
    hasApplied:
      viewerId !== null &&
      db.applications.some((application) => application.postId === post.id && application.applicantId === viewerId),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

export function toApplication(db: MockDatabase, application: ApplicationRecord): Application {
  return {
    id: application.id,
    post: postSummaryById(db, application.postId),
    applicant: userSummaryById(db, application.applicantId),
    pitch: application.pitch,
    portfolioUrl: application.portfolioUrl,
    telegram: application.telegram,
    status: application.status,
    createdAt: application.createdAt,
  };
}

export function toReport(db: MockDatabase, report: ReportRecord): Report {
  return {
    id: report.id,
    targetType: report.targetType,
    targetId: report.targetId,
    targetLabel: report.targetLabel,
    targetUserId: report.targetUserId,
    reason: report.reason,
    details: report.details,
    reporter: userSummaryById(db, report.reporterId),
    status: report.status,
    resolution: report.resolution,
    createdAt: report.createdAt,
    resolvedAt: report.resolvedAt,
  };
}

export function toBlockRecord(db: MockDatabase, block: BlockRecordRow): BlockRecord {
  return { user: userSummaryById(db, block.blockedId), blockedAt: block.createdAt };
}

export function toChatMessage(message: MessageRecord): ChatMessage {
  return {
    id: message.id,
    threadId: message.threadId,
    senderId: message.senderId,
    body: message.body,
    createdAt: message.createdAt,
  };
}

/** Messages scheduled in the future (simulated replies) stay hidden until their time comes. */
export function visibleMessages(db: MockDatabase, threadId: string): MessageRecord[] {
  const now = Date.now();
  return db.messages
    .filter((message) => message.threadId === threadId && Date.parse(message.createdAt) <= now)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

export function toChatThread(db: MockDatabase, thread: ThreadRecord, viewerId: string): ChatThread {
  const messages = visibleMessages(db, thread.id);
  const last = messages[messages.length - 1];
  const recipientId = thread.participantIds.find((id) => id !== viewerId) ?? thread.participantIds[0];
  const lastReadAt = Date.parse(thread.lastReadAt[viewerId] ?? "1970-01-01T00:00:00.000Z");
  return {
    id: thread.id,
    recipient: userSummaryById(db, recipientId),
    post: thread.postId ? postSummaryById(db, thread.postId) : null,
    lastMessage: last ? toChatMessage(last) : null,
    unreadCount: messages.filter(
      (message) => message.senderId !== viewerId && Date.parse(message.createdAt) > lastReadAt,
    ).length,
    updatedAt: last ? last.createdAt : thread.createdAt,
  };
}

export function paginate<T>(items: T[], page: number, limit: number): Paginated<T> {
  const start = (page - 1) * limit;
  const slice = items.slice(start, start + limit);
  return { items: slice, page, limit, total: items.length, hasMore: start + slice.length < items.length };
}
