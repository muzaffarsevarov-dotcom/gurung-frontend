"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/Field";
import { Spinner } from "@/components/ui/Spinner";

/** Search box + result count shared by Posts and Users management. */
export function AdminSearch({
  label,
  placeholder,
  value,
  onChange,
  total,
  noun,
  isBusy,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  total: number | undefined;
  noun: [singular: string, plural: string];
  isBusy: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="sm:w-96">
        <Input
          label={label}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          leftIcon={<Search className="size-4" aria-hidden />}
          autoComplete="off"
        />
      </div>
      <p className="flex min-h-[24px] items-center gap-2 text-sm text-slate-500" aria-live="polite">
        {isBusy ? <Spinner className="size-4" /> : null}
        {total === undefined ? "" : `${total} ${total === 1 ? noun[0] : noun[1]}`}
      </p>
    </div>
  );
}
