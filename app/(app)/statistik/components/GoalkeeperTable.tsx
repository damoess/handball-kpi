"use client";

import {
  useMemo,
  useState,
} from "react";

import type {
  PlayerSummary,
} from "../page";

type DisplayMode =
  | "total"
  | "average";

type RankingKey =
  | "saves"
  | "savePercentage"
  | "goalsConceded"
  | "penaltySaves"
  | "assists"
  | "turnovers";

export default function GoalkeeperTable({
  players,
  loading,
}: {
  players: PlayerSummary[];
  loading: boolean;
}) {
  const [
    displayMode,
    setDisplayMode,
  ] =
    useState<DisplayMode>(
      "total",
    );

  const [
    rankingKey,
    setRankingKey,
  ] =
    useState<RankingKey>(
      "saves",
    );

  const goalkeepers = useMemo(
    () =>
      players.filter(
        (summary) =>
          summary.player.position
            ?.trim()
            .toUpperCase() === "TW",
      ),
    [players],
  );

  const rankedGoalkeepers = useMemo(
    () =>
      [...goalkeepers].sort(
        (first, second) =>
          compareGoalkeepers(
            first,
            second,
            rankingKey,
            displayMode,
          ),
      ),
    [
      goalkeepers,
      rankingKey,
      displayMode,
    ],
  );

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span
            aria-hidden="true"
            className="text-lg leading-none"
          >
            🧤
          </span>

          <h2 className="truncate text-base font-black text-slate-950">
            Torhüterinnen
          </h2>

          <select
            value={rankingKey}
            onChange={(event) =>
              setRankingKey(
                event.target.value as RankingKey,
              )
            }
            disabled={loading}
            aria-label="Torhüter-Ranking auswählen"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-black text-slate-700 outline-none transition focus:border-slate-400"
          >
            <option value="saves">
              Ranking: Paraden
            </option>
            <option value="savePercentage">
              Ranking: Quote
            </option>
            <option value="goalsConceded">
              Ranking: Gegentore
            </option>
            <option value="penaltySaves">
              Ranking: 7m-Paraden
            </option>
            <option value="assists">
              Ranking: Assists
            </option>
            <option value="turnovers">
              Ranking: Techn. Fehler
            </option>
          </select>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-3">
          {!loading ? (
            <span className="hidden text-xs font-bold text-slate-400 sm:inline">
              {goalkeepers.length} TW
            </span>
          ) : null}

          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() =>
                setDisplayMode("total")
              }
              className={[
                "rounded-md px-3 py-1 text-[10px] font-black transition",
                displayMode === "total"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-500 hover:text-slate-800",
              ].join(" ")}
            >
              Gesamt
            </button>

            <button
              type="button"
              onClick={() =>
                setDisplayMode(
                  "average",
                )
              }
              className={[
                "rounded-md px-3 py-1 text-[10px] font-black transition",
                displayMode === "average"
                  ? "bg-white text-slate-950 shadow-sm"
                  : "text-slate-500 hover:text-slate-800",
              ].join(" ")}
            >
              Ø pro Spiel
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="px-4 py-8 text-center text-sm font-semibold text-slate-500">
          Torhüterwerte werden geladen …
        </div>
      ) : rankedGoalkeepers.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">
          Für diese Auswahl sind noch keine Torhüterinnen vorhanden.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
                <th className="w-12 px-3 py-2 text-center">
                  #
                </th>

                <th className="min-w-[240px] px-4 py-2">
                  Torhüterin
                </th>

                <th className="px-3 py-2 text-center">
                  Sp.
                </th>

                <th className="px-3 py-2 text-center">
                  Paraden
                </th>

                <th className="px-3 py-2 text-center">
                  Quote
                </th>

                <th className="px-3 py-2 text-center">
                  Gegentore
                </th>

                <th className="px-3 py-2 text-center">
                  7m-Paraden
                </th>

                <th className="px-3 py-2 text-center">
                  Assists
                </th>

                <th className="px-3 py-2 text-center">
                  Techn. Fehler
                </th>
              </tr>
            </thead>

            <tbody>
              {rankedGoalkeepers.map(
                (summary, index) => (
                  <tr
                    key={
                      summary.player.id
                    }
                    className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50"
                  >
                    <td className="px-3 py-2.5 text-center">
                      <RankingBadge
                        position={index + 1}
                      />
                    </td>

                    <td className="px-4 py-2.5 font-black text-slate-900">
                      {
                        summary.player
                          .first_name
                      }{" "}
                      {
                        summary.player
                          .last_name
                      }
                    </td>

                    <Cell
                      value={`${summary.appearances}`}
                    />

                    <Cell
                      value={formatMetric(
                        getTotalSaves(summary),
                        summary.appearances,
                        displayMode,
                      )}
                      strong
                    />

                    <td className="px-3 py-2.5 text-center">
                      <SaveQuote
                        saves={getTotalSaves(
                          summary,
                        )}
                        goalsConceded={
                          summary.goalsConceded
                        }
                        percentage={
                          getTotalSavePercentage(
                            summary,
                          )
                        }
                      />
                    </td>

                    <Cell
                      value={formatMetric(
                        summary.goalsConceded,
                        summary.appearances,
                        displayMode,
                      )}
                    />

                    <Cell
                      value={formatMetric(
                        summary.penaltySaves,
                        summary.appearances,
                        displayMode,
                      )}
                      positive
                    />

                    <Cell
                      value={formatMetric(
                        summary.assists,
                        summary.appearances,
                        displayMode,
                      )}
                    />

                    <Cell
                      value={formatMetric(
                        summary.turnovers,
                        summary.appearances,
                        displayMode,
                      )}
                      negative={
                        summary.turnovers > 0
                      }
                    />
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function compareGoalkeepers(
  first: PlayerSummary,
  second: PlayerSummary,
  rankingKey: RankingKey,
  displayMode: DisplayMode,
): number {
  const firstValue =
    getRankingValue(
      first,
      rankingKey,
      displayMode,
    );

  const secondValue =
    getRankingValue(
      second,
      rankingKey,
      displayMode,
    );

  if (firstValue !== secondValue) {
    const lowerIsBetter =
      rankingKey ===
        "goalsConceded" ||
      rankingKey ===
        "turnovers";

    return lowerIsBetter
      ? firstValue - secondValue
      : secondValue - firstValue;
  }

  return getPlayerName(first).localeCompare(
    getPlayerName(second),
    "de",
  );
}

function getRankingValue(
  summary: PlayerSummary,
  rankingKey: RankingKey,
  displayMode: DisplayMode,
): number {
  if (
    rankingKey ===
    "savePercentage"
  ) {
    return getTotalSavePercentage(
      summary,
    );
  }

  if (rankingKey === "saves") {
    const total =
      getTotalSaves(summary);

    if (displayMode === "total") {
      return total;
    }

    return summary.appearances > 0
      ? total / summary.appearances
      : 0;
  }

  const total =
    summary[rankingKey];

  if (displayMode === "total") {
    return total;
  }

  return summary.appearances > 0
    ? total / summary.appearances
    : 0;
}

function formatMetric(
  total: number,
  appearances: number,
  displayMode: DisplayMode,
): string {
  if (displayMode === "total") {
    return new Intl.NumberFormat(
      "de-DE",
      {
        maximumFractionDigits: 0,
      },
    ).format(total);
  }

  const average =
    appearances > 0
      ? total / appearances
      : 0;

  return new Intl.NumberFormat(
    "de-DE",
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    },
  ).format(average);
}

function RankingBadge({
  position,
}: {
  position: number;
}) {
  if (position === 1) {
    return <span>🥇</span>;
  }

  if (position === 2) {
    return <span>🥈</span>;
  }

  if (position === 3) {
    return <span>🥉</span>;
  }

  return (
    <span className="text-xs font-black text-slate-400">
      {position}
    </span>
  );
}

function Cell({
  value,
  strong = false,
  positive = false,
  negative = false,
}: {
  value: string;
  strong?: boolean;
  positive?: boolean;
  negative?: boolean;
}) {
  const numericValue =
    Number(
      value.replace(",", "."),
    );

  return (
    <td
      className={[
        "px-3 py-2.5 text-center tabular-nums",
        strong
          ? "font-black text-slate-950"
          : negative &&
              numericValue > 0
            ? "font-bold text-red-600"
            : positive &&
                numericValue > 0
              ? "font-black text-blue-700"
              : "font-bold text-slate-700",
      ].join(" ")}
    >
      {value}
    </td>
  );
}

function SaveQuote({
  saves,
  goalsConceded,
  percentage,
}: {
  saves: number;
  goalsConceded: number;
  percentage: number;
}) {
  if (
    saves + goalsConceded ===
    0
  ) {
    return (
      <span className="font-bold text-slate-400">
        –
      </span>
    );
  }

  const className =
    percentage >= 40
      ? "bg-emerald-50 text-emerald-700"
      : percentage >= 30
        ? "bg-lime-50 text-lime-700"
        : percentage >= 20
          ? "bg-amber-50 text-amber-700"
          : "bg-red-50 text-red-700";

  return (
    <span
      className={[
        "inline-flex min-w-16 items-center justify-center rounded-full px-2 py-1",
        "text-xs font-black tabular-nums",
        className,
      ].join(" ")}
    >
      {format(percentage)} %
    </span>
  );
}

function getTotalSaves(
  summary: PlayerSummary,
): number {
  return (
    summary.saves +
    summary.penaltySaves
  );
}

function getTotalSavePercentage(
  summary: PlayerSummary,
): number {
  const saves =
    getTotalSaves(summary);

  const shots =
    saves +
    summary.goalsConceded;

  return shots > 0
    ? (saves / shots) * 100
    : 0;
}

function getPlayerName(
  summary: PlayerSummary,
): string {
  return `${summary.player.first_name} ${summary.player.last_name}`.trim();
}

function format(
  value: number,
): string {
  return new Intl.NumberFormat(
    "de-DE",
    {
      maximumFractionDigits: 1,
    },
  ).format(value);
}
