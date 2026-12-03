"use client";

import { LogIn, Mail, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormAlert, Input, PasswordInput } from "@/components/ui/Field";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { apiConfig, getErrorMessage, isApiError } from "@/lib/api";
import { DEMO_ACCOUNTS } from "@/lib/mock/demo-accounts";
import { AuthCard } from "./AuthCard";
import { useNextPath, useRedirectIfAuthenticated } from "./useRedirectIfAuthenticated";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Errors = Partial<Record<"email" | "password", string>>;
type Pending = "form" | "demo-user" | "demo-admin" | null;

export function LoginForm() {
  useRedirectIfAuthenticated();
  const { login } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const next = useNextPath();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const isSubmitting = pending !== null;

  async function signIn(credentials: { email: string; password: string }, kind: Exclude<Pending, null>) {
    setPending(kind);
    setFormError(null);
    try {
      const user = await login(credentials);
      toast.success(`Welcome back, ${user.fullName.split(" ")[0] ?? user.fullName}!`);
      router.replace(next);
    } catch (error) {
      if (isApiError(error) && error.isValidation) {
        setErrors(error.fieldErrors);
        if (Object.keys(error.fieldErrors).length === 0) setFormError(error.message);
      } else {
        setFormError(getErrorMessage(error));
      }
      setPending(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors: Errors = {};
    if (!EMAIL_PATTERN.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (password === "") nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    void signIn({ email: email.trim(), password }, "form");
  }

  return (
    <AuthCard
      title="Log in to Gurung"
      subtitle="Find collaborators, projects, mentors and events."
      footer={
        <>
          New to Gurung?{" "}
          <Link href={`/signup${next !== "/board" ? `?next=${encodeURIComponent(next)}` : ""}`} className="inline-flex min-h-[44px] items-center font-semibold text-indigo-600 hover:text-indigo-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormAlert message={formError} />
        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          leftIcon={<Mail className="size-4" aria-hidden />}
          error={errors.email}
        />
        <PasswordInput
          label="Password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={pending === "form"}
          disabled={isSubmitting}
          leftIcon={<LogIn className="size-4" aria-hidden />}
        >
          {pending === "form" ? "Logging in…" : "Log in"}
        </Button>
      </form>

      {apiConfig.useMock ? (
        <div className="mt-5">
          <div className="relative mb-4 text-center text-xs font-medium tracking-wide text-slate-400 uppercase">
            <span className="relative z-10 bg-white px-2">Quick demo access</span>
            <span className="absolute inset-x-0 top-1/2 h-px bg-slate-200" aria-hidden />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button
              variant="secondary"
              onClick={() => void signIn(DEMO_ACCOUNTS.user, "demo-user")}
              isLoading={pending === "demo-user"}
              disabled={isSubmitting}
              leftIcon={<UserRound className="size-4" aria-hidden />}
            >
              Demo User Login
            </Button>
            <Button
              variant="secondary"
              onClick={() => void signIn(DEMO_ACCOUNTS.admin, "demo-admin")}
              isLoading={pending === "demo-admin"}
              disabled={isSubmitting}
              leftIcon={<ShieldCheck className="size-4" aria-hidden />}
            >
              Demo Admin Login
            </Button>
          </div>
        </div>
      ) : null}
    </AuthCard>
  );
}
