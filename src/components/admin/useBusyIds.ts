"use client";

import { useState } from "react";

/** Tracks which rows have a request in flight, so each row's buttons can't be double-submitted. */
export function useBusyIds() {
  const [busy, setBusy] = useState<ReadonlySet<string>>(() => new Set());

  async function run(id: string, task: () => Promise<void>) {
    if (busy.has(id)) return;
    setBusy((previous) => new Set(previous).add(id));
    try {
      await task();
    } finally {
      setBusy((previous) => {
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
    }
  }

  return { isBusy: (id: string) => busy.has(id), run };
}
