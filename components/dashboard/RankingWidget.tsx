"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useTeam,
} from "@/components/app/TeamContext";
import { supabase } from "@/lib/supabase";

type RankingType =
  | "field"
  | "goalkeeper";

type RankingMetric =
  | "kpi"
  | "goals"
  | "assists"
  | "shotPercentage"
  | "steals"
  | "blocks"
  | "turnovers"
  | "twoMinutes"
  | "saves"
  | "savePercentage"
  | "sevenMeterSaves"
  | "goalsAgainst";

type PlayerRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  shirt_number: number | null;
  position: string | null;
  active: boolean | null;
};

type MatchEventRow = {
  player_id: string;
  event_type: string;
  value: number | null;
};

type MvpWeightRow = {
  player_group: "field_player" | "goalkeeper";
  event_type: string;
  points: number | string;
};

type RankingPlayer = {
  id: string;
  name: string;
  shirtNumber: number | null;
  position: string | null;

  kpi: number | null;
  goals: number | null;
  assists: number | null;
  shotPercentage: number | null;
  steals: number | null;
  blocks: number | null;
  turnovers: number | null;
  twoMinutes: number | null;

  saves: number | null;
  savePercentage: number | null;
  sevenMeterSaves: number | null;
  goalsAgainst: number | null;
};

type MetricOption = {
  value: RankingMetric;
  label: string;
  suffix?: string;
  lowerIsBetter?: boolean;
};

const fieldOptions: MetricOption[] = [
  {
    value: "kpi",
    label: "Gesamt KPI",
    suffix: "KPI",
  },
  {
    value: "goals",
    label: "Tore",
  },
  {
    value: "assists",
    label: "Assists",
  },
  {
    value: "shotPercentage",
    label: "Wurfquote",
    suffix: "%",
  },
  {
    value: "steals",
    label: "Ballgewinne",
  },
  {
    value: "blocks",
    label: "Blocks",
  },
  {
    value: "turnovers",
    label: "Tech. Fehler",
    lowerIsBetter: true,
  },
  {
    value: "twoMinutes",
    label: "2 Minuten",
    lowerIsBetter: true,
  },
];

const goalkeeperOptions: MetricOption[] = [
  {
    value: "kpi",
    label: "Gesamt KPI",
    suffix: "KPI",
  },
  {
    value: "saves",
    label: "Paraden",
  },
  {
    value: "savePercentage",
    label: "Paradequote",
    suffix: "%",
  },
  {
    value: "sevenMeterSaves",
    label: "7m-Paraden",
  },
  {
    value: "goalsAgainst",
    label: "Gegentore",
    lowerIsBetter: true,
  },
];

export default function RankingWidget({
  type,
}: {
  type: RankingType;
}) {
  const { selectedTeamId } =
    useTeam();

  const [
    players,
    setPlayers,
  ] =
    useState<RankingPlayer[]>(
      [],
    );

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    teamAllowed,
    setTeamAllowed,
  ] = useState(false);

  const [metric, setMetric] =
    useState<RankingMetric>(
      "kpi",
    );

  const options =
    type === "field"
      ? fieldOptions
      : goalkeeperOptions;

  useEffect(() => {
    setMetric("kpi");
  }, [type]);

  useEffect(() => {
    let cancelled = false;

    async function loadRankingPlayers() {
      setLoading(true);
      setPlayers([]);
      setTeamAllowed(false);

      if (!selectedTeamId) {
        setLoading(false);
        return;
      }

      const {
        data: { user },
        error: userError,
      } =
        await supabase.auth.getUser();

      if (cancelled) {
        return;
      }

      if (
        userError ||
        !user
      ) {
        console.error(
          "Benutzer konnte für Ranking nicht geladen werden:",
          userError?.message,
        );

        setLoading(false);
        return;
      }

      const {
        data: team,
        error: teamError,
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

      if (cancelled) {
        return;
      }

      if (teamError) {
        console.error(
          "Mannschaft konnte für Ranking nicht geprüft werden:",
          teamError.message,
        );

        setLoading(false);
        return;
      }

      if (!team) {
        setLoading(false);
        return;
      }

      setTeamAllowed(true);

      const {
        data,
        error,
      } =
        await supabase
          .from("players")
          .select(
            "id, first_name, last_name, shirt_number, position, active",
          )
          .eq(
            "team_id",
            selectedTeamId,
          )
          .eq(
            "user_id",
            user.id,
          )
          .eq(
            "active",
            true,
          )
          .order(
            "last_name",
            {
              ascending: true,
            },
          );

      if (cancelled) {
        return;
      }

      if (error) {
        console.error(
          "Spieler konnten für Ranking nicht geladen werden:",
          error.message,
        );

        setPlayers([]);
        setLoading(false);
        return;
      }

      const rows =
        (data ??
          []) as PlayerRow[];

      const filteredRows =
        rows.filter(
          (player) => {
            const normalizedPosition =
              player.position
                ?.trim()
                .toUpperCase() ??
              "";

            if (
              type ===
              "goalkeeper"
            ) {
              return (
                normalizedPosition ===
                "TW"
              );
            }

            return (
              normalizedPosition !==
              "TW"
            );
          },
        );

      /*
       * Dashboard-Events werden über eine read-only RPC geladen.
       * Schreiben/Ändern/Löschen bleibt weiterhin durch die
       * bestehenden Datenbankregeln geschützt.
       */
      const {
        data: eventData,
        error: eventsError,
      } = await supabase.rpc(
        "get_dashboard_match_events",
        {
          entered_team_id: selectedTeamId,
        },
      );

      if (cancelled) {
        return;
      }

      if (eventsError) {
        console.error(
          "Spielereignisse konnten für Ranking nicht geladen werden:",
          eventsError.message,
        );

        setPlayers([]);
        setLoading(false);
        return;
      }

      const matchEvents =
        (eventData ?? []) as MatchEventRow[];

      /*
       * Die Gewichtungen dürfen im Dashboard gelesen werden.
       * Ändern kann man sie weiterhin nur im geschützten
       * Trainerbereich.
       */
      const {
        data: weightsData,
        error: weightsError,
      } = await supabase.rpc(
        "get_public_mvp_weights",
      );

      if (cancelled) {
        return;
      }

      let mvpWeights: MvpWeightRow[] = [];

      if (weightsError) {
        console.warn(
          "MVP-Gewichtungen konnten im Dashboard nicht geladen werden:",
          weightsError.message,
        );
      } else {
        mvpWeights = Array.isArray(weightsData)
          ? (weightsData as MvpWeightRow[])
          : [];
      }

      const weightMap = new Map<string, number>();

      for (const weight of mvpWeights) {
        const numericPoints = Number(weight.points);

        weightMap.set(
          `${weight.player_group}-${weight.event_type}`,
          Number.isFinite(numericPoints)
            ? numericPoints
            : 0,
        );
      }

      const getWeight = (
        playerGroup:
          | "field_player"
          | "goalkeeper",
        eventType: string,
      ) =>
        weightMap.get(
          `${playerGroup}-${eventType}`,
        ) ?? 0;

      const eventCount = (
        playerId: string,
        eventType: string,
      ) =>
        matchEvents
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

      const mappedPlayers =
        filteredRows.map(
          (
            player,
          ): RankingPlayer => {
            const goals =
              eventCount(player.id, "goal");
            const misses =
              eventCount(player.id, "miss");
            const assists =
              eventCount(player.id, "assist");
            const steals =
              eventCount(player.id, "steal");
            const blocks =
              eventCount(player.id, "block");
            const turnovers =
              eventCount(player.id, "turnover");
            const twoMinutes =
              eventCount(player.id, "two_minutes");

            const normalSaves =
              eventCount(player.id, "save");
            const sevenMeterSaves =
              eventCount(
                player.id,
                "penalty_save",
              );
            const saves =
              normalSaves + sevenMeterSaves;
            const goalsAgainst =
              eventCount(
                player.id,
                "goal_conceded",
              );

            const shots =
              goals + misses;

            const goalkeeperShots =
              saves + goalsAgainst;

            const hasFieldEvents =
              goals +
                misses +
                assists +
                steals +
                blocks +
                turnovers +
                twoMinutes >
              0;

            const hasGoalkeeperEvents =
              goalkeeperShots > 0 ||
              sevenMeterSaves > 0;

            const redCards =
              eventCount(
                player.id,
                "red_card",
              );

            const fieldKpi =
              goals *
                getWeight(
                  "field_player",
                  "goal",
                ) +
              misses *
                getWeight(
                  "field_player",
                  "miss",
                ) +
              assists *
                getWeight(
                  "field_player",
                  "assist",
                ) +
              steals *
                getWeight(
                  "field_player",
                  "steal",
                ) +
              turnovers *
                getWeight(
                  "field_player",
                  "turnover",
                ) +
              blocks *
                getWeight(
                  "field_player",
                  "block",
                ) +
              twoMinutes *
                getWeight(
                  "field_player",
                  "two_minutes",
                ) +
              redCards *
                getWeight(
                  "field_player",
                  "red_card",
                );

            /*
             * penalty_save wird wie im bestehenden MVP-System
             * separat gewichtet. Für die Paradequote zählt der
             * gehaltene 7m zusätzlich ganz normal als Parade.
             */
            const goalkeeperKpi =
              normalSaves *
                getWeight(
                  "goalkeeper",
                  "save",
                ) +
              sevenMeterSaves *
                getWeight(
                  "goalkeeper",
                  "penalty_save",
                ) +
              goalsAgainst *
                getWeight(
                  "goalkeeper",
                  "goal_conceded",
                ) +
              assists *
                getWeight(
                  "goalkeeper",
                  "assist",
                ) +
              turnovers *
                getWeight(
                  "goalkeeper",
                  "turnover",
                ) +
              twoMinutes *
                getWeight(
                  "goalkeeper",
                  "two_minutes",
                ) +
              redCards *
                getWeight(
                  "goalkeeper",
                  "red_card",
                );

            const normalizedPosition =
              player.position
                ?.trim()
                .toUpperCase() ?? "";

            const goalkeeper =
              normalizedPosition === "TW";

            return {
              id: player.id,
              name: [
                player.first_name,
                player.last_name,
              ]
                .filter(Boolean)
                .join(" ")
                .trim() ||
                "Unbekannter Spieler",
              shirtNumber:
                player.shirt_number,
              position:
                player.position,

              kpi:
                mvpWeights.length === 0
                  ? null
                  : goalkeeper
                    ? hasGoalkeeperEvents
                      ? Math.round(
                          goalkeeperKpi * 100,
                        ) / 100
                      : null
                    : hasFieldEvents
                      ? Math.round(
                          fieldKpi * 100,
                        ) / 100
                      : null,

              goals: hasFieldEvents
                ? goals
                : null,
              assists: hasFieldEvents
                ? assists
                : null,
              shotPercentage:
                shots > 0
                  ? Math.round(
                      (goals / shots) * 100,
                    )
                  : hasFieldEvents
                    ? 0
                    : null,
              steals: hasFieldEvents
                ? steals
                : null,
              blocks: hasFieldEvents
                ? blocks
                : null,
              turnovers: hasFieldEvents
                ? turnovers
                : null,
              twoMinutes: hasFieldEvents
                ? twoMinutes
                : null,

              saves: hasGoalkeeperEvents
                ? saves
                : null,
              savePercentage:
                goalkeeperShots > 0
                  ? Math.round(
                      (saves /
                        goalkeeperShots) *
                        100,
                    )
                  : hasGoalkeeperEvents
                    ? 0
                    : null,
              sevenMeterSaves:
                hasGoalkeeperEvents
                  ? sevenMeterSaves
                  : null,
              goalsAgainst:
                hasGoalkeeperEvents
                  ? goalsAgainst
                  : null,
            };
          },
        );

      setPlayers(
        mappedPlayers,
      );

      setLoading(false);
    }

    void loadRankingPlayers();

    return () => {
      cancelled = true;
    };
  }, [
    selectedTeamId,
    type,
  ]);

  const selectedMetric =
    options.find(
      (option) =>
        option.value === metric,
    ) ?? options[0];

  const ranking =
    useMemo(() => {
      return [...players].sort(
        (
          first,
          second,
        ) => {
          const firstValue =
            getMetricValue(
              first,
              metric,
            );

          const secondValue =
            getMetricValue(
              second,
              metric,
            );

          if (
            firstValue ===
              null &&
            secondValue ===
              null
          ) {
            return 0;
          }

          if (
            firstValue === null
          ) {
            return 1;
          }

          if (
            secondValue === null
          ) {
            return -1;
          }

          return selectedMetric.lowerIsBetter
            ? firstValue -
                secondValue
            : secondValue -
                firstValue;
        },
      );
    }, [
      metric,
      players,
      selectedMetric.lowerIsBetter,
    ]);

  const title =
    type === "field"
      ? "Feldspieler-Ranking"
      : "Torhüter-Ranking";

  const icon =
    type === "field"
      ? "👤"
      : "🧤";

  if (loading) {
    return (
      <RankingShell
        title={title}
        icon={icon}
      >
        <div className="flex min-h-[210px] items-center justify-center">
          <p className="text-sm font-bold text-slate-400">
            Ranking wird geladen …
          </p>
        </div>
      </RankingShell>
    );
  }

  if (!teamAllowed) {
    return (
      <RankingShell
        title={title}
        icon={icon}
      >
        <div className="flex min-h-[210px] items-center justify-center px-4 text-center">
          <div>
            <p className="text-sm font-black text-slate-700">
              Keine Mannschaft ausgewählt
            </p>

            <p className="mt-2 text-xs font-semibold leading-5 text-slate-400">
              Für diesen Benutzer ist aktuell keine eigene Mannschaft aktiv.
            </p>
          </div>
        </div>
      </RankingShell>
    );
  }

  return (
    <section className="rounded-[22px] border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2">
          <span className="text-base">
            {icon}
          </span>

          <h2 className="text-base font-black text-slate-950">
            {title}
          </h2>
        </div>

        <select
          value={metric}
          onChange={(event) =>
            setMetric(
              event.target
                .value as RankingMetric,
            )
          }
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-black text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
          aria-label={`${title} Kennzahl auswählen`}
        >
          {options.map(
            (option) => (
              <option
                key={
                  option.value
                }
                value={
                  option.value
                }
              >
                {
                  option.label
                }
              </option>
            ),
          )}
        </select>
      </div>

      <div className="divide-y divide-slate-100">
        {ranking.length ===
        0 ? (
          <EmptyRanking
            type={type}
          />
        ) : (
          ranking
            .slice(0, 3)
            .map(
              (
                player,
                index,
              ) => (
                <div
                  key={
                    player.id
                  }
                  className="flex min-h-[64px] items-center gap-3 py-2"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center text-[28px] leading-none">
                    {index === 0
                      ? "🥇"
                      : index ===
                          1
                        ? "🥈"
                        : "🥉"}
                  </div>

                  <div className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-xl bg-slate-950 px-2 text-[11px] font-black text-white shadow-sm">
                    {player.shirtNumber ??
                      "–"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black text-slate-900">
                      {
                        player.name
                      }
                    </p>

                    {player.position ? (
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
                        {
                          player.position
                        }
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-xl bg-slate-950 px-3 py-1.5 text-sm font-black tabular-nums text-white shadow-sm">
                      {formatValue(
                        getMetricValue(
                          player,
                          metric,
                        ),
                        selectedMetric.suffix,
                      )}
                    </span>

                    {selectedMetric.suffix ===
                    "KPI" ? (
                      <span className="text-[10px] font-black uppercase tracking-[0.08em] text-slate-400">
                        KPI
                      </span>
                    ) : null}
                  </div>
                </div>
              ),
            )
        )}

        {type ===
          "goalkeeper" &&
        ranking.length > 0 &&
        ranking.length < 3 ? (
          <div className="flex min-h-[64px] items-center gap-3 py-2 text-slate-300">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center text-[28px] leading-none opacity-30">
              {ranking.length ===
              1
                ? "🥈"
                : "🥉"}
            </div>

            <span className="text-sm font-bold">
              Kein weiterer Torhüter
            </span>
          </div>
        ) : null}
      </div>

      <div className="border-t border-slate-100 pt-2">
        <button
          type="button"
          className="text-[11px] font-black text-blue-700 transition hover:text-blue-900"
        >
          Zur gesamten Liste →
        </button>
      </div>
    </section>
  );
}

function EmptyRanking({
  type,
}: {
  type: RankingType;
}) {
  return (
    <div className="flex min-h-[190px] items-center justify-center px-4 text-center">
      <div>
        <div className="text-3xl">
          {type ===
          "goalkeeper"
            ? "🧤"
            : "👤"}
        </div>

        <p className="mt-3 text-sm font-black text-slate-700">
          {type ===
          "goalkeeper"
            ? "Noch kein Torhüter angelegt"
            : "Noch kein Feldspieler angelegt"}
        </p>

        <p className="mt-1 text-xs font-semibold text-slate-400">
          Spieler erscheinen nach dem Anlegen automatisch hier.
        </p>
      </div>
    </div>
  );
}

function RankingShell({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[22px] border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
        <span className="text-base">
          {icon}
        </span>

        <h2 className="text-base font-black text-slate-950">
          {title}
        </h2>
      </div>

      {children}
    </section>
  );
}

function getMetricValue(
  player: RankingPlayer,
  metric: RankingMetric,
): number | null {
  return player[metric];
}

function formatValue(
  value: number | null,
  suffix?: string,
) {
  if (value === null) {
    return "–";
  }

  if (suffix === "%") {
    return `${value} %`;
  }

  return String(value);
}
