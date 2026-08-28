"use client";

import {
  useMemo,
} from "react";

import type {
  PlayerSummary,
} from "../../page";

import type {
  DefenseRankingKey,
  PlayerDisplayMode,
} from "./FieldPlayers";

import RankingBadge from "./RankingBadge";

export default function DefenseTable({
  players,
  displayMode,
  rankingKey,
}: {
  players: PlayerSummary[];
  displayMode: PlayerDisplayMode;
  rankingKey: DefenseRankingKey;
}) {
  const rankedPlayers = useMemo(
    () =>
      [...players].sort(
        (first, second) =>
          compareDefenseRanking(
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
              Ballgewinne
            </th>

            <th className="px-3 py-2 text-center">
              Blocks
            </th>

            <th className="px-3 py-2 text-center">
              2 Min.
            </th>

            <th className="px-3 py-2 text-center">
              Gelb
            </th>

            <th className="px-3 py-2 text-center">
              Rot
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

                <Cell
                  value={formatMetric(
                    summary.steals,
                    summary.appearances,
                    displayMode,
                  )}
                  positive
                />

                <Cell
                  value={formatMetric(
                    summary.blocks,
                    summary.appearances,
                    displayMode,
                  )}
                  positive
                />

                <Cell
                  value={formatMetric(
                    summary.twoMinutes,
                    summary.appearances,
                    displayMode,
                  )}
                  discipline={
                    summary.twoMinutes > 0
                  }
                />

                <Cell
                  value={formatMetric(
                    summary.yellowCards,
                    summary.appearances,
                    displayMode,
                  )}
                  discipline={
                    summary.yellowCards > 0
                  }
                />

                <Cell
                  value={formatMetric(
                    summary.redCards,
                    summary.appearances,
                    displayMode,
                  )}
                  discipline={
                    summary.redCards > 0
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

function compareDefenseRanking(
  first: PlayerSummary,
  second: PlayerSummary,
  rankingKey: DefenseRankingKey,
  displayMode: PlayerDisplayMode,
): number {
  const firstValue =
    getDefenseRankingValue(
      first,
      rankingKey,
      displayMode,
    );

  const secondValue =
    getDefenseRankingValue(
      second,
      rankingKey,
      displayMode,
    );

  if (firstValue !== secondValue) {
    const lowerIsBetter =
      rankingKey ===
        "twoMinutes" ||
      rankingKey ===
        "yellowCards" ||
      rankingKey ===
        "redCards";

    return lowerIsBetter
      ? firstValue - secondValue
      : secondValue - firstValue;
  }

  return getPlayerName(first).localeCompare(
    getPlayerName(second),
    "de",
  );
}

function getDefenseRankingValue(
  summary: PlayerSummary,
  rankingKey: DefenseRankingKey,
  displayMode: PlayerDisplayMode,
): number {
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
  positive = false,
  discipline = false,
}: {
  value: string;
  positive?: boolean;
  discipline?: boolean;
}) {
  const numericValue =
    Number(
      value.replace(",", "."),
    );

  return (
    <td
      className={[
        "px-3 py-2 text-center font-bold tabular-nums",
        discipline &&
        numericValue > 0
          ? "text-red-600"
          : positive &&
              numericValue > 0
            ? "text-emerald-600"
            : "text-slate-700",
      ].join(" ")}
    >
      {value}
    </td>
  );
}
