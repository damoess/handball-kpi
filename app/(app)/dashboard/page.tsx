"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useTeam,
} from "@/components/app/TeamContext";
import DashboardKpiStrip from "@/components/dashboard/DashboardKpiStrip";
import TeamOverview from "@/app/(app)/statistik/components/TeamOverview";
import type {
  DashboardMatch,
} from "@/components/dashboard/dashboard-types";
import { supabase } from "@/lib/supabase";

type DashboardEvent = {
  match_id: string;
  player_id: string;
  event_type: string;
};

type DashboardPlayer = {
  id: string;
  position: string | null;
};

export default function Dashboard() {
  const { selectedTeamId } =
    useTeam();

  const [
    finishedMatches,
    setFinishedMatches,
  ] =
    useState<DashboardMatch[]>([]);

  const [
    dashboardEvents,
    setDashboardEvents,
  ] =
    useState<DashboardEvent[]>([]);

  const [
    dashboardPlayers,
    setDashboardPlayers,
  ] =
    useState<DashboardPlayer[]>([]);

  const [
    hasValidTeam,
    setHasValidTeam,
  ] =
    useState(false);

  const [
    checkingTeam,
    setCheckingTeam,
  ] =
    useState(true);

  const checkSelectedTeam =
    useCallback(async () => {
      setCheckingTeam(true);
      setHasValidTeam(false);

      if (!selectedTeamId) {
        setCheckingTeam(false);
        return;
      }

      const {
        data: { user },
        error: userError,
      } =
        await supabase.auth.getUser();

      if (
        userError ||
        !user
      ) {
        setCheckingTeam(false);
        return;
      }

      const {
        data,
        error,
      } =
        await supabase
          .from("teams")
          .select("id")
          .eq(
            "id",
            selectedTeamId,
          )
          .eq(
            "user_id",
            user.id,
          )
          .maybeSingle();

      if (error) {
        console.error(
          "Dashboard-Mannschaft konnte nicht geprüft werden:",
          error.message,
        );

        setHasValidTeam(false);
        setCheckingTeam(false);
        return;
      }

      setHasValidTeam(
        Boolean(data),
      );

      setCheckingTeam(false);
    }, [selectedTeamId]);

  const loadDashboard =
    useCallback(async () => {
      if (
        !selectedTeamId ||
        !hasValidTeam
      ) {
        setFinishedMatches([]);
        setDashboardEvents([]);
        setDashboardPlayers([]);
        return;
      }

      const [
        matchesResult,
        playersResult,
      ] = await Promise.all([
        supabase
          .from("matches")
          .select(
            "id, team_id, opponent, match_date, is_home, home, home_score, away_score, competition, location, status",
          )
          .eq(
            "team_id",
            selectedTeamId,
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
          .select("id, position")
          .eq(
            "team_id",
            selectedTeamId,
          ),
      ]);

      const {
        data,
        error,
      } = matchesResult;

      if (error) {
        console.error(
          "Dashboard-Spiele konnten nicht geladen werden:",
          error.message,
        );

        setFinishedMatches([]);
        setDashboardEvents([]);
        return;
      }

      if (playersResult.error) {
        console.error(
          "Dashboard-Spieler konnten nicht geladen werden:",
          playersResult.error.message,
        );

        setDashboardPlayers([]);
      } else {
        setDashboardPlayers(
          (playersResult.data ??
            []) as DashboardPlayer[],
        );
      }

      const matches =
        (data ??
          []) as unknown as DashboardMatch[];

      setFinishedMatches(matches);

      const matchIds =
        matches.map(
          (match) => match.id,
        );

      if (matchIds.length === 0) {
        setDashboardEvents([]);
        return;
      }

      const {
        data: eventData,
        error: eventError,
      } =
        await supabase
          .from("match_events")
          .select(
            "match_id, player_id, event_type",
          )
          .in(
            "match_id",
            matchIds,
          );

      if (eventError) {
        console.error(
          "Dashboard-KPIs konnten nicht geladen werden:",
          eventError.message,
        );

        setDashboardEvents([]);
        return;
      }

      setDashboardEvents(
        (eventData ??
          []) as DashboardEvent[],
      );
    }, [
      selectedTeamId,
      hasValidTeam,
    ]);

  useEffect(() => {
    void checkSelectedTeam();
  }, [checkSelectedTeam]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const finishedGameCount =
    finishedMatches.length;

  const countEvent = (
    eventType: string,
  ) =>
    dashboardEvents.filter(
      (event) =>
        event.event_type ===
        eventType,
    ).length;

  const goals =
    countEvent("goal");

  const misses =
    countEvent("miss");

  const assists =
    countEvent("assist");

  const turnovers =
    countEvent("turnover");

  const normalSaves =
    countEvent("save");

  const penaltySaves =
    countEvent("penalty_save");

  const saves =
    normalSaves +
    penaltySaves;

  const steals =
    countEvent("steal");

  const blocks =
    countEvent("block");

  const goalsAgainst =
    countEvent("goal_conceded");

  const attempts =
    goals + misses;

  const positionByPlayer =
    new Map(
      dashboardPlayers.map(
        (player) => [
          player.id,
          player.position
            ?.trim()
            .toUpperCase() ?? "",
        ],
      ),
    );

  const positionGoals =
    dashboardEvents.reduce(
      (result, event) => {
        if (event.event_type !== "goal") {
          return result;
        }

        const position =
          positionByPlayer.get(
            event.player_id,
          ) ?? "";

        if (
          position === "LA" ||
          position === "RA"
        ) {
          result.wing += 1;
        } else if (
          position === "RL" ||
          position === "RM" ||
          position === "RR"
        ) {
          result.backcourt += 1;
        } else if (
          position === "KM"
        ) {
          result.pivot += 1;
        }

        return result;
      },
      {
        wing: 0,
        backcourt: 0,
        pivot: 0,
      },
    );

  const perGame = (
    total: number,
  ) =>
    finishedGameCount > 0
      ? total / finishedGameCount
      : 0;

  const teamOverviewValues = {
    attack: {
      goalsPerGame:
        perGame(goals),
      shotPercentage:
        attempts > 0
          ? (goals / attempts) * 100
          : 0,
      assistsPerGame:
        perGame(assists),
      turnoversPerGame:
        perGame(turnovers),
    },
    defense: {
      goalsAgainstPerGame:
        perGame(goalsAgainst),
      savesPerGame:
        perGame(saves),
      stealsPerGame:
        perGame(steals),
      blocksPerGame:
        perGame(blocks),
    },
    totals: {
      goals,
      attempts,
      assists,
      turnovers,
      saves,
      steals,
      blocks,
      goalsAgainst,
    },
  };

  return (
    <div className="flex flex-col gap-2">
      <DashboardKpiStrip
        matches={finishedMatches}
      />

      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns:
            "minmax(0,2fr) minmax(280px,0.82fr)",
        }}
      >
        {checkingTeam ? (
          <DashboardLoadingState />
        ) : hasValidTeam ? (
          <div className="min-w-0">
            <TeamOverview
              attack={
                teamOverviewValues.attack
              }
              defense={
                teamOverviewValues.defense
              }
              totals={
                teamOverviewValues.totals
              }
              positionGoals={
                positionGoals
              }
              loading={false}
            />
          </div>
        ) : (
          <NoTeamKpiState />
        )}

        <TacticBoardPreview
          enabled={
            !checkingTeam &&
            hasValidTeam
          }
        />
      </div>
    </div>
  );
}

function DashboardLoadingState() {
  return (
    <section className="flex min-h-[190px] items-center justify-center rounded-[22px] border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
      <p className="text-sm font-bold text-slate-400">
        Mannschaft wird geprüft …
      </p>
    </section>
  );
}

function NoTeamKpiState() {
  return (
    <section className="flex min-h-[190px] items-center justify-center rounded-[22px] border border-dashed border-slate-300 bg-white px-6 py-8 text-center shadow-sm">
      <div className="max-w-sm">
        <div className="mx-auto flex size-9 items-center justify-center rounded-xl bg-slate-100 text-sm">
          🔒
        </div>

        <p className="mt-2 text-sm font-black text-slate-700">
          Mannschafts-KPIs noch gesperrt
        </p>

        <p className="mt-1 text-[11px] font-semibold leading-4 text-slate-400">
          Nach dem Anlegen deiner Mannschaft erscheinen hier die Mannschafts-KPIs.
        </p>
      </div>
    </section>
  );
}

function TacticBoardPreview({
  enabled,
}: {
  enabled: boolean;
}) {
  if (!enabled) {
    return (
      <section className="relative h-full min-h-[190px] overflow-hidden rounded-[20px] bg-slate-950 px-4 py-3 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-950/45"
        />

        <div
          aria-hidden="true"
          className="absolute -right-16 -top-12 size-52 rounded-full border border-slate-500/20"
        />

        <div className="relative flex h-full flex-col opacity-45">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
            Taktikboard
          </p>

          <h2 className="mt-2 text-lg font-black leading-tight tracking-tight">
            Spielzüge planen.
            <br />
            Taktik visualisieren.
          </h2>

          <p className="mt-1 text-[11px] font-semibold leading-4 text-slate-400">
            Deine Mannschaft wird hier mit Spielerinitialen dargestellt.
          </p>

          <div className="my-1.5 flex flex-1 items-center justify-center">
            <div className="relative h-16 w-28 rotate-[-4deg] rounded-xl border border-white/10 bg-slate-900 shadow-xl">
              <div className="absolute inset-2 rounded-xl border border-white/15">
                <div className="absolute bottom-2 left-2 top-2 w-9 rounded-r-full border-y border-r border-dashed border-white/15" />

                <span className="absolute left-[45%] top-[30%] size-2.5 rounded-full border-2 border-slate-500" />

                <span className="absolute left-[62%] top-[56%] size-2.5 rounded-full border-2 border-slate-400" />

                <span className="absolute left-[35%] top-[68%] size-2.5 rounded-full border-2 border-slate-500" />

                <div className="absolute left-[46%] top-[38%] h-[2px] w-10 rotate-[28deg] bg-slate-500" />

                <div className="absolute left-[36%] top-[58%] h-[2px] w-12 -rotate-[18deg] bg-slate-500" />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-4 bottom-3 flex h-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3 text-[11px] font-black text-slate-300 shadow-sm">
          🔒 Erst Mannschaft anlegen
        </div>
      </section>
    );
  }

  return (
    <Link
      href="/taktik"
      className="group relative h-full min-h-[190px] overflow-hidden rounded-[20px] bg-slate-950 px-4 py-3 text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
    >
      <div
        aria-hidden="true"
        className="absolute -right-16 -top-12 size-52 rounded-full border border-red-500/20"
      />

      <div className="relative flex h-full flex-col">
        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-red-400">
          Taktikboard
        </p>

        <h2 className="mt-2 text-lg font-black leading-tight tracking-tight">
          Spielzüge planen.
          <br />
          Taktik visualisieren.
        </h2>

        <p className="mt-1 text-[11px] font-semibold leading-4 text-slate-300">
          Dein digitales Whiteboard für jede Spielsituation.
        </p>

        <div className="my-1.5 flex flex-1 items-center justify-center">
          <div className="relative h-16 w-28 rotate-[-4deg] rounded-xl border border-white/20 bg-slate-900 shadow-xl transition group-hover:rotate-0">
            <div className="absolute inset-2 rounded-xl border border-white/30">
              <div className="absolute bottom-2 left-2 top-2 w-9 rounded-r-full border-y border-r border-dashed border-white/30" />
              <span className="absolute left-[45%] top-[30%] size-2.5 rounded-full border-2 border-red-400" />
              <span className="absolute left-[62%] top-[56%] size-2.5 rounded-full border-2 border-white" />
              <span className="absolute left-[35%] top-[68%] size-2.5 rounded-full border-2 border-red-400" />
              <div className="absolute left-[46%] top-[38%] h-[2px] w-10 rotate-[28deg] bg-red-400" />
              <div className="absolute left-[36%] top-[58%] h-[2px] w-12 -rotate-[18deg] bg-red-400" />
            </div>
          </div>
        </div>

        <div className="flex h-9 items-center justify-center rounded-xl bg-red-500 px-3 text-[11px] font-black text-white shadow-sm transition group-hover:bg-red-400">
          Taktikboard öffnen →
        </div>
      </div>
    </Link>
  );
}

