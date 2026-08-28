"use client";

export type MvpFilterSeason = {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  active: boolean | null;
};

export type MvpFilterTeam = {
  id: string;
  name: string;
  season_id: string | null;
  category: string | null;
  gender: string | null;
  number: number | null;
  sort_order: number | null;
};

export type MvpFilterMatch = {
  id: string;
  team_id: string | null;
  season_id: string | null;
  opponent: string;
  match_date: string | null;
  is_home: boolean | null;
  home_score: number | null;
  away_score: number | null;
  competition: string | null;
  location: string | null;
  status: string | null;
};

type Props = {
  seasons: MvpFilterSeason[];
  teams: MvpFilterTeam[];
  matches: MvpFilterMatch[];

  selectedSeasonId: string | null;
  selectedTeamId: string | null;
  selectedMatchId: string | null;

  onSeasonChange: (
    seasonId: string | null,
  ) => void;

  onTeamChange: (
    teamId: string | null,
  ) => void;

  onMatchChange: (
    matchId: string | null,
  ) => void;

  disabled?: boolean;
};

export default function MatchFilter({
  seasons,
  teams,
  matches,
  selectedSeasonId,
  selectedTeamId,
  selectedMatchId,
  onSeasonChange,
  onTeamChange,
  onMatchChange,
  disabled = false,
}: Props) {
  const filteredTeams = teams
    .filter((team) => {
      if (!selectedSeasonId) {
        return true;
      }

      return (
        team.season_id === selectedSeasonId
      );
    })
    .sort(compareTeams);

  const filteredMatches = matches
    .filter((match) => {
      if (
        selectedTeamId &&
        match.team_id !== selectedTeamId
      ) {
        return false;
      }

      if (
        selectedSeasonId &&
        match.season_id &&
        match.season_id !==
          selectedSeasonId
      ) {
        return false;
      }

      return true;
    })
    .sort(compareMatches);

  const selectedSeason =
    seasons.find(
      (season) =>
        season.id === selectedSeasonId,
    ) ?? null;

  const selectedTeam =
    teams.find(
      (team) =>
        team.id === selectedTeamId,
    ) ?? null;

  const selectedMatch =
    matches.find(
      (match) =>
        match.id === selectedMatchId,
    ) ?? null;

  function handleSeasonChange(
    value: string,
  ) {
    onSeasonChange(value || null);

    // Beim Saisonwechsel müssen Mannschaft
    // und Spiel neu ausgewählt werden.
    onTeamChange(null);
    onMatchChange(null);
  }

  function handleTeamChange(
    value: string,
  ) {
    onTeamChange(value || null);

    // Das bisherige Spiel gehört eventuell
    // nicht zur neu gewählten Mannschaft.
    onMatchChange(null);
  }

  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
            🔎
          </span>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-black text-slate-950">
              MVP-Auswertung filtern
            </h3>

            <p className="mt-0.5 text-xs leading-5 text-slate-500">
              Wähle Saison, Mannschaft und
              optional ein einzelnes Spiel aus.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 p-5 lg:grid-cols-3 sm:p-6">
        <FilterField
          id="mvp-season-filter"
          label="Saison"
          description="Spielzeit auswählen"
        >
          <select
            id="mvp-season-filter"
            value={selectedSeasonId ?? ""}
            disabled={disabled}
            onChange={(event) =>
              handleSeasonChange(
                event.target.value,
              )
            }
            className={selectClasses}
          >
            <option value="">
              Alle Saisons
            </option>

            {seasons
              .slice()
              .sort(compareSeasons)
              .map((season) => (
                <option
                  key={season.id}
                  value={season.id}
                >
                  {formatSeasonLabel(season)}
                </option>
              ))}
          </select>
        </FilterField>

        <FilterField
          id="mvp-team-filter"
          label="Mannschaft"
          description="MVPs einer Mannschaft"
        >
          <select
            id="mvp-team-filter"
            value={selectedTeamId ?? ""}
            disabled={
              disabled ||
              filteredTeams.length === 0
            }
            onChange={(event) =>
              handleTeamChange(
                event.target.value,
              )
            }
            className={selectClasses}
          >
            <option value="">
              Alle Mannschaften
            </option>

            {filteredTeams.map((team) => (
              <option
                key={team.id}
                value={team.id}
              >
                {formatTeamLabel(team)}
              </option>
            ))}
          </select>
        </FilterField>

        <FilterField
          id="mvp-match-filter"
          label="Spiel"
          description="Gesamtwertung oder Einzelspiel"
        >
          <select
            id="mvp-match-filter"
            value={selectedMatchId ?? ""}
            disabled={
              disabled ||
              filteredMatches.length === 0
            }
            onChange={(event) =>
              onMatchChange(
                event.target.value || null,
              )
            }
            className={selectClasses}
          >
            <option value="">
              Gesamte Auswahl
            </option>

            {filteredMatches.map((match) => (
              <option
                key={match.id}
                value={match.id}
              >
                {formatMatchLabel(match)}
              </option>
            ))}
          </select>
        </FilterField>
      </div>

      <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <SelectionBadge
            icon="📅"
            label={
              selectedSeason
                ? selectedSeason.name
                : "Alle Saisons"
            }
          />

          <span className="text-slate-300">
            ›
          </span>

          <SelectionBadge
            icon="👥"
            label={
              selectedTeam
                ? selectedTeam.name
                : "Alle Mannschaften"
            }
          />

          <span className="text-slate-300">
            ›
          </span>

          <SelectionBadge
            icon="🤾"
            label={
              selectedMatch
                ? formatShortMatchLabel(
                    selectedMatch,
                  )
                : "Gesamtauswertung"
            }
          />
        </div>
      </div>
    </section>
  );
}

type FilterFieldProps = {
  id: string;
  label: string;
  description: string;
  children: React.ReactNode;
};

function FilterField({
  id,
  label,
  description,
  children,
}: FilterFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-black text-slate-900"
      >
        {label}
      </label>

      <p className="mt-0.5 text-[11px] text-slate-500">
        {description}
      </p>

      <div className="mt-2">
        {children}
      </div>
    </div>
  );
}

type SelectionBadgeProps = {
  icon: string;
  label: string;
};

function SelectionBadge({
  icon,
  label,
}: SelectionBadgeProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm">
      <span aria-hidden="true">
        {icon}
      </span>

      <span className="max-w-48 truncate">
        {label}
      </span>
    </span>
  );
}

const selectClasses = [
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-3",
  "text-sm font-bold text-slate-900 shadow-sm",
  "transition",
  "hover:border-slate-400",
  "focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100",
  "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400",
].join(" ");

function compareSeasons(
  first: MvpFilterSeason,
  second: MvpFilterSeason,
): number {
  if (
    first.active &&
    !second.active
  ) {
    return -1;
  }

  if (
    !first.active &&
    second.active
  ) {
    return 1;
  }

  const firstDate =
    first.start_date ?? "";

  const secondDate =
    second.start_date ?? "";

  return secondDate.localeCompare(
    firstDate,
  );
}

function compareTeams(
  first: MvpFilterTeam,
  second: MvpFilterTeam,
): number {
  const firstOrder =
    first.sort_order ?? 999;

  const secondOrder =
    second.sort_order ?? 999;

  if (firstOrder !== secondOrder) {
    return firstOrder - secondOrder;
  }

  return first.name.localeCompare(
    second.name,
    "de",
  );
}

function compareMatches(
  first: MvpFilterMatch,
  second: MvpFilterMatch,
): number {
  const firstDate =
    first.match_date ?? "";

  const secondDate =
    second.match_date ?? "";

  return secondDate.localeCompare(
    firstDate,
  );
}

function formatSeasonLabel(
  season: MvpFilterSeason,
): string {
  return season.active
    ? `${season.name} – aktiv`
    : season.name;
}

function formatTeamLabel(
  team: MvpFilterTeam,
): string {
  const additions: string[] = [];

  if (team.category) {
    additions.push(team.category);
  }

  if (team.gender) {
    additions.push(
      formatGender(team.gender),
    );
  }

  if (additions.length === 0) {
    return team.name;
  }

  return `${team.name} (${additions.join(
    ", ",
  )})`;
}

function formatMatchLabel(
  match: MvpFilterMatch,
): string {
  const date =
    formatGermanDate(match.match_date);

  const venue =
    match.is_home === false
      ? "Auswärts"
      : "Heim";

  const result =
    getMatchResult(match);

  const parts = [
    date,
    venue,
    `vs. ${match.opponent}`,
  ];

  if (result) {
    parts.push(result);
  }

  return parts.join(" · ");
}

function formatShortMatchLabel(
  match: MvpFilterMatch,
): string {
  const date =
    formatGermanDate(match.match_date);

  return date
    ? `${date} · ${match.opponent}`
    : match.opponent;
}

function formatGermanDate(
  value: string | null,
): string {
  if (!value) {
    return "Ohne Datum";
  }

  const date = new Date(
    `${value}T00:00:00`,
  );

  if (
    Number.isNaN(date.getTime())
  ) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "de-DE",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
  ).format(date);
}

function formatGender(
  gender: string,
): string {
  const normalized =
    gender.trim().toLowerCase();

  if (
    normalized === "male" ||
    normalized === "männlich" ||
    normalized === "m"
  ) {
    return "männlich";
  }

  if (
    normalized === "female" ||
    normalized === "weiblich" ||
    normalized === "w"
  ) {
    return "weiblich";
  }

  if (
    normalized === "mixed" ||
    normalized === "gemischt"
  ) {
    return "gemischt";
  }

  return gender;
}

function getMatchResult(
  match: MvpFilterMatch,
): string | null {
  if (
    match.home_score === null ||
    match.away_score === null
  ) {
    return null;
  }

  if (
    match.status === "planned" &&
    match.home_score === 0 &&
    match.away_score === 0
  ) {
    return null;
  }

  return `${match.home_score}:${match.away_score}`;
}