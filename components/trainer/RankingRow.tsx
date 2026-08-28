"use client";

import {
  formatMvpPoints,
  getMedalForRank,
  getMvpPlayerName,
  type MvpPlayerResult,
} from "./mvp-utils";

type Props = {
  result: MvpPlayerResult;
  selected: boolean;
  onSelect: (
    result: MvpPlayerResult,
  ) => void;
};

export default function RankingRow({
  result,
  selected,
  onSelect,
}: Props) {
  const isTopThree =
    result.rank >= 1 &&
    result.rank <= 3;

  return (
    <button
      type="button"
      onClick={() => onSelect(result)}
      aria-pressed={selected}
      className={[
        "flex w-full items-center gap-3 px-4 py-3 text-left transition",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue-100",
        selected
          ? "bg-blue-50"
          : "hover:bg-slate-50",
      ].join(" ")}
    >
      <span
        className={[
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          "text-sm font-black",
          isTopThree
            ? "bg-amber-50 text-lg"
            : "bg-slate-100 text-slate-600",
        ].join(" ")}
      >
        {getMedalForRank(result.rank)}
      </span>

      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 text-xs font-black text-white">
        {result.player.shirt_number !== null
          ? `#${result.player.shirt_number}`
          : "–"}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-black text-slate-950">
          {getMvpPlayerName(
            result.player,
          )}
        </span>

        <span className="mt-0.5 block text-[11px] font-semibold text-slate-500">
          {result.totalEvents} Aktionen
        </span>
      </span>

      <span className="shrink-0 text-right">
        <span
          className={[
            "block text-lg font-black",
            result.totalPoints > 0
              ? "text-green-700"
              : result.totalPoints < 0
                ? "text-red-700"
                : "text-slate-700",
          ].join(" ")}
        >
          {formatMvpPoints(
            result.totalPoints,
          )}
        </span>

        <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">
          Punkte
        </span>
      </span>

      <span
        className={[
          "ml-1 text-lg font-black",
          selected
            ? "text-blue-600"
            : "text-slate-300",
        ].join(" ")}
      >
        ›
      </span>
    </button>
  );
}