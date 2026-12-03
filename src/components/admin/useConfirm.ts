"use client";

import { useState } from "react";
import type { ButtonVariant } from "@/components/ui/Button";

export interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  /** Defaults to "danger". */
  confirmVariant?: ButtonVariant;
  run: () => Promise<void>;
}

/** Holds one pending confirmation and runs it with a loading flag. */
export function useConfirm() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  async function confirm() {
    if (!pending || isRunning) return;
    setIsRunning(true);
    try {
      await pending.run();
      setPending(null);
    } finally {
      setIsRunning(false);
    }
  }

  return { pending, ask: setPending, close: () => !isRunning && setPending(null), confirm, isRunning };
}
