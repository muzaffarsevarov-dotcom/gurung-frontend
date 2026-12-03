"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { safeRedirectPath } from "@/lib/utils";

/** Where to go after login/signup: `?next=` if it is a safe local path, otherwise the Board. */
export function useNextPath(): string {
  const searchParams = useSearchParams();
  const next = safeRedirectPath(searchParams.get("next"));
  return next.startsWith("/login") || next.startsWith("/signup") ? "/board" : next;
}

/** Already signed in? Skip the auth form. */
export function useRedirectIfAuthenticated(): void {
  const { status } = useAuth();
  const router = useRouter();
  const next = useNextPath();
  useEffect(() => {
    if (status === "authenticated") router.replace(next);
  }, [status, router, next]);
}
