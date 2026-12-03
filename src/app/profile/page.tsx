"use client";

import { Suspense } from "react";
import { RequireAuth } from "@/components/layout/RequireAuth";
import { ProfileView } from "@/components/profile/ProfileView";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";

function ProfileContent() {
  const { user } = useAuth();
  if (!user) return null;
  return <ProfileView user={user} />;
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <Suspense fallback={<PageSpinner />}>
        <ProfileContent />
      </Suspense>
    </RequireAuth>
  );
}
