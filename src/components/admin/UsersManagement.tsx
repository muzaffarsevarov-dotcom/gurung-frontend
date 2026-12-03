"use client";

import { Ban, CheckCircle2, ShieldCheck, ShieldOff, UserSearch } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, getErrorMessage } from "@/lib/api";
import { formatDate, pluralize } from "@/lib/utils";
import type { User, UserRole, UserStatus } from "@/types";
import { AdminSearch } from "./AdminSearch";
import { useBusyIds } from "./useBusyIds";
import { useConfirm } from "./useConfirm";
import { usePagedAdminList } from "./usePagedAdminList";

function RoleBadge({ user }: { user: User }) {
  return user.role === "admin" ? (
    <Badge tone="indigo" icon={<ShieldCheck className="size-3" aria-hidden />}>
      Admin
    </Badge>
  ) : (
    <Badge tone="slate">User</Badge>
  );
}

function StatusBadge({ user }: { user: User }) {
  return user.status === "active" ? <Badge tone="emerald">Active</Badge> : <Badge tone="rose">Suspended</Badge>;
}

export function UsersManagement({ onChanged }: { onChanged: () => void }) {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const list = usePagedAdminList<User>("admin-users", (params, signal) => api.admin.listUsers(params, signal));
  const { isBusy, run } = useBusyIds();
  const { pending, ask, close, confirm, isRunning } = useConfirm();

  function changeRole(target: User, role: UserRole) {
    return run(target.id, async () => {
      try {
        const updated = await api.admin.setUserRole(target.id, role);
        list.replaceItem(updated);
        toast.success(role === "admin" ? "Promoted to admin" : "Admin access removed", target.fullName);
        onChanged();
      } catch (caught) {
        toast.error("Could not change the role", getErrorMessage(caught));
      }
    });
  }

  function changeStatus(target: User, status: UserStatus) {
    return run(target.id, async () => {
      try {
        const updated = await api.admin.setUserStatus(target.id, status);
        list.replaceItem(updated);
        toast.success(status === "suspended" ? "User suspended" : "User reactivated", target.fullName);
        onChanged();
      } catch (caught) {
        toast.error("Could not change the status", getErrorMessage(caught));
      }
    });
  }

  function askRole(target: User) {
    if (target.role === "user") {
      ask({
        title: `Make ${target.fullName} an admin?`,
        description: "Admins can hide and delete any post, resolve reports and suspend users.",
        confirmLabel: "Promote to admin",
        confirmVariant: "primary",
        run: () => changeRole(target, "admin"),
      });
    } else {
      void changeRole(target, "user");
    }
  }

  function askStatus(target: User) {
    if (target.status === "active") {
      ask({
        title: `Suspend ${target.fullName}?`,
        description:
          "They are signed out right away, cannot log in, and their posts disappear from the Board. Their pending reports are resolved.",
        confirmLabel: "Suspend user",
        run: () => changeStatus(target, "suspended"),
      });
    } else {
      void changeStatus(target, "active");
    }
  }

  function renderActions(target: User) {
    const isSelf = target.id === currentUser?.id;
    const busy = isBusy(target.id);
    const selfHint = isSelf ? "You cannot change your own account" : undefined;
    return (
      <>
        <Button
          variant="secondary"
          size="sm"
          disabled={busy || isSelf}
          title={selfHint}
          onClick={() => askRole(target)}
          leftIcon={target.role === "admin" ? <ShieldOff className="size-4" aria-hidden /> : <ShieldCheck className="size-4" aria-hidden />}
          aria-label={`${target.role === "admin" ? "Make regular user" : "Make admin"}: ${target.fullName}`}
        >
          {target.role === "admin" ? "Make user" : "Make admin"}
        </Button>
        {target.status === "active" ? (
          <Button
            variant="danger-outline"
            size="sm"
            disabled={busy || isSelf}
            title={selfHint}
            onClick={() => askStatus(target)}
            leftIcon={<Ban className="size-4" aria-hidden />}
            aria-label={`Suspend ${target.fullName}`}
          >
            Suspend
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || isSelf}
            onClick={() => askStatus(target)}
            leftIcon={<CheckCircle2 className="size-4 text-emerald-600" aria-hidden />}
            aria-label={`Reactivate ${target.fullName}`}
          >
            Reactivate
          </Button>
        )}
      </>
    );
  }

  function renderIdentity(target: User) {
    const isSelf = target.id === currentUser?.id;
    return (
      <Link href={`/users/${target.id}`} className="flex min-h-[44px] min-w-0 items-center gap-3 hover:text-indigo-700">
        <Avatar name={target.fullName} src={target.avatarUrl} size="md" />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 font-medium text-slate-900">
            <span className="truncate">{target.fullName}</span>
            {isSelf ? <span className="shrink-0 rounded bg-slate-100 px-1.5 text-xs text-slate-600">You</span> : null}
          </span>
          <span className="block truncate text-xs text-slate-500">
            @{target.username} · {target.email}
          </span>
        </span>
      </Link>
    );
  }

  const items = list.data?.items ?? [];

  return (
    <div className="space-y-4">
      <AdminSearch
        label="Search users"
        placeholder="Name, username or email"
        value={list.search}
        onChange={list.setSearch}
        total={list.data?.total}
        noun={["user", "users"]}
        isBusy={list.isSearching || (list.isLoading && Boolean(list.data))}
      />

      {list.isLoading && !list.data ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : list.error && !list.data ? (
        <ErrorState message={list.error.message} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<UserSearch className="size-6" aria-hidden />}
          title={list.q ? "No users match your search" : "No users yet"}
          description={list.q ? "Try another name, or clear the search." : undefined}
        />
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {items.map((target) => (
              <li key={target.id} className="rounded-xl border border-slate-200 bg-white p-4">
                {renderIdentity(target)}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <RoleBadge user={target} />
                  <StatusBadge user={target} />
                  <span className="ml-auto text-xs text-slate-500">{pluralize(target.postsCount, "post")}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">{renderActions(target)}</div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">User</th>
                  <th scope="col" className="px-4 py-3">Role</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Joined</th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((target) => (
                  <tr key={target.id} className="align-middle">
                    <td className="max-w-xs px-4 py-2">{renderIdentity(target)}</td>
                    <td className="px-4 py-2">
                      <RoleBadge user={target} />
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge user={target} />
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-slate-600">{formatDate(target.createdAt)}</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-2">{renderActions(target)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {list.data?.hasMore ? (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={list.loadMore} disabled={list.isLoading} isLoading={list.isLoading}>
                {list.isLoading ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.title ?? ""}
        description={pending?.description}
        confirmLabel={pending?.confirmLabel ?? "Confirm"}
        confirmVariant={pending?.confirmVariant}
        isLoading={isRunning}
        onConfirm={() => void confirm()}
        onClose={close}
      />
    </div>
  );
}
