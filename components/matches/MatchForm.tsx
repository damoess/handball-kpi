"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type MatchType =
  | "season"
  | "friendly";

type Team = {
  id: string;
  name: string;
};

export type SeasonOption = {
  id: string;
  name: string;
  active: boolean | null;
};

type Props = {
  teams: Team[];
  seasons: SeasonOption[];
  selectedTeamId: string;
  setSelectedTeamId: (value: string) => void;
  matchType: MatchType;
  setMatchType: (value: MatchType) => void;
  selectedSeasonId: string;
  setSelectedSeasonId: (value: string) => void;
  opponent: string;
  setOpponent: (value: string) => void;
  matchDate: string;
  setMatchDate: (value: string) => void;
  home: boolean;
  setHome: (value: boolean) => void;
  loading: boolean;
  onCreateMatch: () => void;
};

const fieldClassName = [
  "min-h-11 w-full rounded-xl",
  "border border-slate-200 bg-white px-4 py-3",
  "text-sm font-semibold text-slate-900 shadow-sm",
  "outline-none transition",
  "focus:border-slate-400 focus:ring-4 focus:ring-slate-200",
  "disabled:cursor-not-allowed disabled:bg-slate-100",
  "disabled:text-slate-400 disabled:opacity-70",
].join(" ");

export default function MatchForm({
  teams,
  seasons,
  selectedTeamId,
  setSelectedTeamId,
  matchType,
  setMatchType,
  selectedSeasonId,
  setSelectedSeasonId,
  opponent,
  setOpponent,
  matchDate,
  setMatchDate,
  home,
  setHome,
  loading,
  onCreateMatch,
}: Props) {
  const seasonRequired =
    matchType === "season";

  const canSubmit =
    Boolean(selectedTeamId) &&
    Boolean(opponent.trim()) &&
    (!seasonRequired ||
      Boolean(selectedSeasonId));

  function selectMatchType(
    value: MatchType,
  ) {
    setMatchType(value);

    if (value === "friendly") {
      setSelectedSeasonId("");
      return;
    }

    if (
      selectedSeasonId ||
      seasons.length === 0
    ) {
      return;
    }

    const activeSeason =
      seasons.find(
        (season) =>
          season.active !== false,
      );

    setSelectedSeasonId(
      activeSeason?.id ??
        seasons[0].id,
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ChoiceCard
          selected={
            matchType === "season"
          }
          icon="🏆"
          title="Saisonspiel"
          description="Wird einer Saison zugeordnet und fließt in die Saisonstatistik ein."
          onClick={() =>
            selectMatchType("season")
          }
          disabled={loading}
        />

        <ChoiceCard
          selected={
            matchType === "friendly"
          }
          icon="🤝"
          title="Freundschaftsspiel"
          description="Wird getrennt geführt und kann später optional ausgewertet werden."
          onClick={() =>
            selectMatchType("friendly")
          }
          disabled={loading}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="xl:col-span-1">
          <label
            htmlFor="match-team"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            Mannschaft
          </label>

          <select
            id="match-team"
            value={selectedTeamId}
            onChange={(event) =>
              setSelectedTeamId(
                event.target.value,
              )
            }
            disabled={
              loading ||
              teams.length === 0
            }
            className={fieldClassName}
          >
            {teams.length === 0 ? (
              <option value="">
                Keine Mannschaft vorhanden
              </option>
            ) : null}

            {teams.map((team) => (
              <option
                key={team.id}
                value={team.id}
              >
                {team.name}
              </option>
            ))}
          </select>
        </div>

        {seasonRequired ? (
          <div className="xl:col-span-1">
            <label
              htmlFor="match-season"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Saison
              <span className="ml-1 text-red-600">
                *
              </span>
            </label>

            <select
              id="match-season"
              value={selectedSeasonId}
              onChange={(event) =>
                setSelectedSeasonId(
                  event.target.value,
                )
              }
              disabled={
                loading ||
                seasons.length === 0
              }
              className={fieldClassName}
            >
              {seasons.length === 0 ? (
                <option value="">
                  Keine Saison vorhanden
                </option>
              ) : null}

              {seasons.map((season) => (
                <option
                  key={season.id}
                  value={season.id}
                >
                  {season.name}
                  {season.active !== false
                    ? " · aktiv"
                    : ""}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="xl:col-span-1">
            <p className="mb-2 block text-sm font-bold text-slate-700">
              Saison
            </p>

            <div className="flex min-h-11 items-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-500">
              Keine Zuordnung
            </div>
          </div>
        )}

        <div className="xl:col-span-1">
          <label
            htmlFor="match-opponent"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            Gegner
          </label>

          <Input
            id="match-opponent"
            value={opponent}
            onChange={(event) =>
              setOpponent(
                event.target.value,
              )
            }
            placeholder="HSG Musterstadt"
            disabled={loading}
          />
        </div>

        <div className="xl:col-span-1">
          <label
            htmlFor="match-date"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            Datum
          </label>

          <Input
            id="match-date"
            type="date"
            value={matchDate}
            onChange={(event) =>
              setMatchDate(
                event.target.value,
              )
            }
            disabled={loading}
          />
        </div>

        <div className="xl:col-span-1">
          <p className="mb-2 block text-sm font-bold text-slate-700">
            Spielort
          </p>

          <div className="grid grid-cols-2 gap-2">
            <SmallChoice
              selected={home}
              label="🏠 Heim"
              onClick={() =>
                setHome(true)
              }
              disabled={loading}
            />

            <SmallChoice
              selected={!home}
              label="🚌 Auswärts"
              onClick={() =>
                setHome(false)
              }
              disabled={loading}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          {matchType === "season"
            ? "Saisonspiel mit fester Saisonzuordnung."
            : "Freundschaftsspiel ohne Saisonzuordnung."}
        </p>

        <Button
          type="button"
          onClick={onCreateMatch}
          disabled={
            loading || !canSubmit
          }
          className="min-h-11 px-6"
        >
          {loading
            ? "Wird gespeichert..."
            : "+ Spiel anlegen"}
        </Button>
      </div>
    </div>
  );
}

type ChoiceCardProps = {
  selected: boolean;
  icon: string;
  title: string;
  description: string;
  onClick: () => void;
  disabled: boolean;
};

function ChoiceCard({
  selected,
  icon,
  title,
  description,
  onClick,
  disabled,
}: ChoiceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={[
        "flex min-h-[82px] items-center gap-3 rounded-2xl border px-4 py-3 text-left transition",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200",
        selected
          ? "border-slate-950 bg-slate-950 text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-950 hover:border-slate-300 hover:bg-slate-50",
        "disabled:cursor-not-allowed disabled:opacity-60",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "flex size-10 shrink-0 items-center justify-center rounded-xl text-xl",
          selected
            ? "bg-white/10"
            : "bg-slate-100",
        ].join(" ")}
      >
        {icon}
      </span>

      <span className="min-w-0">
        <span className="block font-black">
          {title}
        </span>

        <span
          className={[
            "mt-1 block text-xs leading-5",
            selected
              ? "text-slate-300"
              : "text-slate-500",
          ].join(" ")}
        >
          {description}
        </span>
      </span>
    </button>
  );
}

type SmallChoiceProps = {
  selected: boolean;
  label: string;
  onClick: () => void;
  disabled: boolean;
};

function SmallChoice({
  selected,
  label,
  onClick,
  disabled,
}: SmallChoiceProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={[
        "min-h-11 rounded-xl border px-3 text-sm font-black transition",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200",
        selected
          ? "border-slate-950 bg-slate-950 text-white"
          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
        "disabled:cursor-not-allowed disabled:opacity-60",
      ].join(" ")}
    >
      {label}
    </button>
  );
}
