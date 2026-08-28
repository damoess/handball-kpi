"use client";

import type {
  DashboardMatch,
  MatchResult,
} from "./dashboard-types";
import {
  getResult,
} from "./dashboard-types";

export default function FormWidget({
  matches,
}: {
  matches: DashboardMatch[];
}) {
  const results =
    matches
      .slice(0, 5)
      .map(getResult);

  const wins =
    results.filter(
      (result) =>
        result === "win",
    ).length;

  return (
    <section className="h-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">
          Form
        </p>

        <p className="text-sm font-black text-slate-950">
          {results.length
            ? `${wins} Siege`
            : "–"}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {results.map(
          (result, index) => (
            <ResultDot
              key={`${result}-${index}`}
              result={result}
            />
          ),
        )}

        {Array.from({
          length:
            Math.max(
              0,
              5 - results.length,
            ),
        }).map((_, index) => (
          <span
            key={`empty-${index}`}
            className="h-4 w-4 rounded-full border-2 border-slate-200"
          />
        ))}
      </div>
    </section>
  );
}

function ResultDot({
  result,
}: {
  result: MatchResult;
}) {
  const className =
    result === "win"
      ? "bg-emerald-500"
      : result === "draw"
        ? "bg-amber-400"
        : "bg-red-500";

  return (
    <span
      className={[
        "h-4 w-4 rounded-full",
        className,
      ].join(" ")}
    />
  );
}
