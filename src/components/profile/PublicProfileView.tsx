"use client";

import { ArrowLeft, Ban, UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChatButton } from "@/components/chat/ChatButton";
import { ModerationActions } from "@/components/moderation/ModerationActions";
import { ButtonLink } from "@/components/ui/Button";
import { PageSpinner } from "@/components/ui/Spinner";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useAuth } from "@/context/AuthContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import type { UserSummary } from "@/types";
import { ProfileHeader } from "./ProfileHeader";
import { UserPostsList } from "./UserPostsList";

/** /users/[id] — another member's public profile with Chat, Report and Block. */
export function PublicProfileView({ userId }: { userId: string }) {
  const { user: viewer, status } = useAuth();
  const router = useRouter();
  const isOwnProfile = viewer?.id === userId;

  // Your own public profile is /profile, where you can edit it.
  useEffect(() => {
    if (isOwnProfile) router.replace("/profile");
  }, [isOwnProfile, router]);

  const profile = useApiQuery(isOwnProfile || status === "loading" ? null : `user:${userId}`, (signal) =>
    api.users.getById(userId, signal),
  );
  const blocks = useApiQuery(status === "authenticated" && !isOwnProfile ? `my-blocks:${viewer?.id ?? ""}` : null, (signal) =>
    api.moderation.listBlocked(signal),
  );
  const [blockedOverride, setBlockedOverride] = useState<boolean | null>(null);
  const isBlocked = blockedOverride ?? (blocks.data?.some((record) => record.user.id === userId) ?? false);

  if (isOwnProfile || status === "loading") return <PageSpinner />;

  if (profile.error?.isNotFound) {
    return (
      <EmptyState
        className="mt-6"
        icon={<UserX className="size-6" aria-hidden />}
        title="User not found"
        description="This profile does not exist or is no longer available."
        action={<ButtonLink href="/board">Back to Board</ButtonLink>}
      />
    );
  }
  if (profile.error && !profile.data) return <ErrorState message={profile.error.message} onRetry={profile.reload} />;
  if (!profile.data) {
    return (
      <div className="space-y-4" aria-label="Loading profile">
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-10 w-48" />
      </div>
    );
  }

  const user = profile.data;
  const summary: UserSummary = {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    headline: user.headline,
    avatarUrl: user.avatarUrl,
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? router.back() : router.push("/board"))}
        className="-ml-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" aria-hidden /> Back
      </button>

      {isBlocked ? (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="status">
          <Ban className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>
            You blocked {user.fullName}. Their posts are hidden from your Board and you cannot message each other.
          </p>
        </div>
      ) : null}

      <ProfileHeader
        user={user}
        actions={
          <>
            {!isBlocked && user.status === "active" ? <ChatButton recipient={summary} variant="primary" /> : null}
            <ModerationActions
              user={summary}
              reportTarget={{ type: "user", id: user.id, label: user.fullName }}
              isBlocked={isBlocked}
              onBlockedChange={setBlockedOverride}
            />
          </>
        }
      />

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Posts by {user.fullName.split(" ")[0] ?? user.fullName}</h2>
        <UserPostsList userId={user.id} isOwn={false} />
      </section>
    </div>
  );
}
