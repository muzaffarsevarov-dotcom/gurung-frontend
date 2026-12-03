"use client";

import { Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormAlert, Input, Textarea } from "@/components/ui/Field";
import { TagInput } from "@/components/ui/TagInput";
import { useToast } from "@/context/ToastContext";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import type { User } from "@/types";

interface ProfileEditFormProps {
  user: User;
  onSaved: (user: User) => void;
  onCancel: () => void;
}

interface Values {
  fullName: string;
  username: string;
  headline: string;
  bio: string;
  skills: string[];
  location: string;
  telegram: string;
  avatarUrl: string;
}

type Errors = Partial<Record<keyof Values, string>>;

function validate(values: Values): Errors {
  const errors: Errors = {};
  const fullName = values.fullName.trim();
  if (fullName.length < 2 || fullName.length > 80) errors.fullName = "Name must be 2–80 characters.";
  if (!/^[a-z0-9._]{3,24}$/.test(values.username.trim().toLowerCase())) {
    errors.username = "3–24 characters: letters, numbers, dots or underscores.";
  }
  if (values.headline.trim().length > 80) errors.headline = "Headline must be at most 80 characters.";
  if (values.bio.trim().length > 500) errors.bio = "Bio must be at most 500 characters.";
  if (values.location.trim().length > 80) errors.location = "Location must be at most 80 characters.";
  if (values.telegram.trim() !== "" && !/^@?[A-Za-z0-9_]{5,32}$/.test(values.telegram.trim())) {
    errors.telegram = "Enter a valid Telegram handle, e.g. @username.";
  }
  if (values.avatarUrl.trim() !== "" && !/^https?:\/\//i.test(values.avatarUrl.trim())) {
    errors.avatarUrl = "Avatar must be an http(s) image link.";
  }
  return errors;
}

export function ProfileEditForm({ user, onSaved, onCancel }: ProfileEditFormProps) {
  const toast = useToast();
  const [values, setValues] = useState<Values>({
    fullName: user.fullName,
    username: user.username,
    headline: user.headline,
    bio: user.bio,
    skills: user.skills,
    location: user.location,
    telegram: user.telegram,
    avatarUrl: user.avatarUrl,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update<K extends keyof Values>(field: K, value: Values[K]) {
    setValues((current) => ({ ...current, [field]: value }));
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
      const updated = await api.users.updateMe({
        fullName: values.fullName.trim(),
        username: values.username.trim().toLowerCase(),
        headline: values.headline.trim(),
        bio: values.bio.trim(),
        skills: values.skills,
        location: values.location.trim(),
        telegram: values.telegram.trim(),
        avatarUrl: values.avatarUrl.trim(),
      });
      toast.success("Profile updated");
      onSaved(updated);
    } catch (error) {
      if (isApiError(error) && error.isValidation) {
        setErrors(error.fieldErrors);
        if (Object.keys(error.fieldErrors).length === 0) setFormError(error.message);
      } else {
        setFormError(getErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6" noValidate>
      <h2 className="text-lg font-semibold text-slate-900">Edit profile</h2>
      <p className="mt-0.5 text-sm text-slate-500">This is what other people see on your public profile.</p>
      <div className="mt-5 space-y-4">
        <FormAlert message={formError} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            required
            autoComplete="name"
            value={values.fullName}
            onChange={(event) => update("fullName", event.target.value)}
            error={errors.fullName}
          />
          <Input
            label="Username"
            required
            autoCapitalize="none"
            autoCorrect="off"
            value={values.username}
            onChange={(event) => update("username", event.target.value.toLowerCase())}
            error={errors.username}
          />
        </div>
        <Input
          label="Headline / role"
          optional
          value={values.headline}
          onChange={(event) => update("headline", event.target.value)}
          placeholder="e.g. Frontend Developer, Product Designer"
          maxLength={80}
          error={errors.headline}
        />
        <Textarea
          label="Bio"
          optional
          value={values.bio}
          onChange={(event) => update("bio", event.target.value)}
          maxLength={500}
          rows={4}
          placeholder="What do you do and what are you looking for?"
          error={errors.bio}
        />
        <TagInput
          label="Skills"
          optional
          value={values.skills}
          onChange={(skills) => update("skills", skills)}
          max={15}
          placeholder="React, Figma, Marketing…"
          error={errors.skills}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Location"
            optional
            autoComplete="address-level2"
            value={values.location}
            onChange={(event) => update("location", event.target.value)}
            placeholder="Tashkent"
            error={errors.location}
          />
          <Input
            label="Telegram"
            optional
            autoCapitalize="none"
            autoCorrect="off"
            value={values.telegram}
            onChange={(event) => update("telegram", event.target.value)}
            placeholder="@username"
            error={errors.telegram}
          />
        </div>
        <Input
          label="Avatar image URL"
          optional
          type="url"
          inputMode="url"
          value={values.avatarUrl}
          onChange={(event) => update("avatarUrl", event.target.value)}
          placeholder="https://"
          hint="Leave empty to show your initials."
          error={errors.avatarUrl}
        />
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting} leftIcon={<Save className="size-4" aria-hidden />}>
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
