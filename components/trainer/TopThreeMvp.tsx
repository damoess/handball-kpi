"use client";

import {
  formatMvpPoints,
  getMvpPlayerName,
  type MvpPlayerResult,
} from "./mvp-utils";

type Props = {
  results: MvpPlayerResult[];
  selectedPlayerId: string | null;
  onSelect: (
    result: MvpPlayerResult,
  ) => void;
};

export default function TopThreeMvp({
  results,
  selectedPlayerId,
  onSelect,
}: Props) {
  const topThree = [...results]
    .sort((first, second) => {
      if (
        second.totalPoints !==
        first.totalPoints
      ) {
        return (
          second.totalPoints -
          first.totalPoints
        );
      }

      if (
        second.totalEvents !==
        first.totalEvents
      ) {
        return (
          second.totalEvents -
          first.totalEvents
        );
      }

      return getMvpPlayerName(
        first.player,
      ).localeCompare(
        getMvpPlayerName(
          second.player,
        ),
        "de",
      );
    })
    .slice(0, 3);

  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-gradient-to-r from-slate-950 to-slate-800 px-5 py-5 text-white sm:px-7">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
          Schnellübersicht
        </p>

        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-black">
              Top 3 MVP
            </h3>

            <p className="mt-1 text-sm text-slate-300">
              Die drei besten Spieler nach
              aktueller Gesamtwertung.
            </p>
          </div>

          <span className="rounded-xl bg-white/10 px-3 py-2 text-xs font-black text-slate-200">
            🏆 MVP-Ranking
          </span>
        </div>
      </div>

      {topThree.length > 0 ? (
        <div className="grid gap-3 p-4 md:grid-cols-3 sm:p-5">
          {topThree.map(
            (result, index) => (
              <TopThreeCard
                key={result.player.id}
                result={result}
                place={index + 1}
                selected={
                  selectedPlayerId ===
                  result.player.id
                }
                onSelect={onSelect}
              />
            ),
          )}
        </div>
      ) : (
        <div className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
            🏆
          </div>

          <h4 className="mt-4 text-base font-black text-slate-900">
            Noch keine MVP-Daten
          </h4>

          <p className="mt-1 text-sm text-slate-500">
            Sobald Spieler und Aktionen
            vorhanden sind, erscheint hier
            automatisch die Top 3.
          </p>
        </div>
      )}
    </section>
  );
}

type TopThreeCardProps = {
  result: MvpPlayerResult;
  place: number;
  selected: boolean;
  onSelect: (
    result: MvpPlayerResult,
  ) => void;
};

function TopThreeCard({
  result,
  place,
  selected,
  onSelect,
}: TopThreeCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(result)}
      aria-pressed={selected}
      className={[
        "relative overflow-hidden rounded-2xl border p-4 text-left transition",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100",
        selected
          ? "border-blue-300 bg-blue-50 shadow-md"
          : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white hover:shadow-md",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={[
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-sm",
            getPlaceClasses(place),
          ].join(" ")}
        >
          {getPlaceMedal(place)}
        </span>

        <span className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-slate-500 shadow-sm">
          Platz {place}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 text-xs font-black text-white">
          {result.player.shirt_number !==
          null
            ? `#${result.player.shirt_number}`
            : "–"}
        </span>

        <div className="min-w-0">
          <p className="truncate text-sm font-black text-slate-950">
            {getMvpPlayerName(
              result.player,
            )}
          </p>

          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
            {result.playerGroup ===
            "goalkeeper"
              ? "Torhüter"
              : "Feldspieler"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-200 pt-3">
        <div>
          <p
            className={[
              "text-2xl font-black leading-none",
              result.totalPoints > 0
                ? "text-green-700"
                : result.totalPoints < 0
                  ? "text-red-700"
                  : "text-slate-800",
            ].join(" ")}
          >
            {formatMvpPoints(
              result.totalPoints,
            )}
          </p>

          <p className="mt-1 text-[10px] font-black uppercase tracking-wide text-slate-400">
            MVP-Punkte
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm font-black text-slate-700">
            {result.totalEvents}
          </p>

          <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Aktionen
          </p>
        </div>
      </div>

      <span
        className={[
          "absolute bottom-3 right-3 text-lg font-black",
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

function getPlaceMedal(
  place: number,
): string {
  if (place === 1) {
    return "🥇";
  }

  if (place === 2) {
    return "🥈";
  }

  return "🥉";
}

function getPlaceClasses(
  place: number,
): string {
  if (place === 1) {
    return "bg-amber-100";
  }

  if (place === 2) {
    return "bg-slate-200";
  }

  return "bg-orange-100";
}