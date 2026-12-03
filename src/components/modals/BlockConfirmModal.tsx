"use client";

import { Ban } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { FormAlert } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import { api, getErrorMessage } from "@/lib/api";
import type { BlockRecord, UserSummary } from "@/types";

interface BlockConfirmModalProps {
  open: boolean;
  onClose: () => void;
  user: UserSummary;
  onBlocked: (record: BlockRecord) => void;
}

export function BlockConfirmModal({ open, onClose, user, onBlocked }: BlockConfirmModalProps) {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const record = await api.moderation.block(user.id);
      toast.success(`${user.fullName} is blocked`, "You can unblock them in Profile → Blocked Users.");
      onBlocked(record);
      onClose();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      preventClose={isSubmitting}
      size="sm"
      title={`Block ${user.fullName}?`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting} data-autofocus>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirm}
            isLoading={isSubmitting}
            disabled={isSubmitting}
            leftIcon={<Ban className="size-4" aria-hidden />}
          >
            {isSubmitting ? "Blocking…" : "Block"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormAlert message={error} />
        <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
          <Avatar name={user.fullName} src={user.avatarUrl} />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{user.fullName}</p>
            <p className="truncate text-sm text-slate-500">@{user.username}</p>
          </div>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-600">
          <li>Their posts disappear from your Board right away.</li>
          <li>Neither of you can message the other.</li>
          <li>They are not told that you blocked them.</li>
        </ul>
        <p className="text-sm text-slate-500">You can unblock them any time from Profile → Blocked Users.</p>
      </div>
    </Modal>
  );
}
