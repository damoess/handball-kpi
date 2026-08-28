"use client";

import {
  useMemo,
  useState,
} from "react";

import type {
  PlayerSummary,
} from "../../page";

import AttackTable from "./AttackTable";
import DefenseTable from "./DefenseTable";
import PlayerTabs from "./PlayerTabs";

export type FieldView =
  | "attack"
  | "defense";

export type PlayerDisplayMode =
  | "total"
  | "average";

export type AttackRankingKey =
  | "goals"
  | "shotPercentage"
  | "assists"
  | "turnovers";

export type DefenseRankingKey =
  | "steals"
  | "blocks"
  | "twoMinutes"
  | "yellowCards"
  | "redCards";

export default function FieldPlayers({
  players,
  loading,
}: {
  players: PlayerSummary[];
  loading: boolean;
}) {
  const [view, setView] =
    useState<FieldView>("attack");

  const [
    displayMode,
    setDisplayMode,
  ] =
    useState<PlayerDisplayMode>(
      "total",
    );

  const [
    attackRankingKey,
    setAttackRankingKey,
  ] =
    useState<AttackRankingKey>(
      "goals",
    );

  const [
    defenseRankingKey,
    setDefenseRankingKey,
  ] =
    useState<DefenseRankingKey>(
      "steals",
    );

  const fieldPlayers = useMemo(
    () =>
      players.filter(
        (summary) =>
          summary.player.position
            ?.trim()
            .toUpperCase() !== "TW",
      ),
    [players],
  );

  const currentRankingValue =
    view === "attack"
      ? attackRankingKey
      : defenseRankingKey;

  function handleRankingChange(
    value: string,
  ) {
    if (view === "attack") {
      setAttackRankingKey(
        value as AttackRankingKey,
      );
    } else {
      setDefenseRankingKey(
        value as DefenseRankingKey,
      );
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span
            aria-hidden="true"
            className="text-lg leading-none"
          >
            👥
          </span>

          <h2 className="truncate text-base font-black text-slate-950">
            Feldspieler
          </h2>

          <select
            value={currentRankingValue}
            onChange={(event) =>
              handleRankingChange(
                event.target.value,
              )
            }
            disabled={loading}
            aria-label="Ranking-KPI auswählen"
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-black text-slate-700 outline-none transition focus:border-slate-400"
          >
            {view === "attack" ? (
              <>
                <option value="goals">
                  Ranking: Tore
                </option>
                <option value="shotPercentage">
                  Ranking: Wurfquote
                </option>
                <option value="assists">
                  Ranking: Assists
                </option>
                <option value="turnovers">
                  Ranking: Techn. Fehler
                </option>
              </>
            ) : (
              <>
                <option value="steals">
                  Ranking: Ballgewinne
                </option>
                <option value="blocks">
                  Ranking: Blocks
                </option>
                <option value="twoMinutes">
                  Ranking: 2 Min.
                </option>
                <option value="yellowCards">
                  Ranking: Gelb
                </option>
                <option value="redCards">
                  Ranking: Rot
                </option>
              </>
            )}
          </select>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-3">
          {!loading ? (
            <span className="hidden text-xs font-bold text-slate-400 sm:inline">
              {fieldPlayers.length} Feldspielerinnen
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

          <PlayerTabs
            value={view}
            onChange={setView}
          />
        </div>
      </div>

      {loading ? (
        <div className="px-4 py-8 text-center text-sm font-semibold text-slate-500">
          Spielerwerte werden geladen …
        </div>
      ) : fieldPlayers.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">
          Für diese Auswahl sind noch keine Feldspielerwerte vorhanden.
        </div>
      ) : view === "attack" ? (
        <AttackTable
          players={fieldPlayers}
          displayMode={displayMode}
          rankingKey={attackRankingKey}
        />
      ) : (
        <DefenseTable
          players={fieldPlayers}
          displayMode={displayMode}
          rankingKey={defenseRankingKey}
        />
      )}
    </section>
  );
}
