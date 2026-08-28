"use client";

import type {
  FieldView,
} from "./FieldPlayers";

export default function PlayerTabs({
  value,
  onChange,
}: {
  value: FieldView;
  onChange: (
    value: FieldView,
  ) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
      <TabButton
        active={value === "attack"}
        onClick={() =>
          onChange("attack")
        }
      >
        ⚔️ Angriff
      </TabButton>

      <TabButton
        active={value === "defense"}
        onClick={() =>
          onChange("defense")
        }
      >
        🛡️ Abwehr
      </TabButton>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "rounded-md px-3 py-1.5 text-xs font-black transition",
        active
          ? "bg-slate-950 text-white shadow-sm"
          : "text-slate-600 hover:bg-white",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
