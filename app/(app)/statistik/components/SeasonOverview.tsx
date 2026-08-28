"use client";

type Props = {
  teamName: string;
  seasonName: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  winRate: number;
  friendlyCount: number;
  includeFriendlies: boolean;
  onIncludeFriendliesChange: (
    value: boolean,
  ) => void;
  loading: boolean;
};

export default function SeasonOverview({
  teamName,
  seasonName,
  games,
  wins,
  draws,
  losses,
  goalsFor,
  goalsAgainst,
  goalDifference,
  winRate,
  friendlyCount,
  includeFriendlies,
  onIncludeFriendliesChange,
  loading,
}: Props) {
  const items = [
    {
      label: "Spiele",
      value: `${games}`,
      className: "text-slate-950",
    },
    {
      label: "S",
      value: `${wins}`,
      className: "text-emerald-600",
    },
    {
      label: "U",
      value: `${draws}`,
      className: "text-slate-700",
    },
    {
      label: "N",
      value: `${losses}`,
      className: "text-red-600",
    },
    {
      label: "Tore",
      value: `${goalsFor}:${goalsAgainst}`,
      className: "text-slate-950",
    },
    {
      label: "+ / −",
      value: formatDifference(
        goalDifference,
      ),
      className:
        goalDifference > 0
          ? "text-emerald-600"
          : goalDifference < 0
            ? "text-red-600"
            : "text-slate-700",
    },
    {
      label: "Quote",
      value: `${format(winRate)} %`,
      className: "text-blue-600",
    },
  ];

  return (
    <section className="relative overflow-visible rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 px-4 py-2">
        <h2 className="min-w-0 truncate text-sm font-black text-slate-950">
          {teamName}
          <span className="font-semibold text-slate-400">
            {" · Saison "}
            {seasonName}
          </span>
        </h2>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50">
            <input
              type="checkbox"
              checked={includeFriendlies}
              onChange={(event) =>
                onIncludeFriendliesChange(
                  event.target.checked,
                )
              }
              disabled={loading}
              className="h-4 w-4 rounded border-slate-300"
            />

            <span>
              Freundschaftsspiele in Auswertung einbeziehen
            </span>
          </label>

          {friendlyCount > 0 ? (
            <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
              + {friendlyCount} Freundschaft
            </span>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="border-t border-slate-200 px-4 py-6 text-center text-sm font-semibold text-slate-500">
          Saisonübersicht wird geladen …
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-slate-200">
          <div className="flex min-w-[760px]">
            {items.map(
              (item, index) => (
                <div
                  key={item.label}
                  className={[
                    "flex min-h-[58px] flex-1 flex-col items-center justify-center px-2 py-1.5 text-center",
                    index > 0
                      ? "border-l border-slate-200"
                      : "",
                  ].join(" ")}
                >
                  <p
                    className={[
                      "text-lg font-black leading-none tabular-nums sm:text-xl",
                      item.className,
                    ].join(" ")}
                  >
                    {item.value}
                  </p>

                  <p className="mt-1.5 text-[9px] font-black uppercase tracking-[0.08em] text-slate-500">
                    {item.label}
                  </p>
                </div>
              ),
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function format(value: number): string {
  return new Intl.NumberFormat(
    "de-DE",
    {
      maximumFractionDigits: 1,
    },
  ).format(value);
}

function formatDifference(
  value: number,
): string {
  return value > 0
    ? `+${value}`
    : `${value}`;
}
