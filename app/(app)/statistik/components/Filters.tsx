"use client";

type Option = {
  id: string;
  name: string;
};

type Props = {
  clubs: Option[];
  teams: Option[];
  seasons: Option[];
  selectedClubId: string;
  selectedTeamId: string;
  selectedSeasonId: string;
  includeFriendlies: boolean;
  loading: boolean;
  onClubChange: (value: string) => void;
  onTeamChange: (value: string) => void;
  onSeasonChange: (value: string) => void;
  onIncludeFriendliesChange: (value: boolean) => void;
};

const selectClassName = [
  "h-10 w-full rounded-lg",
  "border border-slate-200 bg-white px-3",
  "text-sm font-bold text-slate-900",
  "outline-none transition",
  "focus:border-slate-400",
  "focus:ring-2 focus:ring-slate-200",
  "disabled:cursor-not-allowed",
  "disabled:bg-slate-100",
  "disabled:text-slate-400",
].join(" ");

export default function Filters({
  clubs,
  teams,
  seasons,
  selectedClubId,
  selectedTeamId,
  selectedSeasonId,
  includeFriendlies,
  loading,
  onClubChange,
  onTeamChange,
  onSeasonChange,
  onIncludeFriendliesChange,
}: Props) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
      <div className="overflow-x-auto">
        <div className="flex min-w-[850px] items-end gap-3">
          <div className="min-w-[240px] flex-[1.4]">
            <Selection
              id="statistics-club"
              label="Verein"
              value={selectedClubId}
              options={clubs}
              disabled={loading}
              emptyLabel="Kein Verein vorhanden"
              onChange={onClubChange}
            />
          </div>

          <div className="min-w-[180px] flex-1">
            <Selection
              id="statistics-team"
              label="Mannschaft"
              value={selectedTeamId}
              options={teams}
              disabled={
                loading ||
                clubs.length === 0
              }
              emptyLabel="Keine Mannschaft vorhanden"
              onChange={onTeamChange}
            />
          </div>

          <div className="min-w-[145px] flex-1">
            <Selection
              id="statistics-season"
              label="Saison"
              value={selectedSeasonId}
              options={seasons}
              disabled={
                loading ||
                clubs.length === 0
              }
              emptyLabel="Keine Saison vorhanden"
              onChange={onSeasonChange}
            />
          </div>

          <label className="flex h-10 shrink-0 cursor-pointer items-center gap-2 px-1 text-sm font-bold text-slate-700">
            <input
              type="checkbox"
              checked={includeFriendlies}
              onChange={(event) =>
                onIncludeFriendliesChange(
                  event.target.checked,
                )
              }
              disabled={
                loading ||
                !selectedSeasonId
              }
              className="size-4 rounded border-slate-300 accent-slate-950"
            />

            <span className="whitespace-nowrap">
              Freundschaftsspiele
            </span>
          </label>
        </div>
      </div>
    </section>
  );
}

function Selection({
  id,
  label,
  value,
  options,
  disabled,
  emptyLabel,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: Option[];
  disabled: boolean;
  emptyLabel: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-[10px] font-black uppercase tracking-[0.12em] text-slate-400"
      >
        {label}
      </label>

      <select
        id={id}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        disabled={
          disabled ||
          options.length === 0
        }
        className={selectClassName}
      >
        {options.length === 0 ? (
          <option value="">
            {emptyLabel}
          </option>
        ) : null}

        {options.map((option) => (
          <option
            key={option.id}
            value={option.id}
          >
            {option.name}
          </option>
        ))}
      </select>
    </div>
  );
}
