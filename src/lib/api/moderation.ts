import type { BlockRecord, CreateReportPayload, Report } from "@/types";
import { apiClient } from "./client";

export const moderationApi = {
  /** POST /reports — report a post or a user. 400 on self-report, 409 if already reported. */
  report(payload: CreateReportPayload): Promise<Report> {
    return apiClient.post<Report>("/reports", payload);
  },

  /** GET /blocks — users the signed-in user has blocked. */
  listBlocked(signal?: AbortSignal): Promise<BlockRecord[]> {
    return apiClient.get<BlockRecord[]>("/blocks", { signal });
  },

  /** POST /blocks — idempotent. Blocked users' posts disappear from the Board. */
  block(userId: string): Promise<BlockRecord> {
    return apiClient.post<BlockRecord>("/blocks", { userId });
  },

  /** DELETE /blocks/:userId */
  unblock(userId: string): Promise<null> {
    return apiClient.delete<null>(`/blocks/${encodeURIComponent(userId)}`);
  },
};
