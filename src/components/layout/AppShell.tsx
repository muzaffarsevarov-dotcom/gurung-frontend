"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { MobileBottomNav } from "./MobileBottomNav";
import { Navbar } from "./Navbar";

/** App-wide providers + chrome: sticky top bar, page container, phone bottom bar. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <div className="flex min-h-dvh flex-col overflow-x-clip">
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 md:pb-12">
            {children}
          </main>
          <MobileBottomNav />
        </div>
      </AuthProvider>
    </ToastProvider>
  );
}
