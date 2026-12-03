"use client";

import { ExternalLink, Inbox, Send } from "lucide-react";
import Link from "next/link";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { CATEGORY_TONES } from "@/components/posts/post-meta";
import type { ApiQueryResult } from "@/hooks/useApiQuery";
import { formatRelativeTime } from "@/lib/utils";
import { CATEGORY_LABELS, type Application, type ApplicationStatus } from "@/types";

const STATUS: Record<ApplicationStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Pending", tone: "amber" },
  accepted: { label: "Accepted", tone: "emerald" },
  declined: { label: "Declined", tone: "rose" },
};

/** "My Applications" tab. */
export function ApplicationsList({ query }: { query: ApiQueryResult<Application[]> }) {
  const { data, error, isLoading, reload } = query;

  if (isLoading && !data) {
    return (
      <div className="space-y-3">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }
  if (error && !data) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="size-6" aria-hidden />}
        title="No applications yet"
        description="When you apply to a post it shows up here with its status."
        action={<ButtonLink href="/board">Browse the Board</ButtonLink>}
      />
    );
  }

  return (
    <ul className="space-y-3">
      {data.map((application) => (
        <li key={application.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={CATEGORY_TONES[application.post.category]}>{CATEGORY_LABELS[application.post.category]}</Badge>
            <Badge tone={STATUS[application.status].tone}>{STATUS[application.status].label}</Badge>
            <span className="ml-auto text-xs text-slate-500">Applied {formatRelativeTime(application.createdAt)}</span>
          </div>
          <Link
            href={`/posts/${application.post.id}`}
            className="mt-1 flex min-h-[44px] items-center font-semibold break-words text-slate-900 hover:text-indigo-700"
          >
            {application.post.title}
          </Link>
          <p className="mt-1 line-clamp-3 text-sm break-words whitespace-pre-line text-slate-600">{application.pitch}</p>
          {application.portfolioUrl || application.telegram ? (
            <div className="mt-2 flex flex-wrap gap-x-4 text-sm">
              {application.portfolioUrl ? (
                <a
                  href={application.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1 text-indigo-600 hover:text-indigo-700 sm:min-h-0"
                >
                  <ExternalLink className="size-3.5" aria-hidden /> Portfolio
                </a>
              ) : null}
              {application.telegram ? (
                <span className="inline-flex min-h-[44px] items-center gap-1 text-slate-500 sm:min-h-0">
                  <Send className="size-3.5" aria-hidden /> {application.telegram}
                </span>
              ) : null}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
