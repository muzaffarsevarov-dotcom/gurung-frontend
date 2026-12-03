import type { Metadata } from "next";
import { PostDetailView } from "@/components/posts/PostDetailView";

export const metadata: Metadata = { title: "Post" };

export default async function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PostDetailView postId={decodeURIComponent(id)} />;
}
