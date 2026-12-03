"use client";

import { Suspense } from "react";
import { AdminView } from "@/components/admin/AdminView";
import { RequireAuth } from "@/components/layout/RequireAuth";
import { PageSpinner } from "@/components/ui/Spinner";

export default function AdminPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<PageSpinner />}>
        <AdminView />
      </Suspense>
    </RequireAuth>
  );
}
