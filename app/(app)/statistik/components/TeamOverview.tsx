"use client";

import { useState } from "react";

type Props = {
  attack: {
    goalsPerGame: number;
    shotPercentage: number;
    assistsPerGame: number;
    turnoversPerGame: number;
  };
  defense: {
    goalsAgainstPerGame: number;
    savesPerGame: number;
    stealsPerGame: number;
    blocksPerGame: number;
  };
  totals: {
    goals: number;
    attempts: number;
    assists: number;
    turnovers: number;
    saves: number;
    steals: number;
    blocks: number;
    goalsAgainst: number;
  };
  positionGoals?: {
    wing: number;
    backcourt: number;
    pivot: number;
  };
  loading: boolean;
};

type DisplayMode =
  | "total"
  | "average";

export default function TeamOverview({
  attack,
  defense,
  totals,
  positionGoals = {
    wing: 0,
    backcourt: 0,
    pivot: 0,
  },
  loading,
}: Props) {
  const [displayMode, setDisplayMode] =
    useState<DisplayMode>("total");

  const showAverage =
    displayMode === "average";

  const columns = [
    [
      {
        icon: "🥅",
        label: "Tore",
        value: showAverage
          ? format(attack.goalsPerGame)
          : formatTotal(totals.goals),
      },
      {
        icon: "🎯",
        label: "Wurfquote",
        value: `${format(
          attack.shotPercentage,
        )} %`,
      },
      {
        icon: "🤝",
        label: "Assists",
        value: showAverage
          ? format(
              attack.assistsPerGame,
            )
          : formatTotal(
              totals.assists,
            ),
      },
    ],
    [
      {
        icon: "🔄",
        label: "Techn. Fehler",
        value: showAverage
          ? format(
              attack.turnoversPerGame,
            )
          : formatTotal(
              totals.turnovers,
            ),
      },
      {
        icon: "🛡️",
        label: "Gegentore",
        value: showAverage
          ? format(
              defense.goalsAgainstPerGame,
            )
          : formatTotal(
              totals.goalsAgainst,
            ),
      },
      {
        icon: "🧤",
        label: "Paraden",
        value: showAverage
          ? format(
              defense.savesPerGame,
            )
          : formatTotal(
              totals.saves,
            ),
      },
    ],
    [
      {
        icon: "✋",
        label: "Ballgewinne",
        value: showAverage
          ? format(
              defense.stealsPerGame,
            )
          : formatTotal(
              totals.steals,
            ),
      },
      {
        icon: "🚧",
        label: "Blocks",
        value: showAverage
          ? format(
              defense.blocksPerGame,
            )
          : formatTotal(
              totals.blocks,
            ),
      },
    ],
  ];

  const groupedGoalTotal =
    positionGoals.wing +
    positionGoals.backcourt +
    positionGoals.pivot;

  const positionItems = [
    {
      label: "Außen",
      goals: positionGoals.wing,
      percentage: getPercentage(
        positionGoals.wing,
        groupedGoalTotal,
      ),
    },
    {
      label: "Rückraum",
      goals: positionGoals.backcourt,
      percentage: getPercentage(
        positionGoals.backcourt,
        groupedGoalTotal,
      ),
    },
    {
      label: "Kreis",
      goals: positionGoals.pivot,
      percentage: getPercentage(
        positionGoals.pivot,
        groupedGoalTotal,
      ),
    },
  ];

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-slate-200 px-4 py-2">
        <h2 className="text-sm font-black text-slate-950">
          Mannschafts-KPIs
        </h2>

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
              setDisplayMode("average")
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

      {loading ? (
        <div className="px-4 py-8 text-center text-sm font-semibold text-slate-500">
          Mannschaftswerte werden geladen …
        </div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(260px, 1fr))",
            }}
          >
            {columns.map(
              (column, columnIndex) => (
                <div
                  key={columnIndex}
                  className={[
                    "px-4 py-2",
                    columnIndex > 0
                      ? "border-l border-slate-200"
                      : "",
                  ].join(" ")}
                >
                  {column.map(
                    (item, itemIndex) => (
                      <div
                        key={item.label}
                        className={[
                          "flex min-h-12 items-center justify-between gap-4 py-2",
                          itemIndex > 0
                            ? "border-t border-slate-100"
                            : "",
                        ].join(" ")}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="text-base leading-none"
                          >
                            {item.icon}
                          </span>

                          <span className="truncate text-sm font-bold text-slate-700">
                            {item.label}
                          </span>
                        </div>

                        <span className="shrink-0 text-lg font-black tabular-nums text-slate-950">
                          {item.value}
                        </span>
                      </div>
                    ),
                  )}
                </div>
              ),
            )}
          </div>

          <div className="border-t border-slate-200 px-4 py-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.08em] text-slate-400">
                  Torverteilung nach Position
                </p>

                <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
                  Anteil an den Feldspielertoren
                </p>
              </div>

              <p className="text-[10px] font-black tabular-nums text-slate-400">
                {formatTotal(groupedGoalTotal)} Tore
              </p>
            </div>

            <div className="grid gap-2 md:grid-cols-3">
              {positionItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                >
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-black text-slate-700">
                        {item.label}
                      </p>

                      <p className="mt-0.5 text-[9px] font-semibold text-slate-400">
                        {formatTotal(item.goals)} Tore
                      </p>
                    </div>

                    <p className="text-xl font-black leading-none tabular-nums text-slate-950">
                      {format(item.percentage)} %
                    </p>
                  </div>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-slate-900 transition-[width]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            0,
                            item.percentage,
                          ),
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function getPercentage(
  value: number,
  total: number,
): number {
  if (total <= 0) {
    return 0;
  }

  return (value / total) * 100;
}

function format(value: number): string {
  return new Intl.NumberFormat(
    "de-DE",
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    },
  ).format(value);
}

function formatTotal(
  value: number,
): string {
  return new Intl.NumberFormat(
    "de-DE",
    {
      maximumFractionDigits: 0,
    },
  ).format(value);
}
