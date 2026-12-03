import { LayoutGrid, MessageCircle, PlusCircle, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra path prefixes that mark this item as active. */
  match: string[];
  requiresAuth: boolean;
}

/** Shared by the desktop Navbar and the mobile bottom bar. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/board", label: "Board", icon: LayoutGrid, match: ["/board", "/posts/"], requiresAuth: false },
  { href: "/posts/create", label: "Create", icon: PlusCircle, match: ["/posts/create"], requiresAuth: true },
  { href: "/chat", label: "Chat", icon: MessageCircle, match: ["/chat"], requiresAuth: true },
  { href: "/profile", label: "Profile", icon: UserRound, match: ["/profile"], requiresAuth: true },
  { href: "/admin", label: "Admin", icon: ShieldCheck, match: ["/admin"], requiresAuth: true },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.href === "/board" && pathname.startsWith("/posts/create")) return false;
  return item.match.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
}

/** Guests are sent to /login first, then back to where they were going. */
export function hrefFor(item: NavItem, isSignedIn: boolean): string {
  if (!item.requiresAuth || isSignedIn) return item.href;
  return `/login?next=${encodeURIComponent(item.href)}`;
}
