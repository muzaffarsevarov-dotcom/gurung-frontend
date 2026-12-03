"use client";

import { AtSign, Mail, UserPlus, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormAlert, Input, PasswordInput } from "@/components/ui/Field";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { getErrorMessage, isApiError } from "@/lib/api";
import { AuthCard } from "./AuthCard";
import { useNextPath, useRedirectIfAuthenticated } from "./useRedirectIfAuthenticated";

type FieldName = "fullName" | "username" | "email" | "password" | "confirmPassword";
type Errors = Partial<Record<FieldName, string>>;

interface Values {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

function validate(values: Values): Errors {
  const errors: Errors = {};
  const fullName = values.fullName.trim();
  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  else if (fullName.length > 80) errors.fullName = "Name must be at most 80 characters.";
  if (!/^[a-z0-9._]{3,24}$/.test(values.username.trim().toLowerCase())) {
    errors.username = "3–24 characters: letters, numbers, dots or underscores.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) errors.email = "Enter a valid email address.";
  if (values.password.length < 8) errors.password = "Password must be at least 8 characters.";
  else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = "Use at least one letter and one number.";
  }
  if (values.confirmPassword !== values.password) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

/** Suggests a username from the full name until the user edits it. */
function suggestUsername(fullName: string): string {
  return fullName
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s.]/g, "")
    .trim()
    .replace(/\s+/g, ".")
    .slice(0, 24);
}

export function SignupForm() {
  useRedirectIfAuthenticated();
  const { signup } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const next = useNextPath();
  const [values, setValues] = useState<Values>({ fullName: "", username: "", email: "", password: "", confirmPassword: "" });
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update(field: FieldName, value: string) {
    setValues((current) => {
      const nextValues = { ...current, [field]: value };
      if (field === "fullName" && !usernameTouched) nextValues.username = suggestUsername(value);
      return nextValues;
    });
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const user = await signup({
        fullName: values.fullName.trim(),
        username: values.username.trim().toLowerCase(),
        email: values.email.trim(),
        password: values.password,
      });
      toast.success(`Welcome to Gurung, ${user.fullName.split(" ")[0] ?? user.fullName}!`, "Add a headline and skills to your profile.");
      router.replace(next);
    } catch (error) {
      if (isApiError(error) && (error.isValidation || error.isConflict)) {
        setErrors(error.fieldErrors);
        if (Object.keys(error.fieldErrors).length === 0) setFormError(error.message);
      } else {
        setFormError(getErrorMessage(error));
      }
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Join the Gurung community in less than a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link href={`/login${next !== "/board" ? `?next=${encodeURIComponent(next)}` : ""}`} className="inline-flex min-h-[44px] items-center font-semibold text-indigo-600 hover:text-indigo-700">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormAlert message={formError} />
        <Input
          label="Full name"
          autoComplete="name"
          required
          value={values.fullName}
          onChange={(event) => update("fullName", event.target.value)}
          placeholder="Aziza Karimova"
          leftIcon={<UserRound className="size-4" aria-hidden />}
          error={errors.fullName}
        />
        <Input
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          required
          value={values.username}
          onChange={(event) => {
            setUsernameTouched(true);
            update("username", event.target.value.toLowerCase());
          }}
          placeholder="aziza.k"
          leftIcon={<AtSign className="size-4" aria-hidden />}
          hint="Shown on your profile. Letters, numbers, dots and underscores."
          error={errors.username}
        />
        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          required
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          placeholder="you@example.com"
          leftIcon={<Mail className="size-4" aria-hidden />}
          error={errors.email}
        />
        <PasswordInput
          label="Password"
          autoComplete="new-password"
          required
          value={values.password}
          onChange={(event) => update("password", event.target.value)}
          hint="At least 8 characters, with a letter and a number."
          error={errors.password}
        />
        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          required
          value={values.confirmPassword}
          onChange={(event) => update("confirmPassword", event.target.value)}
          error={errors.confirmPassword}
        />
        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isSubmitting}
          disabled={isSubmitting}
          leftIcon={<UserPlus className="size-4" aria-hidden />}
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthCard>
  );
}
