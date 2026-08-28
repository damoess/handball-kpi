"use client";

import { ReactNode } from "react";

type ProfileHeaderProps = {
  initials: string;
  title: string;
  subtitle: string;
  plan?: string;
  action?: ReactNode;
};

export default function ProfileHeader({
  initials,
  title,
  subtitle,
  plan,
  action,
}: ProfileHeaderProps) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-slate-950 text-2xl font-black text-cyan-400 shadow-lg">
            {initials}
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-3xl font-black text-slate-950">
              {title}
            </h1>

            <p className="mt-1 truncate text-slate-500">
              {subtitle}
            </p>

            {plan && (
              <span className="mt-3 inline-flex rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-700">
                {plan}
              </span>
            )}
          </div>
        </div>

        {action && (
          <div className="shrink-0">
            {action}
          </div>
        )}
      </div>
    </section>
  );
}