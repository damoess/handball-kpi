"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { supabase } from "@/lib/supabase";
import { useTeam } from "./TeamContext";

type Team = {
  id: string;
  name: string;
  club_id: string | null;
  season_id: string | null;
};

type Season = {
  id: string;
  name: string;
};

type Club = {
  id: string;
  name: string;
};

type Match = {
  id: string;
  opponent: string;
  match_date: string | null;
  is_home: boolean | null;
  home: boolean | null;
  home_score: number | null;
  away_score: number | null;
  status: string | null;
};

type PlayerBirthday = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
};

export default function AppHeader() {
  const {
    selectedTeamId,
    setSelectedTeamId,
  } = useTeam();

  const [teams, setTeams] =
    useState<Team[]>([]);

  const [clubs, setClubs] =
    useState<Club[]>([]);

  const [seasons, setSeasons] =
    useState<Season[]>([]);

  const [nextMatch, setNextMatch] =
    useState<Match | null>(null);

  const [
    finishedMatches,
    setFinishedMatches,
  ] = useState<Match[]>([]);

  const [
    birthdayPlayers,
    setBirthdayPlayers,
  ] = useState<PlayerBirthday[]>([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadBaseData() {
      setLoading(true);

      const [
        teamsResult,
        clubsResult,
        seasonsResult,
      ] = await Promise.all([
        supabase
          .from("teams")
          .select("id, name, club_id, season_id")
          .order("name"),

        supabase
          .from("clubs")
          .select("id, name")
          .order("name"),

        supabase
          .from("seasons")
          .select("id, name")
          .order("start_date", {
            ascending: false,
          }),
      ]);

      if (cancelled) {
        return;
      }

      const loadedTeams =
        (teamsResult.data ??
          []) as Team[];

      const loadedClubs =
        (clubsResult.data ??
          []) as Club[];

      const loadedSeasons =
        (seasonsResult.data ??
          []) as Season[];

      setTeams(loadedTeams);
      setClubs(loadedClubs);
      setSeasons(loadedSeasons);

      setLoading(false);
    }

    void loadBaseData();

    function handleTeamUpdated() {
      void loadBaseData();
    }

    window.addEventListener(
      "team-updated",
      handleTeamUpdated,
    );

    return () => {
      cancelled = true;

      window.removeEventListener(
        "team-updated",
        handleTeamUpdated,
      );
    };
  }, [
    selectedTeamId,
    setSelectedTeamId,
  ]);

  const selectedTeam =
    useMemo(() => {
      return (
        teams.find(
          (team) =>
            team.id ===
            selectedTeamId,
        ) ?? null
      );
    }, [
      teams,
      selectedTeamId,
    ]);

  const effectiveTeamId =
    selectedTeam?.id ?? "";

  useEffect(() => {
    if (!effectiveTeamId) {
      setNextMatch(null);
      setFinishedMatches([]);
      setBirthdayPlayers([]);
      return;
    }

    let cancelled = false;

    async function loadMatches() {
      const today =
        getTodayDate();

      const [
        nextResult,
        finishedResult,
        playersResult,
      ] = await Promise.all([
        supabase
          .from("matches")
          .select(
            "id, opponent, match_date, is_home, home, home_score, away_score, status",
          )
          .eq(
            "team_id",
            effectiveTeamId,
          )
          .gte(
            "match_date",
            today,
          )
          .or(
            "status.is.null,status.neq.finished",
          )
          .order(
            "match_date",
            {
              ascending: true,
            },
          )
          .limit(1),

        supabase
          .from("matches")
          .select(
            "id, opponent, match_date, is_home, home, home_score, away_score, status",
          )
          .eq(
            "team_id",
            effectiveTeamId,
          )
          .eq(
            "status",
            "finished",
          )
          .order(
            "match_date",
            {
              ascending: false,
            },
          ),

        supabase
          .from("players")
          .select(
            "id, first_name, last_name, birth_date",
          )
          .eq(
            "team_id",
            effectiveTeamId,
          )
          .not(
            "birth_date",
            "is",
            null,
          ),
      ]);

      if (cancelled) {
        return;
      }

      setNextMatch(
        (
          (nextResult.data ??
            []) as Match[]
        )[0] ?? null,
      );

      setFinishedMatches(
        (finishedResult.data ??
          []) as Match[],
      );

      setBirthdayPlayers(
        (playersResult.data ??
          []) as PlayerBirthday[],
      );
    }

    void loadMatches();

    return () => {
      cancelled = true;
    };
  }, [effectiveTeamId]);

  const clubsById =
    useMemo(() => {
      return new Map(
        clubs.map((club) => [
          club.id,
          club.name,
        ]),
      );
    }, [clubs]);

  const clubName =
    useMemo(() => {
      if (
        !selectedTeam?.club_id
      ) {
        return "Handball KPI";
      }

      return (
        clubs.find(
          (club) =>
            club.id ===
            selectedTeam.club_id,
        )?.name ??
        "Handball KPI"
      );
    }, [
      clubs,
      selectedTeam,
    ]);



  const seasonName =
    useMemo(() => {
      if (
        !selectedTeam?.season_id
      ) {
        return "nicht zugeordnet";
      }

      const season =
        seasons.find(
          (item) =>
            item.id ===
            selectedTeam.season_id,
        );

      if (!season) {
        return "nicht zugeordnet";
      }

      return formatSeasonName(
        season.name,
      );
    }, [
      seasons,
      selectedTeam,
    ]);

  const stats = useMemo(() => {
    const validMatches =
      finishedMatches.filter(
        hasResult,
      );

    const wins =
      validMatches.filter(
        (match) =>
          getResult(match) ===
          "win",
      ).length;

    const winRate =
      validMatches.length > 0
        ? Math.round(
            (wins /
              validMatches.length) *
              100,
          )
        : 0;

    let streak = 0;

    for (
      const match of validMatches
    ) {
      if (
        getResult(match) !==
        "win"
      ) {
        break;
      }

      streak += 1;
    }

    return {
      games:
        validMatches.length,
      wins,
      winRate,
      streak,
    };
  }, [finishedMatches]);

  const nextBirthday =
    useMemo(
      () =>
        getNextBirthday(
          birthdayPlayers,
        ),
      [birthdayPlayers],
    );

  const hasTeam =
    Boolean(effectiveTeamId);

  const statusLabel =
    hasTeam
      ? "Team Status"
      : "Erste Schritte";

  const statusText =
    !hasTeam
      ? "Bereit zum Start"
      : stats.streak >= 3
        ? "Stark unterwegs!"
        : stats.streak === 2
          ? "Gute Serie!"
          : stats.games > 0
            ? "Saison im Blick"
            : "Bereit für die Saison";

  const statusHint =
    !hasTeam
      ? "Richte deine Mannschaft ein"
      : stats.streak > 0
        ? `${stats.streak} ${
            stats.streak === 1
              ? "Sieg"
              : "Siege"
          } in Folge`
        : stats.games > 0
          ? `${stats.wins} Siege aus ${stats.games} Spielen`
          : "Noch keine Ergebnisse";

  return (
    <header className="relative overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-sm">
      <div
        aria-hidden="true"
        className="absolute left-[38%] top-0 h-full w-[28%] bg-[linear-gradient(115deg,transparent_0%,rgba(37,99,235,0.06)_45%,rgba(239,68,68,0.05)_65%,transparent_100%)]"
      />

      <div className="relative flex min-h-[82px] items-center justify-between gap-4 px-5 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[9px] font-black uppercase tracking-[0.16em] text-slate-400">
            {clubName}
          </p>

          <div className="mt-0.5 flex items-center gap-2">
            <select
              value={
                effectiveTeamId
              }
              onChange={(
                event,
              ) =>
                setSelectedTeamId(
                  event.target.value,
                )
              }
              disabled={
                loading ||
                teams.length === 0
              }
              aria-label="Mannschaft auswählen"
              className="h-8 max-w-[420px] cursor-pointer rounded-lg border-0 bg-transparent pr-8 text-2xl font-black tracking-tight text-slate-950 outline-none"
            >
              {teams.length ===
              0 ? (
                <option value="">
                  {loading
                    ? "Lädt …"
                    : "Willkommen 👋"}
                </option>
              ) : null}

              {teams.map(
                (team) => (
                  <option
                    key={team.id}
                    value={team.id}
                  >
                    {team.club_id
                      ? `${
                          clubsById.get(
                            team.club_id,
                          ) ?? "Ohne Verein"
                        } · ${team.name}`
                      : `Ohne Verein · ${team.name}`}
                  </option>
                ),
              )}
            </select>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[9px] font-black text-slate-600">
              Saison{" "}
              {seasonName}
            </span>

            {nextMatch ? (
              <Link
                href={`/spiele/${nextMatch.id}`}
                className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[9px] font-black text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
              >
                {formatShortDate(
                  nextMatch.match_date,
                )}{" "}
                · vs.{" "}
                {
                  nextMatch.opponent
                }{" "}
                →
              </Link>
            ) : null}
          </div>
        </div>

        {nextBirthday ? (
          <div className="hidden min-w-[210px] max-w-[260px] flex-[0.42] lg:block">
            <div className="rounded-[16px] border border-slate-200 bg-slate-50/80 px-4 py-2.5">
              <p className="text-[8px] font-black uppercase tracking-[0.15em] text-slate-400">
                🎂 Nächster Geburtstag
              </p>

              <p className="mt-0.5 truncate text-sm font-black text-slate-950">
                {nextBirthday.name}
              </p>

              <p className="mt-0.5 truncate text-[10px] font-bold text-slate-500">
                {formatBirthdayHint(
                  nextBirthday.daysUntil,
                )}{" "}
                ·{" "}
                {formatBirthdayDate(
                  nextBirthday.date,
                )}
              </p>
            </div>
          </div>
        ) : null}

        <div className="hidden min-w-[280px] max-w-[330px] flex-[0.55] lg:block">
          <div className="rounded-[16px] bg-slate-950 px-4 py-2.5 text-white shadow-md">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[8px] font-black uppercase tracking-[0.15em] text-red-400">
                  {statusLabel}
                </p>

                <h2 className="mt-0.5 truncate text-base font-black tracking-tight">
                  {statusText}
                </h2>

                <p className="mt-0.5 truncate text-[10px] font-bold text-slate-300">
                  {statusHint}
                </p>
              </div>

              <div
                className="relative flex size-14 shrink-0 items-center justify-center rounded-full p-[5px]"
                style={{
                  background:
                    `conic-gradient(#22c55e ${stats.winRate}%, #334155 0)`,
                }}
              >
                <div className="flex size-full flex-col items-center justify-center rounded-full bg-slate-950">
                  <span className="text-sm font-black tabular-nums">
                    {!hasTeam
                      ? "1"
                      : stats.games > 0
                        ? `${stats.winRate}%`
                        : "–"}
                  </span>

                  <span className="text-[7px] font-bold text-slate-400">
                    {hasTeam
                      ? "Siegquote"
                      : "Start"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function hasResult(
  match: Match,
) {
  return (
    match.home_score !== null &&
    match.away_score !== null
  );
}

function getResult(
  match: Match,
):
  | "win"
  | "draw"
  | "loss" {
  const isHome =
    match.is_home ??
    match.home ??
    true;

  const ownScore = isHome
    ? match.home_score ?? 0
    : match.away_score ?? 0;

  const opponentScore = isHome
    ? match.away_score ?? 0
    : match.home_score ?? 0;

  if (
    ownScore >
    opponentScore
  ) {
    return "win";
  }

  if (
    ownScore ===
    opponentScore
  ) {
    return "draw";
  }

  return "loss";
}

function getTodayDate() {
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


function formatSeasonName(
  value: string,
) {
  const match =
    value.match(
      /^(\d{4})\/(\d{2}|\d{4})$/,
    );

  if (!match) {
    return value;
  }

  const start =
    match[1].slice(-2);

  const end =
    match[2].slice(-2);

  return `${start}/${end}`;
}

function formatShortDate(
  value: string | null,
) {
  if (!value) {
    return "Datum offen";
  }

  const date =
    new Date(
      `${value}T12:00:00`,
    );

  return new Intl.DateTimeFormat(
    "de-DE",
    {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
    },
  ).format(date);
}

function getNextBirthday(
  players: PlayerBirthday[],
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const candidates = players
    .filter(
      (player) =>
        Boolean(player.birth_date),
    )
    .map((player) => {
      const match =
        player.birth_date?.match(
          /^(\d{4})-(\d{2})-(\d{2})$/,
        );

      if (!match) {
        return null;
      }

      const month = Number(match[2]);
      const day = Number(match[3]);

      let nextDate = new Date(
        today.getFullYear(),
        month - 1,
        day,
      );
      nextDate.setHours(0, 0, 0, 0);

      if (nextDate < today) {
        nextDate = new Date(
          today.getFullYear() + 1,
          month - 1,
          day,
        );
        nextDate.setHours(0, 0, 0, 0);
      }

      const daysUntil = Math.round(
        (nextDate.getTime() -
          today.getTime()) /
          86_400_000,
      );

      const name = [
        player.first_name,
        player.last_name,
      ]
        .filter(Boolean)
        .join(" ")
        .trim() || "Spielerin";

      return {
        playerId: player.id,
        name,
        date: nextDate,
        daysUntil,
      };
    })
    .filter(
      (
        item,
      ): item is {
        playerId: string;
        name: string;
        date: Date;
        daysUntil: number;
      } => item !== null,
    )
    .sort(
      (first, second) =>
        first.daysUntil -
          second.daysUntil ||
        first.name.localeCompare(
          second.name,
          "de",
        ),
    );

  return candidates[0] ?? null;
}

function formatBirthdayHint(
  daysUntil: number,
) {
  if (daysUntil === 0) {
    return "🎉 Heute!";
  }

  if (daysUntil === 1) {
    return "morgen";
  }

  return `in ${daysUntil} Tagen`;
}

function formatBirthdayDate(
  date: Date,
) {
  return new Intl.DateTimeFormat(
    "de-DE",
    {
      day: "2-digit",
      month: "2-digit",
    },
  ).format(date);
}

