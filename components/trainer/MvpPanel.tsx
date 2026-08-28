"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useTeam } from "@/components/app/TeamContext";
import ProfileHeader from "@/components/ui/ProfileHeader";
import { supabase } from "@/lib/supabase";

import {
  calculateMvpRanking,
  formatMvpPoints,
  getMvpPlayerName,
  getPlayerGroup,
  type MvpMatchEvent,
  type MvpPlayer,
  type MvpPlayerResult,
  type MvpWeight,
} from "./mvp-utils";

type Team = {
  id: string;
  club_id: string | null;
  name: string;
};

type Club = {
  id: string;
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
  opponent: string | null;
  match_date: string | null;
  home_score: number | null;
  away_score: number | null;
  home: boolean | null;
  is_home: boolean | null;
  status: string | null;
  match_type: "season" | "friendly" | null;
};

type MatchPlayer = {
  match_id: string;
  player_id: string;
  selected: boolean | null;
};

type PlayerSummary = {
  player: MvpPlayer;
  appearances: number;
  goals: number;
  misses: number;
  shotPercentage: number;
  assists: number;
  steals: number;
  turnovers: number;
  blocks: number;
  twoMinutes: number;
  redCards: number;
  saves: number;
  goalsConceded: number;
  penaltySaves: number;
  savePercentage: number;
  mvpPoints: number;
  averageMvpPoints: number;
  gameMvpCount: number;
};

type MatchMvp = {
  match: Match;
  winners: MvpPlayerResult[];
  playerSummaries: PlayerSummary[];
};

export default function MvpPanel() {
  const { selectedTeamId } = useTeam();

  const [teams, setTeams] = useState<Team[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [players, setPlayers] = useState<MvpPlayer[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [events, setEvents] = useState<MvpMatchEvent[]>([]);
  const [matchPlayers, setMatchPlayers] =
    useState<MatchPlayer[]>([]);
  const [weights, setWeights] = useState<MvpWeight[]>([]);

  const [includeFriendlies, setIncludeFriendlies] =
    useState(false);
  const [expandedMatchId, setExpandedMatchId] =
    useState<string | null>(null);

  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedTeam = useMemo(
    () =>
      teams.find(
        (team) => team.id === selectedTeamId,
      ) ?? null,
    [teams, selectedTeamId],
  );

  const selectedClub = useMemo(
    () =>
      clubs.find(
        (club) =>
          club.id === selectedTeam?.club_id,
      ) ?? null,
    [clubs, selectedTeam],
  );

  const selectedSeason = useMemo(() => {
    if (!selectedTeam) {
      return null;
    }

    const teamSeasons = seasons.filter(
      (season) =>
        season.club_id === selectedTeam.club_id,
    );

    return (
      teamSeasons.find(
        (season) => season.active !== false,
      ) ??
      teamSeasons[0] ??
      null
    );
  }, [seasons, selectedTeam]);

  const selectedSeasonId =
    selectedSeason?.id ?? "";

  const loadBaseData = useCallback(async () => {
    setLoadingBase(true);
    setErrorMessage("");

    const [
      teamsResult,
      clubsResult,
      seasonsResult,
      weightsResult,
    ] = await Promise.all([
      supabase
        .from("teams")
        .select("id, club_id, name")
        .order("name"),

      supabase
        .from("clubs")
        .select("id, name")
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

      supabase.rpc("get_mvp_weights"),
    ]);

    if (teamsResult.error) {
      setErrorMessage(
        `Mannschaften konnten nicht geladen werden: ${teamsResult.error.message}`,
      );
      setLoadingBase(false);
      return;
    }

    if (clubsResult.error) {
      setErrorMessage(
        `Vereine konnten nicht geladen werden: ${clubsResult.error.message}`,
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

    if (weightsResult.error) {
      setErrorMessage(
        `MVP-Punkte konnten nicht geladen werden: ${weightsResult.error.message}`,
      );
      setLoadingBase(false);
      return;
    }

    setTeams(
      (teamsResult.data ?? []) as unknown as Team[],
    );
    setClubs(
      (clubsResult.data ?? []) as unknown as Club[],
    );
    setSeasons(
      (seasonsResult.data ?? []) as unknown as Season[],
    );
    setWeights(
      Array.isArray(weightsResult.data)
        ? (weightsResult.data as MvpWeight[])
        : [],
    );

    setLoadingBase(false);
  }, []);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  const loadMvpData = useCallback(
    async (showRefreshState = false) => {
      if (!selectedTeamId || !selectedSeasonId) {
        setPlayers([]);
        setMatches([]);
        setEvents([]);
        setMatchPlayers([]);
        return;
      }

      if (showRefreshState) {
        setRefreshing(true);
      } else {
        setLoadingData(true);
      }

      setErrorMessage("");

      const [
        matchesResult,
        playersResult,
        weightsResult,
      ] = await Promise.all([
        supabase
          .from("matches")
          .select(
            [
              "id",
              "team_id",
              "season_id",
              "opponent",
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
            "id, team_id, first_name, last_name, shirt_number, position",
          )
          .eq("team_id", selectedTeamId)
          .order("shirt_number", {
            ascending: true,
            nullsFirst: false,
          }),

        supabase.rpc("get_mvp_weights"),
      ]);

      if (matchesResult.error) {
        setErrorMessage(
          `Spiele konnten nicht geladen werden: ${matchesResult.error.message}`,
        );
        setLoadingData(false);
        setRefreshing(false);
        return;
      }

      if (playersResult.error) {
        setErrorMessage(
          `Spieler konnten nicht geladen werden: ${playersResult.error.message}`,
        );
        setLoadingData(false);
        setRefreshing(false);
        return;
      }

      if (weightsResult.error) {
        setErrorMessage(
          `MVP-Punkte konnten nicht geladen werden: ${weightsResult.error.message}`,
        );
        setLoadingData(false);
        setRefreshing(false);
        return;
      }

      const finishedMatches =
        (matchesResult.data ?? []) as unknown as Match[];

      const selectedSeasonData = selectedSeason;

      const relevantMatches =
        finishedMatches.filter((match) => {
          const normalizedType =
            match.match_type
              ?.trim()
              .toLowerCase() ?? "";

          const isSeasonMatch =
            match.season_id === selectedSeasonId &&
            normalizedType !== "friendly";

          if (isSeasonMatch) {
            return true;
          }

          if (
            !includeFriendlies ||
            normalizedType !== "friendly" ||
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
        });

      const loadedPlayers =
        (playersResult.data ?? []) as unknown as MvpPlayer[];

      setPlayers(loadedPlayers);
      setMatches(relevantMatches);
      setWeights(
        Array.isArray(weightsResult.data)
          ? (weightsResult.data as MvpWeight[])
          : [],
      );

      const matchIds = relevantMatches.map(
        (match) => match.id,
      );

      if (matchIds.length === 0) {
        setEvents([]);
        setMatchPlayers([]);
        setLoadingData(false);
        setRefreshing(false);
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
          `Spielaktionen konnten nicht geladen werden: ${eventsResult.error.message}`,
        );
        setLoadingData(false);
        setRefreshing(false);
        return;
      }

      if (matchPlayersResult.error) {
        setErrorMessage(
          `Kaderdaten konnten nicht geladen werden: ${matchPlayersResult.error.message}`,
        );
        setLoadingData(false);
        setRefreshing(false);
        return;
      }

      setEvents(
        (eventsResult.data ??
          []) as unknown as MvpMatchEvent[],
      );
      setMatchPlayers(
        (matchPlayersResult.data ??
          []) as unknown as MatchPlayer[],
      );

      setLoadingData(false);
      setRefreshing(false);
    },
    [
      includeFriendlies,
      selectedSeason,
      selectedSeasonId,
      selectedTeamId,
    ],
  );

  useEffect(() => {
    void loadMvpData();
  }, [loadMvpData]);

  const overallRanking = useMemo(
    () =>
      calculateMvpRanking(
        players,
        events,
        weights,
      ),
    [events, players, weights],
  );

  const mvpPointsByPlayer = useMemo(() => {
    const map = new Map<string, number>();

    overallRanking.forEach((result) => {
      map.set(
        result.player.id,
        result.totalPoints,
      );
    });

    return map;
  }, [overallRanking]);

  const buildPlayerSummary = useCallback(
    (
      player: MvpPlayer,
      playerEvents: MvpMatchEvent[],
      appearances: number,
      mvpPoints: number,
    ): PlayerSummary => {
      function count(eventType: string): number {
        return playerEvents
          .filter(
            (event) =>
              event.event_type === eventType,
          )
          .reduce(
            (sum, event) =>
              sum +
              normalizeEventValue(
                event.value,
              ),
            0,
          );
      }

      const goals = count("goal");
      const misses = count("miss");
      const attempts = goals + misses;

      const normalSaves = count("save");
      const penaltySaves =
        count("penalty_save");

      // 7m-Paraden zählen in der Anzeige
      // zu den gesamten Paraden. Für MVP bleiben
      // save und penalty_save getrennte Events.
      const saves =
        normalSaves + penaltySaves;

      const goalsConceded =
        count("goal_conceded");

      const goalkeeperShots =
        saves + goalsConceded;

      return {
        player,
        appearances,
        goals,
        misses,
        shotPercentage:
          attempts > 0
            ? (goals / attempts) * 100
            : 0,
        assists: count("assist"),
        steals: count("steal"),
        turnovers: count("turnover"),
        blocks: count("block"),
        twoMinutes: count("two_minutes"),
        redCards: count("red_card"),
        saves,
        goalsConceded,
        penaltySaves,
        savePercentage:
          goalkeeperShots > 0
            ? (saves / goalkeeperShots) *
              100
            : 0,
        mvpPoints,
        averageMvpPoints: mvpPoints,
        gameMvpCount: 0,
      };
    },
    [],
  );

  const matchMvps = useMemo<MatchMvp[]>(() => {
    return [...matches]
      .sort(
        (first, second) =>
          (second.match_date ?? "").localeCompare(
            first.match_date ?? "",
          ),
      )
      .map((match) => {
        const matchEvents = events.filter(
          (event) =>
            event.match_id === match.id,
        );

        const selectedPlayerIds = new Set(
          matchPlayers
            .filter(
              (item) =>
                item.match_id === match.id,
            )
            .map((item) => item.player_id),
        );

        const matchPlayersForRanking =
          players.filter(
            (player) =>
              selectedPlayerIds.has(player.id) ||
              matchEvents.some(
                (event) =>
                  event.player_id ===
                  player.id,
              ),
          );

        const ranking = calculateMvpRanking(
          matchPlayersForRanking,
          matchEvents,
          weights,
        );

        const highestPoints =
          ranking.length > 0
            ? ranking[0].totalPoints
            : null;

        const winners =
          highestPoints === null
            ? []
            : ranking.filter(
                (result) =>
                  result.totalPoints ===
                  highestPoints,
              );

        const rankingByPlayer =
          new Map(
            ranking.map((result) => [
              result.player.id,
              result.totalPoints,
            ]),
          );

        const playerSummaries =
          matchPlayersForRanking
            .map((player) =>
              buildPlayerSummary(
                player,
                matchEvents.filter(
                  (event) =>
                    event.player_id ===
                    player.id,
                ),
                1,
                rankingByPlayer.get(
                  player.id,
                ) ?? 0,
              ),
            )
            .sort(
              (first, second) =>
                second.mvpPoints -
                first.mvpPoints,
            );

        return {
          match,
          winners,
          playerSummaries,
        };
      });
  }, [
    buildPlayerSummary,
    events,
    matchPlayers,
    matches,
    players,
    weights,
  ]);

  const gameMvpCountByPlayer =
    useMemo(() => {
      const map = new Map<string, number>();

      matchMvps.forEach(({ winners }) => {
        winners.forEach((winner) => {
          map.set(
            winner.player.id,
            (map.get(winner.player.id) ??
              0) + 1,
          );
        });
      });

      return map;
    }, [matchMvps]);

  const playerSummaries =
    useMemo<PlayerSummary[]>(() => {
      const eventsByPlayer =
        new Map<string, MvpMatchEvent[]>();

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

      matchPlayers.forEach((matchPlayer) => {
        const current =
          appearancesByPlayer.get(
            matchPlayer.player_id,
          ) ?? new Set<string>();

        current.add(matchPlayer.match_id);

        appearancesByPlayer.set(
          matchPlayer.player_id,
          current,
        );
      });

      function count(
        playerEvents: MvpMatchEvent[],
        eventType: string,
      ): number {
        return playerEvents
          .filter(
            (event) =>
              event.event_type === eventType,
          )
          .reduce(
            (sum, event) =>
              sum +
              normalizeEventValue(
                event.value,
              ),
            0,
          );
      }

      return players
        .map((player) => {
          const playerEvents =
            eventsByPlayer.get(player.id) ??
            [];

          const goals = count(
            playerEvents,
            "goal",
          );

          const misses = count(
            playerEvents,
            "miss",
          );

          const attempts = goals + misses;

          const normalSaves = count(
            playerEvents,
            "save",
          );

          const penaltySaves = count(
            playerEvents,
            "penalty_save",
          );

          // In der Statistik zählen 7m-Paraden
          // zu den gesamten Paraden dazu.
          // Für die MVP-Punkte bleiben "save"
          // und "penalty_save" getrennte KPIs.
          const saves =
            normalSaves + penaltySaves;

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
                ? (goals / attempts) * 100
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
            redCards: count(
              playerEvents,
              "red_card",
            ),
            saves,
            goalsConceded,
            penaltySaves,
            savePercentage:
              goalkeeperShots > 0
                ? (saves /
                    goalkeeperShots) *
                  100
                : 0,
            mvpPoints:
              mvpPointsByPlayer.get(
                player.id,
              ) ?? 0,
            averageMvpPoints:
              (appearancesByPlayer.get(
                player.id,
              )?.size ?? 0) > 0
                ? (mvpPointsByPlayer.get(
                    player.id,
                  ) ?? 0) /
                  (appearancesByPlayer.get(
                    player.id,
                  )?.size ?? 1)
                : 0,
            gameMvpCount:
              gameMvpCountByPlayer.get(
                player.id,
              ) ?? 0,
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
            second.mvpPoints -
            first.mvpPoints,
        );
    }, [
      events,
      gameMvpCountByPlayer,
      matchPlayers,
      mvpPointsByPlayer,
      players,
    ]);

  const fieldPlayers = useMemo(
    () =>
      playerSummaries.filter(
        (summary) =>
          getPlayerGroup(
            summary.player,
          ) === "field_player",
      ),
    [playerSummaries],
  );

  const goalkeepers = useMemo(
    () =>
      playerSummaries.filter(
        (summary) =>
          getPlayerGroup(
            summary.player,
          ) === "goalkeeper",
      ),
    [playerSummaries],
  );

  const friendlyCount = useMemo(
    () =>
      matches.filter(
        (match) =>
          normalizeMatchType(
            match.match_type,
          ) === "friendly",
      ).length,
    [matches],
  );

  const bestOverallPoints =
    overallRanking.length > 0
      ? overallRanking[0].totalPoints
      : null;

  const bestOverall =
    bestOverallPoints === null
      ? []
      : overallRanking.filter(
          (result) =>
            result.totalPoints ===
            bestOverallPoints,
        );

  if (loadingBase) {
    return <LoadingState />;
  }

  if (!selectedTeamId || !selectedTeam) {
    return (
      <EmptyTeamState />
    );
  }

  const headerInitials =
    createInitials(
      selectedClub?.name ??
        selectedTeam.name,
    );

  return (
    <div className="space-y-4">
      <ProfileHeader
        initials={headerInitials}
        title={
          selectedClub?.name ??
          "Mannschaft"
        }
        subtitle={selectedTeam.name}
        plan={
          selectedSeason
            ? `Saison ${selectedSeason.name}`
            : undefined
        }
        action={
          <button
            type="button"
            disabled={refreshing}
            onClick={() =>
              void loadMvpData(true)
            }
            className={[
              "inline-flex h-10 items-center justify-center rounded-xl px-4",
              "bg-slate-950 text-xs font-black text-white transition",
              "hover:bg-slate-800",
              "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200",
              "disabled:cursor-not-allowed disabled:bg-slate-400",
            ].join(" ")}
          >
            {refreshing
              ? "Wird aktualisiert …"
              : "↻ Aktualisieren"}
          </button>
        }
      />

      <section className="rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">
              Auswertung
            </p>

            <h2 className="mt-1 text-lg font-black text-slate-950">
              MVP-Auswertung
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {selectedSeason
                ? `Saison ${selectedSeason.name}`
                : "Keine Saison ausgewählt"}
            </p>
          </div>

          <label className="flex h-10 shrink-0 cursor-pointer items-center gap-2 px-1 text-sm font-bold text-slate-700">
            <input
              type="checkbox"
              checked={includeFriendlies}
              onChange={(event) =>
                setIncludeFriendlies(
                  event.target.checked,
                )
              }
              disabled={
                loadingData ||
                !selectedSeasonId
              }
              className="size-4 rounded border-slate-300 accent-slate-950"
            />

            <span className="whitespace-nowrap">
              Freundschaftsspiele
            </span>
          </label>
        </div>
      </section>

      {errorMessage ? (
        <ErrorMessage
          message={errorMessage}
        />
      ) : null}

      {loadingData ? (
        <LoadingDataState />
      ) : null}

      {!loadingData &&
      !errorMessage ? (
        <>
          <SummaryRow
            games={matches.length}
            friendlyCount={friendlyCount}
            players={playerSummaries.length}
            bestOverall={bestOverall}
          />

          <MatchesMvpTable
            matches={matchMvps}
            expandedMatchId={expandedMatchId}
            onToggleMatch={(matchId) =>
              setExpandedMatchId(
                (current) =>
                  current === matchId
                    ? null
                    : matchId,
              )
            }
          />

          <FieldPlayerTable
            players={fieldPlayers}
          />

          <GoalkeeperTable
            players={goalkeepers}
          />
        </>
      ) : null}
    </div>
  );
}

function SummaryRow({
  games,
  friendlyCount,
  players,
  bestOverall,
}: {
  games: number;
  friendlyCount: number;
  players: number;
  bestOverall: MvpPlayerResult[];
}) {
  const items = [
    {
      label: "Spiele",
      value: String(games),
      note:
        friendlyCount > 0
          ? `${friendlyCount} Freundschaft`
          : "",
    },
    {
      label: "Spieler",
      value: String(players),
      note: "mit Einsatz / Aktion",
    },
    {
      label: "MVP gesamt",
      value:
        bestOverall.length > 0
          ? bestOverall
              .map((result) =>
                getMvpPlayerName(
                  result.player,
                ),
              )
              .join(" / ")
          : "–",
      note:
        bestOverall.length > 0
          ? `${formatMvpPoints(
              bestOverall[0].totalPoints,
            )} Punkte`
          : "",
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-3 divide-x divide-slate-200">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex min-h-[78px] min-w-0 flex-col items-center justify-center px-2 py-2 text-center"
          >
            <p className="max-w-full truncate text-lg font-black leading-none text-slate-950 sm:text-xl">
              {item.value}
            </p>

            <p className="mt-1 text-[9px] font-black uppercase tracking-[0.08em] text-slate-500">
              {item.label}
            </p>

            <p className="mt-0.5 h-3 max-w-full truncate text-[9px] text-slate-400">
              {item.note}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function MatchesMvpTable({
  matches,
  expandedMatchId,
  onToggleMatch,
}: {
  matches: MatchMvp[];
  expandedMatchId: string | null;
  onToggleMatch: (matchId: string) => void;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-600">
            Spiele
          </p>

          <h3 className="mt-1 text-[13px] font-black text-slate-950">
            MVP pro Spiel
          </h3>
        </div>

        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-black text-slate-500">
          {matches.length} Spiele
        </span>
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[760px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[9px] font-black uppercase tracking-wide text-slate-400">
              <th className="px-2 py-2">
                Datum
              </th>
              <th className="px-2 py-2">
                Typ
              </th>
              <th className="px-2 py-2">
                Gegner
              </th>
              <th className="px-2 py-2 text-center">
                Ergebnis
              </th>
              <th className="px-2 py-2">
                MVP
              </th>
              <th className="px-2 py-2 text-right">
                Punkte
              </th>
            </tr>
          </thead>

          <tbody>
            {matches.map(
              ({
                match,
                winners,
                playerSummaries,
              }) => {
                const score =
                  getMatchScore(match);

                const mvpPoints =
                  winners.length > 0
                    ? winners[0].totalPoints
                    : null;

                const isExpanded =
                  expandedMatchId === match.id;

                const fieldPlayerDetails =
                  playerSummaries.filter(
                    (item) =>
                      getPlayerGroup(
                        item.player,
                      ) === "field_player",
                  );

                const goalkeeperDetails =
                  playerSummaries.filter(
                    (item) =>
                      getPlayerGroup(
                        item.player,
                      ) === "goalkeeper",
                  );

                return (
                  <Fragment
                    key={match.id}
                  >
                    <tr
                      onClick={() =>
                        onToggleMatch(match.id)
                      }
                      className="cursor-pointer border-b border-slate-100 transition hover:bg-slate-50"
                      title="Spiel-KPIs anzeigen"
                    >
                      <td className="px-2 py-2 text-slate-500">
                        {formatDate(
                          match.match_date,
                        )}
                      </td>

                      <td className="px-2 py-2 text-slate-600">
                        {normalizeMatchType(
                          match.match_type,
                        ) === "friendly"
                          ? "Freundschaft"
                          : "Saison"}
                      </td>

                      <td className="px-2 py-2 font-black text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          <span>
                            {match.opponent ??
                              "–"}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {isExpanded
                              ? "▲"
                              : "▼"}
                          </span>
                        </span>
                      </td>

                      <td className="px-2 py-2 text-center font-mono font-black text-slate-900">
                        {score}
                      </td>

                      <td className="px-2 py-2">
                        {winners.length > 0 ? (
                          <div className="space-y-2">
                            {winners.map(
                              (winner) => (
                                <div
                                  key={
                                    winner.player.id
                                  }
                                >
                                  <p className="font-black text-slate-900">
                                    {getMvpPlayerName(
                                      winner.player,
                                    )}
                                  </p>

                                  <p className="text-[10px] text-slate-400">
                                    {winner.playerGroup ===
                                    "goalkeeper"
                                      ? "Torhüter"
                                      : "Feldspieler"}
                                  </p>
                                </div>
                              ),
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            Keine Daten
                          </span>
                        )}
                      </td>

                      <td className="px-2 py-2 text-right align-top font-black tabular-nums text-blue-700">
                        {mvpPoints !== null
                          ? formatMvpPoints(
                              mvpPoints,
                            )
                          : "–"}
                      </td>
                    </tr>

                    {isExpanded ? (
                      <tr className="border-b border-slate-200 bg-slate-50/70">
                        <td
                          colSpan={6}
                          className="px-3 py-3"
                        >
                          <MatchKpiDetails
                            opponent={
                              match.opponent
                            }
                            fieldPlayers={
                              fieldPlayerDetails
                            }
                            goalkeepers={
                              goalkeeperDetails
                            }
                          />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              },
            )}
          </tbody>
        </table>

        {matches.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Keine ausgewerteten Spiele.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function MatchKpiDetails({
  opponent,
  fieldPlayers,
  goalkeepers,
}: {
  opponent: string | null;
  fieldPlayers: PlayerSummary[];
  goalkeepers: PlayerSummary[];
}) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-600">
          Spiel-Details
          {opponent
            ? ` · ${opponent}`
            : ""}
        </p>
        <h4 className="mt-1 text-sm font-black text-slate-950">
          KPIs aller eingesetzten Spielerinnen
        </h4>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1040px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[9px] font-black uppercase tracking-wide text-slate-400">
              <th className="px-2 py-2">
                Feldspielerin
              </th>
              <th className="px-2 py-2 text-center">
                Tore
              </th>
              <th className="px-2 py-2 text-center">
                FW
              </th>
              <th className="px-2 py-2 text-center">
                Quote
              </th>
              <th className="px-2 py-2 text-center">
                Assists
              </th>
              <th className="px-2 py-2 text-center">
                BG
              </th>
              <th className="px-2 py-2 text-center">
                TF
              </th>
              <th className="px-2 py-2 text-center">
                Blocks
              </th>
              <th className="px-2 py-2 text-center">
                2 Min.
              </th>
              <th className="px-2 py-2 text-center">
                Rot
              </th>
              <th className="px-2 py-2 text-right">
                MVP
              </th>
            </tr>
          </thead>
          <tbody>
            {fieldPlayers.map((item) => (
              <tr
                key={item.player.id}
                className="border-b border-slate-100 last:border-b-0"
              >
                <td className="px-2 py-2 font-black text-slate-900">
                  {getMvpPlayerName(
                    item.player,
                  )}
                </td>
                <Cell value={item.goals} />
                <Cell value={item.misses} />
                <Cell
                  value={
                    item.goals + item.misses >
                    0
                      ? `${formatNumber(
                          item.shotPercentage,
                        )} %`
                      : "–"
                  }
                />
                <Cell value={item.assists} />
                <Cell value={item.steals} />
                <Cell value={item.turnovers} />
                <Cell value={item.blocks} />
                <Cell value={item.twoMinutes} />
                <Cell value={item.redCards} />
                <td className="px-2 py-2 text-right font-black tabular-nums text-blue-700">
                  {formatMvpPoints(
                    item.mvpPoints,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {goalkeepers.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[9px] font-black uppercase tracking-wide text-slate-400">
                <th className="px-2 py-2">
                  Torhüter
                </th>
                <th className="px-2 py-2 text-center">
                  Paraden
                </th>
                <th className="px-2 py-2 text-center">
                  Quote
                </th>
                <th className="px-2 py-2 text-center">
                  Gegentore
                </th>
                <th className="px-2 py-2 text-center">
                  7m-Paraden
                </th>
                <th className="px-2 py-2 text-center">
                  Assists
                </th>
                <th className="px-2 py-2 text-center">
                  TF
                </th>
                <th className="px-2 py-2 text-right">
                  MVP
                </th>
              </tr>
            </thead>
            <tbody>
              {goalkeepers.map((item) => (
                <tr
                  key={item.player.id}
                  className="border-b border-slate-100 last:border-b-0"
                >
                  <td className="px-2 py-2 font-black text-slate-900">
                    {getMvpPlayerName(
                      item.player,
                    )}
                  </td>
                  <Cell value={item.saves} />
                  <Cell
                    value={
                      item.saves +
                        item.goalsConceded >
                      0
                        ? `${formatNumber(
                            item.savePercentage,
                          )} %`
                        : "–"
                    }
                  />
                  <Cell
                    value={
                      item.goalsConceded
                    }
                  />
                  <Cell
                    value={
                      item.penaltySaves
                    }
                  />
                  <Cell value={item.assists} />
                  <Cell
                    value={item.turnovers}
                  />
                  <td className="px-2 py-2 text-right font-black tabular-nums text-blue-700">
                    {formatMvpPoints(
                      item.mvpPoints,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function FieldPlayerTable({
  players,
}: {
  players: PlayerSummary[];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-600">
            Feldspieler
          </p>

          <h3 className="mt-1 text-[13px] font-black text-slate-950">
            Gesamt-KPIs & MVP-Punkte
          </h3>
        </div>

        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-black text-slate-500">
          {players.length} Spieler
        </span>
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[1300px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[9px] font-black uppercase tracking-wide text-slate-400">
              <th className="px-2 py-2">
                Spielerin
              </th>
              <th className="px-2 py-2 text-center">
                Sp.
              </th>
              <th className="px-2 py-2 text-center">
                Tore
              </th>
              <th className="px-2 py-2 text-center">
                FW
              </th>
              <th className="px-2 py-2 text-center">
                Quote
              </th>
              <th className="px-2 py-2 text-center">
                Assists
              </th>
              <th className="px-2 py-2 text-center">
                BG
              </th>
              <th className="px-2 py-2 text-center">
                TF
              </th>
              <th className="px-2 py-2 text-center">
                Blocks
              </th>
              <th className="px-2 py-2 text-center">
                2 Min.
              </th>
              <th className="px-2 py-2 text-center">
                Rot
              </th>
              <th className="px-2 py-2 text-center">
                Spiel-MVPs
              </th>
              <th className="px-2 py-2 text-center">
                Ø MVP/Spiel
              </th>
              <th className="px-2 py-2 text-right">
                MVP
              </th>
            </tr>
          </thead>

          <tbody>
            {players.map((item) => (
              <tr
                key={item.player.id}
                className="border-b border-slate-100 last:border-b-0"
              >
                <td className="px-2 py-2">
                  <p className="font-black text-slate-900">
                    {getMvpPlayerName(
                      item.player,
                    )}
                  </p>

                  <p className="text-[10px] text-slate-400">
                    {item.player.position ??
                      "–"}
                  </p>
                </td>

                <Cell
                  value={item.appearances}
                />
                <Cell value={item.goals} />
                <Cell value={item.misses} />
                <Cell
                  value={
                    item.goals +
                      item.misses >
                    0
                      ? `${formatNumber(
                          item.shotPercentage,
                        )} %`
                      : "–"
                  }
                />
                <Cell value={item.assists} />
                <Cell value={item.steals} />
                <Cell
                  value={item.turnovers}
                />
                <Cell value={item.blocks} />
                <Cell
                  value={item.twoMinutes}
                />
                <Cell
                  value={item.redCards}
                />
                <Cell
                  value={item.gameMvpCount}
                />
                <Cell
                  value={
                    item.appearances > 0
                      ? formatNumber(
                          item.averageMvpPoints,
                        )
                      : "–"
                  }
                />

                <td className="px-2 py-2 text-right font-black tabular-nums text-blue-700">
                  {formatMvpPoints(
                    item.mvpPoints,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {players.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Keine Feldspielerwerte.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function GoalkeeperTable({
  players,
}: {
  players: PlayerSummary[];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-600">
            Torhüter
          </p>

          <h3 className="mt-1 text-[13px] font-black text-slate-950">
            Gesamt-KPIs & MVP-Punkte
          </h3>
        </div>

        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-black text-slate-500">
          {players.length} Torhüter
        </span>
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[1030px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[9px] font-black uppercase tracking-wide text-slate-400">
              <th className="px-2 py-2">
                Torhüter
              </th>
              <th className="px-2 py-2 text-center">
                Sp.
              </th>
              <th className="px-2 py-2 text-center">
                Paraden
              </th>
              <th className="px-2 py-2 text-center">
                Quote
              </th>
              <th className="px-2 py-2 text-center">
                Gegentore
              </th>
              <th className="px-2 py-2 text-center">
                7m-Paraden
              </th>
              <th className="px-2 py-2 text-center">
                Assists
              </th>
              <th className="px-2 py-2 text-center">
                TF
              </th>
              <th className="px-2 py-2 text-center">
                Spiel-MVPs
              </th>
              <th className="px-2 py-2 text-center">
                Ø MVP/Spiel
              </th>
              <th className="px-2 py-2 text-right">
                MVP
              </th>
            </tr>
          </thead>

          <tbody>
            {players.map((item) => (
              <tr
                key={item.player.id}
                className="border-b border-slate-100 last:border-b-0"
              >
                <td className="px-2 py-2">
                  <p className="font-black text-slate-900">
                    {getMvpPlayerName(
                      item.player,
                    )}
                  </p>

                  <p className="text-[10px] text-slate-400">
                    {item.player.position ??
                      "Torhüter"}
                  </p>
                </td>

                <Cell
                  value={item.appearances}
                />
                <Cell value={item.saves} />
                <Cell
                  value={
                    item.saves +
                      item.goalsConceded >
                    0
                      ? `${formatNumber(
                          item.savePercentage,
                        )} %`
                      : "–"
                  }
                />
                <Cell
                  value={item.goalsConceded}
                />
                <Cell
                  value={item.penaltySaves}
                />
                <Cell value={item.assists} />
                <Cell
                  value={item.turnovers}
                />
                <Cell
                  value={item.gameMvpCount}
                />
                <Cell
                  value={
                    item.appearances > 0
                      ? formatNumber(
                          item.averageMvpPoints,
                        )
                      : "–"
                  }
                />

                <td className="px-2 py-2 text-right font-black tabular-nums text-blue-700">
                  {formatMvpPoints(
                    item.mvpPoints,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {players.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Keine Torhüterwerte.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Cell({
  value,
}: {
  value: number | string;
}) {
  return (
    <td className="px-2 py-2 text-center font-bold tabular-nums text-slate-700">
      {value}
    </td>
  );
}

function LoadingState() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

      <p className="mt-4 text-sm font-bold text-slate-700">
        MVP-Auswertung wird geladen …
      </p>
    </div>
  );
}

function LoadingDataState() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

      <p className="mt-3 text-xs font-bold text-slate-500">
        Spiele und KPIs werden ausgewertet …
      </p>
    </div>
  );
}

function EmptyTeamState() {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <h3 className="text-base font-black text-slate-900">
        Keine Mannschaft ausgewählt
      </h3>

      <p className="mt-2 text-sm text-slate-500">
        Wähle zuerst oben in der App eine
        Mannschaft aus.
      </p>
    </div>
  );
}

function ErrorMessage({
  message,
}: {
  message: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
    >
      {message}
    </div>
  );
}

function normalizeEventValue(
  value: number | null,
): number {
  if (value === null) {
    return 1;
  }

  return Number.isFinite(value)
    ? value
    : 1;
}

function normalizeMatchType(
  value: string | null,
): string {
  return value
    ?.trim()
    .toLowerCase() ?? "";
}

function getMatchScore(
  match: Match,
): string {
  const isHome =
    match.is_home ??
    match.home ??
    true;

  const ownScore = isHome
    ? match.home_score
    : match.away_score;

  const opponentScore = isHome
    ? match.away_score
    : match.home_score;

  if (
    ownScore === null ||
    opponentScore === null
  ) {
    return "–";
  }

  return `${ownScore}:${opponentScore}`;
}

function formatDate(
  value: string | null,
): string {
  if (!value) {
    return "–";
  }

  const date = new Date(
    `${value}T12:00:00`,
  );

  return new Intl.DateTimeFormat(
    "de-DE",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
  ).format(date);
}

function formatNumber(
  value: number,
): string {
  return new Intl.NumberFormat(
    "de-DE",
    {
      maximumFractionDigits: 1,
    },
  ).format(value);
}

function createInitials(
  value: string,
): string {
  const words = value
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "HB";
  }

  if (words.length === 1) {
    return words[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return `${words[0][0]}${
    words[1][0]
  }`.toUpperCase();
}
