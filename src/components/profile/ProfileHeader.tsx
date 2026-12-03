import { CalendarDays, MapPin, Send, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { formatDate, telegramUrl } from "@/lib/utils";
import type { PublicUser } from "@/types";

interface ProfileHeaderProps {
  user: PublicUser;
  /** Buttons shown next to the name (Edit, or Chat/Report/Block). */
  actions?: ReactNode;
}

export function ProfileHeader({ user, actions }: ProfileHeaderProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar name={user.fullName} src={user.avatarUrl} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold break-words text-slate-900 sm:text-2xl">{user.fullName}</h1>
            {user.role === "admin" ? (
              <Badge tone="indigo" icon={<ShieldCheck className="size-3" aria-hidden />}>
                Admin
              </Badge>
            ) : null}
            {user.status === "suspended" ? <Badge tone="rose">Suspended</Badge> : null}
          </div>
          <p className="text-sm text-slate-500">@{user.username}</p>
          {user.headline ? <p className="mt-1 font-medium text-slate-700">{user.headline}</p> : null}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            {user.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden /> {user.location}
              </span>
            ) : null}
            {user.telegram ? (
              <a
                href={telegramUrl(user.telegram)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1 text-indigo-600 hover:text-indigo-700 sm:min-h-0"
              >
                <Send className="size-4" aria-hidden /> {user.telegram}
              </a>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-4" aria-hidden /> Joined {formatDate(user.createdAt)}
            </span>
          </div>
        </div>
        {actions ? <div className="flex flex-wrap gap-2 sm:justify-end">{actions}</div> : null}
      </div>

      {user.bio ? <p className="mt-4 text-sm leading-relaxed break-words whitespace-pre-line text-slate-700">{user.bio}</p> : null}

      {user.skills.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Skills">
          {user.skills.map((skill) => (
            <li key={skill} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              {skill}
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:max-w-xs">
        <div>
          <dt className="text-xs text-slate-500">Posts</dt>
          <dd className="text-lg font-semibold text-slate-900">{user.postsCount}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Applications</dt>
          <dd className="text-lg font-semibold text-slate-900">{user.applicationsCount}</dd>
        </div>
      </dl>
    </section>
  );
}
