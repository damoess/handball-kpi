"use client";

import type {
  DashboardMatch,
} from "./dashboard-types";

import {
  getOpponentScore,
  getOwnScore,
  getResult,
} from "./dashboard-types";

export default function SeasonWidget({
  matches,
}: {
  matches: DashboardMatch[];
}) {
  let wins = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;

  matches.forEach((match) => {
    const result =
      getResult(match);

    if (result === "win") {
      wins += 1;
    }

    if (result === "loss") {
      losses += 1;
    }

    goalsFor +=
      getOwnScore(match);

    goalsAgainst +=
      getOpponentScore(match);
  });

  return (
    <section className="h-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-black uppercase tracking-wider text-slate-400">
        Saison
      </p>

      <div className="mt-3 grid grid-cols-4 gap-2">
        <Stat
          value={matches.length}
          label="Sp."
        />

        <Stat
          value={wins}
          label="S"
        />

        <Stat
          value={losses}
          label="N"
        />

        <Stat
          value={`${goalsFor}:${goalsAgainst}`}
          label="Tore"
        />
      </div>
    </section>
  );
}

function Stat({
  value,
  label,
}: {
  value: number | string;
  label: string;
}) {
  return (
    <div>
      <p className="text-lg font-black tabular-nums text-slate-950">
        {value}
      </p>

      <p className="text-xs font-black uppercase text-slate-400">
        {label}
      </p>
    </div>
  );
}
