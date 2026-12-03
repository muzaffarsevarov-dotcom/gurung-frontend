"use client";

import { Ban, EyeOff, FileText, Flag, Inbox, ShieldAlert, Users } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import { TabPanel, Tabs, type TabItem } from "@/components/ui/Tabs";
import { useAuth } from "@/context/AuthContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { DEMO_ACCOUNTS } from "@/lib/mock/demo-accounts";
import type { ReportStatus } from "@/types";
import { PostsManagement } from "./PostsManagement";
import { ReportsQueue } from "./ReportsQueue";
import { UsersManagement } from "./UsersManagement";

type TabId = "reports" | "posts" | "users";
const TAB_IDS: readonly TabId[] = ["reports", "posts", "users"];

function isTabId(value: string | null): value is TabId {
  return value !== null && (TAB_IDS as readonly string[]).includes(value);
}

function StatCard({ label, value, icon, tone }: { label: string; value: number | undefined; icon: ReactNode; tone: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tone)}>{icon}</span>
      </div>
      {value === undefined ? (
        <Skeleton className="mt-2 h-7 w-12" />
      ) : (
        <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">{value}</p>
      )}
    </div>
  );
}

/** Shown to signed-in users who are not admins. */
export function AdminAccessDenied() {
  const { logout } = useAuth();
  const router = useRouter();
  const [isSwitching, setIsSwitching] = useState(false);

  async function switchAccount() {
    setIsSwitching(true);
    await logout();
    router.push("/login?next=%2Fadmin");
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <ShieldAlert className="size-6" aria-hidden />
      </div>
      <h1 className="text-lg font-semibold text-slate-900">Admins only</h1>
      <p className="mt-2 text-sm text-slate-600">
        Your account doesn’t have access to the admin panel. To try it, log out and use{" "}
        <span className="font-medium text-slate-900">Demo Admin Login</span> on the login page
        {" "}
        (<span className="font-mono text-xs break-all">{DEMO_ACCOUNTS.admin.email}</span>).
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button onClick={switchAccount} isLoading={isSwitching} disabled={isSwitching}>
          Switch to admin account
        </Button>
        <Button variant="secondary" onClick={() => router.push("/board")} disabled={isSwitching}>
          Back to Board
        </Button>
      </div>
    </div>
  );
}

/** /admin — reports queue, posts and users management. Render inside <RequireAuth>. */
export function AdminView() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: TabId = isTabId(tabParam) ? tabParam : "reports";
  const reportStatus: ReportStatus = searchParams.get("status") === "resolved" ? "resolved" : "pending";

  const stats = useApiQuery(isAdmin ? "admin-stats" : null, (signal) => api.admin.getStats(signal));

  if (!isAdmin) return <AdminAccessDenied />;

  function updateParams(changes: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const s = stats.data;
  const tabs: ReadonlyArray<TabItem<TabId>> = [
    { id: "reports", label: "Reports", count: s?.pendingReports, icon: <Flag className="hidden size-4 sm:block" aria-hidden /> },
    { id: "posts", label: "Posts", count: s?.totalPosts, icon: <FileText className="hidden size-4 sm:block" aria-hidden /> },
    { id: "users", label: "Users", count: s?.totalUsers, icon: <Users className="hidden size-4 sm:block" aria-hidden /> },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Admin panel</h1>
        <p className="mt-1 text-sm text-slate-500">Handle reports and keep the Board safe.</p>
      </header>

      <section aria-label="Overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pending reports" value={s?.pendingReports} icon={<Flag className="size-4" aria-hidden />} tone="bg-amber-50 text-amber-600" />
        <StatCard label="Hidden posts" value={s?.hiddenPosts} icon={<EyeOff className="size-4" aria-hidden />} tone="bg-slate-100 text-slate-600" />
        <StatCard label="Suspended users" value={s?.suspendedUsers} icon={<Ban className="size-4" aria-hidden />} tone="bg-rose-50 text-rose-600" />
        <StatCard label="Applications" value={s?.totalApplications} icon={<Inbox className="size-4" aria-hidden />} tone="bg-emerald-50 text-emerald-600" />
      </section>

      <section>
        <Tabs
          tabs={tabs}
          active={activeTab}
          onChange={(id) => updateParams({ tab: id === "reports" ? null : id, status: null })}
          label="Admin sections"
          idPrefix="admin"
        />
        <TabPanel idPrefix="admin" id={activeTab}>
          {activeTab === "reports" ? (
            <ReportsQueue
              status={reportStatus}
              onStatusChange={(status) => updateParams({ status: status === "pending" ? null : status })}
              onChanged={stats.reload}
            />
          ) : null}
          {activeTab === "posts" ? <PostsManagement onChanged={stats.reload} /> : null}
          {activeTab === "users" ? <UsersManagement onChanged={stats.reload} /> : null}
        </TabPanel>
      </section>
    </div>
  );
}
