"use client";

import {
  useMemo,
  useState,
} from "react";

type RankingMetric =
  | "kpi"
  | "goals"
  | "assists"
  | "shotPercentage"
  | "steals"
  | "blocks"
  | "turnovers"
  | "twoMinutes";

type RankingPlayer = {
  id: string;
  name: string;
  kpi: number;
  goals: number;
  assists: number;
  shotPercentage: number;
  steals: number;
  blocks: number;
  turnovers: number;
  twoMinutes: number;
};

const metricOptions: Array<{
  value: RankingMetric;
  label: string;
  suffix?: string;
  lowerIsBetter?: boolean;
}> = [
  {
    value: "kpi",
    label: "Gesamt KPI",
    suffix: "KPI",
  },
  {
    value: "goals",
    label: "Tore",
  },
  {
    value: "assists",
    label: "Assists",
  },
  {
    value: "shotPercentage",
    label: "Wurfquote",
    suffix: "%",
  },
  {
    value: "steals",
    label: "Ballgewinne",
  },
  {
    value: "blocks",
    label: "Blocks",
  },
  {
    value: "turnovers",
    label: "Tech. Fehler",
    lowerIsBetter: true,
  },
  {
    value: "twoMinutes",
    label: "2 Minuten",
    lowerIsBetter: true,
  },
];

const demoPlayers: RankingPlayer[] = [
  {
    id: "1",
    name: "Leila Mössinger",
    kpi: 128,
    goals: 47,
    assists: 19,
    shotPercentage: 78,
    steals: 14,
    blocks: 8,
    turnovers: 6,
    twoMinutes: 2,
  },
  {
    id: "2",
    name: "Julie Dreher",
    kpi: 113,
    goals: 41,
    assists: 23,
    shotPercentage: 82,
    steals: 11,
    blocks: 5,
    turnovers: 4,
    twoMinutes: 1,
  },
  {
    id: "3",
    name: "Martha Behringer",
    kpi: 97,
    goals: 39,
    assists: 17,
    shotPercentage: 74,
    steals: 16,
    blocks: 9,
    turnovers: 8,
    twoMinutes: 3,
  },
];

export default function PlayerRankingWidget() {
  const [metric, setMetric] =
    useState<RankingMetric>("kpi");

  const selectedMetric =
    metricOptions.find(
      (option) =>
        option.value === metric,
    ) ?? metricOptions[0];

  const ranking = useMemo(() => {
    return [...demoPlayers].sort(
      (first, second) => {
        const firstValue =
          first[metric];

        const secondValue =
          second[metric];

        if (
          selectedMetric.lowerIsBetter
        ) {
          return (
            firstValue -
            secondValue
          );
        }

        return (
          secondValue -
          firstValue
        );
      },
    );
  }, [
    metric,
    selectedMetric.lowerIsBetter,
  ]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
            Player Ranking
          </p>
        </div>

        <select
          value={metric}
          onChange={(event) =>
            setMetric(
              event.target
                .value as RankingMetric,
            )
          }
          className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
          aria-label="Ranking-Kennzahl auswählen"
        >
          {metricOptions.map(
            (option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ),
          )}
        </select>
      </div>

      <div className="mt-3 divide-y divide-slate-100">
        {ranking
          .slice(0, 3)
          .map(
            (
              player,
              index,
            ) => (
              <div
                key={player.id}
                className="flex min-h-10 items-center gap-3 py-2"
              >
                <span
                  aria-hidden="true"
                  className="w-6 shrink-0 text-base"
                >
                  {index === 0
                    ? "🥇"
                    : index === 1
                      ? "🥈"
                      : "🥉"}
                </span>

                <p className="min-w-0 flex-1 truncate text-sm font-black text-slate-900">
                  {player.name}
                </p>

                <p className="shrink-0 text-sm font-black tabular-nums text-slate-950">
                  {formatValue(
                    player[metric],
                    selectedMetric.suffix,
                  )}
                </p>
              </div>
            ),
          )}
      </div>
    </section>
  );
}

function formatValue(
  value: number,
  suffix?: string,
) {
  if (suffix === "%") {
    return `${value} %`;
  }

  if (suffix) {
    return `${value} ${suffix}`;
  }

  return String(value);
}
