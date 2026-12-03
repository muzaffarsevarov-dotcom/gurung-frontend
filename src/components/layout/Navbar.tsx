"use client";

import { ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { ButtonLink } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, hrefFor, isNavItemActive } from "./nav-items";

export function Logo() {
  return (
    <Link href="/board" className="flex min-h-[44px] items-center gap-2 rounded-lg font-bold text-slate-900">
      <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-base text-white">G</span>
      <span className="text-lg tracking-tight">Gurung</span>
    </Link>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  async function handleLogout() {
    setIsLoggingOut(true);
    await logout();
    setIsLoggingOut(false);
    setOpen(false);
    toast.info("You have been logged out.");
    router.push("/login");
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-[44px] items-center gap-2 rounded-lg px-1.5 hover:bg-slate-100 sm:px-2"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
        <span className="hidden max-w-[10rem] truncate text-sm font-medium text-slate-700 lg:block">{user.fullName}</span>
        <ChevronDown className="hidden size-4 text-slate-400 sm:block" aria-hidden />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-60 animate-[pop-in_120ms_ease-out] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
            <p className="truncate text-xs text-slate-500">@{user.username}</p>
          </div>
          <div className="my-1 h-px bg-slate-100" />
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm text-slate-700 hover:bg-slate-50"
          >
            <UserRound className="size-4" aria-hidden /> My profile
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-60"
          >
            <LogOut className="size-4" aria-hidden /> {isLoggingOut ? "Logging out…" : "Log out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { status, isAdmin } = useAuth();
  const isSignedIn = status === "authenticated";
  const desktopItems = NAV_ITEMS.filter((item) => item.href !== "/profile" && (item.href !== "/admin" || isAdmin));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Main">
          {desktopItems.map((item) => {
            const active = isNavItemActive(item, pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={hrefFor(item, isSignedIn)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
                  active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {item.label === "Create" ? "Create post" : item.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {status === "loading" ? (
            <Skeleton className="size-8 rounded-full" />
          ) : isSignedIn ? (
            <UserMenu />
          ) : (
            <>
              <ButtonLink
                href={pathname.startsWith("/login") ? "/login" : `/login?next=${encodeURIComponent(pathname)}`}
                variant="ghost"
                size="sm"
              >
                Log in
              </ButtonLink>
              <ButtonLink href="/signup" size="sm">
                Sign up
              </ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
