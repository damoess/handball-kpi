"use client";

import {
  formatMvpPoints,
  getMedalForRank,
  getMvpPlayerName,
  getRelevantBreakdown,
  type MvpEventBreakdown,
  type MvpPlayerResult,
} from "./mvp-utils";

type PlayerMvpCardProps = {
  result: MvpPlayerResult | null;
};

export default function PlayerMvpCard({
  result,
}: PlayerMvpCardProps) {
  if (!result) {
    return <EmptyPlayerMvpCard />;
  }

  const breakdown = getRelevantBreakdown(result);

  return (
    <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-5">
      <div className="border-b border-slate-200 bg-slate-950 p-5 text-white">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm font-black">
            {result.player.shirt_number !== null
              ? `#${result.player.shirt_number}`
              : "–"}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-300">
                Platz {result.rank}
              </p>

              <span
                className="text-base"
                aria-label={`Platz ${result.rank}`}
              >
                {getMedalForRank(result.rank)}
              </span>
            </div>

            <h3 className="mt-1 truncate text-lg font-black">
              {getMvpPlayerName(result.player)}
            </h3>

            <p className="mt-1 text-xs text-slate-300">
              {result.playerGroup === "goalkeeper"
                ? "Torhüter"
                : "Feldspieler"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-xs font-bold text-slate-300">
              Gesamtwertung
            </p>

            <p
              className={[
                "mt-1 text-3xl font-black",
                result.totalPoints > 0
                  ? "text-green-300"
                  : result.totalPoints < 0
                    ? "text-red-300"
                    : "text-white",
              ].join(" ")}
            >
              {formatMvpPoints(result.totalPoints)}
            </p>

            <p className="mt-1 text-[11px] font-bold text-slate-300">
              MVP-Punkte
            </p>
          </div>

          <div className="rounded-xl bg-white/10 p-4">
            <p className="text-xs font-bold text-slate-300">
              Aktionen
            </p>

            <p className="mt-1 text-3xl font-black text-white">
              {result.totalEvents}
            </p>

            <p className="mt-1 text-[11px] font-bold text-slate-300">
              insgesamt
            </p>
          </div>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">
            Punkteaufschlüsselung
          </h4>

          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-slate-500">
            {breakdown.length} Werte
          </span>
        </div>

        {breakdown.length > 0 ? (
          <div className="mt-3 divide-y divide-slate-100">
            {breakdown.map((item) => (
              <BreakdownRow
                key={item.eventType}
                item={item}
              />
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-xl bg-slate-50 p-4 text-center">
            <p className="text-sm font-bold text-slate-700">
              Noch keine bewerteten Aktionen
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Für diesen Spieler wurden noch keine
              Aktionen mit einer MVP-Gewichtung
              erfasst.
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div>
            <p className="text-sm font-black text-slate-700">
              Gesamt
            </p>

            <p className="mt-0.5 text-[11px] text-slate-500">
              Alle bewerteten Aktionen
            </p>
          </div>

          <span
            className={[
              "text-lg font-black",
              result.totalPoints > 0
                ? "text-green-700"
                : result.totalPoints < 0
                  ? "text-red-700"
                  : "text-slate-950",
            ].join(" ")}
          >
            {formatSignedPoints(result.totalPoints)}
          </span>
        </div>
      </div>
    </aside>
  );
}

type BreakdownRowProps = {
  item: MvpEventBreakdown;
};

function BreakdownRow({
  item,
}: BreakdownRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-black text-slate-900">
          {item.label}
        </p>

        <p className="mt-0.5 text-[11px] text-slate-500">
          {formatEventCount(item.count)} ×{" "}
          {formatSignedPoints(item.pointsPerEvent)}
        </p>
      </div>

      <div className="self-center text-right">
        <p
          className={[
            "text-sm font-black",
            item.totalPoints > 0
              ? "text-green-700"
              : item.totalPoints < 0
                ? "text-red-700"
                : "text-slate-500",
          ].join(" ")}
        >
          {formatSignedPoints(item.totalPoints)}
        </p>

        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
          Punkte
        </p>
      </div>
    </div>
  );
}

function EmptyPlayerMvpCard() {
  return (
    <aside className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center xl:sticky xl:top-5">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
        👤
      </div>

      <h3 className="mt-4 text-base font-black text-slate-900">
        Spielerdetails
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        Wähle eine Spielerin oder einen Spieler aus
        der Rangliste aus, um die vollständige
        Punkteaufschlüsselung zu sehen.
      </p>
    </aside>
  );
}

function formatSignedPoints(
  points: number,
): string {
  const formatted = formatMvpPoints(points);

  if (points > 0) {
    return `+${formatted}`;
  }

  return formatted;
}

function formatEventCount(
  count: number,
): string {
  if (Number.isInteger(count)) {
    return String(count);
  }

  return count.toFixed(2).replace(".", ",");
}