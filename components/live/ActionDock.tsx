"use client";

import { Button } from "@/components/ui/button";

import {
  getEventsForPosition,
  type LiveEventDefinition,
} from "@/lib/live-events";

import type { LivePlayer } from "./PlayerStatsRow";

const MATCH_SCORE_REQUEST_EVENT_NAME =
  "handball-opponent-score-request";

type MatchScoreRequestDetail = {
  matchId: string;
  delta: 1 | -1;
};

type Props = {
  matchId: string;
  selectedPlayer: LivePlayer | null;
  savingKey: string;
  lastEventAvailable: boolean;
  onSaveEvent: (
    player: LivePlayer,
    eventType: string,
  ) => void;
  onUndoLastEvent: () => void;
};

export default function ActionDock({
  matchId,
  selectedPlayer,
  savingKey,
  lastEventAvailable,
  onSaveEvent,
  onUndoLastEvent,
}: Props) {
  const actions = selectedPlayer
    ? getEventsForPosition(selectedPlayer.position)
    : [];

  if (!selectedPlayer) {
    return (
      <div className="flex h-8 items-center justify-center rounded-md bg-slate-50 px-3 min-[768px]:max-[1400px]:h-12 [@media(pointer:coarse)_and_(orientation:landscape)]:h-[72px]">
        <p className="text-[10px] font-semibold text-slate-500 min-[768px]:max-[1400px]:text-xs [@media(pointer:coarse)_and_(orientation:landscape)]:text-sm">
          Spielerin auswählen
        </p>
      </div>
    );
  }

  const playerName =
    `${selectedPlayer.first_name ?? ""} ${
      selectedPlayer.last_name ?? ""
    }`.trim() || "Unbekannte Spielerin";

  function handleAction(
    action: LiveEventDefinition,
  ) {
    if (action.type === "goal_conceded") {
      window.dispatchEvent(
        new CustomEvent<MatchScoreRequestDetail>(
          MATCH_SCORE_REQUEST_EVENT_NAME,
          {
            detail: {
              matchId,
              delta: 1,
            },
          },
        ),
      );

      return;
    }

    onSaveEvent(
      selectedPlayer!,
      action.type,
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5 min-[768px]:max-[1400px]:gap-2 [@media(pointer:coarse)_and_(orientation:landscape)]:mt-1 [@media(pointer:coarse)_and_(orientation:landscape)]:gap-2.5">
      <div className="w-40 shrink-0 border-r border-slate-200 pr-2 min-[768px]:max-[1400px]:w-44 min-[768px]:max-[1400px]:py-1 [@media(pointer:coarse)_and_(orientation:landscape)]:w-48 [@media(pointer:coarse)_and_(orientation:landscape)]:py-2">
        <p className="text-[6px] font-black uppercase tracking-[0.14em] text-slate-400 min-[768px]:max-[1400px]:text-[7px] [@media(pointer:coarse)_and_(orientation:landscape)]:text-[8px]">
          Ausgewählt
        </p>

        <p className="truncate text-[11px] font-black leading-tight text-slate-950 min-[768px]:max-[1400px]:text-[13px] [@media(pointer:coarse)_and_(orientation:landscape)]:text-[15px]">
          #{selectedPlayer.shirt_number ?? "–"}{" "}
          {playerName}
        </p>

        <p className="truncate text-[7px] font-semibold leading-none text-slate-500 min-[768px]:max-[1400px]:text-[9px] [@media(pointer:coarse)_and_(orientation:landscape)]:text-[10px]">
          {selectedPlayer.position ?? "Keine Position"}
        </p>
      </div>

      <div className="grid min-w-0 flex-1 grid-flow-col auto-cols-fr gap-1 min-[768px]:max-[1400px]:gap-1.5 [@media(pointer:coarse)_and_(orientation:landscape)]:gap-2">
        {actions.map((action) => {
          const key =
            `${selectedPlayer.id}-${action.type}`;

          const isSaving = savingKey === key;

          return (
            <Button
              key={action.type}
              type="button"
              variant="secondary"
              disabled={savingKey !== ""}
              onClick={() =>
                handleAction(action)
              }
              title={action.label}
              className={[
                "h-8 min-w-0 rounded-md border px-1 py-0",
                "flex-row gap-1",
                "text-[9px] font-black leading-none",
                "min-[768px]:max-[1400px]:h-12",
                "min-[768px]:max-[1400px]:rounded-lg",
                "min-[768px]:max-[1400px]:text-[11px]",
                "[@media(pointer:coarse)_and_(orientation:landscape)]:h-[72px]",
                "[@media(pointer:coarse)_and_(orientation:landscape)]:rounded-xl",
                "[@media(pointer:coarse)_and_(orientation:landscape)]:px-1.5",
                "[@media(pointer:coarse)_and_(orientation:landscape)]:text-[14px]",
                "[@media(pointer:coarse)_and_(orientation:landscape)]:gap-1.5",
                getButtonClass(action),
              ].join(" ")}
            >
              <span
                className={[
                  "shrink-0 text-[13px] leading-none",
                  "min-[768px]:max-[1400px]:text-[17px]",
                  action.type === "miss"
                    ? "[@media(pointer:coarse)_and_(orientation:landscape)]:text-[17px]"
                    : "[@media(pointer:coarse)_and_(orientation:landscape)]:text-[23px]",
                ].join(" ")}
              >
                {action.icon}
              </span>

              <span
                className={[
                  "min-w-0 truncate leading-none",
                  action.type === "miss"
                    ? "[@media(pointer:coarse)_and_(orientation:landscape)]:text-[11px]"
                    : action.type === "steal"
                      ? "[@media(pointer:coarse)_and_(orientation:landscape)]:text-[11px]"
                    : "",
                ].join(" ")}
              >
                {isSaving
                  ? "..."
                  : action.shortLabel}
              </span>
            </Button>
          );
        })}
      </div>

      <Button
        type="button"
        variant="danger"
        onClick={onUndoLastEvent}
        disabled={
          !lastEventAvailable ||
          savingKey !== ""
        }
        className="h-8 w-24 shrink-0 rounded-md px-1.5 text-[9px] font-black min-[768px]:max-[1400px]:h-12 min-[768px]:max-[1400px]:w-28 min-[768px]:max-[1400px]:rounded-lg min-[768px]:max-[1400px]:text-[11px] [@media(pointer:coarse)_and_(orientation:landscape)]:h-[72px] [@media(pointer:coarse)_and_(orientation:landscape)]:w-36 [@media(pointer:coarse)_and_(orientation:landscape)]:rounded-xl [@media(pointer:coarse)_and_(orientation:landscape)]:text-[14px]"
      >
        {savingKey === "undo" ? (
          "..."
        ) : (
          <span className="flex items-center gap-1 [@media(pointer:coarse)_and_(orientation:landscape)]:gap-1.5">
            <span className="text-[12px] leading-none min-[768px]:max-[1400px]:text-[16px] [@media(pointer:coarse)_and_(orientation:landscape)]:text-[20px]">
              ↩
            </span>

            <span>Rückgängig</span>
          </span>
        )}
      </Button>
    </div>
  );
}

function getButtonClass(
  action: LiveEventDefinition,
): string {
  if (action.type === "yellow_card") {
    return [
      "border-yellow-300",
      "bg-yellow-100",
      "text-yellow-950",
      "hover:bg-yellow-200",
    ].join(" ");
  }

  if (action.type === "two_minutes") {
    return [
      "border-orange-300",
      "bg-orange-100",
      "text-orange-950",
      "hover:bg-orange-200",
    ].join(" ");
  }

  if (action.type === "red_card") {
    return [
      "border-red-300",
      "bg-red-100",
      "text-red-900",
      "hover:bg-red-200",
    ].join(" ");
  }

  switch (action.category) {
    case "positive":
      return [
        "border-green-200",
        "bg-green-50",
        "text-green-950",
        "hover:bg-green-100",
      ].join(" ");

    case "negative":
      return [
        "border-red-200",
        "bg-red-50",
        "text-red-950",
        "hover:bg-red-100",
      ].join(" ");

    case "penalty":
      return [
        "border-amber-200",
        "bg-amber-50",
        "text-amber-950",
        "hover:bg-amber-100",
      ].join(" ");

    default:
      return [
        "border-slate-200",
        "bg-slate-100",
        "text-slate-950",
        "hover:bg-slate-200",
      ].join(" ");
  }
}
