"use client";

import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  action?: ReactNode;
};

export default function PageHeader({
  title,
  subtitle,
  onBack,
  backLabel = "Zurück",
  action,
}: PageHeaderProps) {
  return (
    <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className={[
                "inline-flex items-center gap-2 rounded-xl px-3 py-2",
                "text-sm font-black text-slate-700 transition",
                "hover:bg-slate-100 hover:text-slate-950",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200",
              ].join(" ")}
            >
              <span aria-hidden="true">
                ←
              </span>

              <span>{backLabel}</span>
            </button>
          ) : null}

          <div className={onBack ? "mt-4" : ""}>
            <h1 className="text-2xl font-black text-slate-950 sm:text-3xl">
              {title}
            </h1>

            {subtitle ? (
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        {action ? (
          <div className="shrink-0">
            {action}
          </div>
        ) : null}
      </div>
    </header>
  );
}