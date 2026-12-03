"use client";

import { MessageCircle } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChatDrawer } from "@/components/modals/ChatDrawer";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { PostSummary, UserSummary } from "@/types";

interface ChatButtonProps {
  recipient: UserSummary;
  post?: PostSummary | null;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  className?: string;
}

/**
 * Opens the in-app chat drawer pre-linked to the recipient (and post).
 * Guests are sent to login. If NEXT_PUBLIC_EXTERNAL_CHAT_URL is set, opens that link instead.
 * Renders nothing on your own posts/profile.
 */
export function ChatButton({ recipient, post = null, variant = "secondary", fullWidth, className }: ChatButtonProps) {
  const { user, status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (user?.id === recipient.id) return null;

  function handleClick() {
    if (status !== "authenticated") {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (api.chat.usesExternalChat()) {
      const text = post ? `Hi! I'm interested in your post “${post.title}” on Gurung.` : "Hi! I found you on Gurung.";
      window.open(
        api.chat.buildExternalChatUrl({ userId: recipient.id, postId: post?.id, text }),
        "_blank",
        "noopener,noreferrer",
      );
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <Button
        variant={variant}
        fullWidth={fullWidth}
        className={className}
        onClick={handleClick}
        leftIcon={<MessageCircle className="size-4" aria-hidden />}
      >
        Chat
      </Button>
      <ChatDrawer open={open} onClose={() => setOpen(false)} recipient={recipient} post={post} />
    </>
  );
}
