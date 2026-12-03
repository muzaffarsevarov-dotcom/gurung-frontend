import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth/SignupForm";
import { PageSpinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <SignupForm />
    </Suspense>
  );
}
