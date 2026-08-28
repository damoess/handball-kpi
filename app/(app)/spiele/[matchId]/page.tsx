"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { supabase } from "@/lib/supabase";

type Match = {
  id: string;
  team_id: string;
  opponent: string;
  match_date: string | null;
  competition: string | null;
  location: string | null;
  home: boolean | null;
  is_home: boolean | null;
  home_score: number | null;
  away_score: number | null;
  status: string | null;
  notes: string | null;
};

type Team = {
  id: string;
  name: string;
  club_id: string | null;
};

type Club = {
  id: string;
  name: string;
};

type Player = {
  id: string;
  team_id: string | null;
  first_name: string;
  last_name: string;
  jersey_number: number | null;
  shirt_number: number | null;
  position: string | null;
  active: boolean | null;
  photo: string | null;
};

type MatchPlayer = {
  id: string;
  match_id: string;
  player_id: string;
  selected: boolean | null;
  shirt_number: number | null;
};

export default function MatchDetailPage() {
  const params =
    useParams<{ matchId: string }>();

  const router = useRouter();

  const matchId = Array.isArray(
    params.matchId,
  )
    ? params.matchId[0]
    : params.matchId;

  const [match, setMatch] =
    useState<Match | null>(null);

  const [team, setTeam] =
    useState<Team | null>(null);

  const [club, setClub] =
    useState<Club | null>(null);

  const [players, setPlayers] =
    useState<Player[]>([]);

  const [
    selectedPlayerIds,
    setSelectedPlayerIds,
  ] = useState<string[]>([]);


  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  const loadMatchDetails =
    useCallback(async () => {
      if (!matchId) {
        setErrorMessage(
          "Die Spiel-ID fehlt.",
        );

        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage("");

      const matchResult = await supabase
        .from("matches")
        .select(`
          id,
          team_id,
          opponent,
          match_date,
          competition,
          location,
          home,
          is_home,
          home_score,
          away_score,
          status,
          notes
        `)
        .eq("id", matchId)
        .maybeSingle()
        .overrideTypes<
          Match,
          { merge: false }
        >();

      if (
        matchResult.error ||
        !matchResult.data
      ) {
        setErrorMessage(
          matchResult.error?.message ??
            "Das Spiel wurde nicht gefunden.",
        );

        setLoading(false);
        return;
      }

      const loadedMatch =
        matchResult.data;

      setMatch(loadedMatch);

      const [
        teamResult,
        playersResult,
        matchPlayersResult,
      ] = await Promise.all([
        supabase
          .from("teams")
          .select(`
            id,
            name,
            club_id
          `)
          .eq(
            "id",
            loadedMatch.team_id,
          )
          .maybeSingle()
          .overrideTypes<
            Team,
            { merge: false }
          >(),

        supabase
          .from("players")
          .select(`
            id,
            team_id,
            first_name,
            last_name,
            jersey_number,
            shirt_number,
            position,
            active,
            photo
          `)
          .eq(
            "team_id",
            loadedMatch.team_id,
          )
          .order("shirt_number", {
            ascending: true,
            nullsFirst: false,
          })
          .order("last_name", {
            ascending: true,
          })
          .overrideTypes<
            Player[],
            { merge: false }
          >(),

        supabase
          .from("match_players")
          .select(`
            id,
            match_id,
            player_id,
            selected,
            shirt_number
          `)
          .eq("match_id", matchId)
          .overrideTypes<
            MatchPlayer[],
            { merge: false }
          >(),
      ]);

      if (teamResult.error) {
        setErrorMessage(
          `Die Mannschaft konnte nicht geladen werden: ${teamResult.error.message}`,
        );

        setLoading(false);
        return;
      }

      if (playersResult.error) {
        setErrorMessage(
          `Die Spieler konnten nicht geladen werden: ${playersResult.error.message}`,
        );

        setLoading(false);
        return;
      }

      if (
        matchPlayersResult.error
      ) {
        setErrorMessage(
          `Der Kader konnte nicht geladen werden: ${matchPlayersResult.error.message}`,
        );

        setLoading(false);
        return;
      }

      const loadedTeam =
        teamResult.data;

      const loadedPlayers =
        playersResult.data ?? [];

      const loadedMatchPlayers =
        matchPlayersResult.data ?? [];

      setTeam(loadedTeam);
      setPlayers(loadedPlayers);

      if (loadedTeam?.club_id) {
        const clubResult =
          await supabase
            .from("clubs")
            .select("id, name")
            .eq(
              "id",
              loadedTeam.club_id,
            )
            .maybeSingle()
            .overrideTypes<
              Club,
              { merge: false }
            >();

        if (!clubResult.error) {
          setClub(
            clubResult.data,
          );
        }
      }

      if (
        loadedMatchPlayers.length > 0
      ) {
        setSelectedPlayerIds(
          loadedMatchPlayers
            .filter(
              (item) =>
                item.selected !== false,
            )
            .map(
              (item) =>
                item.player_id,
            ),
        );

      } else {
        setSelectedPlayerIds(
          loadedPlayers
            .filter(
              (player) =>
                player.active !== false,
            )
            .map(
              (player) =>
                player.id,
            ),
        );

      }

      setLoading(false);
    }, [matchId]);

  useEffect(() => {
    void loadMatchDetails();
  }, [loadMatchDetails]);

  const selectedPlayers =
    useMemo(() => {
      return players.filter(
        (player) =>
          selectedPlayerIds.includes(
            player.id,
          ),
      );
    }, [
      players,
      selectedPlayerIds,
    ]);

  function togglePlayer(
    playerId: string,
  ) {
    setSuccessMessage("");
    setErrorMessage("");

    setSelectedPlayerIds(
      (currentIds) => {
        if (
          currentIds.includes(
            playerId,
          )
        ) {

          return currentIds.filter(
            (id) =>
              id !== playerId,
          );
        }

        return [
          ...currentIds,
          playerId,
        ];
      },
    );
  }

  function clearRoster() {
    setSelectedPlayerIds([]);
    setSuccessMessage("");
  }

  async function saveRoster() {
    if (!match) {
      return;
    }

    if (
      selectedPlayerIds.length === 0
    ) {
      setErrorMessage(
        "Bitte wähle mindestens einen Spieler für den Kader aus.",
      );

      return;
    }

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    const deleteResult =
      await supabase
        .from("match_players")
        .delete()
        .eq("match_id", match.id);

    if (deleteResult.error) {
      setErrorMessage(
        `Der bisherige Kader konnte nicht aktualisiert werden: ${deleteResult.error.message}`,
      );

      setSaving(false);
      return;
    }

    const rows = selectedPlayers.map(
      (player) => ({
        match_id: match.id,
        player_id: player.id,
        selected: true,
        starter: false,
        shirt_number:
          player.shirt_number ??
          player.jersey_number ??
          null,
      }),
    );

    const insertResult =
      await supabase
        .from("match_players")
        .insert(rows);

    if (insertResult.error) {
      setErrorMessage(
        `Der Kader konnte nicht gespeichert werden: ${insertResult.error.message}`,
      );

      setSaving(false);
      return;
    }

    setSuccessMessage(
      `Der Kader mit ${rows.length} ${
        rows.length === 1
          ? "Spieler"
          : "Spielern"
      } wurde gespeichert.`,
    );

    setSaving(false);
  }

  function openLiveCapture() {
    if (!match) {
      return;
    }

    router.push(
      `/live/${match.id}?team=${encodeURIComponent(
        match.team_id,
      )}`,
    );
  }

  if (loading) {
    return <LoadingScreen />;
  }

  if (!match) {
    return (
      <div className="space-y-6">
        <Link
          href="/spiele"
          className="inline-flex text-sm font-bold text-slate-600 hover:text-slate-950"
        >
          ← Zur Spieleübersicht
        </Link>

        <Card>
          <CardContent>
            <div className="py-12 text-center">
              <p className="text-xl font-black text-slate-950">
                Spiel nicht gefunden
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Das Spiel existiert nicht
                oder du hast keinen Zugriff.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }


  return (
    <div className="space-y-4">
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
        >
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-800"
        >
          {successMessage}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/spiele"
                className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400 transition hover:text-slate-700"
              >
                <span aria-hidden="true">←</span>
                Spiele
              </Link>

              <span className="text-slate-300">·</span>

              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                Spielvorbereitung
              </p>
            </div>

            <div className="mt-2">
              <h1 className="truncate text-xl font-black text-slate-950 sm:text-2xl">
                {match.opponent}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={openLiveCapture}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-black text-white shadow-sm transition hover:bg-blue-700"
          >
            Live-Erfassung starten →
          </button>
        </div>
      </section>

      <section
        aria-labelledby="roster-title"
        className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="roster-title"
              className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400"
            >
              Kader auswählen
            </h2>

            <span className="text-xs font-black text-slate-400">
              {selectedPlayerIds.length}/16 im Kader
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={clearRoster}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-black text-slate-600 transition hover:bg-slate-50"
            >
              Auswahl leeren
            </button>

            <button
              type="button"
              onClick={saveRoster}
              disabled={
                saving ||
                selectedPlayerIds.length === 0
              }
              className="inline-flex h-9 items-center justify-center rounded-xl bg-slate-950 px-4 text-xs font-black whitespace-nowrap text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Speichert …"
                : `Kader speichern (${selectedPlayerIds.length})`}
            </button>
          </div>
        </div>

        {players.length === 0 ? (
          <div className="px-5 py-10 text-center sm:px-6">
            <div className="text-4xl">
              👥
            </div>

            <h3 className="mt-4 text-xl font-black text-slate-950">
              Keine Spieler vorhanden
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Lege zuerst Spieler für diese Mannschaft an.
            </p>

            <Link
              href="/spieler"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white"
            >
              Zu den Spielern
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 p-3">
            {players.map(
              (player) => (
                <PlayerRosterCard
                  key={player.id}
                  player={player}
                  selected={selectedPlayerIds.includes(
                    player.id,
                  )}
                  onToggleSelected={() =>
                    togglePlayer(
                      player.id,
                    )
                  }
                />
              ),
            )}
          </div>
        )}
      </section>
    </div>
  );
}

type PlayerRosterCardProps = {
  player: Player;
  selected: boolean;
  onToggleSelected: () => void;
};

function PlayerRosterCard({
  player,
  selected,
  onToggleSelected,
}: PlayerRosterCardProps) {
  const shirtNumber =
    player.shirt_number ??
    player.jersey_number;

  const displayPosition =
    formatPosition(
      player.position,
    );

  return (
    <article
      className={[
        "rounded-2xl border bg-slate-50/70 px-3 py-2.5 transition",
        selected
          ? "border-slate-200"
          : "border-slate-200 opacity-55",
      ].join(" ")}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSelected}
          aria-pressed={selected}
          className={[
            "flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-black tabular-nums transition",
            selected
              ? "bg-slate-950 text-white"
              : "bg-slate-200 text-slate-500",
          ].join(" ")}
        >
          {shirtNumber ?? "–"}
        </button>

        <button
          type="button"
          onClick={onToggleSelected}
          className="min-w-0 flex-1 text-left"
        >
          <p className="truncate text-sm font-black text-slate-950">
            {player.first_name}{" "}
            {player.last_name}
          </p>

          <p className="truncate text-[10px] font-semibold text-slate-500">
            {displayPosition}
          </p>
        </button>

        <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[10px] font-black text-slate-600 transition hover:bg-white">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleSelected}
            className="h-4 w-4 rounded border-slate-300"
          />
          Im Kader
        </label>
      </div>
    </article>
  );
}

function formatPosition(
  position: string | null,
) {
  const positions: Record<
    string,
    string
  > = {
    TW: "Torwart",
    LA: "Linksaußen",
    RA: "Rechtsaußen",
    RL: "Rückraum links",
    RM: "Rückraum Mitte",
    RR: "Rückraum rechts",
    KM: "Kreis Mitte",
  };

  if (!position) {
    return "Keine Position";
  }

  return (
    positions[position] ??
    position
  );
}



function LoadingScreen() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <div className="text-center">
        <img
          src="/icon.png"
          alt="Handball KPI"
          className="mx-auto h-20 w-20 rounded-2xl object-cover shadow-xl"
        />

        <div className="mt-5 flex items-center justify-center gap-3">
          <span className="size-3 animate-pulse rounded-full bg-cyan-500" />

          <p className="text-sm font-bold text-slate-500">
            Spieldaten werden geladen …
          </p>
        </div>
      </div>
    </div>
  );
}