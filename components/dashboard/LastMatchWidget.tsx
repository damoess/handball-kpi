"use client";

import Link from "next/link";

import type {
  DashboardMatch,
} from "./dashboard-types";

import {
  getOpponentScore,
  getOwnScore,
  getResult,
} from "./dashboard-types";

export default function LastMatchWidget({
  match,
}: {
  match: DashboardMatch | null;
}) {
  if (!match) {
    return (
      <section className="h-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">
          Letztes Spiel
        </p>

        <p className="mt-3 font-black text-slate-950">
          Noch kein Ergebnis
        </p>
      </section>
    );
  }

  const result =
    getResult(match);

  const ownScore =
    getOwnScore(match);

  const opponentScore =
    getOpponentScore(match);

  const label =
    result === "win"
      ? "Sieg"
      : result === "draw"
        ? "Remis"
        : "Niederlage";

  const resultClass =
    result === "win"
      ? "text-emerald-600"
      : result === "draw"
        ? "text-amber-600"
        : "text-red-500";

  return (
    <Link
      href={`/spiele/${match.id}`}
      className="block h-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">
          Letztes Spiel
        </p>

        <span
          className={[
            "text-xs font-black uppercase",
            resultClass,
          ].join(" ")}
        >
          {label}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="truncate text-sm font-black text-slate-700">
          {match.opponent}
        </p>

        <p className="text-2xl font-black tabular-nums text-slate-950">
          {ownScore}:{opponentScore}
        </p>
      </div>
    </Link>
  );
}
