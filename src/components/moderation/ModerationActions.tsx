"use client";

import { Ban, Flag, ShieldOff } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BlockConfirmModal } from "@/components/modals/BlockConfirmModal";
import { ReportModal, type ReportTarget } from "@/components/modals/ReportModal";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { UserSummary } from "@/types";

interface ModerationActionsProps {
  /** The user who can be blocked (post author or profile owner). */
  user: UserSummary;
  /** What the Report button reports: the post or the user. */
  reportTarget: ReportTarget;
  isBlocked: boolean;
  onBlockedChange: (blocked: boolean) => void;
  className?: string;
}

/** Report + Block buttons. Hidden on your own content; guests are sent to login. */
export function ModerationActions({ user, reportTarget, isBlocked, onBlockedChange, className }: ModerationActionsProps) {
  const { user: viewer, status } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [isUnblocking, setIsUnblocking] = useState(false);

  if (viewer?.id === user.id) return null;

  function requireLogin(): boolean {
    if (status === "authenticated") return true;
    router.push(`/login?next=${encodeURIComponent(pathname)}`);
    return false;
  }

  async function handleUnblock() {
    if (isUnblocking) return;
    setIsUnblocking(true);
    try {
      await api.moderation.unblock(user.id);
      onBlockedChange(false);
      toast.success(`${user.fullName} is unblocked`);
    } catch (error) {
      toast.error("Could not unblock", getErrorMessage(error));
    } finally {
      setIsUnblocking(false);
    }
  }

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <Button
        variant="danger-outline"
        onClick={() => requireLogin() && setReportOpen(true)}
        leftIcon={<Flag className="size-4" aria-hidden />}
      >
        Report
      </Button>
      {isBlocked ? (
        <Button
          variant="secondary"
          onClick={handleUnblock}
          isLoading={isUnblocking}
          disabled={isUnblocking}
          leftIcon={<ShieldOff className="size-4" aria-hidden />}
        >
          Unblock
        </Button>
      ) : (
        <Button
          variant="danger-outline"
          onClick={() => requireLogin() && setBlockOpen(true)}
          leftIcon={<Ban className="size-4" aria-hidden />}
        >
          Block
        </Button>
      )}
      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} target={reportTarget} />
      <BlockConfirmModal
        open={blockOpen}
        onClose={() => setBlockOpen(false)}
        user={user}
        onBlocked={() => onBlockedChange(true)}
      />
    </div>
  );
}
