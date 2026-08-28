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
  onClubChange: (value: string) => void;
  onTeamChange: (value: string) => void;
  onSeasonChange: (value: string) => void;
  onIncludeFriendliesChange: (
    value: boolean,
  ) => void;
};

const selectClassName = [
  "h-10 w-full rounded-lg",
  "border border-slate-200 bg-white px-3",
  "text-sm font-bold text-slate-900",
  "outline-none transition",
  "focus:border-slate-400 focus:ring-2 focus:ring-slate-200",
].join(" ");

export default function StatisticsHeader({
  clubs,
  teams,
  seasons,
  selectedClubId,
  selectedTeamId,
  selectedSeasonId,
  includeFriendlies,
  onClubChange,
  onTeamChange,
  onSeasonChange,
  onIncludeFriendliesChange,
}: Props) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] xl:items-end">
        <Selection
          label="Verein"
          value={selectedClubId}
          options={clubs}
          onChange={onClubChange}
        />

        <Selection
          label="Mannschaft"
          value={selectedTeamId}
          options={teams}
          onChange={onTeamChange}
        />

        <Selection
          label="Saison"
          value={selectedSeasonId}
          options={seasons}
          onChange={onSeasonChange}
        />

        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3">
          <input
            type="checkbox"
            checked={includeFriendlies}
            onChange={(event) =>
              onIncludeFriendliesChange(
                event.target.checked,
              )
            }
            className="size-4 rounded border-slate-300 accent-slate-950"
          />

          <span className="whitespace-nowrap text-sm font-bold text-slate-700">
            Freundschaftsspiele
          </span>
        </label>
      </div>
    </section>
  );
}

function Selection({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        disabled={options.length === 0}
        className={selectClassName}
      >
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
