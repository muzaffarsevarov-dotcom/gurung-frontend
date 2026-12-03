"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FormAlert, Input, Textarea } from "@/components/ui/Field";
import { TagInput } from "@/components/ui/TagInput";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABELS,
  FORMAT_LABELS,
  POST_CATEGORIES,
  POST_FORMATS,
  type CreatePostPayload,
  type PostCategory,
  type PostFormat,
} from "@/types";

const CATEGORY_HINTS: Record<PostCategory, string> = {
  collaboration: "Find a co-founder, partner or teammate",
  project: "Recruit people for a project",
  mentorship: "Offer or look for mentoring",
  event: "Meetups, workshops, talks",
  task: "A paid or one-off job",
};

interface Values {
  title: string;
  category: PostCategory | null;
  format: PostFormat | null;
  compensation: string;
  description: string;
  tags: string[];
}

type Errors = Partial<Record<keyof Values, string>>;

function validate(values: Values): Errors {
  const errors: Errors = {};
  const title = values.title.trim();
  if (title.length < 5) errors.title = "Title must be at least 5 characters.";
  else if (title.length > 120) errors.title = "Title must be at most 120 characters.";
  if (!values.category) errors.category = "Choose a category.";
  if (!values.format) errors.format = "Choose a format.";
  const compensation = values.compensation.trim();
  if (compensation.length < 2) errors.compensation = "Describe the compensation or details (e.g. “Free”, “Equity”).";
  else if (compensation.length > 120) errors.compensation = "Keep this under 120 characters.";
  const description = values.description.trim();
  if (description.length < 20) errors.description = "Description must be at least 20 characters.";
  else if (description.length > 5000) errors.description = "Description must be at most 5000 characters.";
  return errors;
}

function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  labels,
  hints,
  error,
  columns,
}: {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  labels: Record<T, string>;
  hints?: Record<T, string>;
  error?: string;
  columns: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">
        {label} <span className="text-rose-600">*</span>
      </legend>
      <div className={cn("grid gap-2", columns)} role="radiogroup">
        {options.map((option) => {
          const selected = value === option;
          return (
            <label
              key={option}
              className={cn(
                "flex min-h-[44px] cursor-pointer flex-col justify-center rounded-lg border px-3 py-2 transition-colors",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-500/40",
                selected ? "border-indigo-600 bg-indigo-50" : "border-slate-200 bg-white hover:bg-slate-50",
              )}
            >
              <input
                type="radio"
                name={label}
                value={option}
                checked={selected}
                onChange={() => onChange(option)}
                className="sr-only"
              />
              <span className={cn("text-sm font-semibold", selected ? "text-indigo-700" : "text-slate-800")}>
                {labels[option]}
              </span>
              {hints ? <span className="text-xs text-slate-500">{hints[option]}</span> : null}
            </label>
          );
        })}
      </div>
      {error ? (
        <p className="mt-1.5 text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export function CreatePostForm() {
  const router = useRouter();
  const toast = useToast();
  const { refreshUser } = useAuth();
  const [values, setValues] = useState<Values>({
    title: "",
    category: null,
    format: null,
    compensation: "",
    description: "",
    tags: [],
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
    if (Object.keys(nextErrors).length > 0 || !values.category || !values.format) {
      document.querySelector<HTMLElement>("[aria-invalid='true'], [role='alert']")?.scrollIntoView({ block: "center" });
      return;
    }

    const payload: CreatePostPayload = {
      title: values.title.trim(),
      category: values.category,
      format: values.format,
      compensation: values.compensation.trim(),
      description: values.description.trim(),
      tags: values.tags,
    };

    setIsSubmitting(true);
    try {
      const post = await api.posts.create(payload);
      toast.success("Post published", `“${post.title}” is now on the Board.`);
      void refreshUser();
      router.push("/board");
    } catch (error) {
      if (isApiError(error) && error.isValidation) {
        setErrors(error.fieldErrors);
        if (Object.keys(error.fieldErrors).length === 0) setFormError(error.message);
      } else {
        setFormError(getErrorMessage(error));
      }
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <FormAlert message={formError} />
      <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <Input
          label="Title"
          required
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          maxLength={120}
          placeholder="e.g. Looking for a frontend co-founder"
          error={errors.title}
        />
        <ChoiceGroup
          label="Category"
          options={POST_CATEGORIES}
          value={values.category}
          onChange={(category) => update("category", category)}
          labels={CATEGORY_LABELS}
          hints={CATEGORY_HINTS}
          error={errors.category}
          columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        />
        <ChoiceGroup
          label="Format"
          options={POST_FORMATS}
          value={values.format}
          onChange={(format) => update("format", format)}
          labels={FORMAT_LABELS}
          error={errors.format}
          columns="grid-cols-3"
        />
        <Input
          label="Compensation / details"
          required
          value={values.compensation}
          onChange={(event) => update("compensation", event.target.value)}
          maxLength={120}
          placeholder="e.g. 3 000 000 UZS, Equity, Free, Volunteer"
          error={errors.compensation}
        />
        <Textarea
          label="Description"
          required
          value={values.description}
          onChange={(event) => update("description", event.target.value)}
          maxLength={5000}
          rows={8}
          placeholder="What is it about, who are you looking for, and what happens next?"
          error={errors.description}
        />
        <TagInput
          label="Tags"
          optional
          value={values.tags}
          onChange={(tags) => update("tags", tags)}
          max={8}
          placeholder="React, Design, Startup…"
          error={errors.tags}
        />
      </section>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <ButtonLink href="/board" variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" size="lg" isLoading={isSubmitting} disabled={isSubmitting} leftIcon={<Send className="size-4" aria-hidden />}>
          {isSubmitting ? "Publishing…" : "Publish to Board"}
        </Button>
      </div>
    </form>
  );
}
