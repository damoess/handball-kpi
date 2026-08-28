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
  loading: boolean;
};

type DisplayMode =
  | "total"
  | "average";

export default function TeamOverview({
  attack,
  defense,
  totals,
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
      )}
    </section>
  );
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
