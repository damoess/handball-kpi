"use client";

export default function RankingBadge({
  position,
}: {
  position: number;
}) {
  if (position === 1) {
    return <span aria-label="Platz 1">🥇</span>;
  }

  if (position === 2) {
    return <span aria-label="Platz 2">🥈</span>;
  }

  if (position === 3) {
    return <span aria-label="Platz 3">🥉</span>;
  }

  return (
    <span className="text-xs font-bold text-slate-400">
      {position}
    </span>
  );
}
