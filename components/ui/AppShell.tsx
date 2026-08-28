"use client";

import type { ReactNode } from "react";

import BottomNav from "@/components/app/BottomNav";

type AppShellProps = {
  children: ReactNode;
};

export default function AppShell({
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-100">
      <main className="pb-24">
        <div className="mx-auto w-full max-w-[1500px] p-3 sm:p-4 lg:p-5">
          {children}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
