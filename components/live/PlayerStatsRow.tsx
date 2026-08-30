"use client";

import { isGoalkeeper } from "@/lib/live-events";

export type LivePlayer = {
  id: string;
  team_id: string;
  first_name: string | null;
  last_name: string | null;
  shirt_number: number | null;
  position: string | null;
};

type Props = {
  player: LivePlayer;
  selected: boolean;
  activeGoalkeeper?: boolean;
  countEvent: (
    playerId: string,
    eventType: string,
  ) => number;
  onSelect: (player: LivePlayer) => void;
};

type StatTone =
  | "default"
  | "yellow"
  | "warning"
  | "danger";

type StatItem = {
  label: string;
  title: string;
  value: number | string;
  tone?: StatTone;
};

export default function PlayerStatsRow({
  player,
  selected,
  activeGoalkeeper = false,
  countEvent,
  onSelect,
}: Props) {
  const goalkeeper = isGoalkeeper(
    player.position,
  );

  const fullName =
    `${player.first_name ?? ""} ${
      player.last_name ?? ""
    }`.trim() || "Unbekannte Spielerin";

  const shirtNumber =
    player.shirt_number !== null
      ? `#${player.shirt_number}`
      : "#–";

  const position =
    player.position?.trim() || "–";

  const yellowCards = countEvent(
    player.id,
    "yellow_card",
  );

  const twoMinutes = Math.min(
    countEvent(player.id, "two_minutes"),
    3,
  );

  const redCards = countEvent(
    player.id,
    "red_card",
  );

  const stats = goalkeeper
    ? getGoalkeeperStats(
        player.id,
        countEvent,
      )
    : getFieldPlayerStats(
        player.id,
        countEvent,
      );

  const playerStatusClass =
    getPlayerStatusClass({
      selected,
      activeGoalkeeper,
      yellowCards,
      twoMinutes,
      redCards,
    });

  if (goalkeeper) {
    return (
      <button
        type="button"
        onClick={() => onSelect(player)}
        aria-pressed={selected}
        className={[
          "flex h-[34px] w-full min-w-0 items-center gap-1 rounded-md px-1.5 text-left transition [@media(pointer:coarse)_and_(orientation:landscape)]:h-[62px] [@media(pointer:coarse)_and_(orientation:landscape)]:flex-col [@media(pointer:coarse)_and_(orientation:landscape)]:items-stretch [@media(pointer:coarse)_and_(orientation:landscape)]:justify-center [@media(pointer:coarse)_and_(orientation:landscape)]:gap-1 [@media(pointer:coarse)_and_(orientation:landscape)]:px-2 [@media(pointer:coarse)_and_(orientation:landscape)]:py-1",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400",
          playerStatusClass,
        ].join(" ")}
      >
        <div className="min-w-0 flex-1 [@media(pointer:coarse)_and_(orientation:landscape)]:w-full [@media(pointer:coarse)_and_(orientation:landscape)]:flex-none">
          <div className="flex min-w-0 items-center gap-1">
            <span className="shrink-0 text-[11px] font-black leading-none [@media(pointer:coarse)_and_(orientation:landscape)]:text-[13px]">
              {shirtNumber}
            </span>

            <span className="truncate text-[11px] font-black leading-none [@media(pointer:coarse)_and_(orientation:landscape)]:text-[13px]">
              {fullName}
            </span>

            <PlayerPenaltyIndicators
              yellowCards={yellowCards}
              twoMinutes={twoMinutes}
              redCards={redCards}
            />
          </div>

          <p className="mt-1 truncate text-[8px] font-semibold leading-none text-slate-500 [@media(pointer:coarse)_and_(orientation:landscape)]:mt-0.5 [@media(pointer:coarse)_and_(orientation:landscape)]:text-[9px]">
            {position}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-[2px] [@media(pointer:coarse)_and_(orientation:landscape)]:grid [@media(pointer:coarse)_and_(orientation:landscape)]:w-full [@media(pointer:coarse)_and_(orientation:landscape)]:grid-cols-9 [@media(pointer:coarse)_and_(orientation:landscape)]:gap-1">
          {stats.map((stat) => (
            <StatChip
              key={stat.label}
              label={stat.label}
              title={stat.title}
              value={stat.value}
              tone={stat.tone}
            />
          ))}
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(player)}
      aria-pressed={selected}
      className={[
        "flex h-[34px] w-full min-w-0 flex-col justify-center rounded-md px-2 py-0.5 text-left transition [@media(pointer:coarse)_and_(orientation:landscape)]:h-[52px] [@media(pointer:coarse)_and_(orientation:landscape)]:px-2.5 [@media(pointer:coarse)_and_(orientation:landscape)]:py-1",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400",
        playerStatusClass,
      ].join(" ")}
    >
      <div className="flex w-full min-w-0 items-center gap-1">
        <span className="shrink-0 text-[11px] font-black leading-none [@media(pointer:coarse)_and_(orientation:landscape)]:text-[13px]">
          {shirtNumber}
        </span>

        <span className="min-w-0 flex-1 truncate text-[11px] font-black leading-none [@media(pointer:coarse)_and_(orientation:landscape)]:text-[13px]">
          {fullName}
        </span>

        <span className="shrink-0 text-[8px] font-bold leading-none text-slate-500 [@media(pointer:coarse)_and_(orientation:landscape)]:text-[10px]">
          {position}
        </span>

        <PlayerPenaltyIndicators
          yellowCards={yellowCards}
          twoMinutes={twoMinutes}
          redCards={redCards}
        />
      </div>

      <div className="mt-[2px] grid w-full grid-cols-9 gap-[2px] [@media(pointer:coarse)_and_(orientation:landscape)]:mt-1 [@media(pointer:coarse)_and_(orientation:landscape)]:gap-1">
        {stats.map((stat) => (
          <StatChip
            key={stat.label}
            label={stat.label}
            title={stat.title}
            value={stat.value}
            tone={stat.tone}
          />
        ))}
      </div>
    </button>
  );
}

type PlayerPenaltyIndicatorsProps = {
  yellowCards: number;
  twoMinutes: number;
  redCards: number;
};

function PlayerPenaltyIndicators({
  yellowCards,
  twoMinutes,
  redCards,
}: PlayerPenaltyIndicatorsProps) {
  if (
    yellowCards === 0 &&
    twoMinutes === 0 &&
    redCards === 0
  ) {
    return null;
  }

  return (
    <span className="flex shrink-0 items-center gap-0.5 text-[8px] leading-none">
      {yellowCards > 0 ? (
        <span title="Gelbe Karte">
          🟨
        </span>
      ) : null}

      {twoMinutes > 0 ? (
        <span
          title={`${twoMinutes} Zwei-Minuten-Strafe${
            twoMinutes === 1 ? "" : "n"
          }`}
          className={
            twoMinutes >= 2
              ? "font-black text-orange-700"
              : ""
          }
        >
          ⏱️{twoMinutes}
        </span>
      ) : null}

      {redCards > 0 ? (
        <span title="Rote Karte">
          🟥
        </span>
      ) : null}
    </span>
  );
}

type StatChipProps = {
  label: string;
  title: string;
  value: number | string;
  tone?: StatTone;
};

function StatChip({
  label,
  title,
  value,
  tone = "default",
}: StatChipProps) {
  return (
    <div
      title={title}
      className={[
        "flex h-4 min-w-0 items-center justify-center gap-[1px] rounded px-[2px] [@media(pointer:coarse)_and_(orientation:landscape)]:h-7 [@media(pointer:coarse)_and_(orientation:landscape)]:px-1",
        getStatChipClass(tone),
      ].join(" ")}
    >
      <span
        className={[
          "text-[6px] font-black uppercase leading-none [@media(pointer:coarse)_and_(orientation:landscape)]:text-[8px]",
          getStatLabelClass(tone),
        ].join(" ")}
      >
        {label}
      </span>

      <span className="text-[9px] font-black leading-none [@media(pointer:coarse)_and_(orientation:landscape)]:text-[11px]">
        {value}
      </span>
    </div>
  );
}

function getFieldPlayerStats(
  playerId: string,
  countEvent: (
    playerId: string,
    eventType: string,
  ) => number,
): StatItem[] {
  const yellowCards = Math.min(
    countEvent(playerId, "yellow_card"),
    1,
  );

  const twoMinutes = Math.min(
    countEvent(playerId, "two_minutes"),
    3,
  );

  const redCards = countEvent(
    playerId,
    "red_card",
  );

  return [
    {
      label: "TO",
      title: "Tore",
      value: countEvent(playerId, "goal"),
    },
    {
      label: "FW",
      title: "Fehlwürfe",
      value: countEvent(playerId, "miss"),
    },
    {
      label: "AS",
      title: "Assists",
      value: countEvent(playerId, "assist"),
    },
    {
      label: "BG",
      title: "Ballgewinne",
      value: countEvent(playerId, "steal"),
    },
    {
      label: "TF",
      title: "Technische Fehler",
      value: countEvent(
        playerId,
        "turnover",
      ),
    },
    {
      label: "BL",
      title: "Blocks",
      value: countEvent(playerId, "block"),
    },
    {
      label: "GK",
      title: "Gelbe Karte",
      value: yellowCards,
      tone:
        yellowCards > 0
          ? "yellow"
          : "default",
    },
    {
      label: "2M",
      title: "Zwei-Minuten-Strafen",
      value: twoMinutes,
      tone:
        twoMinutes >= 2
          ? "warning"
          : "default",
    },
    {
      label: "RK",
      title: "Rote Karten",
      value: redCards,
      tone:
        redCards > 0
          ? "danger"
          : "default",
    },
  ];
}

function getGoalkeeperStats(
  playerId: string,
  countEvent: (
    playerId: string,
    eventType: string,
  ) => number,
): StatItem[] {
  const saves = countEvent(
    playerId,
    "save",
  );

  const goalsConceded = countEvent(
    playerId,
    "goal_conceded",
  );

  const penaltySaves = countEvent(
    playerId,
    "penalty_save",
  );

  const assists = countEvent(
    playerId,
    "assist",
  );

  const turnovers = countEvent(
    playerId,
    "turnover",
  );

  const yellowCards = Math.min(
    countEvent(playerId, "yellow_card"),
    1,
  );

  const twoMinutes = Math.min(
    countEvent(playerId, "two_minutes"),
    3,
  );

  const redCards = countEvent(
    playerId,
    "red_card",
  );

  const totalSaves =
    saves + penaltySaves;

  const totalShots =
    totalSaves + goalsConceded;

  const savePercentage =
    totalShots > 0
      ? Math.round(
          (totalSaves / totalShots) * 100,
        )
      : 0;

  return [
    {
      label: "PAR",
      title: "Paraden inkl. 7m",
      value: totalSaves,
    },
    {
      label: "GT",
      title: "Gegentore",
      value: goalsConceded,
    },
    {
      label: "7M",
      title: "Siebenmeter-Paraden",
      value: penaltySaves,
    },
    {
      label: "AS",
      title: "Assists",
      value: assists,
    },
    {
      label: "TF",
      title: "Technische Fehler",
      value: turnovers,
    },
    {
      label: "%",
      title: "Paradenquote",
      value: savePercentage,
    },
    {
      label: "GK",
      title: "Gelbe Karte",
      value: yellowCards,
      tone:
        yellowCards > 0
          ? "yellow"
          : "default",
    },
    {
      label: "2M",
      title: "Zwei-Minuten-Strafen",
      value: twoMinutes,
      tone:
        twoMinutes >= 2
          ? "warning"
          : "default",
    },
    {
      label: "RK",
      title: "Rote Karten",
      value: redCards,
      tone:
        redCards > 0
          ? "danger"
          : "default",
    },
  ];
}

type PlayerStatus = {
  selected: boolean;
  activeGoalkeeper: boolean;
  yellowCards: number;
  twoMinutes: number;
  redCards: number;
};

function getPlayerStatusClass({
  selected,
  activeGoalkeeper,
  redCards,
}: PlayerStatus): string {
  if (activeGoalkeeper && selected) {
    return [
      "border border-cyan-500",
      "bg-cyan-50 text-slate-950 shadow-md",
      "ring-2 ring-inset ring-blue-400",
    ].join(" ");
  }

  if (activeGoalkeeper) {
    return [
      "border border-cyan-500",
      "bg-cyan-50 text-slate-950 shadow-sm",
      "ring-2 ring-inset ring-cyan-500",
      "hover:bg-cyan-100",
    ].join(" ");
  }

  if (selected) {
    return [
      "border border-blue-400",
      "bg-white text-slate-950 shadow-md",
      "ring-2 ring-inset ring-blue-600",
    ].join(" ");
  }

  if (redCards > 0) {
    return [
      "border-2 border-red-400",
      "bg-red-50 text-slate-950",
      "hover:bg-red-100",
    ].join(" ");
  }

  return [
    "border border-slate-200",
    "bg-white text-slate-950",
    "hover:border-slate-300",
    "hover:bg-slate-50",
  ].join(" ");
}

function getStatChipClass(
  tone: StatTone,
): string {
  switch (tone) {
    case "yellow":
      return "bg-yellow-100 text-yellow-950";

    case "warning":
      return "bg-orange-100 text-orange-950";

    case "danger":
      return "bg-red-100 text-red-800";

    default:
      return "bg-slate-100 text-slate-950";
  }
}

function getStatLabelClass(
  tone: StatTone,
): string {
  switch (tone) {
    case "yellow":
      return "text-yellow-700";

    case "warning":
      return "text-orange-700";

    case "danger":
      return "text-red-600";

    default:
      return "text-slate-500";
  }
}