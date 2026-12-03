"use client";

import { Check, ExternalLink, Inbox, Send, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/context/ToastContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api, getErrorMessage } from "@/lib/api";
import { formatRelativeTime, telegramUrl } from "@/lib/utils";
import type { Application, ApplicationStatus } from "@/types";

const STATUS: Record<ApplicationStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Pending", tone: "amber" },
  accepted: { label: "Accepted", tone: "emerald" },
  declined: { label: "Declined", tone: "rose" },
};

/** Shown to the author on their own post: who applied, with Accept / Decline. */
export function ApplicantsPanel({ postId }: { postId: string }) {
  const toast = useToast();
  const { data, error, isLoading, reload, setData } = useApiQuery(`applicants:${postId}`, (signal) =>
    api.applications.listForPost(postId, signal),
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  async function updateStatus(application: Application, status: ApplicationStatus) {
    if (busyId) return;
    setBusyId(application.id);
    try {
      const updated = await api.applications.updateStatus(application.id, status);
      setData((current) => current?.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(status === "accepted" ? "Applicant accepted" : "Applicant declined");
    } catch (caught) {
      toast.error("Could not update the application", getErrorMessage(caught));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">Applicants{data ? ` (${data.length})` : ""}</h2>
      <div className="mt-4">
        {isLoading && !data ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : error && !data ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : !data || data.length === 0 ? (
          <EmptyState
            icon={<Inbox className="size-6" aria-hidden />}
            title="No applicants yet"
            description="When someone applies, their pitch shows up here."
          />
        ) : (
          <ul className="space-y-3">
            {data.map((application) => (
              <li key={application.id} className="rounded-xl border border-slate-200 p-3 sm:p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={application.applicant.fullName} src={application.applicant.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/users/${application.applicant.id}`}
                        className="truncate font-medium text-slate-900 hover:text-indigo-700"
                      >
                        {application.applicant.fullName}
                      </Link>
                      <Badge tone={STATUS[application.status].tone}>{STATUS[application.status].label}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {application.applicant.headline || `@${application.applicant.username}`} ·{" "}
                      {formatRelativeTime(application.createdAt)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm break-words whitespace-pre-line text-slate-700">{application.pitch}</p>
                {application.portfolioUrl || application.telegram ? (
                  <div className="mt-2 flex flex-wrap gap-x-4 text-sm">
                    {application.portfolioUrl ? (
                      <a
                        href={application.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1 text-indigo-600 hover:text-indigo-700"
                      >
                        <ExternalLink className="size-3.5" aria-hidden /> Portfolio
                      </a>
                    ) : null}
                    {application.telegram ? (
                      <a
                        href={telegramUrl(application.telegram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1 text-indigo-600 hover:text-indigo-700"
                      >
                        <Send className="size-3.5" aria-hidden /> {application.telegram}
                      </a>
                    ) : null}
                  </div>
                ) : null}
                {application.status === "pending" ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
                    <Button
                      size="sm"
                      onClick={() => void updateStatus(application, "accepted")}
                      disabled={busyId !== null}
                      isLoading={busyId === application.id}
                      leftIcon={<Check className="size-4" aria-hidden />}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void updateStatus(application, "declined")}
                      disabled={busyId !== null}
                      leftIcon={<X className="size-4" aria-hidden />}
                    >
                      Decline
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
