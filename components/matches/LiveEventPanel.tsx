"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import ActionDock from "@/components/live/ActionDock";

import PlayerStatsRow, {
  type LivePlayer,
} from "@/components/live/PlayerStatsRow";

import {
  getEventDefinition,
  isGoalkeeper,
  type LiveEventType,
} from "@/lib/live-events";

import {
  createOfflineEvent,
  deleteOfflineEvents,
  getOfflineEventsForMatch,
  type OfflineMatchEvent,
} from "@/lib/offline-db";

import {
  isBrowserOnline,
  syncPendingLiveEvents,
} from "@/lib/live-event-sync";

import { supabase } from "@/lib/supabase";

type MatchEvent = {
  id: string;
  match_id: string;
  player_id: string;
  event_type: string;
  minute: number | null;
  match_second: number | null;
  value: number | null;
  created_at?: string;
  client_event_id?: string | null;
  local_id?: string;
};

type MatchScoreState = {
  home_score: number | null;
  away_score: number | null;
  home: boolean | null;
  is_home: boolean | null;
  current_goalkeeper_id: string | null;
};

type MatchScoreUpdateDetail = {
  matchId: string;
  ownScore: number;
  opponentScore: number;
};

const MATCH_SCORE_EVENT_NAME =
  "handball-match-score-update";

type MatchScoreRequestDetail = {
  matchId: string;
  delta: 1 | -1;
};

type ClockUpdateDetail = {
  matchId: string;
  seconds: number;
  running: boolean;
  updatedAt: number;
};

const MATCH_SCORE_REQUEST_EVENT_NAME =
  "handball-opponent-score-request";

const CLOCK_EVENT_NAME =
  "handball-game-clock-update";

type Props = {
  matchId: string;
  teamId: string;
};

type SummaryAction = {
  type: LiveEventType;
  label: string;
  shortLabel: string;
  icon: string;
};

type PlayerPenaltyState = {
  yellowCards: number;
  twoMinutes: number;
  redCards: number;
};

const summaryActions: SummaryAction[] = [
  {
    type: "goal",
    label: "Tore",
    shortLabel: "Tore",
    icon: "🥅",
  },
  {
    type: "miss",
    label: "Fehlwürfe",
    shortLabel: "FW",
    icon: "❌",
  },
  {
    type: "assist",
    label: "Assists",
    shortLabel: "Assists",
    icon: "🤝",
  },
  {
    type: "steal",
    label: "Ballgewinne",
    shortLabel: "Gewinn",
    icon: "⚡",
  },
  {
    type: "turnover",
    label: "Ballverluste",
    shortLabel: "Verlust",
    icon: "⚫",
  },
  {
    type: "block",
    label: "Blocks",
    shortLabel: "Blocks",
    icon: "🛡️",
  },
  {
    type: "save",
    label: "Paraden",
    shortLabel: "Paraden",
    icon: "🧤",
  },
  {
    type: "yellow_card",
    label: "Gelbe Karten",
    shortLabel: "Gelb",
    icon: "🟨",
  },
  {
    type: "two_minutes",
    label: "Zwei-Minuten-Strafen",
    shortLabel: "2 Min.",
    icon: "⏱️",
  },
  {
    type: "red_card",
    label: "Rote Karten",
    shortLabel: "Rot",
    icon: "🟥",
  },
];

export default function LiveEventPanel({
  matchId,
  teamId,
}: Props) {
  const [players, setPlayers] = useState<
    LivePlayer[]
  >([]);

  const [events, setEvents] = useState<
    MatchEvent[]
  >([]);

  const [
    selectedPlayer,
    setSelectedPlayer,
  ] = useState<LivePlayer | null>(null);

  const [
    activeGoalkeeper,
    setActiveGoalkeeper,
  ] = useState<LivePlayer | null>(null);

  const [matchSeconds, setMatchSeconds] =
    useState(0);

  const [savingKey, setSavingKey] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [matchScore, setMatchScore] =
    useState<MatchScoreState | null>(null);

  const [scoreSaving, setScoreSaving] =
    useState(false);

  const loadMatchScore = useCallback(async () => {
    const { data, error } = await supabase
      .from("matches")
      .select(
        "home_score, away_score, home, is_home, current_goalkeeper_id",
      )
      .eq("id", matchId)
      .maybeSingle();

    if (error) {
      alert(error.message);
      return;
    }

    if (!data) {
      setMatchScore(null);
      return;
    }

    const nextScore: MatchScoreState = {
      home_score: data.home_score ?? 0,
      away_score: data.away_score ?? 0,
      home: data.home ?? true,
      is_home: data.is_home ?? null,
      current_goalkeeper_id:
        data.current_goalkeeper_id ?? null,
    };

    setMatchScore(nextScore);

    const homeMatch =
      nextScore.is_home ??
      nextScore.home ??
      true;

    window.dispatchEvent(
      new CustomEvent<MatchScoreUpdateDetail>(
        MATCH_SCORE_EVENT_NAME,
        {
          detail: {
            matchId,
            ownScore: homeMatch
              ? nextScore.home_score ?? 0
              : nextScore.away_score ?? 0,
            opponentScore: homeMatch
              ? nextScore.away_score ?? 0
              : nextScore.home_score ?? 0,
          },
        },
      ),
    );
  }, [matchId]);

  const loadPlayers = useCallback(async () => {
    const {
      data: rosterData,
      error: rosterError,
    } = await supabase
      .from("match_players")
      .select(
        "player_id, starter, selected, shirt_number",
      )
      .eq("match_id", matchId)
      .eq("selected", true)
      .order("starter", {
        ascending: false,
      });

    if (rosterError) {
      alert(rosterError.message);
      return;
    }

    const roster = rosterData ?? [];

    if (roster.length === 0) {
      setPlayers([]);
      setSelectedPlayer(null);
      return;
    }

    const playerIds = roster.map(
      (item) => item.player_id,
    );

    const {
      data: playerData,
      error: playerError,
    } = await supabase
      .from("players")
      .select(
        "id, team_id, first_name, last_name, shirt_number, position",
      )
      .in("id", playerIds);

    if (playerError) {
      alert(playerError.message);
      return;
    }

    const playersById = new Map(
      ((playerData ?? []) as LivePlayer[]).map(
        (player) => [player.id, player],
      ),
    );

    const loadedPlayers = roster
      .map((rosterPlayer) => {
        const player = playersById.get(
          rosterPlayer.player_id,
        );

        if (!player) {
          return null;
        }

        return {
          ...player,
          shirt_number:
            rosterPlayer.shirt_number ??
            player.shirt_number,
        };
      })
      .filter(
        (
          player,
        ): player is LivePlayer =>
          player !== null,
      );

    setPlayers(loadedPlayers);

    setSelectedPlayer((currentPlayer) => {
      if (currentPlayer) {
        const existingPlayer =
          loadedPlayers.find(
            (player) =>
              player.id ===
              currentPlayer.id,
          );

        if (existingPlayer) {
          return existingPlayer;
        }
      }

      return loadedPlayers[0] ?? null;
    });
  }, [matchId]);

  const loadEvents = useCallback(async () => {
    const offlineEvents =
      await getOfflineEventsForMatch(matchId);

    const unsyncedEvents = offlineEvents.filter(
      (event) => event.status !== "synced",
    );

    const localEvents = unsyncedEvents.map(
      offlineEventToMatchEvent,
    );

    if (!isBrowserOnline()) {
      setEvents(localEvents);
      return;
    }

    const { data, error } = await supabase
      .from("match_events")
      .select(
        "id, match_id, player_id, event_type, minute, match_second, value, created_at, client_event_id",
      )
      .eq("match_id", matchId)
      .order("created_at", {
        ascending: true,
      });

    if (error) {
      setEvents(localEvents);
      return;
    }

    const serverEvents =
      (data ?? []) as MatchEvent[];

    setEvents(
      [...serverEvents, ...localEvents].sort(
        compareMatchEvents,
      ),
    );
  }, [matchId]);

  useEffect(() => {
    void loadMatchScore();
  }, [loadMatchScore]);

  useEffect(() => {
    void loadPlayers();
  }, [loadPlayers]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);


  useEffect(() => {
    const storageKey =
      `handball-game-clock-${matchId}`;

    const storedValue =
      window.localStorage.getItem(storageKey);

    if (storedValue) {
      try {
        const storedState = JSON.parse(
          storedValue,
        ) as {
          seconds?: number;
        };

        setMatchSeconds(
          Math.min(
            Math.max(
              Math.floor(
                storedState.seconds ?? 0,
              ),
              0,
            ),
            3600,
          ),
        );
      } catch {
        setMatchSeconds(0);
      }
    }

    function handleClockUpdate(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<ClockUpdateDetail>;

      if (
        customEvent.detail?.matchId !==
        matchId
      ) {
        return;
      }

      setMatchSeconds(
        customEvent.detail.seconds,
      );
    }

    window.addEventListener(
      CLOCK_EVENT_NAME,
      handleClockUpdate,
    );

    return () => {
      window.removeEventListener(
        CLOCK_EVENT_NAME,
        handleClockUpdate,
      );
    };
  }, [matchId]);


  useEffect(() => {
    async function syncAndReload() {
      await syncPendingLiveEvents({ matchId });
      await loadEvents();
    }

    function handleOnline() {
      void syncAndReload();
    }

    window.addEventListener("online", handleOnline);

    if (isBrowserOnline()) {
      void syncAndReload();
    }

    return () => {
      window.removeEventListener(
        "online",
        handleOnline,
      );
    };
  }, [loadEvents, matchId]);

  function countPlayerEvents(
    playerId: string,
    eventType: string,
  ): number {
    return events
      .filter(
        (event) =>
          event.player_id === playerId &&
          event.event_type === eventType,
      )
      .reduce(
        (sum, event) =>
          sum + (event.value ?? 1),
        0,
      );
  }

  const goalkeepers = useMemo(() => {
    return players.filter((player) =>
      isGoalkeeper(player.position),
    );
  }, [players]);

  useEffect(() => {
    if (goalkeepers.length === 0) {
      setActiveGoalkeeper(null);
      return;
    }

    const savedGoalkeeper =
      goalkeepers.find(
        (player) =>
          player.id ===
          matchScore?.current_goalkeeper_id,
      ) ?? null;

    if (savedGoalkeeper) {
      setActiveGoalkeeper(savedGoalkeeper);
      return;
    }

    const defaultGoalkeeper =
      goalkeepers[0];

    setActiveGoalkeeper(defaultGoalkeeper);

    void supabase
      .from("matches")
      .update({
        current_goalkeeper_id:
          defaultGoalkeeper.id,
      })
      .eq("id", matchId);

    setMatchScore((currentScore) =>
      currentScore
        ? {
            ...currentScore,
            current_goalkeeper_id:
              defaultGoalkeeper.id,
          }
        : currentScore,
    );
  }, [
    goalkeepers,
    matchId,
    matchScore?.current_goalkeeper_id,
  ]);

  const selectGoalkeeper = useCallback(
    async (goalkeeper: LivePlayer) => {
      setActiveGoalkeeper(goalkeeper);
      setSelectedPlayer(goalkeeper);

      const previousGoalkeeperId =
        matchScore?.current_goalkeeper_id ??
        null;

      setMatchScore((currentScore) =>
        currentScore
          ? {
              ...currentScore,
              current_goalkeeper_id:
                goalkeeper.id,
            }
          : currentScore,
      );

      const { error } = await supabase
        .from("matches")
        .update({
          current_goalkeeper_id:
            goalkeeper.id,
        })
        .eq("id", matchId);

      if (error) {
        setMatchScore((currentScore) =>
          currentScore
            ? {
                ...currentScore,
                current_goalkeeper_id:
                  previousGoalkeeperId,
              }
            : currentScore,
        );

        const previousGoalkeeper =
          goalkeepers.find(
            (player) =>
              player.id ===
              previousGoalkeeperId,
          ) ?? null;

        setActiveGoalkeeper(
          previousGoalkeeper,
        );

        alert(
          `Torhüterauswahl konnte nicht gespeichert werden: ${error.message}`,
        );
        return;
      }

      showTemporaryMessage(
        `Aktiver Torhüter: ${getFullPlayerName(
          goalkeeper,
        )}`,
      );
    },
    [
      goalkeepers,
      matchId,
      matchScore?.current_goalkeeper_id,
    ],
  );

  const fieldPlayers = useMemo(() => {
    return players.filter(
      (player) =>
        !isGoalkeeper(player.position),
    );
  }, [players]);

  const teamStats = useMemo(() => {
    return summaryActions.map((action) => {
      const eventTypes =
        action.type === "save"
          ? ["save", "penalty_save"]
          : [action.type];

      return {
        ...action,

        value: events
          .filter((event) =>
            eventTypes.includes(
              event.event_type as LiveEventType,
            ),
          )
          .reduce(
            (sum, event) =>
              sum + (event.value ?? 1),
            0,
          ),
      };
    });
  }, [events]);

  const lastEvent =
    events.length > 0
      ? events[events.length - 1]
      : null;

  const isHomeMatch =
    matchScore?.is_home ??
    matchScore?.home ??
    true;

  const ownScore = isHomeMatch
    ? matchScore?.home_score ?? 0
    : matchScore?.away_score ?? 0;

  const opponentScore = isHomeMatch
    ? matchScore?.away_score ?? 0
    : matchScore?.home_score ?? 0;

  const updateScore = useCallback(
    async (
      side: "own" | "opponent",
      change: 1 | -1,
    ) => {
      if (!matchScore || scoreSaving) {
        return false;
      }

      const updatesOwnScore = side === "own";
      const updatesHomeScore = updatesOwnScore
        ? isHomeMatch
        : !isHomeMatch;

      const currentValue = updatesHomeScore
        ? matchScore.home_score ?? 0
        : matchScore.away_score ?? 0;

      const nextValue = Math.max(
        0,
        currentValue + change,
      );

      if (nextValue === currentValue) {
        return false;
      }

      const nextScore: MatchScoreState = {
        ...matchScore,
        home_score: updatesHomeScore
          ? nextValue
          : matchScore.home_score ?? 0,
        away_score: updatesHomeScore
          ? matchScore.away_score ?? 0
          : nextValue,
      };

      setMatchScore(nextScore);
      setScoreSaving(true);

      const { error } = await supabase
        .from("matches")
        .update({
          home_score: nextScore.home_score,
          away_score: nextScore.away_score,
        })
        .eq("id", matchId);

      setScoreSaving(false);

      if (error) {
        setMatchScore(matchScore);
        alert(
          `Der Spielstand konnte nicht gespeichert werden: ${error.message}`,
        );
        return false;
      }

      window.dispatchEvent(
        new CustomEvent<MatchScoreUpdateDetail>(
          MATCH_SCORE_EVENT_NAME,
          {
            detail: {
              matchId,
              ownScore: updatesOwnScore
                ? nextValue
                : ownScore,
              opponentScore: updatesOwnScore
                ? opponentScore
                : nextValue,
            },
          },
        ),
      );

      return true;
    },
    [
      isHomeMatch,
      matchId,
      matchScore,
      opponentScore,
      ownScore,
      scoreSaving,
    ],
  );


  useEffect(() => {
    async function handleOpponentScoreRequest(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<MatchScoreRequestDetail>;

      if (
        customEvent.detail?.matchId !==
        matchId
      ) {
        return;
      }

      if (customEvent.detail.delta === 1) {
        if (!activeGoalkeeper) {
          showTemporaryMessage(
            "Bitte zuerst einen aktiven Torhüter auswählen",
          );
          return;
        }

        const scoreUpdated =
          await updateScore(
            "opponent",
            1,
          );

        if (!scoreUpdated) {
          return;
        }

        await saveEvent(
          activeGoalkeeper,
          "goal_conceded",
        );

        return;
      }

      const lastGoalConceded =
        [...events]
          .reverse()
          .find(
            (matchEvent) =>
              matchEvent.event_type ===
              "goal_conceded",
          ) ?? null;

      const scoreUpdated =
        await updateScore(
          "opponent",
          -1,
        );

      if (
        scoreUpdated &&
        lastGoalConceded
      ) {
        await removeSingleEvent(
          lastGoalConceded,
        );

        showTemporaryMessage(
          "Letztes Gegentor korrigiert",
        );
      }
    }

    window.addEventListener(
      MATCH_SCORE_REQUEST_EVENT_NAME,
      handleOpponentScoreRequest,
    );

    return () => {
      window.removeEventListener(
        MATCH_SCORE_REQUEST_EVENT_NAME,
        handleOpponentScoreRequest,
      );
    };
  }, [
    activeGoalkeeper,
    events,
    matchId,
    updateScore,
  ]);

  function getPlayerPenaltyState(
    playerId: string,
  ): PlayerPenaltyState {
    const penaltyEvents = events.filter(
      (event) =>
        event.player_id === playerId &&
        [
          "yellow_card",
          "two_minutes",
          "red_card",
        ].includes(event.event_type),
    );

    const countPenalty = (eventType: string) =>
      penaltyEvents
        .filter(
          (event) =>
            event.event_type === eventType,
        )
        .reduce(
          (sum, event) =>
            sum + (event.value ?? 1),
          0,
        );

    return {
      yellowCards: countPenalty("yellow_card"),
      twoMinutes: countPenalty("two_minutes"),
      redCards: countPenalty("red_card"),
    };
  }

  async function saveEvent(
    player: LivePlayer,
    eventType: string,
  ) {
    if (savingKey !== "") {
      return;
    }

    const key =
      `${player.id}-${eventType}`;

    setSavingKey(key);
    setMessage("");

    try {
      const validMatchSecond = Math.min(
        Math.max(
          Math.floor(matchSeconds),
          0,
        ),
        3600,
      );

      const currentMinute = Math.floor(
        validMatchSecond / 60,
      );

      let createsAutomaticRedCard = false;

      const isPenaltyEvent =
        eventType === "yellow_card" ||
        eventType === "two_minutes" ||
        eventType === "red_card";

      if (isPenaltyEvent) {
        const penaltyState =
          getPlayerPenaltyState(player.id);

        if (penaltyState.redCards > 0) {
          showTemporaryMessage(
            `${getFullPlayerName(
              player,
            )} ist bereits disqualifiziert`,
          );

          return;
        }

        if (
          eventType === "yellow_card" &&
          penaltyState.yellowCards >= 1
        ) {
          showTemporaryMessage(
            `${getFullPlayerName(
              player,
            )} hat bereits eine Gelbe Karte`,
          );

          return;
        }

        if (
          eventType === "two_minutes" &&
          penaltyState.twoMinutes >= 3
        ) {
          showTemporaryMessage(
            `${getFullPlayerName(
              player,
            )} hat bereits drei Zeitstrafen`,
          );

          return;
        }

        createsAutomaticRedCard =
          eventType === "two_minutes" &&
          penaltyState.twoMinutes === 2;
      }

      const offlineEvents: OfflineMatchEvent[] = [];

      offlineEvents.push(
        await createOfflineEvent({
          matchId,
          playerId: player.id,
          eventType,
          minute: currentMinute,
          matchSecond: validMatchSecond,
          value: 1,
        }),
      );

      if (createsAutomaticRedCard) {
        offlineEvents.push(
          await createOfflineEvent({
            matchId,
            playerId: player.id,
            eventType: "red_card",
            minute: currentMinute,
            matchSecond: validMatchSecond,
            value: 1,
          }),
        );
      }

      setEvents((currentEvents) =>
        [
          ...currentEvents,
          ...offlineEvents.map(
            offlineEventToMatchEvent,
          ),
        ].sort(compareMatchEvents),
      );

      if (eventType === "goal") {
        await updateScore("own", 1);
      }

      const action =
        getEventDefinition(eventType);

      showTemporaryMessage(
        createsAutomaticRedCard
          ? `3. Zeitstrafe und Rote Karte · ${getFullPlayerName(
              player,
            )}`
          : `${action?.label ?? eventType} · ${getFullPlayerName(
              player,
            )}${
              isBrowserOnline()
                ? ""
                : " · offline gespeichert"
            }`,
      );

      if (isBrowserOnline()) {
        await syncPendingLiveEvents({ matchId });
        await loadEvents();
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Aktion konnte nicht gespeichert werden.";

      alert(errorMessage);
    } finally {
      setSavingKey("");
    }
  }

  async function removeSingleEvent(
    eventToRemove: MatchEvent,
  ): Promise<boolean> {
    if (eventToRemove.local_id) {
      await deleteOfflineEvents([
        eventToRemove.local_id,
      ]);
    } else {
      if (!isBrowserOnline()) {
        showTemporaryMessage(
          "Ein synchronisiertes Gegentor kann nur online korrigiert werden",
        );
        return false;
      }

      const { error } = await supabase
        .from("match_events")
        .delete()
        .eq("id", eventToRemove.id);

      if (error) {
        alert(error.message);
        return false;
      }
    }

    setEvents((currentEvents) =>
      currentEvents.filter(
        (matchEvent) =>
          matchEvent.id !==
          eventToRemove.id,
      ),
    );

    if (isBrowserOnline()) {
      await loadEvents();
    }

    return true;
  }

  async function undoLastEvent() {
    if (
      !lastEvent ||
      savingKey !== ""
    ) {
      return;
    }

    setSavingKey("undo");
    setMessage("");

    try {
      const previousEvent =
        events.length >= 2
          ? events[events.length - 2]
          : null;

      const automaticRedCardPair =
        lastEvent.event_type ===
          "red_card" &&
        previousEvent?.event_type ===
          "two_minutes" &&
        previousEvent.player_id ===
          lastEvent.player_id &&
        previousEvent.match_second ===
          lastEvent.match_second;

      const eventsToUndo =
        automaticRedCardPair &&
        previousEvent
          ? [previousEvent, lastEvent]
          : [lastEvent];

      const localEvents = eventsToUndo.filter(
        (event) => Boolean(event.local_id),
      );

      const serverEvents = eventsToUndo.filter(
        (event) => !event.local_id,
      );

      if (localEvents.length > 0) {
        await deleteOfflineEvents(
          localEvents
            .map((event) => event.local_id)
            .filter(
              (localId): localId is string =>
                Boolean(localId),
            ),
        );
      }

      if (serverEvents.length > 0) {
        if (!isBrowserOnline()) {
          showTemporaryMessage(
            "Bereits synchronisierte Aktionen können nur online rückgängig gemacht werden",
          );
          return;
        }

        const { error } = await supabase
          .from("match_events")
          .delete()
          .in(
            "id",
            serverEvents.map(
              (event) => event.id,
            ),
          );

        if (error) {
          alert(error.message);
          return;
        }
      }

      const undoneIds = new Set(
        eventsToUndo.map((event) => event.id),
      );

      const undoneGoals = eventsToUndo.filter(
        (event) => event.event_type === "goal",
      ).length;

      for (let index = 0; index < undoneGoals; index += 1) {
        await updateScore("own", -1);
      }

      setEvents((currentEvents) =>
        currentEvents.filter(
          (event) => !undoneIds.has(event.id),
        ),
      );

      showTemporaryMessage(
        automaticRedCardPair
          ? "3. Zeitstrafe und Rote Karte rückgängig gemacht"
          : "Letzte Aktion rückgängig gemacht",
      );
    } finally {
      setSavingKey("");
    }
  }

  function showTemporaryMessage(
    nextMessage: string,
  ) {
    setMessage(nextMessage);

    window.setTimeout(() => {
      setMessage("");
    }, 1600);
  }

  function getPlayerName(
    playerId: string,
  ): string {
    const player = players.find(
      (item) => item.id === playerId,
    );

    if (!player) {
      return "Unbekannte Spielerin";
    }

    return getFullPlayerName(player);
  }

  function getActionLabel(
    eventType: string,
  ): string {
    return (
      getEventDefinition(eventType)
        ?.label ?? eventType
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden">
      <section className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1 shadow-sm">
        <div className="flex items-center gap-3">


          <div className="flex min-w-0 flex-1 flex-wrap gap-1">
            {teamStats.map((stat) => {
              const statTone =
                getSummaryStatTone(
                  stat.type,
                  stat.value,
                );

              return (
                <div
                  key={stat.type}
                  title={stat.label}
                  className={[
                    "flex h-8 min-w-[110px] flex-1 basis-[calc(20%-0.25rem)] items-center justify-center gap-1 rounded-lg border px-2 xl:basis-[calc(10%-0.25rem)]",
                    statTone.container,
                  ].join(" ")}
                >
                  <span className="text-sm min-[768px]:max-[1400px]:text-[17px]">
                    {stat.icon}
                  </span>

                  <span
                    className={[
                      "text-[9px] font-bold min-[768px]:max-[1400px]:text-[11px]",
                      statTone.label,
                    ].join(" ")}
                  >
                    {stat.shortLabel}
                  </span>

                  <span
                    className={[
                      "text-sm font-black min-[768px]:max-[1400px]:text-[17px]",
                      statTone.value,
                    ].join(" ")}
                  >
                    {stat.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-0.5">
          {message ? (
            <div className="truncate rounded-md border border-green-200 bg-green-50 px-3 py-0.5 text-[10px] font-semibold text-green-700">
              ✅ {message}
            </div>
          ) : lastEvent ? (
            <div className="truncate rounded-md border border-slate-200 bg-slate-50 px-3 py-0.5 text-[10px] text-slate-700">
              <span className="font-bold">
                Letzte Aktion:
              </span>{" "}

              {formatEventTime(lastEvent)} ·{" "}

              {getPlayerName(
                lastEvent.player_id,
              )}{" "}
              ·{" "}

              {getActionLabel(
                lastEvent.event_type,
              )}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-slate-200 px-3 py-0.5 text-[10px] text-slate-400">
              Noch keine Aktion erfasst
            </div>
          )}
        </div>
      </section>

      <section className="min-h-0 flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-sm [@media(pointer:coarse)_and_(orientation:landscape)]:mb-2">
        <div className="mb-0.5 flex h-6 items-center justify-between">
          <div>
            <h2 className="text-sm font-black leading-none text-slate-950">
              Spieler
            </h2>

            <p className="mt-0.5 text-[7px] leading-none text-slate-500">
              Spielerin auswählen und unten Aktion erfassen
            </p>
          </div>

          <div className="rounded-md bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-600">
            {players.length} Spieler
          </div>
        </div>

        {players.length > 0 ? (
          <div className="space-y-[2px]">
            {goalkeepers.length > 0 && (
              <PlayerGroup
                title="Torhüter"
                badge="TW"
                players={goalkeepers}
                selectedPlayer={
                  selectedPlayer
                }
                activeGoalkeeper={
                  activeGoalkeeper
                }
                countPlayerEvents={
                  countPlayerEvents
                }
                onSelect={
                  selectGoalkeeper
                }
                accentClass="border-cyan-200 bg-cyan-50 text-cyan-800"
              />
            )}

            {fieldPlayers.length > 0 && (
              <PlayerGroup
                title="Feldspieler"
                badge="Feld"
                players={fieldPlayers}
                selectedPlayer={
                  selectedPlayer
                }
                activeGoalkeeper={null}
                countPlayerEvents={
                  countPlayerEvents
                }
                onSelect={
                  setSelectedPlayer
                }
                accentClass="border-slate-200 bg-slate-100 text-slate-700"
              />
            )}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
            Für dieses Team sind noch keine Spieler angelegt.
          </div>
        )}
      </section>

      <section className="shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white px-2 py-0.5 shadow-sm [@media(pointer:coarse)_and_(orientation:landscape)]:fixed [@media(pointer:coarse)_and_(orientation:landscape)]:bottom-2 [@media(pointer:coarse)_and_(orientation:landscape)]:left-2 [@media(pointer:coarse)_and_(orientation:landscape)]:right-2 [@media(pointer:coarse)_and_(orientation:landscape)]:z-[60] [@media(pointer:coarse)_and_(orientation:landscape)]:px-3 [@media(pointer:coarse)_and_(orientation:landscape)]:py-1.5">
        <ActionDock
          selectedPlayer={
            selectedPlayer
          }
          matchId={matchId}
          savingKey={savingKey}
          lastEventAvailable={Boolean(
            lastEvent,
          )}
          onSaveEvent={saveEvent}
          onUndoLastEvent={
            undoLastEvent
          }
        />
      </section>
    </div>
  );
}

type PlayerGroupProps = {
  title: string;
  badge: string;
  layout?: "goalkeepers" | "field";
  players: LivePlayer[];
  selectedPlayer: LivePlayer | null;
  activeGoalkeeper: LivePlayer | null;

  countPlayerEvents: (
    playerId: string,
    eventType: string,
  ) => number;

  onSelect: (
    player: LivePlayer,
  ) => void;

  accentClass: string;
};

function PlayerGroup({
  title,
  badge,
  layout,
  players,
  selectedPlayer,
  activeGoalkeeper,
  countPlayerEvents,
  onSelect,
  accentClass,
}: PlayerGroupProps) {
  const resolvedLayout =
    layout ??
    (title === "Torhüter"
      ? "goalkeepers"
      : "field");

  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="flex h-[18px] items-center gap-2 border-b border-slate-200 bg-slate-100 px-2">
        <span
          className={`rounded border px-1.5 py-0.5 text-[8px] font-black uppercase leading-none tracking-wide ${accentClass}`}
        >
          {badge}
        </span>

        <h3 className="text-[10px] font-black leading-none text-slate-800">
          {title}
        </h3>

        <span className="rounded bg-white px-1.5 py-0.5 text-[8px] font-bold leading-none text-slate-500">
          {players.length}
        </span>
      </div>

      <div
        className={[
          "grid grid-cols-1 gap-1 p-1",
          resolvedLayout === "goalkeepers"
            ? "sm:grid-cols-2 lg:grid-cols-3"
            : "sm:grid-cols-2 lg:grid-cols-3",
          "gap-[2px] p-[2px]",
        ].join(" ")}
      >
        {Array.from({
          length:
            resolvedLayout === "goalkeepers"
              ? 3
              : 15,
        }).map((_, index) => {
          const player = players[index];

          if (!player) {
            return (
              <div
                key={`empty-${resolvedLayout}-${index}`}
                aria-hidden="true"
                className="h-[34px] min-w-0 rounded-md border border-dashed border-slate-200 bg-slate-50/40"
              />
            );
          }

          return (
            <div
              key={player.id}
              className="min-w-0"
            >
              <PlayerStatsRow
                player={player}
                selected={
                  selectedPlayer?.id ===
                  player.id
                }
                activeGoalkeeper={
                  activeGoalkeeper?.id ===
                  player.id
                }
                countEvent={
                  countPlayerEvents
                }
                onSelect={onSelect}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

type SummaryStatTone = {
  container: string;
  label: string;
  value: string;
};

function getSummaryStatTone(
  type: LiveEventType,
  value: number,
): SummaryStatTone {
  if (
    type === "yellow_card" &&
    value > 0
  ) {
    return {
      container:
        "border-yellow-300 bg-yellow-100",
      label: "text-yellow-700",
      value: "text-yellow-950",
    };
  }

  if (
    type === "two_minutes" &&
    value > 0
  ) {
    return {
      container:
        "border-orange-300 bg-orange-100",
      label: "text-orange-700",
      value: "text-orange-950",
    };
  }

  if (
    type === "red_card" &&
    value > 0
  ) {
    return {
      container:
        "border-red-300 bg-red-100",
      label: "text-red-700",
      value: "text-red-900",
    };
  }

  return {
    container:
      "border-slate-200 bg-slate-50",
    label: "text-slate-500",
    value: "text-slate-950",
  };
}

function offlineEventToMatchEvent(
  event: OfflineMatchEvent,
): MatchEvent {
  return {
    id: `local:${event.localId}`,
    local_id: event.localId,
    client_event_id: event.localId,
    match_id: event.matchId,
    player_id: event.playerId,
    event_type: event.eventType,
    minute: event.minute,
    match_second: event.matchSecond,
    value: event.value,
    created_at: event.createdAt,
  };
}

function compareMatchEvents(
  firstEvent: MatchEvent,
  secondEvent: MatchEvent,
): number {
  const firstCreatedAt =
    firstEvent.created_at ?? "";

  const secondCreatedAt =
    secondEvent.created_at ?? "";

  return firstCreatedAt.localeCompare(
    secondCreatedAt,
  );
}

function getFullPlayerName(
  player: LivePlayer,
): string {
  const fullName =
    `${player.first_name ?? ""} ${
      player.last_name ?? ""
    }`.trim();

  return (
    fullName ||
    "Unbekannte Spielerin"
  );
}

function formatEventTime(
  event: MatchEvent,
): string {
  if (event.match_second !== null) {
    const minutes = Math.floor(
      event.match_second / 60,
    );

    const seconds =
      event.match_second % 60;

    return `${String(minutes).padStart(
      2,
      "0",
    )}:${String(seconds).padStart(
      2,
      "0",
    )}`;
  }

  if (event.minute !== null) {
    return `${event.minute}'`;
  }

  return "–";
}