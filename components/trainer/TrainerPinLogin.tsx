"use client";

import { useState } from "react";

import PageHeader from "@/components/ui/PageHeader";

import MvpPanel from "./MvpPanel";
import MvpWeightsPanel from "./MVPWeightsPanel";

type TrainerView =
  | "menu"
  | "mvp"
  | "mvp-weights";

type TrainerMenuItem = {
  id:
    | TrainerView
    | "statistics"
    | "season"
    | "report";
  title: string;
  description: string;
  icon: string;
  available: boolean;
};

const trainerMenuItems: TrainerMenuItem[] = [
  {
    id: "mvp",
    title: "MVP",
    description:
      "Beste Feldspieler und Torhüter getrennt auswerten.",
    icon: "⭐",
    available: true,
  },
  {
    id: "mvp-weights",
    title: "MVP-Punkte",
    description:
      "Gewichtungen für alle Aktionen individuell festlegen.",
    icon: "⚙️",
    available: true,
  },
  {
    id: "statistics",
    title: "Erweiterte Statistiken",
    description:
      "Detaillierte Spiel- und Spieleranalysen anzeigen.",
    icon: "📊",
    available: false,
  },
  {
    id: "season",
    title: "Saisonübersicht",
    description:
      "Leistungen und Entwicklungen über die Saison verfolgen.",
    icon: "📈",
    available: false,
  },
  {
    id: "report",
    title: "Spielbericht",
    description:
      "Statistiken und Ereignisse eines Spiels zusammenfassen.",
    icon: "📄",
    available: false,
  },
];

const viewContent: Record<
  TrainerView,
  {
    title: string;
    subtitle: string;
  }
> = {
  menu: {
    title: "Trainerbereich",
    subtitle:
      "MVP-Auswertungen, Gewichtungen und weitere Trainerfunktionen verwalten.",
  },
  mvp: {
    title: "MVP-Auswertung",
    subtitle:
      "Feldspieler und Torhüter nach Saison, Mannschaft und Spiel auswerten.",
  },
  "mvp-weights": {
    title: "MVP-Punkte",
    subtitle:
      "Lege fest, wie stark einzelne Aktionen in die MVP-Berechnung einfließen.",
  },
};

export default function TrainerPinLogin() {
  const [activeView, setActiveView] =
    useState<TrainerView>("menu");

  function openMenuItem(
    item: TrainerMenuItem,
  ) {
    if (!item.available) {
      return;
    }

    if (item.id === "mvp") {
      setActiveView("mvp");
      return;
    }

    if (item.id === "mvp-weights") {
      setActiveView("mvp-weights");
    }
  }

  function handleBackToMenu() {
    setActiveView("menu");
  }

  const currentView = viewContent[activeView];

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader
        title={currentView.title}
        subtitle={currentView.subtitle}
        onBack={
          activeView !== "menu"
            ? handleBackToMenu
            : undefined
        }
        backLabel="Zurück zum Trainer-Menü"
      />

      {activeView === "menu" ? (
        <section
          className="mt-5"
          aria-label="Trainerfunktionen"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {trainerMenuItems.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!item.available}
                onClick={() =>
                  openMenuItem(item)
                }
                className={[
                  "flex min-h-32 w-full items-start gap-4 rounded-2xl border p-5 text-left",
                  "transition",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100",
                  item.available
                    ? "border-slate-200 bg-white shadow-sm hover:border-blue-300 hover:shadow-md"
                    : "cursor-not-allowed border-slate-200 bg-white opacity-70",
                ].join(" ")}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl">
                  {item.icon}
                </span>

                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-black text-slate-950">
                      {item.title}
                    </span>

                    {!item.available ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-800">
                        Bald
                      </span>
                    ) : (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-green-800">
                        Öffnen
                      </span>
                    )}
                  </span>

                  <span className="mt-2 block text-sm leading-5 text-slate-500">
                    {item.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {activeView === "mvp" ? (
        <section className="mt-5">
          <MvpPanel />
        </section>
      ) : null}

      {activeView === "mvp-weights" ? (
        <section className="mt-5">
          <MvpWeightsPanel />
        </section>
      ) : null}
    </div>
  );
}
