"use client";

import { Ban, FileText, Inbox, LogOut, Pencil } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TabPanel, Tabs, type TabItem } from "@/components/ui/Tabs";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useApiQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import type { User } from "@/types";
import { ApplicationsList } from "./ApplicationsList";
import { BlockedUsersList } from "./BlockedUsersList";
import { ProfileEditForm } from "./ProfileEditForm";
import { ProfileHeader } from "./ProfileHeader";
import { UserPostsList } from "./UserPostsList";

type TabId = "posts" | "applications" | "blocked";
const TAB_IDS: readonly TabId[] = ["posts", "applications", "blocked"];

function isTabId(value: string | null): value is TabId {
  return value !== null && (TAB_IDS as readonly string[]).includes(value);
}

/** /profile — the signed-in user's own profile. Render inside <RequireAuth>. */
export function ProfileView({ user }: { user: User }) {
  const { setUser, logout } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: TabId = isTabId(tabParam) ? tabParam : "posts";
  const [isEditing, setIsEditing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const applications = useApiQuery(`my-applications:${user.id}`, (signal) => api.applications.listMine(signal));
  const blocked = useApiQuery(`my-blocks:${user.id}`, (signal) => api.moderation.listBlocked(signal));

  const tabs: ReadonlyArray<TabItem<TabId>> = [
    { id: "posts", label: "My Posts", count: user.postsCount, icon: <FileText className="size-4" aria-hidden /> },
    {
      id: "applications",
      label: "My Applications",
      count: applications.data?.length ?? user.applicationsCount,
      icon: <Inbox className="size-4" aria-hidden />,
    },
    { id: "blocked", label: "Blocked Users", count: blocked.data?.length, icon: <Ban className="size-4" aria-hidden /> },
  ];

  function selectTab(id: TabId) {
    const params = new URLSearchParams(searchParams.toString());
    if (id === "posts") params.delete("tab");
    else params.set("tab", id);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    await logout();
    toast.info("You have been logged out.");
    router.push("/login");
  }

  return (
    <div className="space-y-6">
      {isEditing ? (
        <ProfileEditForm
          user={user}
          onCancel={() => setIsEditing(false)}
          onSaved={(updated) => {
            setUser(updated);
            setIsEditing(false);
          }}
        />
      ) : (
        <ProfileHeader
          user={user}
          actions={
            <>
              <Button variant="secondary" onClick={() => setIsEditing(true)} leftIcon={<Pencil className="size-4" aria-hidden />}>
                Edit profile
              </Button>
              <Button
                variant="ghost"
                onClick={handleLogout}
                isLoading={isLoggingOut}
                disabled={isLoggingOut}
                leftIcon={<LogOut className="size-4" aria-hidden />}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 md:hidden"
              >
                Log out
              </Button>
            </>
          }
        />
      )}

      <section>
        <Tabs tabs={tabs} active={activeTab} onChange={selectTab} label="Profile sections" idPrefix="profile" />
        <TabPanel idPrefix="profile" id={activeTab}>
          {activeTab === "posts" ? <UserPostsList userId={user.id} isOwn /> : null}
          {activeTab === "applications" ? <ApplicationsList query={applications} /> : null}
          {activeTab === "blocked" ? <BlockedUsersList query={blocked} /> : null}
        </TabPanel>
      </section>
    </div>
  );
}
