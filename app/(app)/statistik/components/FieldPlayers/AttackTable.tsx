"use client";

import {
  useMemo,
} from "react";

import type {
  PlayerSummary,
} from "../../page";

import type {
  AttackRankingKey,
  PlayerDisplayMode,
} from "./FieldPlayers";

import QuoteBadge from "./QuoteBadge";
import RankingBadge from "./RankingBadge";

export default function AttackTable({
  players,
  displayMode,
  rankingKey,
}: {
  players: PlayerSummary[];
  displayMode: PlayerDisplayMode;
  rankingKey: AttackRankingKey;
}) {
  const rankedPlayers = useMemo(
    () =>
      [...players].sort(
        (first, second) =>
          compareAttackRanking(
            first,
            second,
            rankingKey,
            displayMode,
          ),
      ),
    [
      players,
      rankingKey,
      displayMode,
    ],
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left text-[10px] font-black uppercase tracking-[0.08em] text-slate-500">
            <th className="w-12 px-3 py-2 text-center">
              #
            </th>

            <th className="min-w-[240px] px-3 py-2">
              Spielerin
            </th>

            <th className="px-3 py-2 text-center">
              Sp.
            </th>

            <th className="px-3 py-2 text-center">
              Tore
            </th>

            <th className="px-3 py-2 text-center">
              Quote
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
          {rankedPlayers.map(
            (summary, index) => (
              <tr
                key={summary.player.id}
                className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50"
              >
                <td className="px-3 py-2 text-center">
                  <RankingBadge
                    position={index + 1}
                  />
                </td>

                <td className="px-3 py-2 font-black text-slate-900">
                  {summary.player.first_name}{" "}
                  {summary.player.last_name}
                </td>

                <Cell
                  value={`${summary.appearances}`}
                />

                <td className="px-3 py-2 text-center font-black tabular-nums text-slate-950">
                  {formatMetric(
                    summary.goals,
                    summary.appearances,
                    displayMode,
                  )}
                </td>

                <td className="px-3 py-2 text-center">
                  <QuoteBadge
                    goals={summary.goals}
                    misses={summary.misses}
                    percentage={
                      summary.shotPercentage
                    }
                  />
                </td>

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
                  emphasis={
                    summary.turnovers > 0
                      ? "negative"
                      : "neutral"
                  }
                />
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

function compareAttackRanking(
  first: PlayerSummary,
  second: PlayerSummary,
  rankingKey: AttackRankingKey,
  displayMode: PlayerDisplayMode,
): number {
  const firstValue =
    getAttackRankingValue(
      first,
      rankingKey,
      displayMode,
    );

  const secondValue =
    getAttackRankingValue(
      second,
      rankingKey,
      displayMode,
    );

  if (firstValue !== secondValue) {
    const lowerIsBetter =
      rankingKey === "turnovers";

    return lowerIsBetter
      ? firstValue - secondValue
      : secondValue - firstValue;
  }

  return getPlayerName(first).localeCompare(
    getPlayerName(second),
    "de",
  );
}

function getAttackRankingValue(
  summary: PlayerSummary,
  rankingKey: AttackRankingKey,
  displayMode: PlayerDisplayMode,
): number {
  if (
    rankingKey ===
    "shotPercentage"
  ) {
    return summary.shotPercentage;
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
  displayMode: PlayerDisplayMode,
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

function getPlayerName(
  summary: PlayerSummary,
): string {
  return `${summary.player.first_name} ${summary.player.last_name}`.trim();
}

function Cell({
  value,
  emphasis = "neutral",
}: {
  value: string;
  emphasis?:
    | "neutral"
    | "negative";
}) {
  return (
    <td
      className={[
        "px-3 py-2 text-center font-bold tabular-nums",
        emphasis === "negative"
          ? "text-red-600"
          : "text-slate-700",
      ].join(" ")}
    >
      {value}
    </td>
  );
}
