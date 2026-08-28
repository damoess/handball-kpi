"use client";

import Link from "next/link";

const actions = [
  { label: "Neues Spiel", href: "/spiele", symbol: "+" },
  { label: "Spieler", href: "/spieler", symbol: "♙" },
  { label: "Spiele", href: "/spiele", symbol: "▣" },
  { label: "Statistik", href: "/statistik", symbol: "▥" },
  { label: "Einstellungen", href: "/settings", symbol: "⚙" },
];

export default function QuickActionsWidget() {
  return (
    <section className="flex gap-3">
      {actions.map((action, index) => (
        <Link
          key={`${action.href}-${action.label}`}
          href={action.href}
          className="group flex min-h-20 min-w-0 flex-1 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span
            className={[
              "flex size-9 shrink-0 items-center justify-center rounded-xl text-lg font-black",
              index === 0
                ? "bg-blue-50 text-blue-600"
                : index === 1
                  ? "bg-sky-50 text-sky-600"
                  : index === 2
                    ? "bg-emerald-50 text-emerald-600"
                    : index === 3
                      ? "bg-orange-50 text-orange-600"
                      : "bg-slate-100 text-slate-700",
            ].join(" ")}
          >
            {action.symbol}
          </span>

          <span className="truncate">
            {action.label}
          </span>
        </Link>
      ))}
    </section>
  );
}
