"use client";

import Link from "next/link";

import type {
  DashboardMatch,
} from "./dashboard-types";
import {
  formatMatchDate,
} from "./dashboard-types";

export default function NextMatchWidget({
  match,
  loading,
}: {
  match: DashboardMatch | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-sm font-bold text-slate-400">
          Nächstes Spiel wird geladen …
        </p>
      </section>
    );
  }

  if (!match) {
    return (
      <section className="flex min-h-28 items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
            Nächstes Spiel
          </p>

          <h2 className="mt-1 text-xl font-black text-slate-950">
            Noch kein Spiel geplant
          </h2>

          <p className="mt-1 text-sm font-semibold text-slate-500">
            Lege das nächste Spiel deiner Mannschaft an.
          </p>
        </div>

        <Link
          href="/spiele"
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800"
        >
          Spiel anlegen
        </Link>
      </section>
    );
  }

  const isHome =
    match.is_home ??
    match.home ??
    true;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
            Nächstes Spiel
          </p>

          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.08em] text-slate-600">
            {isHome
              ? "🏠 Heim"
              : "🚌 Auswärts"}
          </span>

          {match.competition ? (
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.08em] text-blue-700">
              🏆 {match.competition}
            </span>
          ) : null}
        </div>

        <Link
          href={`/spiele/${match.id}`}
          className="text-xs font-black text-slate-500 transition hover:text-slate-950"
        >
          Spiel öffnen →
        </Link>
      </div>

      <div className="flex min-h-24 items-center justify-between gap-5 px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-2xl font-black tracking-tight text-slate-950">
            Gegen {match.opponent}
          </h2>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold text-slate-500">
            <span>
              📅{" "}
              {formatMatchDate(
                match.match_date,
              )}
            </span>

            {match.location ? (
              <span>
                📍 {match.location}
              </span>
            ) : null}
          </div>
        </div>

        <div className="hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-2xl text-white sm:flex">
          🏐
        </div>
      </div>
    </section>
  );
}
