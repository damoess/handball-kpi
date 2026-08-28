type EvaluatedMatch = {
  id: string;
  opponent: string;
  matchDate: string | null;
  matchType: "season" | "friendly";
  ownScore: number;
  opponentScore: number;
};

export default function MatchesTable({
  matches,
}: {
  matches: EvaluatedMatch[];
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <h2 className="text-[11px] font-black uppercase tracking-[0.08em] text-slate-700">
        Ausgewertete Spiele
      </h2>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[520px] text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left text-[9px] font-black uppercase tracking-wide text-slate-400">
              <th className="px-2 py-2">
                Datum
              </th>
              <th className="px-2 py-2">
                Typ
              </th>
              <th className="px-2 py-2">
                Gegner
              </th>
              <th className="px-2 py-2 text-right">
                Ergebnis
              </th>
            </tr>
          </thead>

          <tbody>
            {[...matches]
              .sort(
                (first, second) =>
                  (second.matchDate ??
                    "").localeCompare(
                    first.matchDate ?? "",
                  ),
              )
              .map((match) => (
                <tr
                  key={match.id}
                  className="border-b border-slate-100 last:border-b-0"
                >
                  <td className="px-2 py-2 text-slate-500">
                    {formatDate(
                      match.matchDate,
                    )}
                  </td>
                  <td className="px-2 py-2 text-slate-600">
                    {match.matchType ===
                    "friendly"
                      ? "Freundschaft"
                      : "Saison"}
                  </td>
                  <td className="px-2 py-2 font-black text-slate-900">
                    {match.opponent}
                  </td>
                  <td className="px-2 py-2 text-right font-mono font-black">
                    {match.ownScore}:
                    {match.opponentScore}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        {matches.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Keine Spiele.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function formatDate(
  value: string | null,
): string {
  if (!value) {
    return "–";
  }

  const date = new Date(
    `${value}T12:00:00`,
  );

  return new Intl.DateTimeFormat(
    "de-DE",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
  ).format(date);
}
