import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <>
      <Loader2 className={cn("size-5 animate-spin", className)} aria-hidden />
      {label ? <span className="sr-only">{label}</span> : null}
    </>
  );
}

export function PageSpinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500" role="status">
      <Spinner className="size-6 text-indigo-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
