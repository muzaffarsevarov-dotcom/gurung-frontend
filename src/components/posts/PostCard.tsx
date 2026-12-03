import { CheckCircle2, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { formatRelativeTime, pluralize, truncate } from "@/lib/utils";
import { CATEGORY_LABELS, FORMAT_LABELS, type Post } from "@/types";
import { CATEGORY_TONES, FORMAT_TONES } from "./post-meta";

/** Board card. The whole card opens the post; the author link stays separately clickable. */
export function PostCard({ post }: { post: Post }) {
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition-shadow focus-within:ring-2 focus-within:ring-indigo-500/30 hover:border-slate-300 hover:shadow-md sm:p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={CATEGORY_TONES[post.category]}>{CATEGORY_LABELS[post.category]}</Badge>
        <Badge tone={FORMAT_TONES[post.format]} icon={<MapPin className="size-3" aria-hidden />}>
          {FORMAT_LABELS[post.format]}
        </Badge>
        {post.hasApplied ? (
          <Badge tone="emerald" icon={<CheckCircle2 className="size-3" aria-hidden />} className="ml-auto">
            Applied
          </Badge>
        ) : null}
      </div>

      <h2 className="mt-3 text-base leading-snug font-semibold break-words text-slate-900 group-hover:text-indigo-700">
        <Link href={`/posts/${post.id}`} className="after:absolute after:inset-0 after:rounded-xl focus:outline-none">
          {post.title}
        </Link>
      </h2>
      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed break-words text-slate-600">
        {truncate(post.description.replace(/\s+/g, " "), 220)}
      </p>

      {post.compensation ? (
        <p className="mt-3 truncate text-sm font-medium text-slate-800" title={post.compensation}>
          {post.compensation}
        </p>
      ) : null}

      {post.tags.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
          {post.tags.slice(0, 4).map((tag) => (
            <li key={tag} className="max-w-full truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              #{tag}
            </li>
          ))}
          {post.tags.length > 4 ? <li className="px-1 text-xs text-slate-400">+{post.tags.length - 4}</li> : null}
        </ul>
      ) : null}

      <div className="min-h-4 flex-1" aria-hidden />
      <div className="flex items-center gap-3 border-t border-slate-100 pt-3">
        <Link
          href={`/users/${post.author.id}`}
          className="relative z-10 flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-lg hover:text-indigo-700"
        >
          <Avatar name={post.author.fullName} src={post.author.avatarUrl} size="sm" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-slate-800">{post.author.fullName}</span>
            <span className="block truncate text-xs text-slate-500">{formatRelativeTime(post.createdAt)}</span>
          </span>
        </Link>
        <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
          <Users className="size-3.5" aria-hidden />
          {pluralize(post.applicantsCount, "applicant")}
        </span>
      </div>
    </article>
  );
}
