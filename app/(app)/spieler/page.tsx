"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  useTeam,
} from "@/components/app/TeamContext";
import { supabase } from "@/lib/supabase";

type Club = {
  id: string;
  name: string;
};

type Team = {
  id: string;
  club_id: string | null;
  name: string;
  user_id: string;
};

type Player = {
  id: string;
  team_id: string;
  first_name: string | null;
  last_name: string | null;
  shirt_number: number | null;
  position: string | null;
  birth_date: string | null;
};

const MAX_PLAYERS = 16;

const POSITIONS = [
  { value: "TW", label: "Torwart (TW)" },
  { value: "LA", label: "Linksaußen (LA)" },
  { value: "RL", label: "Rückraum links (RL)" },
  { value: "RM", label: "Rückraum Mitte (RM)" },
  { value: "RR", label: "Rückraum rechts (RR)" },
  { value: "RA", label: "Rechtsaußen (RA)" },
  { value: "KM", label: "Kreis Mitte (KM)" },
];

export default function SpielerPage() {
  const router = useRouter();
  const searchParams =
    useSearchParams();

  const {
    selectedTeamId,
    setSelectedTeamId,
  } = useTeam();

  const onboarding =
    searchParams.get(
      "onboarding",
    ) === "1";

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

  const [
    currentUserId,
    setCurrentUserId,
  ] = useState("");

  const [teams, setTeams] =
    useState<Team[]>([]);

  const [clubs, setClubs] =
    useState<Club[]>([]);

  const [players, setPlayers] =
    useState<Player[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    deletingPlayerId,
    setDeletingPlayerId,
  ] = useState<string | null>(
    null,
  );

  const [
    editingPlayerId,
    setEditingPlayerId,
  ] = useState<string | null>(
    null,
  );

  const [
    updatingPlayerId,
    setUpdatingPlayerId,
  ] = useState<string | null>(
    null,
  );

  const [editFirstName, setEditFirstName] =
    useState("");
  const [editLastName, setEditLastName] =
    useState("");
  const [editShirtNumber, setEditShirtNumber] =
    useState("");
  const [editPosition, setEditPosition] =
    useState("RL");
  const [editBirthDate, setEditBirthDate] =
    useState("");

  const [
    isTabletDevice,
    setIsTabletDevice,
  ] = useState(false);

  const [
    errorMessage,
    setErrorMessage,
  ] = useState("");

  const [
    successMessage,
    setSuccessMessage,
  ] = useState("");

  const [
    firstName,
    setFirstName,
  ] = useState("");

  const [
    lastName,
    setLastName,
  ] = useState("");

  const [
    shirtNumber,
    setShirtNumber,
  ] = useState("");

  const [
    position,
    setPosition,
  ] = useState("RL");

  const [
    birthDate,
    setBirthDate,
  ] = useState("");

  const loadBaseData =
    useCallback(async () => {
      setLoading(true);
      setErrorMessage("");

      const {
        data: { user },
        error: userError,
      } =
        await supabase.auth.getUser();

      if (
        userError ||
        !user
      ) {
        setErrorMessage(
          "Dein Benutzer konnte nicht geladen werden. Bitte melde dich erneut an.",
        );
        setLoading(false);
        return;
      }

      setCurrentUserId(
        user.id,
      );

      const [
        teamsResult,
        clubsResult,
      ] = await Promise.all([
        supabase
          .from("teams")
          .select(
            "id, club_id, name, user_id",
          )
          .eq(
            "user_id",
            user.id,
          )
          .order("sort_order", {
            ascending: true,
            nullsFirst: false,
          }),

        supabase
          .from("clubs")
          .select("id, name")
          .eq(
            "user_id",
            user.id,
          )
          .order("name", {
            ascending: true,
          }),
      ]);

      if (teamsResult.error) {
        setErrorMessage(
          `Mannschaften konnten nicht geladen werden: ${teamsResult.error.message}`,
        );
        setLoading(false);
        return;
      }

      if (clubsResult.error) {
        setErrorMessage(
          `Vereine konnten nicht geladen werden: ${clubsResult.error.message}`,
        );
        setLoading(false);
        return;
      }

      const ownTeams =
        (teamsResult.data ??
          []) as Team[];

      setTeams(ownTeams);

      setClubs(
        (clubsResult.data ??
          []) as Club[],
      );

      const selectedStillValid =
        ownTeams.some(
          (team) =>
            team.id ===
            selectedTeamId,
        );

      if (
        !selectedStillValid
      ) {
        const nextTeamId =
          ownTeams[0]?.id ?? "";

        setSelectedTeamId(
          nextTeamId,
        );
      }

      setLoading(false);
    }, [
      selectedTeamId,
      setSelectedTeamId,
    ]);

  const loadPlayers =
    useCallback(async () => {
      if (!selectedTeamId) {
        setPlayers([]);
        return;
      }

      const ownTeam =
        teams.some(
          (team) =>
            team.id ===
            selectedTeamId,
        );

      if (!ownTeam) {
        setPlayers([]);
        return;
      }

      const {
        data,
        error,
      } =
        await supabase
          .from("players")
          .select(
            "id, team_id, first_name, last_name, shirt_number, position, birth_date",
          )
          .eq(
            "team_id",
            selectedTeamId,
          )
          .order(
            "shirt_number",
            {
              ascending: true,
              nullsFirst: false,
            },
          )
          .order(
            "last_name",
            {
              ascending: true,
            },
          );

      if (error) {
        setErrorMessage(
          `Spieler konnten nicht geladen werden: ${error.message}`,
        );
        setPlayers([]);
        return;
      }

      setPlayers(
        (data ??
          []) as Player[],
      );
    }, [
      selectedTeamId,
      teams,
    ]);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (!loading) {
      void loadPlayers();
    }
  }, [
    loading,
    loadPlayers,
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

  const selectedClub =
    useMemo(() => {
      if (
        !selectedTeam?.club_id
      ) {
        return null;
      }

      return (
        clubs.find(
          (club) =>
            club.id ===
            selectedTeam.club_id,
        ) ?? null
      );
    }, [
      clubs,
      selectedTeam,
    ]);

  const sortedPlayers =
    useMemo(() => {
      return [...players].sort(
        (first, second) => {
          const firstNumber =
            first.shirt_number ??
            999;

          const secondNumber =
            second.shirt_number ??
            999;

          if (
            firstNumber !==
            secondNumber
          ) {
            return (
              firstNumber -
              secondNumber
            );
          }

          return getPlayerName(
            first,
          ).localeCompare(
            getPlayerName(
              second,
            ),
            "de",
          );
        },
      );
    }, [players]);

  const playerLimitReached =
    players.length >=
    MAX_PLAYERS;

  async function createPlayer() {
    setErrorMessage("");
    setSuccessMessage("");

    if (!selectedTeamId) {
      setErrorMessage(
        "Bitte lege zuerst eine Mannschaft an.",
      );
      return;
    }

    if (playerLimitReached) {
      setErrorMessage(
        `Maximal ${MAX_PLAYERS} Spieler pro Mannschaft.`,
      );
      return;
    }

    const trimmedFirstName =
      firstName.trim();

    const trimmedLastName =
      lastName.trim();

    if (
      !trimmedFirstName ||
      !trimmedLastName
    ) {
      setErrorMessage(
        "Bitte gib Vorname und Nachname vollständig ein.",
      );
      return;
    }

    const parsedShirtNumber =
      shirtNumber
        ? Number(
            shirtNumber,
          )
        : null;

    if (
      parsedShirtNumber !==
        null &&
      (!Number.isInteger(
        parsedShirtNumber,
      ) ||
        parsedShirtNumber <
          0 ||
        parsedShirtNumber >
          99)
    ) {
      setErrorMessage(
        "Die Trikotnummer muss zwischen 0 und 99 liegen.",
      );
      return;
    }

    const duplicateNumber =
      parsedShirtNumber !==
        null &&
      players.some(
        (player) =>
          player.shirt_number ===
          parsedShirtNumber,
      );

    if (duplicateNumber) {
      setErrorMessage(
        `Die Trikotnummer ${parsedShirtNumber} ist in dieser Mannschaft bereits vergeben.`,
      );
      return;
    }

    setSaving(true);

    const {
      error,
    } =
      await supabase
        .from("players")
        .insert({
          team_id:
            selectedTeamId,
          first_name:
            trimmedFirstName,
          last_name:
            trimmedLastName,
          shirt_number:
            parsedShirtNumber,
          position,
          birth_date:
            birthDate || null,
        });

    if (error) {
      setErrorMessage(
        `Spieler konnte nicht angelegt werden: ${error.message}`,
      );
      setSaving(false);
      return;
    }

    setFirstName("");
    setLastName("");
    setShirtNumber("");
    setPosition("RL");
    setBirthDate("");

    await loadPlayers();

    setSaving(false);

    setSuccessMessage(
      `${trimmedFirstName} ${trimmedLastName} wurde angelegt.`,
    );
  }

  function startEditingPlayer(
    player: Player,
  ) {
    setErrorMessage("");
    setSuccessMessage("");
    setEditingPlayerId(player.id);
    setEditFirstName(player.first_name ?? "");
    setEditLastName(player.last_name ?? "");
    setEditShirtNumber(
      player.shirt_number !== null
        ? String(player.shirt_number)
        : "",
    );
    setEditPosition(player.position ?? "RL");
    setEditBirthDate(
      player.birth_date
        ? formatDateForInput(
            player.birth_date,
          )
        : "",
    );
  }

  function cancelEditingPlayer() {
    setEditingPlayerId(null);
    setEditFirstName("");
    setEditLastName("");
    setEditShirtNumber("");
    setEditPosition("RL");
    setEditBirthDate("");
  }

  async function updatePlayer(
    player: Player,
  ) {
    setErrorMessage("");
    setSuccessMessage("");

    const trimmedFirstName =
      editFirstName.trim();
    const trimmedLastName =
      editLastName.trim();

    if (
      !trimmedFirstName ||
      !trimmedLastName
    ) {
      setErrorMessage(
        "Bitte gib Vorname und Nachname vollständig ein.",
      );
      return;
    }

    const parsedShirtNumber =
      editShirtNumber
        ? Number(editShirtNumber)
        : null;

    if (
      parsedShirtNumber !== null &&
      (!Number.isInteger(
        parsedShirtNumber,
      ) ||
        parsedShirtNumber < 0 ||
        parsedShirtNumber > 99)
    ) {
      setErrorMessage(
        "Die Trikotnummer muss zwischen 0 und 99 liegen.",
      );
      return;
    }

    const duplicateNumber =
      parsedShirtNumber !== null &&
      players.some(
        (otherPlayer) =>
          otherPlayer.id !== player.id &&
          otherPlayer.shirt_number ===
            parsedShirtNumber,
      );

    if (duplicateNumber) {
      setErrorMessage(
        `Die Trikotnummer ${parsedShirtNumber} ist in dieser Mannschaft bereits vergeben.`,
      );
      return;
    }

    const parsedBirthDate =
      editBirthDate.trim()
        ? parseGermanDate(
            editBirthDate.trim(),
          )
        : null;

    if (
      editBirthDate.trim() &&
      !parsedBirthDate
    ) {
      setErrorMessage(
        "Bitte gib das Geburtsdatum im Format TT.MM.JJJJ ein.",
      );
      return;
    }

    setUpdatingPlayerId(player.id);

    const { error } = await supabase
      .from("players")
      .update({
        first_name: trimmedFirstName,
        last_name: trimmedLastName,
        shirt_number: parsedShirtNumber,
        position: editPosition,
        birth_date:
          parsedBirthDate,
      })
      .eq("id", player.id)
      .eq("team_id", selectedTeamId);

    if (error) {
      setErrorMessage(
        `Spieler konnte nicht gespeichert werden: ${error.message}`,
      );
      setUpdatingPlayerId(null);
      return;
    }

    await loadPlayers();
    setUpdatingPlayerId(null);
    cancelEditingPlayer();
    setSuccessMessage(
      `${trimmedFirstName} ${trimmedLastName} wurde aktualisiert.`,
    );
  }

  async function deletePlayer(
    player: Player,
  ) {
    const confirmed =
      window.confirm(
        `„${getPlayerName(
          player,
        )}“ wirklich löschen?`,
      );

    if (!confirmed) {
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");

    setDeletingPlayerId(
      player.id,
    );

    const {
      error,
    } =
      await supabase
        .from("players")
        .delete()
        .eq(
          "id",
          player.id,
        )
        .eq(
          "team_id",
          selectedTeamId,
        );

    if (error) {
      setErrorMessage(
        `Spieler konnte nicht gelöscht werden: ${error.message}`,
      );
      setDeletingPlayerId(
        null,
      );
      return;
    }

    await loadPlayers();

    setDeletingPlayerId(
      null,
    );

    setSuccessMessage(
      "Spieler gelöscht.",
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <p className="text-sm font-bold text-slate-500">
          Spieler werden geladen …
        </p>
      </div>
    );
  }

  if (
    teams.length === 0
  ) {
    return (
      <div className="mx-auto w-full max-w-[1480px]">
        <section className="rounded-[22px] border-[3px] border-blue-500 bg-white px-6 py-6 text-center shadow-[0_0_18px_rgba(59,130,246,0.14)]">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-blue-600">
            Mannschaft erforderlich
          </p>

          <h1 className="mt-2 text-2xl font-black text-slate-950">
            Lege zuerst deine Mannschaft an.
          </h1>

          <p className="mt-2 text-sm font-semibold text-slate-500">
            Spieler werden immer einer Mannschaft zugeordnet.
          </p>

          <button
            type="button"
            onClick={() =>
              router.push(
                "/teams?onboarding=1",
              )
            }
            className="mt-5 h-10 rounded-xl bg-blue-600 px-5 text-xs font-black text-white shadow-sm transition hover:bg-blue-500"
          >
            Zur Mannschaftsanlage →
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-3">
      <header className="flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-[9px] font-black uppercase tracking-[0.16em] text-blue-600">
              {onboarding
                ? "Schritt 2 von 2"
                : "Spieler"}
            </p>

            {onboarding ? (
              <span className="rounded-lg bg-blue-50 px-2 py-1 text-[9px] font-black uppercase tracking-[0.08em] text-blue-700">
                Kader anlegen
              </span>
            ) : null}
          </div>

          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-slate-950">
            Dein Kader
          </h1>

          <p className="mt-0.5 text-xs font-semibold text-slate-500">
            {selectedClub?.name ??
              "Verein"}{" "}
            ·{" "}
            {selectedTeam?.name ??
              "Mannschaft"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={[
              "rounded-xl px-3 py-2 text-xs font-black",
              playerLimitReached
                ? "bg-red-50 text-red-600"
                : "bg-slate-100 text-slate-700",
            ].join(" ")}
          >
            Kader {players.length} / {MAX_PLAYERS}
          </span>

        </div>
      </header>

      {errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700">
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          {successMessage}
        </div>
      ) : null}

      <section
        className={[
          "rounded-[20px] bg-white px-4 py-3 shadow-sm",
          onboarding
            ? "border-[3px] border-blue-500 shadow-[0_0_16px_rgba(59,130,246,0.12)]"
            : "border border-slate-200",
        ].join(" ")}
      >
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">
              Neuer Spieler
            </p>

            <p className="text-sm font-black text-slate-950">
              Kader ergänzen
            </p>
          </div>

          <p className="text-[10px] font-bold text-slate-400">
            Vorname und Nachname sind Pflicht
          </p>
        </div>

        <div
          className="grid items-end gap-2"
          style={{
            gridTemplateColumns:
              "minmax(170px,1.2fr) minmax(170px,1.2fr) 110px 190px 160px 190px",
          }}
        >
          <FieldLabel label="Vorname">
            <input
              value={firstName}
              onChange={(event) =>
                setFirstName(
                  event.target.value,
                )
              }
              placeholder="Vorname"
              disabled={
                saving ||
                playerLimitReached
              }
              className={inputClass}
            />
          </FieldLabel>

          <FieldLabel label="Nachname">
            <input
              value={lastName}
              onChange={(event) =>
                setLastName(
                  event.target.value,
                )
              }
              placeholder="Nachname"
              disabled={
                saving ||
                playerLimitReached
              }
              className={inputClass}
            />
          </FieldLabel>

          <FieldLabel label="Nr.">
            <input
              value={shirtNumber}
              onChange={(event) =>
                setShirtNumber(
                  event.target.value,
                )
              }
              type="number"
              min="0"
              max="99"
              placeholder="#"
              disabled={
                saving ||
                playerLimitReached
              }
              className={inputClass}
            />
          </FieldLabel>

          <FieldLabel label="Position">
            <select
              value={position}
              onChange={(event) =>
                setPosition(
                  event.target.value,
                )
              }
              disabled={
                saving ||
                playerLimitReached
              }
              className={inputClass}
            >
              {POSITIONS.map(
                (item) => (
                  <option
                    key={item.value}
                    value={item.value}
                  >
                    {item.label}
                  </option>
                ),
              )}
            </select>
          </FieldLabel>

          <FieldLabel label="Geburtsdatum">
            <input
              value={birthDate}
              onChange={(event) =>
                setBirthDate(
                  event.target.value,
                )
              }
              type="date"
              disabled={
                saving ||
                playerLimitReached
              }
              className={inputClass}
            />
          </FieldLabel>

          <button
            type="button"
            onClick={() => {
              void createPlayer();
            }}
            disabled={
              saving ||
              playerLimitReached ||
              !firstName.trim() ||
              !lastName.trim()
            }
            className="h-10 rounded-xl bg-blue-600 px-4 text-[11px] font-black text-white shadow-sm transition hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300/40 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {saving
              ? "Wird angelegt …"
              : playerLimitReached
                ? "Kader voll"
                : "+ Spieler anlegen"}
          </button>
        </div>

        {playerLimitReached ? (
          <p className="mt-2 text-[10px] font-black text-red-600">
            Maximal {MAX_PLAYERS} Spieler pro Mannschaft.
          </p>
        ) : null}
      </section>

      <section className="overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">
                Kader
              </p>

              <h2 className="text-base font-black text-slate-950">
                {selectedTeam?.name}
              </h2>
            </div>

            <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-black text-slate-600">
              {players.length} / {MAX_PLAYERS}
            </span>
          </div>

          {onboarding ? (
            <button
              type="button"
              onClick={() =>
                router.push(
                  "/dashboard",
                )
              }
              className="h-9 rounded-xl bg-slate-950 px-4 text-[11px] font-black text-white shadow-sm transition hover:bg-slate-800"
            >
              Onboarding abschließen →
            </button>
          ) : null}
        </div>

        {players.length === 0 ? (
          <div className="flex min-h-[90px] items-center justify-center px-4 py-4 text-center">
            <div>
              <p className="text-sm font-black text-slate-700">
                Noch keine Spieler angelegt
              </p>

              <p className="mt-1 text-[11px] font-semibold text-slate-400">
                Lege oben den ersten Spieler für {selectedTeam?.name} an.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-h-[300px] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2 p-3">
              {sortedPlayers.map(
                (player) => {
                  const isDeleting =
                    deletingPlayerId ===
                    player.id;

                  const isEditing =
                    editingPlayerId ===
                    player.id;

                  const isUpdating =
                    updatingPlayerId ===
                    player.id;

                  return (
                    <article
                      key={player.id}
                      className={[
                        "rounded-2xl border bg-slate-50/70 px-3 py-2.5",
                        isEditing
                          ? "col-span-2 border-blue-300 ring-4 ring-blue-50"
                          : "border-slate-200",
                      ].join(" ")}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-xs font-black text-white">
                          {player.shirt_number ??
                            "–"}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-black text-slate-950">
                            {getPlayerName(
                              player,
                            )}
                          </p>

                          <p className="truncate text-[10px] font-semibold text-slate-500">
                            {formatPosition(
                              player.position,
                            )}
                            {player.birth_date
                              ? ` · ${formatDate(
                                  player.birth_date,
                                )}`
                              : ""}
                          </p>
                        </div>

                        {!isEditing ? (
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                startEditingPlayer(
                                  player,
                                )
                              }
                              disabled={
                                isDeleting ||
                                updatingPlayerId !==
                                  null
                              }
                              className="h-8 rounded-lg border border-blue-200 bg-blue-50 px-3 text-[10px] font-black text-blue-600 transition hover:bg-blue-100 disabled:opacity-40"
                            >
                              Bearbeiten
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                void deletePlayer(
                                  player,
                                );
                              }}
                              disabled={
                                isDeleting ||
                                updatingPlayerId !==
                                  null
                              }
                              className="h-8 rounded-lg border border-red-200 bg-red-50 px-3 text-[10px] font-black text-red-600 transition hover:bg-red-100 disabled:opacity-40"
                            >
                              {isDeleting
                                ? "…"
                                : "Löschen"}
                            </button>
                          </div>
                        ) : null}
                      </div>

                      {isEditing ? (
                        <div className="mt-3 border-t border-slate-200 pt-3">
                          <div
                            className="grid items-end gap-2"
                            style={{
                              gridTemplateColumns:
                                "minmax(0,1.2fr) minmax(0,1.2fr) 90px minmax(0,190px) minmax(0,170px)",
                            }}
                          >
                            <FieldLabel label="Vorname">
                              <input
                                value={editFirstName}
                                onChange={(event) =>
                                  setEditFirstName(
                                    event.target.value,
                                  )
                                }
                                disabled={isUpdating}
                                className={inputClass}
                              />
                            </FieldLabel>

                            <FieldLabel label="Nachname">
                              <input
                                value={editLastName}
                                onChange={(event) =>
                                  setEditLastName(
                                    event.target.value,
                                  )
                                }
                                disabled={isUpdating}
                                className={inputClass}
                              />
                            </FieldLabel>

                            <FieldLabel label="Nr.">
                              <input
                                value={editShirtNumber}
                                onChange={(event) =>
                                  setEditShirtNumber(
                                    event.target.value,
                                  )
                                }
                                type="number"
                                min="0"
                                max="99"
                                placeholder="#"
                                disabled={isUpdating}
                                className={inputClass}
                              />
                            </FieldLabel>

                            <FieldLabel label="Position">
                              <select
                                value={editPosition}
                                onChange={(event) =>
                                  setEditPosition(
                                    event.target.value,
                                  )
                                }
                                disabled={isUpdating}
                                className={inputClass}
                              >
                                {POSITIONS.map(
                                  (item) => (
                                    <option
                                      key={item.value}
                                      value={item.value}
                                    >
                                      {item.label}
                                    </option>
                                  ),
                                )}
                              </select>
                            </FieldLabel>

                            <FieldLabel label="Geburtsdatum">
                              {isTabletDevice ? (
                                <input
                                  value={editBirthDate}
                                  onChange={(event) =>
                                    setEditBirthDate(
                                      event.target.value,
                                    )
                                  }
                                  type="text"
                                  inputMode="numeric"
                                  placeholder="TT.MM.JJJJ"
                                  maxLength={10}
                                  disabled={isUpdating}
                                  className={inputClass}
                                />
                              ) : (
                                <input
                                  value={
                                    editBirthDate
                                      ? parseGermanDate(
                                          editBirthDate,
                                        ) ?? ""
                                      : ""
                                  }
                                  onChange={(event) =>
                                    setEditBirthDate(
                                      event.target.value
                                        ? formatDateForInput(
                                            event.target.value,
                                          )
                                        : "",
                                    )
                                  }
                                  type="date"
                                  disabled={isUpdating}
                                  className={inputClass}
                                />
                              )}
                            </FieldLabel>
                          </div>

                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={
                                cancelEditingPlayer
                              }
                              disabled={isUpdating}
                              className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-[10px] font-black text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                            >
                              Abbrechen
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                void updatePlayer(
                                  player,
                                );
                              }}
                              disabled={
                                isUpdating ||
                                !editFirstName.trim() ||
                                !editLastName.trim()
                              }
                              className="h-9 rounded-xl bg-blue-600 px-5 text-[10px] font-black text-white shadow-sm transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-blue-300"
                            >
                              {isUpdating
                                ? "Wird gespeichert …"
                                : "Änderungen speichern"}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </article>
                  );
                },
              )}
            </div>
          </div>
        )}
      </section>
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
    <label className="block min-w-0">
      <span className="text-[9px] font-black uppercase tracking-[0.08em] text-slate-500">
        {label}
      </span>

      <div className="mt-1 min-w-0">
        {children}
      </div>
    </label>
  );
}

const inputClass =
  "h-10 w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

function getPlayerName(
  player: Player,
) {
  return [
    player.first_name,
    player.last_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim() || "Unbekannter Spieler";
}

function formatPosition(
  position:
    | string
    | null
    | undefined,
) {
  return (
    POSITIONS.find(
      (item) =>
        item.value ===
        position,
    )?.label ??
    "Keine Position"
  );
}

function formatDateForInput(
  date: string,
) {
  const match =
    date.match(
      /^(\d{4})-(\d{2})-(\d{2})$/,
    );

  if (!match) {
    return date;
  }

  return `${match[3]}.${match[2]}.${match[1]}`;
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

function formatDate(
  date: string,
) {
  const parsedDate =
    new Date(
      `${date}T00:00:00`,
    );

  if (
    Number.isNaN(
      parsedDate.getTime(),
    )
  ) {
    return date;
  }

  return new Intl.DateTimeFormat(
    "de-DE",
  ).format(parsedDate);
}
