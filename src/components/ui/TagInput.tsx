"use client";

import { X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { FieldWrapper } from "./Field";

interface TagInputProps {
  label: string;
  value: string[];
  onChange: (tags: string[]) => void;
  max?: number;
  placeholder?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  disabled?: boolean;
}

/** Tags separated by comma or Enter. Backspace on an empty input removes the last tag. */
export function TagInput({
  label,
  value,
  onChange,
  max = 8,
  placeholder = "Type and press Enter or comma",
  error,
  hint,
  optional,
  disabled,
}: TagInputProps) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const isFull = value.length >= max;

  function addTags(raw: string) {
    const incoming = raw
      .split(",")
      .map((tag) => tag.replace(/^#/, "").trim().slice(0, 30))
      .filter(Boolean);
    if (incoming.length === 0) return;
    const next = [...value];
    for (const tag of incoming) {
      if (next.length >= max) break;
      if (!next.some((existing) => existing.toLowerCase() === tag.toLowerCase())) next.push(tag);
    }
    onChange(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTags(draft);
      setDraft("");
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <FieldWrapper
      id={id}
      label={label}
      error={error}
      hint={hint ?? `Up to ${max}. Separate with comma or Enter.`}
      optional={optional}
      counter={<span className="text-xs text-slate-400">{value.length}/{max}</span>}
    >
      <div
        className={cn(
          "flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-lg border bg-white px-2 py-1.5",
          "focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20",
          error ? "border-rose-400" : "border-slate-200",
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex max-w-full items-center gap-1 rounded-md bg-indigo-50 py-1 pr-1 pl-2 text-sm font-medium text-indigo-700"
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(value.filter((item) => item !== tag))}
              className="-my-3 -mr-2 flex size-11 items-center justify-center rounded text-indigo-500 hover:text-indigo-700"
              aria-label={`Remove ${tag}`}
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={disabled || isFull}
          onChange={(event) => {
            const text = event.target.value;
            if (text.includes(",")) {
              addTags(text);
              setDraft("");
            } else {
              setDraft(text);
            }
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            addTags(draft);
            setDraft("");
          }}
          placeholder={isFull ? "Limit reached" : value.length === 0 ? placeholder : "Add more…"}
          className="-my-1.5 min-h-[44px] min-w-[8rem] flex-1 border-0 bg-transparent px-1 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm"
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
        />
      </div>
    </FieldWrapper>
  );
}
