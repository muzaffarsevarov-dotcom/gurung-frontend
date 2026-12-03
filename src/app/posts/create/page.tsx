"use client";

import { RequireAuth } from "@/components/layout/RequireAuth";
import { CreatePostForm } from "@/components/posts/CreatePostForm";

export default function CreatePostPage() {
  return (
    <RequireAuth>
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Create a post</h1>
          <p className="mt-1 text-sm text-slate-500">It goes live on the Board as soon as you publish.</p>
        </div>
        <CreatePostForm />
      </div>
    </RequireAuth>
  );
}
