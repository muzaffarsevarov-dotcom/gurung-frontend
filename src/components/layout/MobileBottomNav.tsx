"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, hrefFor, isNavItemActive } from "./nav-items";

/** Fixed bottom navigation for phones: Board, Create, Chat, Profile, Admin. */
export function MobileBottomNav() {
  const pathname = usePathname();
  const { status } = useAuth();
  const isSignedIn = status === "authenticated";

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={hrefFor(item, isSignedIn)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                  active ? "text-indigo-600" : "text-slate-500 hover:text-slate-800",
                )}
              >
                <Icon className={cn("size-6", item.href === "/posts/create" && !active && "text-indigo-600")} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
