"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

export type MatchListItem = {
  id: string;
  team_id: string;
  opponent: string;
  match_date: string | null;
  home: boolean | null;
  status: string | null;
  match_type: "season" | "friendly";
  season_id: string | null;
  match_players:
    | {
        count: number;
      }[]
    | null;
};

type Team = {
  id: string;
  name: string;
};

type Season = {
  id: string;
  name: string;
};

type Props = {
  matches: MatchListItem[];
  teams: Team[];
  seasons: Season[];
  deletingMatchId: string | null;
  onDeleteMatch: (id: string) => void;
  onOpenLive: (
    match: MatchListItem,
  ) => void;
};

export default function MatchList({
  matches,
  teams,
  seasons,
  deletingMatchId,
  onDeleteMatch,
  onOpenLive,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {matches.map((match) => {
        const team = teams.find(
          (item) =>
            item.id === match.team_id,
        );

        const season = seasons.find(
          (item) =>
            item.id === match.season_id,
        );

        const isDeleting =
          deletingMatchId === match.id;

        const squadCount =
          match.match_players?.[0]?.count ??
          0;

        const hasSquad =
          squadCount > 0;

        return (
          <Card
            key={match.id}
            className="h-full transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <CardContent>
              <div className="flex h-full flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <MatchTypeBadge
                    matchType={
                      match.match_type
                    }
                  />

                  <SquadStatusBadge
                    count={squadCount}
                  />

                  <StatusBadge
                    status={match.status}
                    matchDate={
                      match.match_date
                    }
                  />

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                    {match.home
                      ? "🏠 Heim"
                      : "🚌 Auswärts"}
                  </span>
                </div>

                <div className="mt-4 min-w-0">
                  <p className="text-sm font-bold text-slate-500">
                    {team?.name ?? "Team"}
                  </p>

                  <h3 className="mt-1 truncate text-xl font-black text-slate-950 sm:text-2xl">
                    gegen {match.opponent}
                  </h3>

                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    {formatMatchDate(
                      match.match_date,
                    )}
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    {match.match_type ===
                    "season"
                      ? season?.name ??
                        "Saison nicht gefunden"
                      : "Ohne Saisonzuordnung"}
                  </p>
                </div>

                <div className="mt-auto grid grid-cols-1 gap-2 pt-5 sm:grid-cols-3">
                  <Link
                    href={`/spiele/${match.id}`}
                    className={[
                      "inline-flex min-h-11 items-center justify-center rounded-xl border px-3",
                      "text-sm font-bold transition",
                      hasSquad
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
                    ].join(" ")}
                  >
                    {hasSquad
                      ? `✓ Kader (${squadCount})`
                      : "Kader erfassen"}
                  </Link>

                  <Button
                    type="button"
                    onClick={() =>
                      onOpenLive(match)
                    }
                    disabled={Boolean(
                      deletingMatchId,
                    )}
                    title={
                      isFinishedStatus(
                        match.status,
                      )
                        ? "Abgeschlossenes Spiel zur Korrektur öffnen"
                        : hasSquad
                          ? "Live-Erfassung öffnen"
                          : "Live-Erfassung öffnen – noch kein Kader hinterlegt"
                    }
                    className="min-h-11"
                  >
                    {isFinishedStatus(
                      match.status,
                    )
                      ? "✏ Ergebnis bearbeiten"
                      : hasSquad
                        ? "Live"
                        : "Live · Kader offen"}
                  </Button>

                  <Button
                    type="button"
                    variant="danger"
                    onClick={() =>
                      onDeleteMatch(
                        match.id,
                      )
                    }
                    disabled={Boolean(
                      deletingMatchId,
                    )}
                    className="min-h-11"
                  >
                    {isDeleting
                      ? "Löschen..."
                      : "Löschen"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function MatchTypeBadge({
  matchType,
}: {
  matchType: "season" | "friendly";
}) {
  if (matchType === "season") {
    return (
      <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-bold text-white">
        🏆 Saisonspiel
      </span>
    );
  }

  return (
    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
      🤝 Freundschaft
    </span>
  );
}

function SquadStatusBadge({
  count,
}: {
  count: number;
}) {
  if (count > 0) {
    return (
      <span
        title={`${count} Spielerinnen im Kader`}
        className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800"
      >
        ✓ Kader erfasst · {count}
      </span>
    );
  }

  return (
    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
      👥 Kader offen
    </span>
  );
}

function isFinishedStatus(
  status: string | null,
): boolean {
  const normalizedStatus =
    status?.trim().toLowerCase() ?? "";

  return (
    normalizedStatus === "finished" ||
    normalizedStatus === "completed"
  );
}

function StatusBadge({
  status,
  matchDate,
}: {
  status: string | null;
  matchDate: string | null;
}) {
  const normalizedStatus =
    status?.trim().toLowerCase() ||
    "planned";

  const isPast =
    matchDate !== null &&
    matchDate < getTodayDate();

  if (
    normalizedStatus === "finished" ||
    normalizedStatus === "completed"
  ) {
    return (
      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
        Beendet
      </span>
    );
  }

  if (
    normalizedStatus === "live"
  ) {
    return (
      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
        Live
      </span>
    );
  }

  if (isPast) {
    return (
      <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700">
        Vergangen
      </span>
    );
  }

  return (
    <span className="rounded-full bg-cyan-100 px-3 py-1 text-xs font-bold text-cyan-800">
      Geplant
    </span>
  );
}

function formatMatchDate(
  value: string | null,
): string {
  if (!value) {
    return "Datum noch nicht festgelegt";
  }

  const date = new Date(
    `${value}T12:00:00`,
  );

  if (Number.isNaN(date.getTime())) {
    return value;
  }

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

function getTodayDate(): string {
  const now = new Date();

  return [
    now.getFullYear(),
    String(
      now.getMonth() + 1,
    ).padStart(2, "0"),
    String(
      now.getDate(),
    ).padStart(2, "0"),
  ].join("-");
}
