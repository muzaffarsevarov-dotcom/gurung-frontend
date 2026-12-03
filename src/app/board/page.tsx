import type { Metadata } from "next";
import { Suspense } from "react";
import { BoardView } from "@/components/board/BoardView";
import { PostGridSkeleton } from "@/components/posts/PostGridSkeleton";

export const metadata: Metadata = { title: "Board" };

export default function BoardPage() {
  return (
    <Suspense fallback={<PostGridSkeleton />}>
      <BoardView />
    </Suspense>
  );
}
