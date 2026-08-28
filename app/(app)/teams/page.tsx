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
  user_id: string;
};

type Season = {
  id: string;
  club_id: string;
  name: string;
  start_date: string;
  end_date: string;
  active: boolean | null;
  user_id: string;
};

type Team = {
  id: string;
  club_id: string | null;
  name: string;
  category: string | null;
  gender: string | null;
  number: number | null;
  sort_order: number | null;
  season_id: string | null;
  user_id: string;
  created_at?: string | null;
};

const CATEGORY_OPTIONS = [
  "Minis",
  "F",
  "E",
  "D",
  "C",
  "B",
  "A",
  "Frauen",
  "Herren",
];

const TEAM_NUMBERS = [1, 2, 3, 4, 5];

export default function TeamsPage() {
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

  const [
    currentUserId,
    setCurrentUserId,
  ] = useState("");

  const [clubs, setClubs] =
    useState<Club[]>([]);

  const [teams, setTeams] =
    useState<Team[]>([]);

  const [seasons, setSeasons] =
    useState<Season[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    saving,
    setSaving,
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
    clubName,
    setClubName,
  ] = useState("");

  const [
    seasonName,
    setSeasonName,
  ] = useState(
    getCurrentSeasonName(),
  );

  const [
    category,
    setCategory,
  ] = useState("");

  const [
    gender,
    setGender,
  ] = useState("");

  const [
    teamNumber,
    setTeamNumber,
  ] = useState<number | "">("");

  const [
    editingTeamId,
    setEditingTeamId,
  ] = useState<string | null>(
    null,
  );

  const [
    editClubName,
    setEditClubName,
  ] = useState("");

  const [
    editSeasonName,
    setEditSeasonName,
  ] = useState(
    getCurrentSeasonName(),
  );

  const [
    editCategory,
    setEditCategory,
  ] = useState("C");

  const [
    editGender,
    setEditGender,
  ] = useState("w");

  const [
    editNumber,
    setEditNumber,
  ] = useState(1);

  const loadData =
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
        clubsResult,
        teamsResult,
        seasonsResult,
      ] = await Promise.all([
        supabase
          .from("clubs")
          .select(
            "id, name, user_id",
          )
          .eq(
            "user_id",
            user.id,
          )
          .order("name", {
            ascending: true,
          }),

        supabase
          .from("teams")
          .select(
            "id, club_id, name, category, gender, number, sort_order, season_id, user_id, created_at",
          )
          .eq(
            "user_id",
            user.id,
          )
          .order("sort_order", {
            ascending: true,
            nullsFirst: false,
          })
          .order("name", {
            ascending: true,
          }),

        supabase
          .from("seasons")
          .select(
            "id, club_id, name, start_date, end_date, active, user_id",
          )
          .eq(
            "user_id",
            user.id,
          )
          .order("start_date", {
            ascending: false,
          }),
      ]);

      if (clubsResult.error) {
        setErrorMessage(
          `Vereine konnten nicht geladen werden: ${clubsResult.error.message}`,
        );
        setLoading(false);
        return;
      }

      if (teamsResult.error) {
        setErrorMessage(
          `Mannschaften konnten nicht geladen werden: ${teamsResult.error.message}`,
        );
        setLoading(false);
        return;
      }

      if (seasonsResult.error) {
        setErrorMessage(
          `Saisons konnten nicht geladen werden: ${seasonsResult.error.message}`,
        );
        setLoading(false);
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

      setSeasonName((current) =>
        current ||
        getCurrentSeasonName(),
      );

      setLoading(false);
    }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const clubById =
    useMemo(() => {
      return new Map(
        clubs.map((club) => [
          club.id,
          club,
        ]),
      );
    }, [clubs]);

  const seasonById =
    useMemo(() => {
      return new Map(
        seasons.map((season) => [
          season.id,
          season,
        ]),
      );
    }, [seasons]);

  const seasonOptions =
    useMemo(() => {
      const generated =
        buildSeasonOptions();

      const existing =
        seasons.map(
          (season) =>
            season.name,
        );

      return Array.from(
        new Set([
          ...generated,
          ...existing,
        ]),
      ).sort((a, b) =>
        b.localeCompare(a),
      );
    }, [seasons]);

  const previewName =
    buildTeamName(
      category,
      gender,
      teamNumber,
    );

  const editPreviewName =
    buildTeamName(
      editCategory,
      editGender,
      editNumber,
    );

  async function findOrCreateClub(
    rawName: string,
  ): Promise<
    | {
        id: string;
        name: string;
      }
    | null
  > {
    const trimmed =
      rawName.trim();

    if (!trimmed) {
      setErrorMessage(
        "Bitte gib einen Verein ein.",
      );
      return null;
    }

    const localMatch =
      clubs.find(
        (club) =>
          club.name
            .trim()
            .toLocaleLowerCase(
              "de-DE",
            ) ===
          trimmed.toLocaleLowerCase(
            "de-DE",
          ),
      );

    if (localMatch) {
      return {
        id: localMatch.id,
        name: localMatch.name,
      };
    }

    if (!currentUserId) {
      setErrorMessage(
        "Benutzer konnte nicht ermittelt werden.",
      );
      return null;
    }

    const {
      data,
      error,
    } =
      await supabase
        .from("clubs")
        .insert({
          name: trimmed,
          user_id:
            currentUserId,
        })
        .select("id, name")
        .single();

    if (
      error ||
      !data
    ) {
      setErrorMessage(
        `Der Verein konnte nicht angelegt werden: ${
          error?.message ??
          "Unbekannter Fehler"
        }`,
      );
      return null;
    }

    return {
      id: data.id,
      name: data.name,
    };
  }

  async function findOrCreateSeason(
    clubId: string,
    rawSeasonName: string,
  ): Promise<Season | null> {
    const normalizedName =
      rawSeasonName.trim();

    if (!normalizedName) {
      setErrorMessage(
        "Bitte wähle eine Saison aus.",
      );
      return null;
    }

    const localMatch =
      seasons.find(
        (season) =>
          season.club_id ===
            clubId &&
          season.name ===
            normalizedName,
      );

    if (localMatch) {
      return localMatch;
    }

    if (!currentUserId) {
      setErrorMessage(
        "Benutzer konnte nicht ermittelt werden.",
      );
      return null;
    }

    const dates =
      getSeasonDates(
        normalizedName,
      );

    if (!dates) {
      setErrorMessage(
        "Die Saison konnte nicht interpretiert werden.",
      );
      return null;
    }

    const { data, error } =
      await supabase
        .from("seasons")
        .insert({
          club_id: clubId,
          name: normalizedName,
          start_date:
            dates.startDate,
          end_date:
            dates.endDate,
          active:
            normalizedName ===
            getCurrentSeasonName(),
          user_id:
            currentUserId,
        })
        .select(
          "id, club_id, name, start_date, end_date, active, user_id",
        )
        .single();

    if (error || !data) {
      setErrorMessage(
        `Die Saison konnte nicht angelegt werden: ${
          error?.message ??
          "Unbekannter Fehler"
        }`,
      );
      return null;
    }

    return data as Season;
  }

  async function createTeam() {
    setErrorMessage("");
    setSuccessMessage("");

    if (!currentUserId) {
      setErrorMessage(
        "Benutzer konnte nicht ermittelt werden.",
      );
      return;
    }

    if (!clubName.trim()) {
      setErrorMessage(
        "Bitte gib einen Verein ein.",
      );
      return;
    }

    if (!seasonName) {
      setErrorMessage(
        "Bitte wähle eine Saison aus.",
      );
      return;
    }

    if (!category) {
      setErrorMessage(
        "Bitte wähle eine Altersklasse aus.",
      );
      return;
    }

    if (
      hasGender(category) &&
      !gender
    ) {
      setErrorMessage(
        "Bitte wähle ein Geschlecht aus.",
      );
      return;
    }

    if (!teamNumber) {
      setErrorMessage(
        "Bitte wähle die Mannschaftsnummer aus.",
      );
      return;
    }

    setSaving(true);

    const club =
      await findOrCreateClub(
        clubName,
      );

    if (!club) {
      setSaving(false);
      return;
    }

    const season =
      await findOrCreateSeason(
        club.id,
        seasonName,
      );

    if (!season) {
      setSaving(false);
      return;
    }

    const nextGender =
      hasGender(category)
        ? gender
        : null;

    const nextName =
      buildTeamName(
        category,
        nextGender ?? "",
        teamNumber,
      );

    const nextSortOrder =
      buildSortOrder(
        category,
        nextGender,
        teamNumber,
      );

    const {
      data,
      error,
    } =
      await supabase
        .from("teams")
        .insert({
          club_id: club.id,
          name: nextName,
          category,
          gender: nextGender,
          number: teamNumber,
          sort_order:
            nextSortOrder,
          season_id:
            season.id,
          user_id:
            currentUserId,
        })
        .select(
          "id, club_id, name, category, gender, number, sort_order, season_id, user_id, created_at",
        )
        .single();

    if (
      error ||
      !data
    ) {
      setErrorMessage(
        `Die Mannschaft konnte nicht angelegt werden: ${
          error?.message ??
          "Unbekannter Fehler"
        }`,
      );
      setSaving(false);
      return;
    }

    setSelectedTeamId(
      data.id,
    );

    setClubName("");
    setCategory("");
    setGender("");
    setTeamNumber("");

    await loadData();

    window.dispatchEvent(
      new Event("team-updated"),
    );

    setSaving(false);

    if (onboarding) {
      router.push(
        "/spieler?onboarding=1",
      );
      return;
    }

    setSuccessMessage(
      `${club.name} · ${data.name} wurde angelegt.`,
    );
  }

  function startEdit(
    team: Team,
  ) {
    const club =
      team.club_id
        ? clubById.get(
            team.club_id,
          )
        : null;

    setEditingTeamId(
      team.id,
    );

    setEditClubName(
      club?.name ?? "",
    );

    const season =
      team.season_id
        ? seasonById.get(
            team.season_id,
          )
        : null;

    setEditSeasonName(
      season?.name ??
        getCurrentSeasonName(),
    );

    setEditCategory(
      team.category ??
        inferCategoryFromName(
          team.name,
        ),
    );

    setEditGender(
      team.gender ?? "w",
    );

    setEditNumber(
      team.number ?? 1,
    );

    setErrorMessage("");
    setSuccessMessage("");
  }

  function cancelEdit() {
    setEditingTeamId(null);
    setErrorMessage("");
  }

  async function saveEdit(
    teamId: string,
  ) {
    setErrorMessage("");
    setSuccessMessage("");

    const club =
      await findOrCreateClub(
        editClubName,
      );

    if (!club) {
      return;
    }

    const season =
      await findOrCreateSeason(
        club.id,
        editSeasonName,
      );

    if (!season) {
      return;
    }

    setSaving(true);

    const nextGender =
      hasGender(editCategory)
        ? editGender
        : null;

    const {
      error,
    } =
      await supabase
        .from("teams")
        .update({
          club_id: club.id,
          name: editPreviewName,
          category:
            editCategory,
          gender: nextGender,
          number: editNumber,
          season_id:
            season.id,
          sort_order:
            buildSortOrder(
              editCategory,
              nextGender,
              editNumber,
            ),
        })
        .eq(
          "id",
          teamId,
        )
        .eq(
          "user_id",
          currentUserId,
        );

    if (error) {
      setErrorMessage(
        `Die Mannschaft konnte nicht gespeichert werden: ${error.message}`,
      );
      setSaving(false);
      return;
    }

    setEditingTeamId(null);

    await loadData();

    window.dispatchEvent(
      new Event("team-updated"),
    );

    setSaving(false);

    setSuccessMessage(
      "Mannschaft gespeichert.",
    );
  }

  async function deleteTeam(
    team: Team,
  ) {
    const confirmed =
      window.confirm(
        `Mannschaft „${team.name}“ wirklich löschen?`,
      );

    if (!confirmed) {
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");

    const {
      error,
    } =
      await supabase
        .from("teams")
        .delete()
        .eq(
          "id",
          team.id,
        )
        .eq(
          "user_id",
          currentUserId,
        );

    if (error) {
      setErrorMessage(
        `Die Mannschaft konnte nicht gelöscht werden: ${error.message}`,
      );
      return;
    }

    if (
      selectedTeamId ===
      team.id
    ) {
      setSelectedTeamId("");
    }

    await loadData();

    window.dispatchEvent(
      new Event("team-updated"),
    );

    setSuccessMessage(
      "Mannschaft gelöscht.",
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-blue-50 text-lg">
            👥
          </div>

          <p className="mt-3 text-sm font-bold text-slate-500">
            Mannschaften werden geladen …
          </p>
        </div>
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
                ? "Schritt 1 von 2"
                : "Mannschaften"}
            </p>

            {onboarding ? (
              <span className="rounded-lg bg-blue-50 px-2 py-1 text-[9px] font-black uppercase tracking-[0.08em] text-blue-700">
                erforderlich
              </span>
            ) : null}
          </div>

          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-slate-950">
            {onboarding
              ? "Richte deine erste Mannschaft ein."
              : "Deine Mannschaften"}
          </h1>

          <p className="mt-0.5 text-xs font-semibold text-slate-500">
            Verein und Mannschaft werden gemeinsam verwaltet.
          </p>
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
              Neue Mannschaft
            </p>

            <p className="mt-0.5 text-sm font-black text-slate-950">
              {previewName ||
                "Mannschaft konfigurieren"}
            </p>
          </div>

          <p className="text-[10px] font-bold text-slate-400">
            {clubName.trim()
              ? clubName.trim()
              : "Verein noch nicht eingetragen"}
          </p>
        </div>

        <div className="grid items-end gap-2"
          style={{
            gridTemplateColumns:
              "minmax(240px,1.45fr) 130px 145px 135px 140px 200px",
          }}>
          <FieldLabel label="Verein">
            <input
              value={clubName}
              onChange={(event) =>
                setClubName(
                  event.target.value,
                )
              }
              placeholder="z. B. SG H2Ku Herrenberg"
              className={inputClass}
            />
          </FieldLabel>

          <FieldLabel label="Saison">
            <select
              value={seasonName}
              onChange={(event) =>
                setSeasonName(
                  event.target.value,
                )
              }
              className={inputClass}
            >
              {seasonOptions.map(
                (item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ),
              )}
            </select>
          </FieldLabel>

          <FieldLabel label="Altersklasse">
            <select
              value={category}
              onChange={(event) => {
                const next =
                  event.target.value;

                setCategory(next);

                if (
                  !next ||
                  !hasGender(next)
                ) {
                  setGender("");
                }
              }}
              className={inputClass}
            >
              <option value="">
                Bitte wählen
              </option>

              {CATEGORY_OPTIONS.map(
                (item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {formatCategory(
                      item,
                    )}
                  </option>
                ),
              )}
            </select>
          </FieldLabel>

          <FieldLabel label="Geschlecht">
            <select
              value={gender}
              onChange={(event) =>
                setGender(
                  event.target.value,
                )
              }
              disabled={
                !category ||
                !hasGender(
                  category,
                )
              }
              className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
            >
              <option value="">
                Bitte wählen
              </option>
              <option value="w">
                weiblich
              </option>
              <option value="m">
                männlich
              </option>
            </select>
          </FieldLabel>

          <FieldLabel label="Mannschaft">
            <select
              value={teamNumber}
              onChange={(event) =>
                setTeamNumber(
                  event.target.value
                    ? Number(
                        event.target.value,
                      )
                    : "",
                )
              }
              className={inputClass}
            >
              <option value="">
                Bitte wählen
              </option>

              {TEAM_NUMBERS.map(
                (item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}. Mannschaft
                  </option>
                ),
              )}
            </select>
          </FieldLabel>

          <button
            type="button"
            onClick={() => {
              void createTeam();
            }}
            disabled={saving}
            className="h-10 rounded-xl bg-blue-600 px-4 text-[11px] font-black text-white shadow-sm transition hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300/40 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {saving
              ? "Wird angelegt …"
              : onboarding
                ? "Anlegen & zu Spielern →"
                : "+ Mannschaft anlegen"}
          </button>
        </div>
      </section>

      <section className="overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">
                Übersicht
              </p>

              <h2 className="text-base font-black text-slate-950">
                Deine Mannschaften
              </h2>
            </div>

            <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-black text-slate-600">
              {teams.length}
            </span>
          </div>

          {selectedTeamId ? (
            <span className="text-[10px] font-bold text-blue-600">
              ✓ aktive Mannschaft gewählt
            </span>
          ) : null}
        </div>

        {teams.length === 0 ? (
          <div className="flex min-h-[88px] items-center justify-center px-4 py-4 text-center">
            <div>
              <p className="text-sm font-black text-slate-700">
                Noch keine Mannschaft angelegt
              </p>

              <p className="mt-1 text-[11px] font-semibold text-slate-400">
                Deine erste Mannschaft erscheint nach dem Speichern hier.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-h-[290px] divide-y divide-slate-100 overflow-y-auto">
            {teams.map((team) => {
              const club =
                team.club_id
                  ? clubById.get(
                      team.club_id,
                    )
                  : null;

              const isSelected =
                selectedTeamId ===
                team.id;

              const isEditing =
                editingTeamId ===
                team.id;

              return (
                <div
                  key={team.id}
                  className="px-4 py-2.5"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-[0.1em] text-blue-600">
                            Mannschaft bearbeiten
                          </p>

                          <p className="text-sm font-black text-slate-950">
                            {editPreviewName}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={
                            cancelEdit
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-black text-slate-500 transition hover:bg-slate-50"
                        >
                          Abbrechen
                        </button>
                      </div>

                      <div className="grid items-end gap-2"
                        style={{
                          gridTemplateColumns:
                            "minmax(220px,1.4fr) 125px 140px 130px 135px 125px",
                        }}>
                        <FieldLabel label="Verein">
                          <input
                            value={
                              editClubName
                            }
                            onChange={(
                              event,
                            ) =>
                              setEditClubName(
                                event
                                  .target
                                  .value,
                              )
                            }
                            className={
                              inputClass
                            }
                          />
                        </FieldLabel>

                        <FieldLabel label="Saison">
                          <select
                            value={
                              editSeasonName
                            }
                            onChange={(
                              event,
                            ) =>
                              setEditSeasonName(
                                event
                                  .target
                                  .value,
                              )
                            }
                            className={
                              inputClass
                            }
                          >
                            {seasonOptions.map(
                              (item) => (
                                <option
                                  key={item}
                                  value={item}
                                >
                                  {item}
                                </option>
                              ),
                            )}
                          </select>
                        </FieldLabel>

                        <FieldLabel label="Altersklasse">
                          <select
                            value={
                              editCategory
                            }
                            onChange={(
                              event,
                            ) => {
                              const next =
                                event
                                  .target
                                  .value;

                              setEditCategory(
                                next,
                              );

                              if (
                                !hasGender(
                                  next,
                                )
                              ) {
                                setEditGender(
                                  "",
                                );
                              }
                            }}
                            className={
                              inputClass
                            }
                          >
                            {CATEGORY_OPTIONS.map(
                              (
                                item,
                              ) => (
                                <option
                                  key={
                                    item
                                  }
                                  value={
                                    item
                                  }
                                >
                                  {formatCategory(
                                    item,
                                  )}
                                </option>
                              ),
                            )}
                          </select>
                        </FieldLabel>

                        <FieldLabel label="Geschlecht">
                          <select
                            value={
                              editGender
                            }
                            onChange={(
                              event,
                            ) =>
                              setEditGender(
                                event
                                  .target
                                  .value,
                              )
                            }
                            disabled={
                              !hasGender(
                                editCategory,
                              )
                            }
                            className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
                          >
                            <option value="">
                              –
                            </option>
                            <option value="w">
                              weiblich
                            </option>
                            <option value="m">
                              männlich
                            </option>
                          </select>
                        </FieldLabel>

                        <FieldLabel label="Mannschaft">
                          <select
                            value={
                              editNumber
                            }
                            onChange={(
                              event,
                            ) =>
                              setEditNumber(
                                Number(
                                  event
                                    .target
                                    .value,
                                ),
                              )
                            }
                            className={
                              inputClass
                            }
                          >
                            {TEAM_NUMBERS.map(
                              (
                                item,
                              ) => (
                                <option
                                  key={
                                    item
                                  }
                                  value={
                                    item
                                  }
                                >
                                  {
                                    item
                                  }
                                  . Mannschaft
                                </option>
                              ),
                            )}
                          </select>
                        </FieldLabel>

                        <button
                          type="button"
                          onClick={() => {
                            void saveEdit(
                              team.id,
                            );
                          }}
                          disabled={
                            saving
                          }
                          className="h-10 rounded-xl bg-slate-950 px-4 text-[11px] font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Speichern
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedTeamId(
                            team.id,
                          )
                        }
                        className={[
                          "flex size-9 shrink-0 items-center justify-center rounded-xl border text-xs font-black transition",
                          isSelected
                            ? "border-blue-500 bg-blue-600 text-white shadow-sm"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100",
                        ].join(
                          " ",
                        )}
                        title="Mannschaft auswählen"
                      >
                        {isSelected
                          ? "✓"
                          : team.number ??
                            "•"}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-sm font-black text-slate-950">
                            {team.name}
                          </h3>

                          {isSelected ? (
                            <span className="rounded-md bg-blue-50 px-2 py-1 text-[8px] font-black uppercase tracking-[0.08em] text-blue-700">
                              aktiv
                            </span>
                          ) : null}
                        </div>

                        <p className="truncate text-[10px] font-semibold text-slate-500">
                          {club?.name ??
                            "Kein Verein zugeordnet"}
                          {" · "}
                          {team.season_id
                            ? seasonById.get(
                                team.season_id,
                              )?.name ??
                              "Saison unbekannt"
                            : "Saison nicht zugeordnet"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            startEdit(
                              team,
                            )
                          }
                          className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-black text-slate-600 transition hover:bg-slate-50"
                        >
                          Bearbeiten
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            void deleteTeam(
                              team,
                            );
                          }}
                          className="h-8 rounded-lg border border-red-200 bg-red-50 px-3 text-[10px] font-black text-red-600 transition hover:bg-red-100"
                        >
                          Löschen
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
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

      <div className="mt-1">
        {children}
      </div>
    </label>
  );
}

const inputClass =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100";

function getCurrentSeasonName() {
  const now = new Date();
  const year = now.getFullYear();
  const startYear =
    now.getMonth() >= 6
      ? year
      : year - 1;

  return `${startYear}/${String(
    startYear + 1,
  ).slice(-2)}`;
}

function buildSeasonOptions() {
  const current =
    getCurrentSeasonName();
  const startYear =
    Number(
      current.slice(0, 4),
    );

  return Array.from(
    { length: 7 },
    (_, index) => {
      const year =
        startYear - 2 + index;

      return `${year}/${String(
        year + 1,
      ).slice(-2)}`;
    },
  );
}

function getSeasonDates(
  seasonName: string,
) {
  const match =
    seasonName.match(
      /^(\d{4})\/(\d{2})$/,
    );

  if (!match) {
    return null;
  }

  const startYear =
    Number(match[1]);

  return {
    startDate: `${startYear}-07-01`,
    endDate: `${startYear + 1}-06-30`,
  };
}

function hasGender(
  category: string,
) {
  return ![
    "Minis",
    "Frauen",
    "Herren",
  ].includes(category);
}

function buildTeamName(
  category: string,
  gender: string,
  number: number | "",
) {
  if (
    !category ||
    !number
  ) {
    return "";
  }

  if (
    category === "Frauen"
  ) {
    return `Frauen ${number}`;
  }

  if (
    category === "Herren"
  ) {
    return `Herren ${number}`;
  }

  if (
    category === "Minis"
  ) {
    return `Minis ${number}`;
  }

  if (!gender) {
    return "";
  }

  return `${gender}${category}${number}`;
}

function buildSortOrder(
  category: string,
  gender: string | null,
  number: number,
) {
  const categoryOrder: Record<
    string,
    number
  > = {
    Herren: 10,
    Frauen: 20,
    A: 100,
    B: 200,
    C: 300,
    D: 400,
    E: 500,
    F: 600,
    Minis: 700,
  };

  const base =
    categoryOrder[
      category
    ] ?? 900;

  const genderOffset =
    gender === "m"
      ? 0
      : gender === "w"
        ? 50
        : 0;

  return (
    base +
    genderOffset +
    number
  );
}

function formatCategory(
  category: string,
) {
  if (
    category === "Minis"
  ) {
    return "Minis";
  }

  if (
    category === "Frauen" ||
    category === "Herren"
  ) {
    return category;
  }

  return `${category}-Jugend`;
}

function inferCategoryFromName(
  name: string,
) {
  if (
    name.startsWith(
      "Frauen",
    )
  ) {
    return "Frauen";
  }

  if (
    name.startsWith(
      "Herren",
    )
  ) {
    return "Herren";
  }

  if (
    name.startsWith(
      "Minis",
    )
  ) {
    return "Minis";
  }

  const match =
    name.match(
      /^[wm]([A-F])/i,
    );

  return (
    match?.[1]?.toUpperCase() ??
    "C"
  );
}
