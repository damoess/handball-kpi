"use client";

import RankingRow from "./RankingRow";

import type { MvpPlayerResult } from "./mvp-utils";

type Props = {
  title: string;
  icon: string;
  description: string;
  results: MvpPlayerResult[];
  selectedPlayerId: string | null;
  onSelect: (
    result: MvpPlayerResult,
  ) => void;
};

export default function RankingGroup({
  title,
  icon,
  description,
  results,
  selectedPlayerId,
  onSelect,
}: Props) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-2xl shadow-sm">
            {icon}
          </span>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-black text-slate-950">
              {title}
            </h3>

            <p className="text-xs text-slate-500">
              {description}
            </p>
          </div>

          <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-black text-slate-600 shadow-sm">
            {results.length}
          </span>
        </div>
      </div>

      {results.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {results.map((result) => (
            <RankingRow
              key={result.player.id}
              result={result}
              selected={
                selectedPlayerId ===
                result.player.id
              }
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : (
        <div className="p-6 text-center text-sm text-slate-500">
          In dieser Spielergruppe sind noch
          keine Spieler vorhanden.
        </div>
      )}
    </section>
  );
}