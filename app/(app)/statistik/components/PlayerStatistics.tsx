import type {
  PlayerSummary,
} from "../page";

export default function PlayerStatistics({
  players,
}: {
  players: PlayerSummary[];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h2 className="text-[11px] font-black uppercase tracking-[0.08em] text-slate-700">
        Detaillierte Spielerstatistik
      </h2>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[1040px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[9px] font-black uppercase tracking-wide text-slate-400">
              <th className="px-2 py-2">
                Spielerin
              </th>
              <th className="px-2 py-2 text-center">
                Sp.
              </th>
              <th className="px-2 py-2 text-center">
                Tore
              </th>
              <th className="px-2 py-2 text-center">
                FW
              </th>
              <th className="px-2 py-2 text-center">
                Quote
              </th>
              <th className="px-2 py-2 text-center">
                Assists
              </th>
              <th className="px-2 py-2 text-center">
                BG
              </th>
              <th className="px-2 py-2 text-center">
                TF
              </th>
              <th className="px-2 py-2 text-center">
                Blocks
              </th>
              <th className="px-2 py-2 text-center">
                2 Min.
              </th>
              <th className="px-2 py-2 text-center">
                Rot
              </th>
            </tr>
          </thead>

          <tbody>
            {[...players]
              .sort(
                (first, second) =>
                  second.goals -
                  first.goals,
              )
              .map((item) => (
                <tr
                  key={item.player.id}
                  className="border-b border-slate-100 last:border-b-0"
                >
                  <td className="px-2 py-2">
                    <p className="font-black text-slate-900">
                      {item.player.first_name}{" "}
                      {item.player.last_name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {item.player.position ??
                        "–"}
                    </p>
                  </td>
                  <Cell value={item.appearances} />
                  <Cell value={item.goals} />
                  <Cell value={item.misses} />
                  <Cell
                    value={
                      item.goals +
                        item.misses >
                      0
                        ? `${format(
                            item.shotPercentage,
                          )} %`
                        : "–"
                    }
                  />
                  <Cell value={item.assists} />
                  <Cell value={item.steals} />
                  <Cell value={item.turnovers} />
                  <Cell value={item.blocks} />
                  <Cell value={item.twoMinutes} />
                  <Cell value={item.redCards} />
                </tr>
              ))}
          </tbody>
        </table>

        {players.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Keine Spielerwerte.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Cell({
  value,
}: {
  value: number | string;
}) {
  return (
    <td className="px-2 py-2 text-center font-bold tabular-nums text-slate-700">
      {value}
    </td>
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
