import { CheckCircle2, EyeOff, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { cn, formatRelativeTime, pluralize } from "@/lib/utils";
import { CATEGORY_LABELS, FORMAT_LABELS, type Post } from "@/types";
import { CATEGORY_TONES } from "./post-meta";

/** Compact post row used on profile pages. */
export function PostListItem({ post, className }: { post: Post; className?: string }) {
  return (
    <Link
      href={`/posts/${post.id}`}
      className={cn(
        "block rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:border-slate-300 hover:shadow-sm",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={CATEGORY_TONES[post.category]}>{CATEGORY_LABELS[post.category]}</Badge>
        <Badge tone="slate" icon={<MapPin className="size-3" aria-hidden />}>
          {FORMAT_LABELS[post.format]}
        </Badge>
        {post.visibility === "hidden" ? (
          <Badge tone="rose" icon={<EyeOff className="size-3" aria-hidden />}>
            Hidden by moderators
          </Badge>
        ) : null}
        {post.hasApplied ? (
          <Badge tone="emerald" icon={<CheckCircle2 className="size-3" aria-hidden />}>
            Applied
          </Badge>
        ) : null}
      </div>
      <h3 className="mt-2 line-clamp-2 font-semibold break-words text-slate-900">{post.title}</h3>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Users className="size-3.5" aria-hidden />
          {pluralize(post.applicantsCount, "applicant")}
        </span>
        <span>{formatRelativeTime(post.createdAt)}</span>
      </div>
    </Link>
  );
}
