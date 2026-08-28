export type LiveEventType =
  | "goal"
  | "miss"
  | "assist"
  | "steal"
  | "turnover"
  | "block"
  | "save"
  | "goal_conceded"
  | "penalty_save"
  | "yellow_card"
  | "two_minutes"
  | "red_card";

export type LiveEventCategory =
  | "positive"
  | "negative"
  | "penalty"
  | "neutral";

export type LiveEventDefinition = {
  type: LiveEventType;
  label: string;
  shortLabel: string;
  icon: string;
  category: LiveEventCategory;
};

const fieldPlayerEvents: LiveEventDefinition[] = [
  {
    type: "goal",
    label: "Tor",
    shortLabel: "Tor",
    icon: "🥅",
    category: "positive",
  },
  {
    type: "miss",
    label: "Fehlwurf",
    shortLabel: "Fehlwurf",
    icon: "❌",
    category: "negative",
  },
  {
    type: "assist",
    label: "Assist",
    shortLabel: "Assist",
    icon: "🤝",
    category: "positive",
  },
  {
    type: "steal",
    label: "Ballgewinn",
    shortLabel: "Gewinn",
    icon: "⚡",
    category: "positive",
  },
  {
    type: "turnover",
    label: "Technischer Fehler",
    shortLabel: "TF",
    icon: "⚫",
    category: "negative",
  },
  {
    type: "block",
    label: "Block",
    shortLabel: "Block",
    icon: "🛡️",
    category: "positive",
  },
  {
    type: "yellow_card",
    label: "Gelbe Karte",
    shortLabel: "Gelb",
    icon: "🟨",
    category: "penalty",
  },
  {
    type: "two_minutes",
    label: "2-Minuten-Strafe",
    shortLabel: "2 Min.",
    icon: "⏱️",
    category: "penalty",
  },
  {
    type: "red_card",
    label: "Rote Karte",
    shortLabel: "Rot",
    icon: "🟥",
    category: "penalty",
  },
];

const goalkeeperEvents: LiveEventDefinition[] = [
  {
    type: "save",
    label: "Parade",
    shortLabel: "Parade",
    icon: "🧤",
    category: "positive",
  },
  {
    type: "goal_conceded",
    label: "Gegentor",
    shortLabel: "Gegentor",
    icon: "🥅",
    category: "negative",
  },
  {
    type: "penalty_save",
    label: "7m-Parade",
    shortLabel: "7m",
    icon: "⭐",
    category: "positive",
  },
  {
    type: "assist",
    label: "Assist",
    shortLabel: "Assist",
    icon: "🤝",
    category: "positive",
  },
  {
    type: "turnover",
    label: "Technischer Fehler",
    shortLabel: "TF",
    icon: "⚫",
    category: "negative",
  },
  {
    type: "yellow_card",
    label: "Gelbe Karte",
    shortLabel: "Gelb",
    icon: "🟨",
    category: "penalty",
  },
  {
    type: "two_minutes",
    label: "2-Minuten-Strafe",
    shortLabel: "2 Min.",
    icon: "⏱️",
    category: "penalty",
  },
  {
    type: "red_card",
    label: "Rote Karte",
    shortLabel: "Rot",
    icon: "🟥",
    category: "penalty",
  },
];

const allEvents: LiveEventDefinition[] = [
  ...fieldPlayerEvents,
  ...goalkeeperEvents,
];

export function getEventDefinition(
  eventType: string,
): LiveEventDefinition | undefined {
  return allEvents.find(
    (event) => event.type === eventType,
  );
}

export function getEventsForPosition(
  position: string | null | undefined,
): LiveEventDefinition[] {
  return isGoalkeeper(position)
    ? goalkeeperEvents
    : fieldPlayerEvents;
}

export function isGoalkeeper(
  position: string | null | undefined,
): boolean {
  const normalizedPosition = (position ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();

  return [
    "tw",
    "torwart",
    "torwartin",
    "torhuter",
    "torhuterin",
    "goalkeeper",
    "keeper",
  ].includes(normalizedPosition);
}