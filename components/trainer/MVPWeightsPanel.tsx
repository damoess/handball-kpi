"use client";

import { useEffect, useMemo, useState } from "react";

import { supabase } from "@/lib/supabase";

type PlayerGroup =
  | "field_player"
  | "goalkeeper";

type MvpWeightRow = {
  player_group: PlayerGroup;
  event_type: string;
  points: number | string;
};

type EditableWeight = {
  playerGroup: PlayerGroup;
  eventType: string;
  label: string;
  description: string;
  points: string;
};

const fieldPlayerDefinitions = [
  {
    eventType: "goal",
    label: "Tor",
    description: "Erzieltes Tor",
  },
  {
    eventType: "miss",
    label: "Fehlwurf",
    description: "Nicht erfolgreicher Torwurf",
  },
  {
    eventType: "assist",
    label: "Assist",
    description: "Vorlage zu einem Tor",
  },
  {
    eventType: "steal",
    label: "Ballgewinn",
    description: "Eroberter Ball",
  },
  {
    eventType: "turnover",
    label: "Technischer Fehler",
    description: "Fehler mit Ballverlust",
  },
  {
    eventType: "block",
    label: "Block",
    description: "Geblockter gegnerischer Wurf",
  },
  {
    eventType: "two_minutes",
    label: "2 Minuten",
    description: "Zwei-Minuten-Strafe",
  },
  {
    eventType: "yellow_card",
    label: "Gelbe Karte",
    description: "Verwarnung",
  },
  {
    eventType: "red_card",
    label: "Rote Karte",
    description: "Direkte oder automatische rote Karte",
  },
];

const goalkeeperDefinitions = [
  {
    eventType: "save",
    label: "Parade",
    description: "Abgewehrter Torwurf",
  },
  {
    eventType: "goal_conceded",
    label: "Gegentor",
    description: "Erhaltenes Gegentor",
  },
  {
    eventType: "penalty_save",
    label: "7m-Parade",
    description: "Abgewehrter Siebenmeter",
  },
  {
    eventType: "assist",
    label: "Assist",
    description: "Vorlage zu einem Tor",
  },
  {
    eventType: "turnover",
    label: "Technischer Fehler",
    description: "Fehler mit Ballverlust",
  },
  {
    eventType: "two_minutes",
    label: "2 Minuten",
    description: "Zwei-Minuten-Strafe",
  },
  {
    eventType: "yellow_card",
    label: "Gelbe Karte",
    description: "Verwarnung",
  },
  {
    eventType: "red_card",
    label: "Rote Karte",
    description: "Direkte oder automatische rote Karte",
  },
];

export default function MvpWeightsPanel() {
  const [weights, setWeights] = useState<
    EditableWeight[]
  >([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  useEffect(() => {
    void loadWeights();
  }, []);

  const fieldPlayerWeights = useMemo(
    () =>
      weights.filter(
        (weight) =>
          weight.playerGroup ===
          "field_player",
      ),
    [weights],
  );

  const goalkeeperWeights = useMemo(
    () =>
      weights.filter(
        (weight) =>
          weight.playerGroup ===
          "goalkeeper",
      ),
    [weights],
  );

  async function loadWeights() {
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    const { data, error } =
      await supabase.rpc(
        "get_mvp_weights",
      );

    if (error) {
      console.error(
        "MVP-Punkte konnten nicht geladen werden:",
        error,
      );

      setErrorMessage(
        "Die MVP-Punkte konnten nicht geladen werden.",
      );

      setLoading(false);
      return;
    }

    const rows = Array.isArray(data)
      ? (data as MvpWeightRow[])
      : [];

    setWeights(
      createEditableWeights(rows),
    );

    setLoading(false);
  }

  function updatePoints(
    playerGroup: PlayerGroup,
    eventType: string,
    nextValue: string,
  ) {
    const normalizedValue =
      nextValue.replace(",", ".");

    if (
      normalizedValue !== "" &&
      normalizedValue !== "-" &&
      !/^-?\d*(\.\d{0,2})?$/.test(
        normalizedValue,
      )
    ) {
      return;
    }

    setWeights((currentWeights) =>
      currentWeights.map((weight) =>
        weight.playerGroup ===
          playerGroup &&
        weight.eventType === eventType
          ? {
              ...weight,
              points: normalizedValue,
            }
          : weight,
      ),
    );

    setErrorMessage("");
    setSuccessMessage("");
  }

  async function saveAllWeights() {
    const parsedWeights = weights.map(
      (weight) => ({
        weight,
        numericPoints: Number(
          weight.points,
        ),
      }),
    );

    const invalidWeight =
      parsedWeights.find(
        ({ weight, numericPoints }) =>
          weight.points.trim() === "" ||
          weight.points === "-" ||
          !Number.isFinite(
            numericPoints,
          ) ||
          numericPoints < -100 ||
          numericPoints > 100,
      );

    if (invalidWeight) {
      setErrorMessage(
        `Bitte prüfe den Punktewert bei "${invalidWeight.weight.label}". Er muss zwischen -100 und 100 liegen.`,
      );
      setSuccessMessage("");
      return;
    }

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    for (const {
      weight,
      numericPoints,
    } of parsedWeights) {
      const { data, error } =
        await supabase.rpc(
          "save_mvp_weight",
          {
            entered_player_group:
              weight.playerGroup,
            entered_event_type:
              weight.eventType,
            entered_points:
              numericPoints,
          },
        );

      if (error || data !== true) {
        console.error(
          "MVP-Punkte konnten nicht gespeichert werden:",
          error,
        );

        setErrorMessage(
          `${weight.label} konnte nicht gespeichert werden.`,
        );

        setSaving(false);
        return;
      }
    }

    setWeights(
      parsedWeights.map(
        ({ weight, numericPoints }) => ({
          ...weight,
          points:
            formatPointsForInput(
              numericPoints,
            ),
        }),
      ),
    );

    setSuccessMessage(
      "Alle MVP-Punkte wurden gespeichert.",
    );

    setSaving(false);
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold text-slate-500">
          MVP-Punkte werden geladen …
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 className="text-base font-black text-slate-950">
            MVP-Punkte
          </h2>

          <p className="text-xs font-semibold text-slate-500">
            <span className="font-black text-emerald-600">
              +
            </span>{" "}
            belohnt
            <span className="mx-2 text-slate-300">
              •
            </span>
            <span className="font-black text-red-600">
              −
            </span>{" "}
            zieht Punkte ab
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void saveAllWeights()
          }
          disabled={saving}
          className={[
            "h-9 rounded-lg bg-blue-600 px-4",
            "text-xs font-black text-white transition",
            "hover:bg-blue-700",
            "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200",
            "disabled:cursor-not-allowed disabled:bg-slate-300",
          ].join(" ")}
        >
          {saving
            ? "Speichert …"
            : "Änderungen speichern"}
        </button>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      {successMessage ? (
        <p className="mt-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
          {successMessage}
        </p>
      ) : null}

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <WeightGroup
          title="Feldspieler"
          icon="🤾"
          weights={fieldPlayerWeights}
          saving={saving}
          onChange={updatePoints}
        />

        <WeightGroup
          title="Torhüter"
          icon="🧤"
          weights={goalkeeperWeights}
          saving={saving}
          onChange={updatePoints}
        />
      </div>
    </div>
  );
}

function getWeightDirection(
  eventType: string,
): "positive" | "negative" {
  return [
    "miss",
    "goal_conceded",
    "turnover",
    "two_minutes",
    "yellow_card",
    "red_card",
  ].includes(eventType)
    ? "negative"
    : "positive";
}

type WeightGroupProps = {
  title: string;
  icon: string;
  weights: EditableWeight[];
  saving: boolean;
  onChange: (
    playerGroup: PlayerGroup,
    eventType: string,
    value: string,
  ) => void;
};

function WeightGroup({
  title,
  icon,
  weights,
  saving,
  onChange,
}: WeightGroupProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-base shadow-sm">
            {icon}
          </span>

          <h3 className="text-sm font-black text-slate-950">
            {title}
          </h3>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {weights.map((weight) => {
          const key =
            `${weight.playerGroup}-${weight.eventType}`;

          return (
            <div
              key={key}
              className="flex items-center gap-2.5 px-3 py-1.5"
            >
              <span
                aria-hidden="true"
                className={[
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black",
                  getWeightDirection(
                    weight.eventType,
                  ) === "positive"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700",
                ].join(" ")}
              >
                {getWeightDirection(
                  weight.eventType,
                ) === "positive"
                  ? "+"
                  : "−"}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-black leading-4 text-slate-900">
                  {weight.label}
                </p>

                <p className="text-[10px] leading-4 text-slate-500">
                  {weight.description}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={weight.points}
                  disabled={saving}
                  onChange={(event) =>
                    onChange(
                      weight.playerGroup,
                      weight.eventType,
                      event.target.value,
                    )
                  }
                  aria-label={`Punkte für ${weight.label}`}
                  className={[
                    "h-8 w-14 rounded-lg border border-slate-300 bg-white px-1.5",
                    "text-center text-xs font-black text-slate-950 outline-none",
                    "focus:border-blue-500 focus:ring-4 focus:ring-blue-100",
                    "disabled:cursor-not-allowed disabled:bg-slate-100",
                  ].join(" ")}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function createEditableWeights(
  rows: MvpWeightRow[],
): EditableWeight[] {
  const pointMap = new Map<
    string,
    number
  >();

  for (const row of rows) {
    pointMap.set(
      `${row.player_group}-${row.event_type}`,
      Number(row.points),
    );
  }

  const fieldWeights =
    fieldPlayerDefinitions.map(
      (definition) => ({
        playerGroup:
          "field_player" as const,
        eventType:
          definition.eventType,
        label: definition.label,
        description:
          definition.description,
        points:
          formatPointsForInput(
            pointMap.get(
              `field_player-${definition.eventType}`,
            ) ?? 0,
          ),
      }),
    );

  const goalkeeperWeights =
    goalkeeperDefinitions.map(
      (definition) => ({
        playerGroup:
          "goalkeeper" as const,
        eventType:
          definition.eventType,
        label: definition.label,
        description:
          definition.description,
        points:
          formatPointsForInput(
            pointMap.get(
              `goalkeeper-${definition.eventType}`,
            ) ?? 0,
          ),
      }),
    );

  return [
    ...fieldWeights,
    ...goalkeeperWeights,
  ];
}

function formatPointsForInput(
  value: number,
): string {
  return Number.isInteger(value)
    ? String(value)
    : String(
        Math.round(value * 100) / 100,
      );
}