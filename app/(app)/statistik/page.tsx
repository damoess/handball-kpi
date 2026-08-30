"use client";

import Link from "next/link";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { supabase } from "@/lib/supabase";
import { useTeam } from "@/components/app/TeamContext";

import SeasonOverview from "./components/SeasonOverview";
import TeamOverview from "./components/TeamOverview";
import FieldPlayers from "./components/FieldPlayers/FieldPlayers";
import GoalkeeperTable from "./components/GoalkeeperTable";

type Team = {
  id: string;
  club_id: string;
  name: string;
};

type Season = {
  id: string;
  club_id: string | null;
  name: string;
  start_date: string | null;
  end_date: string | null;
  active: boolean | null;
};

type Match = {
  id: string;
  team_id: string;
  season_id: string | null;
  match_date: string | null;
  home_score: number | null;
  away_score: number | null;
  home: boolean | null;
  is_home: boolean | null;
  status: string | null;
  match_type: "season" | "friendly" | null;
};

type MatchEvent = {
  id: string;
  match_id: string;
  player_id: string;
  event_type: string;
  value: number | null;
};

type Player = {
  id: string;
  team_id: string | null;
  first_name: string;
  last_name: string;
  position: string | null;
};

type MatchPlayer = {
  match_id: string;
  player_id: string;
  selected: boolean | null;
};

export type PlayerSummary = {
  player: Player;
  appearances: number;
  goals: number;
  misses: number;
  shotPercentage: number;
  assists: number;
  steals: number;
  turnovers: number;
  blocks: number;
  twoMinutes: number;
  yellowCards: number;
  redCards: number;
  saves: number;
  goalsConceded: number;
  penaltySaves: number;
  savePercentage: number;
};

export default function StatistikPage() {
  const { selectedTeamId } = useTeam();

  const [teams, setTeams] =
    useState<Team[]>([]);
  const [seasons, setSeasons] =
    useState<Season[]>([]);

  const [
    includeFriendlies,
    setIncludeFriendlies,
  ] = useState(false);

  const [matches, setMatches] =
    useState<Match[]>([]);
  const [events, setEvents] =
    useState<MatchEvent[]>([]);
  const [players, setPlayers] =
    useState<Player[]>([]);
  const [matchPlayers, setMatchPlayers] =
    useState<MatchPlayer[]>([]);

  const [loadingBase, setLoadingBase] =
    useState(true);
  const [
    loadingStatistics,
    setLoadingStatistics,
  ] = useState(false);
  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const selectedTeam = useMemo(
    () =>
      teams.find(
        (team) =>
          team.id ===
          selectedTeamId,
      ) ?? null,
    [teams, selectedTeamId],
  );

  const selectedSeason = useMemo(() => {
    if (!selectedTeam) {
      return null;
    }

    const teamSeasons = seasons.filter(
      (season) =>
        season.club_id ===
        selectedTeam.club_id,
    );

    return (
      teamSeasons.find(
        (season) =>
          season.active !== false,
      ) ??
      teamSeasons[0] ??
      null
    );
  }, [seasons, selectedTeam]);

  const selectedSeasonId =
    selectedSeason?.id ?? "";

  const loadBaseData =
    useCallback(async () => {
      setLoadingBase(true);
      setErrorMessage("");

      const [
        teamsResult,
        seasonsResult,
      ] = await Promise.all([
        supabase
          .from("teams")
          .select(
            "id, club_id, name",
          )
          .order("name"),

        supabase
          .from("seasons")
          .select(
            "id, club_id, name, start_date, end_date, active",
          )
          .order("start_date", {
            ascending: false,
            nullsFirst: false,
          }),
      ]);

      if (teamsResult.error) {
        setErrorMessage(
          `Mannschaften konnten nicht geladen werden: ${teamsResult.error.message}`,
        );
        setLoadingBase(false);
        return;
      }

      if (seasonsResult.error) {
        setErrorMessage(
          `Saisons konnten nicht geladen werden: ${seasonsResult.error.message}`,
        );
        setLoadingBase(false);
        return;
      }

      setTeams(
        (teamsResult.data ??
          []) as unknown as Team[],
      );

      setSeasons(
        (seasonsResult.data ??
          []) as unknown as Season[],
      );

      setLoadingBase(false);
    }, []);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  const loadStatistics =
    useCallback(async () => {
      if (
        !selectedTeamId ||
        !selectedSeasonId
      ) {
        setMatches([]);
        setEvents([]);
        setPlayers([]);
        setMatchPlayers([]);
        return;
      }

      setLoadingStatistics(true);
      setErrorMessage("");

      const [
        matchesResult,
        playersResult,
      ] = await Promise.all([
        supabase
          .from("matches")
          .select(
            [
              "id",
              "team_id",
              "season_id",
              "match_date",
              "home_score",
              "away_score",
              "home",
              "is_home",
              "status",
              "match_type",
            ].join(", "),
          )
          .eq("team_id", selectedTeamId)
          .eq("status", "finished")
          .order("match_date", {
            ascending: true,
          }),

        supabase
          .from("players")
          .select(
            "id, team_id, first_name, last_name, position",
          )
          .eq("team_id", selectedTeamId)
          .order("last_name"),
      ]);

      if (matchesResult.error) {
        setErrorMessage(
          `Spiele konnten nicht geladen werden: ${matchesResult.error.message}`,
        );
        setLoadingStatistics(false);
        return;
      }

      if (playersResult.error) {
        setErrorMessage(
          `Spielerinnen konnten nicht geladen werden: ${playersResult.error.message}`,
        );
        setLoadingStatistics(false);
        return;
      }

      const finishedMatches =
        (matchesResult.data ??
          []) as unknown as Match[];

      setPlayers(
        (playersResult.data ??
          []) as unknown as Player[],
      );

      const selectedSeasonData =
        selectedSeason;

      const relevantMatches =
        finishedMatches.filter(
          (match) => {
            const normalizedType =
              match.match_type
                ?.trim()
                .toLowerCase() ?? "";

            const isSeasonMatch =
              match.season_id ===
                selectedSeasonId &&
              normalizedType !==
                "friendly";

            if (isSeasonMatch) {
              return true;
            }

            if (
              !includeFriendlies ||
              normalizedType !==
                "friendly" ||
              !match.match_date ||
              !selectedSeasonData
            ) {
              return false;
            }

            if (
              selectedSeasonData.start_date &&
              match.match_date <
                selectedSeasonData.start_date
            ) {
              return false;
            }

            if (
              selectedSeasonData.end_date &&
              match.match_date >
                selectedSeasonData.end_date
            ) {
              return false;
            }

            return true;
          },
        );

      setMatches(relevantMatches);

      const matchIds =
        relevantMatches.map(
          (match) => match.id,
        );

      if (matchIds.length === 0) {
        setEvents([]);
        setMatchPlayers([]);
        setLoadingStatistics(false);
        return;
      }

      const [
        eventsResult,
        matchPlayersResult,
      ] = await Promise.all([
        supabase
          .from("match_events")
          .select(
            "id, match_id, player_id, event_type, value",
          )
          .in("match_id", matchIds),

        supabase
          .from("match_players")
          .select(
            "match_id, player_id, selected",
          )
          .in("match_id", matchIds)
          .eq("selected", true),
      ]);

      if (eventsResult.error) {
        setErrorMessage(
          `Ereignisse konnten nicht geladen werden: ${eventsResult.error.message}`,
        );
        setLoadingStatistics(false);
        return;
      }

      if (matchPlayersResult.error) {
        setErrorMessage(
          `Kaderdaten konnten nicht geladen werden: ${matchPlayersResult.error.message}`,
        );
        setLoadingStatistics(false);
        return;
      }

      setEvents(
        (eventsResult.data ??
          []) as unknown as MatchEvent[],
      );

      setMatchPlayers(
        (matchPlayersResult.data ??
          []) as unknown as MatchPlayer[],
      );
      setLoadingStatistics(false);
    }, [
      includeFriendlies,
      selectedSeason,
      selectedSeasonId,
      selectedTeamId,
    ]);

  useEffect(() => {
    void loadStatistics();
  }, [loadStatistics]);

  const seasonRecord = useMemo(() => {
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;

    matches.forEach((match) => {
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

      goalsFor += ownScore;
      goalsAgainst += opponentScore;

      if (ownScore > opponentScore) {
        wins += 1;
      } else if (
        ownScore === opponentScore
      ) {
        draws += 1;
      } else {
        losses += 1;
      }
    });

    return {
      games: matches.length,
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      goalDifference:
        goalsFor - goalsAgainst,
      winRate:
        matches.length > 0
          ? (wins / matches.length) *
            100
          : 0,
      friendlyCount:
        matches.filter(
          (match) =>
            match.match_type ===
            "friendly",
        ).length,
    };
  }, [matches]);

  const teamValues = useMemo(() => {
    const totals =
      new Map<string, number>();

    events.forEach((event) => {
      totals.set(
        event.event_type,
        (totals.get(event.event_type) ??
          0) +
          (event.value ?? 1),
      );
    });

    const getTotal = (
      eventType: string,
    ) => totals.get(eventType) ?? 0;

    const games = matches.length;
    const goals = getTotal("goal");
    const misses = getTotal("miss");
    const attempts = goals + misses;

    return {
      attack: {
        goalsPerGame:
          games > 0
            ? goals / games
            : 0,
        shotPercentage:
          attempts > 0
            ? (goals / attempts) *
              100
            : 0,
        assistsPerGame:
          games > 0
            ? getTotal("assist") /
              games
            : 0,
        turnoversPerGame:
          games > 0
            ? getTotal("turnover") /
              games
            : 0,
      },
      defense: {
        goalsAgainstPerGame:
          games > 0
            ? seasonRecord.goalsAgainst /
              games
            : 0,
        savesPerGame:
          games > 0
            ? getTotal("save") /
              games
            : 0,
        stealsPerGame:
          games > 0
            ? getTotal("steal") /
              games
            : 0,
        blocksPerGame:
          games > 0
            ? getTotal("block") /
              games
            : 0,
      },
      totals: {
        goals,
        attempts,
        assists:
          getTotal("assist"),
        turnovers:
          getTotal("turnover"),
        saves:
          getTotal("save"),
        steals:
          getTotal("steal"),
        blocks:
          getTotal("block"),
        goalsAgainst:
          seasonRecord.goalsAgainst,
      },
    };
  }, [
    events,
    matches.length,
    seasonRecord.goalsAgainst,
  ]);

  const playerSummaries =
    useMemo<PlayerSummary[]>(() => {
      const eventsByPlayer =
        new Map<string, MatchEvent[]>();

      events.forEach((event) => {
        const current =
          eventsByPlayer.get(
            event.player_id,
          ) ?? [];

        current.push(event);
        eventsByPlayer.set(
          event.player_id,
          current,
        );
      });

      const appearancesByPlayer =
        new Map<string, Set<string>>();

      matchPlayers.forEach(
        (matchPlayer) => {
          const current =
            appearancesByPlayer.get(
              matchPlayer.player_id,
            ) ?? new Set<string>();

          current.add(
            matchPlayer.match_id,
          );

          appearancesByPlayer.set(
            matchPlayer.player_id,
            current,
          );
        },
      );

      function count(
        playerEvents: MatchEvent[],
        eventType: string,
      ): number {
        return playerEvents
          .filter(
            (event) =>
              event.event_type ===
              eventType,
          )
          .reduce(
            (sum, event) =>
              sum +
              (event.value ?? 1),
            0,
          );
      }

      return players
        .map((player) => {
          const playerEvents =
            eventsByPlayer.get(
              player.id,
            ) ?? [];

          const goals = count(
            playerEvents,
            "goal",
          );

          const misses = count(
            playerEvents,
            "miss",
          );

          const attempts =
            goals + misses;

          const saves = count(
            playerEvents,
            "save",
          );

          const goalsConceded = count(
            playerEvents,
            "goal_conceded",
          );

          const goalkeeperShots =
            saves + goalsConceded;

          return {
            player,
            appearances:
              appearancesByPlayer.get(
                player.id,
              )?.size ?? 0,
            goals,
            misses,
            shotPercentage:
              attempts > 0
                ? (goals / attempts) *
                  100
                : 0,
            assists: count(
              playerEvents,
              "assist",
            ),
            steals: count(
              playerEvents,
              "steal",
            ),
            turnovers: count(
              playerEvents,
              "turnover",
            ),
            blocks: count(
              playerEvents,
              "block",
            ),
            twoMinutes: count(
              playerEvents,
              "two_minutes",
            ),
            yellowCards: count(
              playerEvents,
              "yellow_card",
            ),
            redCards: count(
              playerEvents,
              "red_card",
            ),
            saves,
            goalsConceded,
            penaltySaves: count(
              playerEvents,
              "penalty_save",
            ),
            savePercentage:
              goalkeeperShots > 0
                ? (saves /
                    goalkeeperShots) *
                  100
                : 0,
          };
        })
        .filter(
          (summary) =>
            summary.appearances > 0 ||
            eventsByPlayer.has(
              summary.player.id,
            ),
        )
        .sort(
          (first, second) =>
            second.goals -
            first.goals,
        );
    }, [
      events,
      matchPlayers,
      players,
    ]);

  const positionGoals = useMemo(() => {
    const groupedGoals = {
      wing: 0,
      backcourt: 0,
      pivot: 0,
    };

    playerSummaries.forEach((summary) => {
      const position =
        summary.player.position
          ?.trim()
          .toUpperCase() ?? "";

      if (
        position === "LA" ||
        position === "RA"
      ) {
        groupedGoals.wing +=
          summary.goals;
        return;
      }

      if (
        position === "RL" ||
        position === "RM" ||
        position === "RR"
      ) {
        groupedGoals.backcourt +=
          summary.goals;
        return;
      }

      if (position === "KM") {
        groupedGoals.pivot +=
          summary.goals;
      }
    });

    return groupedGoals;
  }, [playerSummaries]);

  return (
    <div className="space-y-4">
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
        >
          {errorMessage}
        </div>
      ) : null}

      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-600">
            Geschützter Bereich
          </p>

          <p className="mt-0.5 text-sm font-black text-slate-950">
            Trainerbereich
          </p>

          <p className="mt-0.5 text-xs text-slate-500">
            MVP-Auswertung und KPI-Gewichtungen verwalten.
          </p>
        </div>

        <Link
          href="/trainer"
          className={[
            "inline-flex h-10 shrink-0 items-center justify-center rounded-lg",
            "bg-slate-950 px-4 text-sm font-black text-white transition",
            "hover:bg-slate-800",
            "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200",
          ].join(" ")}
        >
          Trainerbereich öffnen →
        </Link>
      </section>

      <SeasonOverview
        teamName={
          selectedTeam?.name ??
          "Mannschaft"
        }
        seasonName={
          selectedSeason?.name ??
          "Saison"
        }
        games={seasonRecord.games}
        wins={seasonRecord.wins}
        draws={seasonRecord.draws}
        losses={seasonRecord.losses}
        goalsFor={
          seasonRecord.goalsFor
        }
        goalsAgainst={
          seasonRecord.goalsAgainst
        }
        goalDifference={
          seasonRecord.goalDifference
        }
        winRate={
          seasonRecord.winRate
        }
        friendlyCount={
          seasonRecord.friendlyCount
        }
        includeFriendlies={
          includeFriendlies
        }
        onIncludeFriendliesChange={
          setIncludeFriendlies
        }
        loading={
          loadingBase ||
          loadingStatistics
        }
      />

      <TeamOverview
        attack={teamValues.attack}
        defense={teamValues.defense}
        totals={teamValues.totals}
        positionGoals={positionGoals}
        loading={
          loadingBase ||
          loadingStatistics
        }
      />

      <FieldPlayers
        players={playerSummaries}
        loading={
          loadingBase ||
          loadingStatistics
        }
      />

      <GoalkeeperTable
        players={playerSummaries}
        loading={
          loadingBase ||
          loadingStatistics
        }
      />
    </div>
  );
}
