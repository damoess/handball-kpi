export default function MatchSummary({
  games,
  wins,
  draws,
  losses,
  winRate,
  friendlyCount,
}: {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  friendlyCount: number;
}) {
  const items = [
    {
      label: "Spiele",
      value: `${games}`,
      note:
        friendlyCount > 0
          ? `${friendlyCount} Freundschaft`
          : "",
    },
    {
      label: "Siege",
      value: `${wins}`,
      note: "",
    },
    {
      label: "Remis",
      value: `${draws}`,
      note: "",
    },
    {
      label: "Niederlagen",
      value: `${losses}`,
      note: "",
    },
    {
      label: "Siegquote",
      value: `${format(winRate)} %`,
      note: "",
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-5 divide-x divide-slate-200">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex min-h-[72px] min-w-0 flex-col items-center justify-center px-2 py-2 text-center"
          >
            <p className="text-xl font-black leading-none tabular-nums text-slate-950">
              {item.value}
            </p>

            <p className="mt-1 text-[9px] font-black uppercase tracking-[0.08em] text-slate-500">
              {item.label}
            </p>

            <p className="mt-0.5 h-3 truncate text-[9px] text-slate-400">
              {item.note}
            </p>
          </div>
        ))}
      </div>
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
