"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const controlBase =
  "block w-full min-h-[44px] rounded-lg border bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 transition-colors sm:text-sm " +
  "focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500";

function controlClasses(hasError: boolean): string {
  return cn(controlBase, hasError ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20" : "border-slate-200");
}

interface FieldWrapperProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  optional?: boolean;
  counter?: ReactNode;
  children: ReactNode;
}

export function FieldWrapper({ id, label, error, hint, required, optional, counter, children }: FieldWrapperProps) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
          {required ? <span className="text-rose-600"> *</span> : null}
          {optional ? <span className="font-normal text-slate-400"> (optional)</span> : null}
        </label>
        {counter}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

interface InputProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  leftIcon?: ReactNode;
}

export function Input({ label, error, hint, optional, required, leftIcon, className, ...rest }: InputProps) {
  const id = useId();
  return (
    <FieldWrapper id={id} label={label} error={error} hint={hint} required={required} optional={optional}>
      <div className="relative">
        {leftIcon ? (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">{leftIcon}</span>
        ) : null}
        <input
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(controlClasses(Boolean(error)), leftIcon ? "pl-10" : undefined, className)}
          {...rest}
        />
      </div>
    </FieldWrapper>
  );
}

export function PasswordInput({ label, error, hint, required, className, ...rest }: Omit<InputProps, "type" | "leftIcon">) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <FieldWrapper id={id} label={label} error={error} hint={hint} required={required}>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(controlClasses(Boolean(error)), "pr-12", className)}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-700"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
    </FieldWrapper>
  );
}

interface TextareaProps extends Omit<ComponentProps<"textarea">, "id"> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
}

export function Textarea({ label, error, hint, optional, required, maxLength, value, className, ...rest }: TextareaProps) {
  const id = useId();
  const length = typeof value === "string" ? value.length : 0;
  return (
    <FieldWrapper
      id={id}
      label={label}
      error={error}
      hint={hint}
      required={required}
      optional={optional}
      counter={
        maxLength ? (
          <span className={cn("text-xs", length > maxLength * 0.9 ? "text-amber-600" : "text-slate-400")}>
            {length}/{maxLength}
          </span>
        ) : null
      }
    >
      <textarea
        id={id}
        required={required}
        maxLength={maxLength}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(controlClasses(Boolean(error)), "min-h-[120px] py-2.5 leading-relaxed", className)}
        {...rest}
      />
    </FieldWrapper>
  );
}

interface SelectProps extends Omit<ComponentProps<"select">, "id"> {
  label: string;
  error?: string;
  hint?: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  placeholder?: string;
}

export function Select({ label, error, hint, required, options, placeholder, className, ...rest }: SelectProps) {
  const id = useId();
  return (
    <FieldWrapper id={id} label={label} error={error} hint={hint} required={required}>
      <select
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(controlClasses(Boolean(error)), "pr-8", className)}
        {...rest}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}

/** Inline banner for form-level errors (e.g. "Email or password is incorrect"). */
export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
      {message}
    </div>
  );
}
