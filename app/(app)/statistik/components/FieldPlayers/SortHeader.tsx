"use client";

export default function SortHeader<
  TSortKey extends string,
>({
  label,
  sortKey,
  activeSortKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: TSortKey;
  activeSortKey: TSortKey;
  direction:
    | "asc"
    | "desc";
  onSort: (
    sortKey: TSortKey,
  ) => void;
}) {
  const active =
    activeSortKey === sortKey;

  return (
    <th className="px-3 py-2 text-center">
      <button
        type="button"
        onClick={() =>
          onSort(sortKey)
        }
        className={[
          "inline-flex items-center gap-1 font-black uppercase tracking-[0.08em] transition",
          active
            ? "text-slate-950"
            : "text-slate-500 hover:text-slate-800",
        ].join(" ")}
      >
        {label}

        {active ? (
          <span
            aria-hidden="true"
            className="text-[9px]"
          >
            {direction === "desc"
              ? "▼"
              : "▲"}
          </span>
        ) : null}
      </button>
    </th>
  );
}
