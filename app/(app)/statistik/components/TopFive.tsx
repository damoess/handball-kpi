import type {
  PlayerSummary,
} from "../page";

type Props = {
  goals: PlayerSummary[];
  assists: PlayerSummary[];
  steals: PlayerSummary[];
  shotPercentage: PlayerSummary[];
};

export default function TopFive({
  goals,
  assists,
  steals,
  shotPercentage,
}: Props) {
  return (
    <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      <Ranking
        title="Tore"
        items={goals}
        getValue={(item) =>
          `${item.goals}`
        }
      />

      <Ranking
        title="Assists"
        items={assists}
        getValue={(item) =>
          `${item.assists}`
        }
      />

      <Ranking
        title="Ballgewinne"
        items={steals}
        getValue={(item) =>
          `${item.steals}`
        }
      />

      <Ranking
        title="Wurfquote"
        items={shotPercentage}
        getValue={(item) =>
          `${format(
            item.shotPercentage,
          )} %`
        }
      />
    </section>
  );
}

function Ranking({
  title,
  items,
  getValue,
}: {
  title: string;
  items: PlayerSummary[];
  getValue: (
    item: PlayerSummary,
  ) => string;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h2 className="text-[11px] font-black uppercase tracking-[0.08em] text-slate-700">
        Top 5 · {title}
      </h2>

      <div className="mt-2 overflow-hidden rounded-lg border border-slate-100">
        {items.length > 0 ? (
          items.map((item, index) => (
            <div
              key={item.player.id}
              className="grid grid-cols-[24px_1fr_auto] items-center gap-2 border-b border-slate-100 px-2.5 py-2 last:border-b-0"
            >
              <span className="text-[10px] font-black text-slate-400">
                {index + 1}
              </span>

              <span className="truncate text-xs font-bold text-slate-800">
                {item.player.first_name}{" "}
                {item.player.last_name}
              </span>

              <span className="text-xs font-black tabular-nums text-slate-950">
                {getValue(item)}
              </span>
            </div>
          ))
        ) : (
          <p className="px-3 py-6 text-center text-xs text-slate-400">
            Keine Werte.
          </p>
        )}
      </div>
    </article>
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
