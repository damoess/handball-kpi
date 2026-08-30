"use client";

import { useState } from "react";

type Props = {
  values: {
    goalsPerGame: number;
    shotPercentage: number;
    assistsPerGame: number;
    turnoversPerGame: number;
    savesPerGame: number;
    goalsConcededPerGame: number;
  };
  totals: {
    goals: number;
    attempts: number;
    assists: number;
    turnovers: number;
    saves: number;
    goalsConceded: number;
  };
  positionGoals?: {
    wing: number;
    backcourt: number;
    pivot: number;
  };
};

type DisplayMode =
  | "total"
  | "average";

export default function TeamKpis({
  values,
  totals,
  positionGoals = {
    wing: 0,
    backcourt: 0,
    pivot: 0,
  },
}: Props) {
  const [displayMode, setDisplayMode] =
    useState<DisplayMode>("total");

  const showAverage =
    displayMode === "average";

  const items = [
    {
      label: "Tore",
      value: showAverage
        ? format(values.goalsPerGame)
        : formatTotal(totals.goals),
      detail: showAverage
        ? "Ø pro Spiel"
        : "Gesamt",
    },
    {
      label: "Wurfquote",
      value: `${format(
        values.shotPercentage,
      )} %`,
      detail: `${totals.goals}/${totals.attempts} Würfe`,
    },
    {
      label: "Assists",
      value: showAverage
        ? format(values.assistsPerGame)
        : formatTotal(totals.assists),
      detail: showAverage
        ? "Ø pro Spiel"
        : "Gesamt",
    },
    {
      label: "Techn. Fehler",
      value: showAverage
        ? format(values.turnoversPerGame)
        : formatTotal(totals.turnovers),
      detail: showAverage
        ? "Ø pro Spiel"
        : "Gesamt",
    },
    {
      label: "Paraden",
      value: showAverage
        ? format(values.savesPerGame)
        : formatTotal(totals.saves),
      detail: showAverage
        ? "Ø pro Spiel"
        : "Gesamt",
    },
    {
      label: "Gegentore",
      value: showAverage
        ? format(
            values.goalsConcededPerGame,
          )
        : formatTotal(
            totals.goalsConceded,
          ),
      detail: showAverage
        ? "Ø pro Spiel"
        : "Gesamt",
    },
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
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-slate-200 px-3 py-2">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.1em] text-slate-400">
            Mannschafts-KPIs
          </p>
        </div>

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

      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 md:grid-cols-3 xl:grid-cols-6 xl:divide-y-0">
        {items.map((item) => (
          <div
            key={item.label}
            className="min-w-0 px-3 py-3"
          >
            <p className="text-[9px] font-black uppercase tracking-[0.08em] text-slate-400">
              {item.label}
            </p>

            <p className="mt-1 text-xl font-black leading-none tabular-nums text-slate-950">
              {item.value}
            </p>

            <p className="mt-1 truncate text-[10px] text-slate-400">
              {item.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-200 px-3 py-3">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.08em] text-slate-400">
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
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black text-slate-700">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[9px] font-semibold text-slate-400">
                    {formatTotal(item.goals)} Tore
                  </p>
                </div>

                <p className="text-lg font-black leading-none tabular-nums text-slate-950">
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
