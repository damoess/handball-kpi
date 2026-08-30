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
    <div className="relative min-h-screen overflow-hidden bg-slate-100">
      {/* Echtes Handball-KPI-Logo in Originalfarben */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-24 top-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <img
          src="/icon.png"
          alt=""
          className="h-[700px] w-[700px] object-contain opacity-[0.24]"
        />
      </div>

      {/* Eigentliche App */}
      <main className="relative z-10 pb-24">
        <div className="mx-auto w-full max-w-[1500px] p-3 sm:p-4 lg:p-5">
          {children}
        </div>
      </main>

      <div className="relative z-20">
        <BottomNav />
      </div>
    </div>
  );
}
