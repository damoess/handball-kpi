"use client";

export default function QuoteBadge({
  goals,
  misses,
  percentage,
}: {
  goals: number;
  misses: number;
  percentage: number;
}) {
  const attempts =
    goals + misses;

  if (attempts === 0) {
    return (
      <span className="font-bold text-slate-400">
        –
      </span>
    );
  }

  const className =
    percentage >= 75
      ? "bg-emerald-50 text-emerald-700"
      : percentage >= 60
        ? "bg-lime-50 text-lime-700"
        : percentage >= 45
          ? "bg-amber-50 text-amber-700"
          : "bg-red-50 text-red-700";

  return (
    <span
      className={[
        "inline-flex min-w-14 items-center justify-center rounded-full px-2 py-1",
        "text-xs font-black tabular-nums",
        className,
      ].join(" ")}
    >
      {format(percentage)} %
    </span>
  );
}

function format(
  value: number,
): string {
  return new Intl.NumberFormat(
    "de-DE",
    {
      maximumFractionDigits: 1,
    },
  ).format(value);
}
