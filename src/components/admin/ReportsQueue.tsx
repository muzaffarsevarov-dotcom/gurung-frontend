"use client";

import { Ban, CheckCircle2, FileText, Inbox, Trash2, UserRound, XCircle } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/context/ToastContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api, getErrorMessage } from "@/lib/api";
import { cn, formatRelativeTime } from "@/lib/utils";
import { REPORT_ACTION_LABELS, REPORT_REASON_LABELS, type Report, type ReportAction, type ReportStatus } from "@/types";
import { useConfirm } from "./useConfirm";

const ACTION_TOASTS: Record<ReportAction, string> = {
  dismiss: "Report dismissed",
  remove_post: "Post removed",
  suspend_user: "User suspended",
};

export function ReportsQueue({ status, onStatusChange, onChanged }: { status: ReportStatus; onStatusChange: (status: ReportStatus) => void; onChanged: () => void }) {
  const toast = useToast();
  const { data, error, isLoading, reload } = useApiQuery(`admin-reports:${status}`, (signal) =>
    api.admin.listReports({ status }, signal),
  );
  const { pending, ask, close, confirm, isRunning } = useConfirm();

  async function resolve(report: Report, action: ReportAction) {
    try {
      await api.admin.resolveReport(report.id, action);
      toast.success(ACTION_TOASTS[action], report.targetLabel);
      reload();
      onChanged();
    } catch (caught) {
      toast.error("Action failed", getErrorMessage(caught));
      reload();
    }
  }

  function askAction(report: Report, action: ReportAction) {
    if (action === "dismiss") {
      void resolve(report, action);
      return;
    }
    ask({
      title: action === "remove_post" ? "Remove this post?" : "Suspend this user?",
      description:
        action === "remove_post"
          ? `“${report.targetLabel}” and its applications will be deleted. Other pending reports about it are resolved too.`
          : "They are signed out right away, cannot log in, and their posts disappear from the Board. You can reactivate them in Users.",
      confirmLabel: action === "remove_post" ? "Remove post" : "Suspend user",
      run: () => resolve(report, action),
    });
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1" role="group" aria-label="Report status">
        {(["pending", "resolved"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={status === option}
            onClick={() => onStatusChange(option)}
            className={cn(
              "min-h-[44px] rounded-md px-4 text-sm font-medium capitalize transition-colors",
              status === option ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100",
            )}
          >
            {option}
          </button>
        ))}
      </div>

      {isLoading && !data ? (
        <div className="space-y-3">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : error && !data ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={status === "pending" ? <CheckCircle2 className="size-6" aria-hidden /> : <Inbox className="size-6" aria-hidden />}
          title={status === "pending" ? "No pending reports" : "No resolved reports yet"}
          description={status === "pending" ? "The queue is clear. Nice work." : undefined}
        />
      ) : (
        <ul className="space-y-3">
          {data.map((report) => (
            <li key={report.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  tone="slate"
                  icon={report.targetType === "post" ? <FileText className="size-3" aria-hidden /> : <UserRound className="size-3" aria-hidden />}
                >
                  {report.targetType === "post" ? "Post" : "User"}
                </Badge>
                <Badge tone="rose">{REPORT_REASON_LABELS[report.reason]}</Badge>
                {report.status === "pending" ? (
                  <Badge tone="amber">Pending</Badge>
                ) : (
                  <Badge tone={report.resolution === "dismiss" ? "slate" : "emerald"}>
                    {report.resolution ? REPORT_ACTION_LABELS[report.resolution] : "Resolved"}
                  </Badge>
                )}
                <span className="ml-auto text-xs text-slate-500">{formatRelativeTime(report.createdAt)}</span>
              </div>
              <Link
                href={report.targetType === "post" ? `/posts/${report.targetId}` : `/users/${report.targetId}`}
                className="mt-2 flex min-h-[44px] items-center font-semibold break-words text-slate-900 hover:text-indigo-700"
              >
                {report.targetLabel}
              </Link>
              {report.details ? (
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm break-words whitespace-pre-line text-slate-700">
                  “{report.details}”
                </p>
              ) : (
                <p className="text-sm text-slate-400 italic">No details given.</p>
              )}
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <Avatar name={report.reporter.fullName} src={report.reporter.avatarUrl} size="sm" />
                <span className="truncate">Reported by {report.reporter.fullName}</span>
              </div>
              {report.status === "pending" ? (
                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:flex sm:flex-wrap">
                  <Button variant="secondary" size="sm" onClick={() => askAction(report, "dismiss")} leftIcon={<XCircle className="size-4" aria-hidden />}>
                    Dismiss
                  </Button>
                  {report.targetType === "post" ? (
                    <Button variant="danger-outline" size="sm" onClick={() => askAction(report, "remove_post")} leftIcon={<Trash2 className="size-4" aria-hidden />}>
                      Remove Post
                    </Button>
                  ) : null}
                  <Button variant="danger" size="sm" onClick={() => askAction(report, "suspend_user")} leftIcon={<Ban className="size-4" aria-hidden />}>
                    Suspend User
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.title ?? ""}
        description={pending?.description}
        confirmLabel={pending?.confirmLabel ?? "Confirm"}
        isLoading={isRunning}
        onConfirm={() => void confirm()}
        onClose={close}
      />
    </div>
  );
}
