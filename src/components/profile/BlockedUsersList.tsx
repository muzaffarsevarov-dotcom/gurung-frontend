"use client";

import { ShieldCheck, ShieldOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/context/ToastContext";
import type { ApiQueryResult } from "@/hooks/useApiQuery";
import { api, getErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/lib/utils";
import type { BlockRecord } from "@/types";

/** "Blocked Users" tab with one-click Unblock (optimistic, rolls back on failure). */
export function BlockedUsersList({ query }: { query: ApiQueryResult<BlockRecord[]> }) {
  const toast = useToast();
  const { data, error, isLoading, reload, setData } = query;
  const [unblocking, setUnblocking] = useState<Set<string>>(new Set());

  async function unblock(record: BlockRecord) {
    if (unblocking.has(record.user.id)) return;
    setUnblocking((current) => new Set(current).add(record.user.id));
    setData((current) => current?.filter((item) => item.user.id !== record.user.id));
    try {
      await api.moderation.unblock(record.user.id);
      toast.success(`${record.user.fullName} is unblocked`, "Their posts show on the Board again.");
    } catch (caught) {
      setData((current) => (current ? [record, ...current] : [record]));
      toast.error("Could not unblock", getErrorMessage(caught));
    } finally {
      setUnblocking((current) => {
        const next = new Set(current);
        next.delete(record.user.id);
        return next;
      });
    }
  }

  if (isLoading && !data) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }
  if (error && !data) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck className="size-6" aria-hidden />}
        title="You have not blocked anyone"
        description="Blocked people's posts are hidden from your Board and they cannot message you."
      />
    );
  }

  return (
    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
      {data.map((record) => (
        <li key={record.user.id} className="flex items-center gap-3 p-3 sm:p-4">
          <Avatar name={record.user.fullName} src={record.user.avatarUrl} />
          <div className="min-w-0 flex-1">
            <Link href={`/users/${record.user.id}`} className="block truncate font-medium text-slate-900 hover:text-indigo-700">
              {record.user.fullName}
            </Link>
            <p className="truncate text-xs text-slate-500">
              @{record.user.username} · blocked {formatRelativeTime(record.blockedAt)}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void unblock(record)}
            disabled={unblocking.has(record.user.id)}
            leftIcon={<ShieldOff className="size-4" aria-hidden />}
          >
            Unblock
          </Button>
        </li>
      ))}
    </ul>
  );
}
