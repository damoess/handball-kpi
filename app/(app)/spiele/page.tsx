"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  useTeam,
} from "@/components/app/TeamContext";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { supabase } from "@/lib/supabase";

type Club = {
  id: string;
  name: string;
};

type Team = {
  id: string;
  club_id: string;
  name: string;
  sort_order: number | null;
  season_id: string | null;
};

type Season = {
  id: string;
  club_id: string | null;
  name: string;
  start_date: string | null;
  active: boolean | null;
};

type MatchType =
  | "season"
  | "friendly";

type MatchFilter =
  | "all"
  | "planned"
  | "past";

type Match = {
  id: string;
  team_id: string;
  opponent: string;
  match_date: string | null;
  home: boolean | null;
  status: string | null;
  match_type: MatchType | null;
  season_id: string | null;
  match_players:
    | { count: number }[]
    | null;
};

const inputClassName = [
  "min-h-11 w-full min-w-0 max-w-full rounded-xl",
  "border border-slate-200 bg-white px-4 py-3",
  "text-sm font-semibold text-slate-900 shadow-sm",
  "outline-none transition",
  "focus:border-slate-400 focus:ring-4 focus:ring-slate-200",
].join(" ");

export default function SpielePage() {
  const router = useRouter();

  const { selectedTeamId } =
    useTeam();

  const [clubs, setClubs] =
    useState<Club[]>([]);

  const [teams, setTeams] =
    useState<Team[]>([]);

  const [seasons, setSeasons] =
    useState<Season[]>([]);

  const [matches, setMatches] =
    useState<Match[]>([]);

  const [matchType, setMatchType] =
    useState<MatchType>("season");

  const [
    matchFilter,
    setMatchFilter,
  ] = useState<MatchFilter>("all");

  const [opponent, setOpponent] =
    useState("");

  const [matchDate, setMatchDate] =
    useState("");

  const [
    isTabletDevice,
    setIsTabletDevice,
  ] = useState(false);

  const [home, setHome] =
    useState(true);

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [
    isCreating,
    setIsCreating,
  ] = useState(false);

  const [
    deletingMatchId,
    setDeletingMatchId,
  ] = useState<string | null>(
    null,
  );

  const [
    editingMatchId,
    setEditingMatchId,
  ] = useState<string | null>(null);
  const [editMatchType, setEditMatchType] =
    useState<MatchType>("season");
  const [editOpponent, setEditOpponent] =
    useState("");
  const [editMatchDate, setEditMatchDate] =
    useState("");
  const [editHome, setEditHome] =
    useState(true);
  const [isSavingEdit, setIsSavingEdit] =
    useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState<string | null>(
    null,
  );

  const [
    successMessage,
    setSuccessMessage,
  ] = useState<string | null>(
    null,
  );

  const selectedTeam =
    useMemo(
      () =>
        teams.find(
          (team) =>
            team.id ===
            selectedTeamId,
        ) ?? null,
      [teams, selectedTeamId],
    );

  const selectedClub =
    useMemo(
      () =>
        clubs.find(
          (club) =>
            club.id ===
            selectedTeam?.club_id,
        ) ?? null,
      [clubs, selectedTeam],
    );

  const selectedSeason =
    useMemo(
      () =>
        seasons.find(
          (season) =>
            season.id ===
            selectedTeam?.season_id,
        ) ?? null,
      [
        seasons,
        selectedTeam,
      ],
    );

  const teamMatches =
    useMemo(
      () =>
        matches.filter(
          (match) =>
            match.team_id ===
            selectedTeamId,
        ),
      [matches, selectedTeamId],
    );

  const visibleMatches =
    useMemo(() => {
      const today =
        getTodayDate();

      if (
        matchFilter === "planned"
      ) {
        return teamMatches.filter(
          (match) =>
            !match.match_date ||
            match.match_date >=
              today,
        );
      }

      if (
        matchFilter === "past"
      ) {
        return teamMatches.filter(
          (match) =>
            Boolean(
              match.match_date,
            ) &&
            match.match_date! <
              today,
        );
      }

      return teamMatches;
    }, [
      teamMatches,
      matchFilter,
    ]);

  const plannedCount =
    useMemo(() => {
      const today =
        getTodayDate();

      return teamMatches.filter(
        (match) =>
          !match.match_date ||
          match.match_date >=
            today,
      ).length;
    }, [teamMatches]);

  const pastCount =
    teamMatches.length -
    plannedCount;

  useEffect(() => {
    function detectTablet() {
      const hasTouch =
        navigator.maxTouchPoints > 1;

      const shortestSide =
        Math.min(
          window.innerWidth,
          window.innerHeight,
        );

      const longestSide =
        Math.max(
          window.innerWidth,
          window.innerHeight,
        );

      setIsTabletDevice(
        hasTouch &&
          shortestSide >= 600 &&
          longestSide <= 1400,
      );
    }

    detectTablet();

    window.addEventListener(
      "resize",
      detectTablet,
    );

    window.addEventListener(
      "orientationchange",
      detectTablet,
    );

    return () => {
      window.removeEventListener(
        "resize",
        detectTablet,
      );

      window.removeEventListener(
        "orientationchange",
        detectTablet,
      );
    };
  }, []);

  const loadData =
    useCallback(async () => {
      setIsLoading(true);
      setErrorMessage(null);

      const [
        clubsResult,
        teamsResult,
        seasonsResult,
        matchesResult,
      ] = await Promise.all([
        supabase
          .from("clubs")
          .select("id, name")
          .order("name"),

        supabase
          .from("teams")
          .select(
            "id, club_id, name, sort_order, season_id",
          )
          .order("sort_order", {
            ascending: true,
            nullsFirst: false,
          })
          .order("name"),

        supabase
          .from("seasons")
          .select(
            "id, club_id, name, start_date, active",
          )
          .order("start_date", {
            ascending: false,
            nullsFirst: false,
          }),

        supabase
          .from("matches")
          .select(
            `
              id,
              team_id,
              opponent,
              match_date,
              home,
              status,
              match_type,
              season_id,
              match_players(count)
            `,
          )
          .order("match_date", {
            ascending: true,
            nullsFirst: false,
          }),
      ]);

      if (clubsResult.error) {
        setErrorMessage(
          `Vereine konnten nicht geladen werden: ${clubsResult.error.message}`,
        );
        setIsLoading(false);
        return;
      }

      if (teamsResult.error) {
        setErrorMessage(
          `Mannschaften konnten nicht geladen werden: ${teamsResult.error.message}`,
        );
        setIsLoading(false);
        return;
      }

      if (seasonsResult.error) {
        setErrorMessage(
          `Saisons konnten nicht geladen werden: ${seasonsResult.error.message}`,
        );
        setIsLoading(false);
        return;
      }

      if (matchesResult.error) {
        setErrorMessage(
          `Spiele konnten nicht geladen werden: ${matchesResult.error.message}`,
        );
        setIsLoading(false);
        return;
      }

      setClubs(
        (clubsResult.data ??
          []) as Club[],
      );

      setTeams(
        (teamsResult.data ??
          []) as Team[],
      );

      setSeasons(
        (seasonsResult.data ??
          []) as Season[],
      );

      setMatches(
        (matchesResult.data ??
          []) as Match[],
      );

      setIsLoading(false);
    }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setMatchFilter("all");
    setErrorMessage(null);
    setSuccessMessage(null);
  }, [selectedTeamId]);

  function clearMessages() {
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function createMatch() {
    const trimmedOpponent =
      opponent.trim();

    if (!selectedTeamId) {
      setErrorMessage(
        "Bitte wähle oben im Header zuerst eine Mannschaft aus.",
      );
      return;
    }

    if (!selectedTeam) {
      setErrorMessage(
        "Die ausgewählte Mannschaft konnte nicht geladen werden.",
      );
      return;
    }

    if (!trimmedOpponent) {
      setErrorMessage(
        "Bitte gib einen Gegner ein.",
      );
      return;
    }

    if (
      matchType === "season" &&
      !selectedTeam.season_id
    ) {
      setErrorMessage(
        "Dieser Mannschaft ist noch keine Saison zugeordnet. Bitte hinterlege zuerst unter Mannschaften eine Saison.",
      );
      return;
    }

    const parsedMatchDate =
      matchDate.trim()
        ? isTabletDevice
          ? parseGermanDate(
              matchDate.trim(),
            )
          : matchDate
        : null;

    if (
      matchDate.trim() &&
      !parsedMatchDate
    ) {
      setErrorMessage(
        "Bitte gib das Datum im Format TT.MM.JJJJ ein.",
      );
      return;
    }

    clearMessages();
    setIsCreating(true);

    const { error } =
      await supabase
        .from("matches")
        .insert({
          team_id:
            selectedTeam.id,
          opponent:
            trimmedOpponent,
          match_date:
            parsedMatchDate
              ? `${parsedMatchDate}T12:00:00`
              : null,
          home,
          is_home: home,
          status: "planned",
          match_type:
            matchType,
          season_id:
            matchType ===
            "season"
              ? selectedTeam.season_id
              : null,
        });

    if (error) {
      setErrorMessage(
        `Das Spiel konnte nicht angelegt werden: ${error.message}`,
      );
      setIsCreating(false);
      return;
    }

    setOpponent("");
    setMatchDate("");
    setHome(true);
    setIsCreating(false);

    await loadData();

    setSuccessMessage(
      `${
        matchType === "season"
          ? "Saisonspiel"
          : "Freundschaftsspiel"
      } gegen „${trimmedOpponent}“ angelegt.`,
    );
  }

  function startEditingMatch(match: Match) {
    clearMessages();
    setEditingMatchId(match.id);
    setEditMatchType(
      match.match_type ?? "season",
    );
    setEditOpponent(match.opponent);
    setEditHome(
      match.home ?? true,
    );

    const dateOnly = match.match_date
      ? match.match_date.slice(0, 10)
      : "";

    setEditMatchDate(
      isTabletDevice && dateOnly
        ? formatDateForTablet(dateOnly)
        : dateOnly,
    );
  }

  function cancelEditingMatch() {
    setEditingMatchId(null);
    clearMessages();
  }

  async function saveMatchChanges(match: Match) {
    if (!editOpponent.trim()) {
      setErrorMessage("Bitte gib einen Gegner ein.");
      return;
    }

    const parsedEditDate = editMatchDate.trim()
      ? isTabletDevice
        ? parseGermanDate(editMatchDate.trim())
        : editMatchDate
      : null;

    if (editMatchDate.trim() && !parsedEditDate) {
      setErrorMessage(
        "Bitte gib das Datum im Format TT.MM.JJJJ ein.",
      );
      return;
    }

    const editSeasonId =
      editMatchType === "season"
        ? selectedTeam?.season_id ?? match.season_id ?? null
        : null;

    if (editMatchType === "season" && !editSeasonId) {
      setErrorMessage(
        "Dieser Mannschaft ist noch keine Saison zugeordnet.",
      );
      return;
    }

    clearMessages();
    setIsSavingEdit(true);

    try {
      const { error } = await supabase
        .from("matches")
        .update({
          opponent: editOpponent.trim(),
          match_type: editMatchType,
          home: editHome,
          match_date: parsedEditDate
            ? `${parsedEditDate}T12:00:00`
            : null,
          season_id: editSeasonId,
        })
        .eq("id", match.id);

      if (error) throw error;

      setEditingMatchId(null);
      setSuccessMessage("Spiel wurde aktualisiert.");
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Spiel konnte nicht gespeichert werden.",
      );
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function deleteMatch(
    matchId: string,
  ) {
    const match =
      matches.find(
        (item) =>
          item.id === matchId,
      );

    const opponentName =
      match?.opponent ||
      "diesen Gegner";

    const confirmed =
      window.confirm(
        `Spiel gegen „${opponentName}“ wirklich löschen?`,
      );

    if (!confirmed) {
      return;
    }

    clearMessages();
    setDeletingMatchId(
      matchId,
    );

    const { error } =
      await supabase
        .from("matches")
        .delete()
        .eq("id", matchId);

    if (error) {
      setErrorMessage(
        `Das Spiel konnte nicht gelöscht werden: ${error.message}`,
      );
      setDeletingMatchId(
        null,
      );
      return;
    }

    setDeletingMatchId(null);

    await loadData();

    setSuccessMessage(
      `Spiel gegen „${opponentName}“ gelöscht.`,
    );
  }

  function openPreparation(
    match: Match,
  ) {
    router.push(
      `/spiele/${match.id}`,
    );
  }

  return (
    <div className="space-y-4">
      <div aria-live="polite" className="space-y-2">
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
            {successMessage}
          </div>
        ) : null}
      </div>

      {isLoading ? (
        <Card>
          <CardContent>
            <div className="flex min-h-40 items-center justify-center text-sm font-semibold text-slate-500">
              Spiele werden geladen …
            </div>
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && !selectedTeamId ? (
        <Card>
          <CardContent>
            <EmptyState
              icon="👥"
              title="Keine Mannschaft ausgewählt"
              description="Wähle oben im Header zuerst die Mannschaft aus, für die du Spiele verwalten möchtest."
              actionHref="/teams"
              actionLabel="Zu den Mannschaften"
            />
          </CardContent>
        </Card>
      ) : null}

      {!isLoading &&
      selectedTeamId &&
      !selectedTeam ? (
        <Card>
          <CardContent>
            <EmptyState
              icon="⚠️"
              title="Mannschaft nicht gefunden"
              description="Die aktuell ausgewählte Mannschaft konnte nicht geladen werden."
            />
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && selectedTeam ? (
        <>
          <section className="rounded-[26px] border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                  Neues Spiel anlegen
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div
                className="grid min-w-0 gap-3"
                style={{
                  gridTemplateColumns:
                    "minmax(150px,0.9fr) minmax(220px,1.7fr) minmax(165px,0.9fr) minmax(190px,1fr) auto",
                }}
              >
                <FieldLabel label="Spielart">
                  <select
                    value={matchType}
                    onChange={(event) => {
                      setMatchType(
                        event.target.value as MatchType,
                      );
                      clearMessages();
                    }}
                    className={inputClassName}
                  >
                    <option value="season">
                      Saisonspiel
                    </option>
                    <option value="friendly">
                      Freundschaftsspiel
                    </option>
                  </select>
                </FieldLabel>

                <FieldLabel label="Gegner">
                  <input
                    value={opponent}
                    onChange={(event) => {
                      setOpponent(
                        event.target.value,
                      );
                      clearMessages();
                    }}
                    placeholder="Gegner eingeben"
                    className={inputClassName}
                  />
                </FieldLabel>

                <FieldLabel label="Datum">
                  {isTabletDevice ? (
                    <input
                      type="text"
                      inputMode="numeric"
                      value={matchDate}
                      onChange={(event) => {
                        setMatchDate(
                          event.target.value,
                        );
                        clearMessages();
                      }}
                      placeholder="TT.MM.JJJJ"
                      maxLength={10}
                      className={inputClassName}
                    />
                  ) : (
                    <input
                      type="date"
                      value={matchDate}
                      onChange={(event) => {
                        setMatchDate(
                          event.target.value,
                        );
                        clearMessages();
                      }}
                      className={inputClassName}
                    />
                  )}
                </FieldLabel>

                <FieldLabel label="Spielort">
                  <div className="grid h-11 grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <HomeAwayButton
                      active={home}
                      onClick={() => {
                        setHome(true);
                        clearMessages();
                      }}
                    >
                      Heim
                    </HomeAwayButton>

                    <HomeAwayButton
                      active={!home}
                      onClick={() => {
                        setHome(false);
                        clearMessages();
                      }}
                    >
                      Auswärts
                    </HomeAwayButton>
                  </div>
                </FieldLabel>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() =>
                      void createMatch()
                    }
                    disabled={isCreating}
                    className="inline-flex h-11 min-w-[190px] shrink-0 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-black whitespace-nowrap text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCreating
                      ? "Wird angelegt …"
                      : "+ Spiel anlegen"}
                  </button>
                </div>
              </div>

              {matchType === "season" &&
              !selectedSeason ? (
                <p className="mt-3 text-xs font-bold text-amber-600">
                  Der Mannschaft ist noch keine Saison zugeordnet.
                </p>
              ) : null}
            </div>
          </section>

          <section className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                Spielplan
              </p>
            </div>

            <div className="px-4 py-2 sm:px-5">
              {teamMatches.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {[...teamMatches]
                    .sort((a, b) => {
                      const aTime = a.match_date
                        ? new Date(a.match_date).getTime()
                        : Number.MAX_SAFE_INTEGER;
                      const bTime = b.match_date
                        ? new Date(b.match_date).getTime()
                        : Number.MAX_SAFE_INTEGER;
                      return aTime - bTime;
                    })
                    .map((match, index) => (
                      <MatchCard
                        key={match.id}
                        number={index + 1}
                        match={match}
                        season={
                          seasons.find(
                            (season) =>
                              season.id ===
                              match.season_id,
                          ) ?? null
                        }
                        deleting={deletingMatchId === match.id}
                        editing={editingMatchId === match.id}
                        editMatchType={editMatchType}
                        editOpponent={editOpponent}
                        editMatchDate={editMatchDate}
                        editHome={editHome}
                        isTabletDevice={isTabletDevice}
                        saving={isSavingEdit && editingMatchId === match.id}
                        onEdit={() => startEditingMatch(match)}
                        onCancelEdit={cancelEditingMatch}
                        onSave={() => void saveMatchChanges(match)}
                        onEditMatchType={setEditMatchType}
                        onEditOpponent={setEditOpponent}
                        onEditMatchDate={setEditMatchDate}
                        onEditHome={setEditHome}
                        onPrepare={() => openPreparation(match)}
                        onDelete={() => void deleteMatch(match.id)}
                      />
                    ),
                  )}
                </div>
              ) : (
                <EmptyState
                  icon="📅"
                  title="Keine Spiele vorhanden"
                  description="Lege oben das erste Spiel für diese Mannschaft an."
                />
              )}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}

function FieldLabel({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="min-w-0">
      <span className="mb-1 block text-xs font-black uppercase tracking-[0.12em] text-slate-400">
        {label}
      </span>

      <div className="min-w-0">
        {children}
      </div>
    </label>
  );
}

function HomeAwayButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "min-w-0 rounded-lg px-3 text-xs font-black transition",
        active
          ? "bg-slate-950 text-white shadow-sm"
          : "text-slate-500 hover:bg-white hover:text-slate-950",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "rounded-xl px-4 py-2 text-sm font-bold transition",
        active
          ? "bg-slate-950 text-white"
          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function MatchCard({
  match, number, season, deleting, editing, editMatchType,
  editOpponent, editMatchDate, editHome, isTabletDevice,
  saving, onEdit, onCancelEdit, onSave, onEditMatchType,
  onEditOpponent, onEditMatchDate, onEditHome, onPrepare, onDelete,
}: {
  match: Match; number: number; season: Season | null; deleting: boolean; editing: boolean;
  editMatchType: MatchType; editOpponent: string; editMatchDate: string;
  editHome: boolean; isTabletDevice: boolean; saving: boolean;
  onEdit: () => void; onCancelEdit: () => void; onSave: () => void;
  onEditMatchType: (value: MatchType) => void;
  onEditOpponent: (value: string) => void;
  onEditMatchDate: (value: string) => void;
  onEditHome: (value: boolean) => void;
  onPrepare: () => void; onDelete: () => void;
}) {
  const status = normalizeStatus(match.status);
  const playerCount = match.match_players?.[0]?.count ?? 0;

  if (editing) {
    return (
      <article className="rounded-2xl border-2 border-slate-900 bg-slate-50 p-3">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-black tabular-nums text-white">
            {String(number).padStart(2, "0")}
          </div>
          <span className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">
            Spiel bearbeiten
          </span>
        </div>

        <div
          className="grid min-w-0 gap-3"
          style={{
            gridTemplateColumns:
              "minmax(145px,.9fr) minmax(220px,1.7fr) minmax(165px,.9fr) minmax(190px,1fr)",
          }}
        >
          <FieldLabel label="Spielart">
            <select value={editMatchType}
              onChange={(e) => onEditMatchType(e.target.value as MatchType)}
              className={inputClassName}>
              <option value="season">Saisonspiel</option>
              <option value="friendly">Freundschaftsspiel</option>
            </select>
          </FieldLabel>

          <FieldLabel label="Gegner">
            <input value={editOpponent}
              onChange={(e) => onEditOpponent(e.target.value)}
              className={inputClassName} />
          </FieldLabel>

          <FieldLabel label="Datum">
            {isTabletDevice ? (
              <input type="text" inputMode="numeric" value={editMatchDate}
                onChange={(e) => onEditMatchDate(e.target.value)}
                placeholder="TT.MM.JJJJ" maxLength={10}
                className={inputClassName} />
            ) : (
              <input type="date" value={editMatchDate}
                onChange={(e) => onEditMatchDate(e.target.value)}
                className={inputClassName} />
            )}
          </FieldLabel>

          <FieldLabel label="Spielort">
            <div className="grid h-11 grid-cols-2 rounded-xl border border-slate-200 bg-white p-1">
              <HomeAwayButton active={editHome} onClick={() => onEditHome(true)}>
                Heim
              </HomeAwayButton>
              <HomeAwayButton active={!editHome} onClick={() => onEditHome(false)}>
                Auswärts
              </HomeAwayButton>
            </div>
          </FieldLabel>
        </div>

        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={onCancelEdit} disabled={saving}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-black text-slate-600">
            Abbrechen
          </button>
          <button type="button" onClick={onSave} disabled={saving}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-blue-600 px-4 text-xs font-black text-white disabled:opacity-60">
            {saving ? "Speichert …" : "Änderungen speichern"}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-white">
      <div className="grid items-center gap-3 px-2 py-3 sm:px-3"
        style={{ gridTemplateColumns:
          "52px 125px 95px minmax(190px,1.5fr) 105px 105px auto" }}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-black tabular-nums text-slate-500">
          {String(number).padStart(2, "0")}
        </div>
        <p className="truncate text-xs font-black uppercase tracking-[.08em] text-slate-500">
          {formatMatchDate(match.match_date)}
        </p>
        <div>
          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase text-slate-600">
            {match.home ? "Heim" : "Auswärts"}
          </span>
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-black text-slate-950">{match.opponent}</h3>
          <p className="mt-0.5 truncate text-[10px] font-bold text-slate-400">
            {match.match_type === "friendly"
              ? "Freundschaftsspiel"
              : season ? `Saison ${formatSeasonName(season.name)}` : "Saisonspiel"}
          </p>
        </div>
        <StatusBadge status={status} />
        <div className="text-xs font-black tabular-nums text-slate-600">
          Kader {playerCount}/16
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onEdit}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-blue-200 bg-white px-3 text-xs font-black text-blue-600">
            Bearbeiten
          </button>
          <button type="button" onClick={onPrepare}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-blue-600 px-4 text-xs font-black text-white">
            Vorbereiten
          </button>
          <button type="button" onClick={onDelete} disabled={deleting}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-red-200 bg-white px-3 text-xs font-black text-red-600 disabled:opacity-50">
            {deleting ? "Löscht …" : "Löschen"}
          </button>
        </div>
      </div>
    </article>
  );
}

function StatusBadge({
  status,
}: {
  status: "planned" | "live" | "finished";
}) {
  const label =
    status === "live"
      ? "Live"
      : status === "finished"
        ? "Beendet"
        : "Geplant";

  const className =
    status === "live"
      ? "border-blue-200 bg-blue-50 text-blue-700"
      : status === "finished"
        ? "border-green-200 bg-green-50 text-green-700"
        : "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <span
      className={[
        "rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.1em]",
        className,
      ].join(" ")}
    >
      {label}
    </span>
  );
}

type EmptyStateProps = {
  icon: string;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
};

function EmptyState({
  icon,
  title,
  description,
  actionHref,
  actionLabel,
}: EmptyStateProps) {
  return (
    <div className="py-10 text-center">
      <div
        aria-hidden="true"
        className="text-4xl"
      >
        {icon}
      </div>

      <h2 className="mt-4 text-xl font-black text-slate-950">
        {title}
      </h2>

      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
        {description}
      </p>

      {actionHref &&
      actionLabel ? (
        <Link
          href={actionHref}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

function normalizeStatus(
  status: string | null,
): "planned" | "live" | "finished" {
  const value =
    status?.trim().toLowerCase();

  if (
    value === "finished" ||
    value === "completed"
  ) {
    return "finished";
  }

  if (value === "live") {
    return "live";
  }

  return "planned";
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

  return `${match[1].slice(
    -2,
  )}/${match[2].slice(-2)}`;
}

function formatMatchDate(
  value: string | null,
) {
  if (!value) {
    return "Termin offen";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return value;
  }

  const hasTime =
    value.includes("T") &&
    !value.endsWith(
      "T00:00:00",
    );

  const dateText =
    new Intl.DateTimeFormat(
      "de-DE",
      {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
      },
    ).format(date);

  if (!hasTime) {
    return dateText;
  }

  const timeText =
    new Intl.DateTimeFormat(
      "de-DE",
      {
        hour: "2-digit",
        minute: "2-digit",
      },
    ).format(date);

  return `${dateText} · ${timeText} Uhr`;
}

function formatDateForTablet(value: string): string {
  const parts = value.split("-");
  if (parts.length !== 3) return value;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function parseGermanDate(
  value: string,
): string | null {
  const match =
    value.match(
      /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/,
    );

  if (!match) {
    return null;
  }

  const day =
    Number(match[1]);
  const month =
    Number(match[2]);
  const year =
    Number(match[3]);

  const date =
    new Date(
      year,
      month - 1,
      day,
    );

  if (
    date.getFullYear() !== year ||
    date.getMonth() !==
      month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return [
    String(year).padStart(
      4,
      "0",
    ),
    String(month).padStart(
      2,
      "0",
    ),
    String(day).padStart(
      2,
      "0",
    ),
  ].join("-");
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
