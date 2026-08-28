import { isGoalkeeper } from "@/lib/live-events";

export type MvpPlayerGroup =
  | "field_player"
  | "goalkeeper";

export type MvpPlayer = {
  id: string;
  team_id?: string | null;
  first_name: string | null;
  last_name: string | null;
  shirt_number: number | null;
  position: string | null;
};

export type MvpMatchEvent = {
  id?: string;
  match_id: string;
  player_id: string;
  event_type: string;
  value: number | null;
  minute?: number | null;
  match_second?: number | null;
  created_at?: string;
};

export type MvpWeight = {
  player_group: MvpPlayerGroup;
  event_type: string;
  points: number | string;
};

export type MvpEventBreakdown = {
  eventType: string;
  label: string;
  count: number;
  pointsPerEvent: number;
  totalPoints: number;
};

export type MvpPlayerResult = {
  player: MvpPlayer;
  playerGroup: MvpPlayerGroup;
  totalPoints: number;
  totalEvents: number;
  breakdown: MvpEventBreakdown[];
  rank: number;
};

type EventDefinition = {
  eventType: string;
  label: string;
};

const fieldPlayerEventDefinitions: EventDefinition[] = [
  {
    eventType: "goal",
    label: "Tor",
  },
  {
    eventType: "miss",
    label: "Fehlwurf",
  },
  {
    eventType: "assist",
    label: "Assist",
  },
  {
    eventType: "steal",
    label: "Ballgewinn",
  },
  {
    eventType: "turnover",
    label: "Technischer Fehler",
  },
  {
    eventType: "block",
    label: "Block",
  },
  {
    eventType: "two_minutes",
    label: "2 Minuten",
  },
  {
    eventType: "red_card",
    label: "Rote Karte",
  },
];

const goalkeeperEventDefinitions: EventDefinition[] = [
  {
    eventType: "save",
    label: "Parade",
  },
  {
    eventType: "goal_conceded",
    label: "Gegentor",
  },
  {
    eventType: "penalty_save",
    label: "7m-Parade",
  },
  {
    eventType: "assist",
    label: "Assist",
  },
  {
    eventType: "turnover",
    label: "Technischer Fehler",
  },
  {
    eventType: "two_minutes",
    label: "2 Minuten",
  },
  {
    eventType: "red_card",
    label: "Rote Karte",
  },
];

export function calculateMvpRanking(
  players: MvpPlayer[],
  events: MvpMatchEvent[],
  weights: MvpWeight[],
): MvpPlayerResult[] {
  const weightMap = createWeightMap(weights);

  const results = players.map((player) =>
    calculatePlayerMvpResult(
      player,
      events,
      weightMap,
    ),
  );

  return assignRanks(
    results.sort(compareMvpResults),
  );
}

export function calculatePlayerMvpResult(
  player: MvpPlayer,
  events: MvpMatchEvent[],
  weightMap: Map<string, number>,
): MvpPlayerResult {
  const playerGroup = getPlayerGroup(player);

  const definitions =
    playerGroup === "goalkeeper"
      ? goalkeeperEventDefinitions
      : fieldPlayerEventDefinitions;

  const playerEvents = events.filter(
    (event) => event.player_id === player.id,
  );

  const eventCounts = new Map<string, number>();

  for (const event of playerEvents) {
    const currentCount =
      eventCounts.get(event.event_type) ?? 0;

    eventCounts.set(
      event.event_type,
      currentCount + normalizeEventValue(event.value),
    );
  }

  const breakdown = definitions.map(
    (definition): MvpEventBreakdown => {
      const count =
        eventCounts.get(definition.eventType) ?? 0;

      const pointsPerEvent =
        weightMap.get(
          createWeightKey(
            playerGroup,
            definition.eventType,
          ),
        ) ?? 0;

      return {
        eventType: definition.eventType,
        label: definition.label,
        count,
        pointsPerEvent,
        totalPoints: roundMvpPoints(
          count * pointsPerEvent,
        ),
      };
    },
  );

  const totalPoints = roundMvpPoints(
    breakdown.reduce(
      (sum, item) => sum + item.totalPoints,
      0,
    ),
  );

  const totalEvents = breakdown.reduce(
    (sum, item) => sum + item.count,
    0,
  );

  return {
    player,
    playerGroup,
    totalPoints,
    totalEvents,
    breakdown,
    rank: 0,
  };
}

export function createWeightMap(
  weights: MvpWeight[],
): Map<string, number> {
  const map = new Map<string, number>();

  for (const weight of weights) {
    const numericPoints = Number(weight.points);

    map.set(
      createWeightKey(
        weight.player_group,
        weight.event_type,
      ),
      Number.isFinite(numericPoints)
        ? numericPoints
        : 0,
    );
  }

  return map;
}

export function splitMvpRanking(
  ranking: MvpPlayerResult[],
): {
  fieldPlayers: MvpPlayerResult[];
  goalkeepers: MvpPlayerResult[];
} {
  return {
    fieldPlayers: assignRanks(
      ranking
        .filter(
          (result) =>
            result.playerGroup === "field_player",
        )
        .sort(compareMvpResults),
    ),

    goalkeepers: assignRanks(
      ranking
        .filter(
          (result) =>
            result.playerGroup === "goalkeeper",
        )
        .sort(compareMvpResults),
    ),
  };
}

export function getPlayerGroup(
  player: MvpPlayer,
): MvpPlayerGroup {
  return isGoalkeeper(player.position)
    ? "goalkeeper"
    : "field_player";
}

export function getMvpPlayerName(
  player: MvpPlayer,
): string {
  const fullName =
    `${player.first_name ?? ""} ${
      player.last_name ?? ""
    }`.trim();

  return fullName || "Unbekannte Spielerin";
}

export function formatMvpPoints(
  points: number,
): string {
  const rounded = roundMvpPoints(points);

  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(".", ",");
}

export function getMedalForRank(
  rank: number,
): string {
  if (rank === 1) {
    return "🥇";
  }

  if (rank === 2) {
    return "🥈";
  }

  if (rank === 3) {
    return "🥉";
  }

  return `${rank}.`;
}

export function getRelevantBreakdown(
  result: MvpPlayerResult,
): MvpEventBreakdown[] {
  return result.breakdown.filter(
    (item) =>
      item.count !== 0 ||
      item.pointsPerEvent !== 0,
  );
}

function createWeightKey(
  playerGroup: MvpPlayerGroup,
  eventType: string,
): string {
  return `${playerGroup}-${eventType}`;
}

function normalizeEventValue(
  value: number | null,
): number {
  if (value === null) {
    return 1;
  }

  return Number.isFinite(value) ? value : 1;
}

function roundMvpPoints(
  value: number,
): number {
  return Math.round(value * 100) / 100;
}

function compareMvpResults(
  first: MvpPlayerResult,
  second: MvpPlayerResult,
): number {
  if (second.totalPoints !== first.totalPoints) {
    return second.totalPoints - first.totalPoints;
  }

  if (second.totalEvents !== first.totalEvents) {
    return second.totalEvents - first.totalEvents;
  }

  const firstNumber =
    first.player.shirt_number ??
    Number.MAX_SAFE_INTEGER;

  const secondNumber =
    second.player.shirt_number ??
    Number.MAX_SAFE_INTEGER;

  if (firstNumber !== secondNumber) {
    return firstNumber - secondNumber;
  }

  return getMvpPlayerName(first.player).localeCompare(
    getMvpPlayerName(second.player),
    "de",
  );
}

function assignRanks(
  results: MvpPlayerResult[],
): MvpPlayerResult[] {
  let previousPoints: number | null = null;
  let previousRank = 0;

  return results.map((result, index) => {
    const rank =
      previousPoints !== null &&
      result.totalPoints === previousPoints
        ? previousRank
        : index + 1;

    previousPoints = result.totalPoints;
    previousRank = rank;

    return {
      ...result,
      rank,
    };
  });
}