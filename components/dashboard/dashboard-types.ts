export type DashboardMatch = {
  id: string;
  team_id: string;
  opponent: string;
  match_date: string | null;
  is_home: boolean | null;
  home: boolean | null;
  home_score: number | null;
  away_score: number | null;
  competition: string | null;
  location: string | null;
  status: string | null;
};

export type MatchResult =
  | "win"
  | "draw"
  | "loss";

export function getOwnScore(
  match: DashboardMatch,
): number {
  const isHome =
    match.is_home ??
    match.home ??
    true;

  return isHome
    ? match.home_score ?? 0
    : match.away_score ?? 0;
}

export function getOpponentScore(
  match: DashboardMatch,
): number {
  const isHome =
    match.is_home ??
    match.home ??
    true;

  return isHome
    ? match.away_score ?? 0
    : match.home_score ?? 0;
}

export function getResult(
  match: DashboardMatch,
): MatchResult {
  const ownScore =
    getOwnScore(match);

  const opponentScore =
    getOpponentScore(match);

  if (ownScore > opponentScore) {
    return "win";
  }

  if (ownScore === opponentScore) {
    return "draw";
  }

  return "loss";
}

export function formatMatchDate(
  value: string | null,
): string {
  if (!value) {
    return "Datum noch offen";
  }

  const date = new Date(
    `${value}T12:00:00`,
  );

  return new Intl.DateTimeFormat(
    "de-DE",
    {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
  ).format(date);
}
