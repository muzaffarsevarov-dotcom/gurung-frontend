"use client";

import { Suspense } from "react";
import { ChatView } from "@/components/chat/ChatView";
import { RequireAuth } from "@/components/layout/RequireAuth";
import { PageSpinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";

function ChatContent() {
  const { user } = useAuth();
  if (!user) return null;
  return <ChatView user={user} />;
}

export default function ChatPage() {
  return (
    <RequireAuth>
      <Suspense fallback={<PageSpinner />}>
        <ChatContent />
      </Suspense>
    </RequireAuth>
  );
}
