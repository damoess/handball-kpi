"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  useTeam,
} from "@/components/app/TeamContext";
import { supabase } from "@/lib/supabase";

import type {
  DashboardMatch,
} from "./dashboard-types";
import {
  getOpponentScore,
  getOwnScore,
  getResult,
} from "./dashboard-types";

export default function DashboardKpiStrip({
  matches,
}: {
  matches: DashboardMatch[];
}) {
  const { selectedTeamId } =
    useTeam();

  const [
    hasValidTeam,
    setHasValidTeam,
  ] = useState(false);

  const [
    checkingTeam,
    setCheckingTeam,
  ] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function checkSelectedTeam() {
      setCheckingTeam(true);
      setHasValidTeam(false);

      if (!selectedTeamId) {
        setCheckingTeam(false);
        return;
      }

      const {
        data: { user },
        error: userError,
      } =
        await supabase.auth.getUser();

      if (cancelled) {
        return;
      }

      if (
        userError ||
        !user
      ) {
        setCheckingTeam(false);
        return;
      }

      const {
        data,
        error,
      } =
        await supabase
          .from("teams")
          .select("id")
          .eq(
            "id",
            selectedTeamId,
          )
          .eq(
            "user_id",
            user.id,
          )
          .maybeSingle();

      if (cancelled) {
        return;
      }

      if (error) {
        console.error(
          "Dashboard-Mannschaft konnte nicht geprüft werden:",
          error.message,
        );

        setHasValidTeam(false);
        setCheckingTeam(false);
        return;
      }

      setHasValidTeam(
        Boolean(data),
      );

      setCheckingTeam(false);
    }

    void checkSelectedTeam();

    return () => {
      cancelled = true;
    };
  }, [selectedTeamId]);

  if (checkingTeam) {
    return (
      <section className="rounded-[26px] border border-slate-200 bg-white px-6 py-7 shadow-sm">
        <div className="flex min-h-[130px] items-center justify-center">
          <p className="text-sm font-bold text-slate-400">
            Dashboard wird vorbereitet …
          </p>
        </div>
      </section>
    );
  }

  if (!hasValidTeam) {
    return <DashboardOnboarding />;
  }

  const latest =
    matches.slice(0, 5);

  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;

  matches.forEach((match) => {
    const result =
      getResult(match);

    if (result === "win") {
      wins += 1;
    } else if (
      result === "draw"
    ) {
      draws += 1;
    } else {
      losses += 1;
    }

    goalsFor +=
      getOwnScore(match);

    goalsAgainst +=
      getOpponentScore(match);
  });

  const latestWins =
    latest.filter(
      (match) =>
        getResult(match) ===
        "win",
    ).length;

  const lastMatch =
    matches[0] ?? null;

  const winRate =
    matches.length > 0
      ? Math.round(
          (wins /
            matches.length) *
            100,
        )
      : 0;

  const cards = [
    {
      label: "Form",
      value:
        latest.length > 0
          ? `${latestWins} Siege`
          : "–",
      hint:
        latest.length > 0
          ? `letzte ${latest.length} Spiele`
          : "noch keine Spiele",
      icon: TrendIcon,
      iconClass:
        "bg-emerald-50 text-emerald-600",
      accentClass:
        "from-emerald-50/90 via-white to-white",
      valueClass:
        "text-emerald-600",
    },
    {
      label: "Spiele",
      value: String(
        matches.length,
      ),
      hint: `${wins} S · ${draws} U · ${losses} N`,
      icon: CalendarIcon,
      iconClass:
        "bg-blue-50 text-blue-600",
      accentClass:
        "from-blue-50/90 via-white to-white",
      valueClass:
        "text-blue-600",
    },
    {
      label: "Tore",
      value: `${goalsFor}:${goalsAgainst}`,
      hint: "Saison",
      icon: TargetIcon,
      iconClass:
        "bg-orange-50 text-orange-600",
      accentClass:
        "from-orange-50/90 via-white to-white",
      valueClass:
        "text-slate-950",
    },
    {
      label: "Letztes Spiel",
      value: lastMatch
        ? `${getOwnScore(lastMatch)}:${getOpponentScore(lastMatch)}`
        : "–",
      hint:
        lastMatch?.opponent ??
        "noch kein Spiel",
      icon: FlagIcon,
      iconClass:
        "bg-violet-50 text-violet-600",
      accentClass:
        "from-violet-50/90 via-white to-white",
      valueClass:
        "text-slate-950",
    },
    {
      label: "Siegquote",
      value:
        matches.length > 0
          ? `${winRate} %`
          : "–",
      hint:
        matches.length > 0
          ? `${wins} von ${matches.length} Spielen`
          : "Saison",
      icon: TrophyIcon,
      iconClass:
        "bg-amber-50 text-amber-500",
      accentClass:
        "from-amber-50/90 via-white to-white",
      valueClass:
        "text-slate-950",
    },
  ];

  return (
    <section className="flex gap-3">
      {cards.map((card) => {
        const Icon =
          card.icon;

        return (
          <article
            key={card.label}
            className={[
              "relative min-w-0 flex-1 overflow-hidden",
              "rounded-[22px] border border-slate-200",
              "bg-gradient-to-br",
              card.accentClass,
              "px-4 py-4 shadow-sm",
            ].join(" ")}
          >
            <div className="flex items-center gap-3">
              <div
                className={[
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  card.iconClass,
                ].join(" ")}
              >
                <Icon className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <p className="truncate text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">
                  {card.label}
                </p>

                <p
                  className={[
                    "mt-1 truncate text-2xl font-black tracking-tight tabular-nums",
                    card.valueClass,
                  ].join(" ")}
                >
                  {card.value}
                </p>

                <p className="mt-0.5 truncate text-[10px] font-bold text-slate-400">
                  {card.hint}
                </p>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

function DashboardOnboarding() {
  return (
    <section className="overflow-hidden rounded-[22px] border-[3px] border-blue-500 bg-gradient-to-r from-blue-50/90 via-white to-blue-50/30 shadow-[0_0_18px_rgba(59,130,246,0.16)]">
      <div className="grid min-h-[144px] grid-cols-[1.1fr_1fr_0.72fr] items-center">
        {/* Pflicht-Einstieg */}
        <div className="flex min-w-0 items-center gap-4 px-5 py-4">
          <div className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xl font-black text-white shadow-md">
            1

            <span
              aria-hidden="true"
              className="absolute -left-2 top-0 h-2 w-0.5 -rotate-[28deg] rounded-full bg-blue-500"
            />
            <span
              aria-hidden="true"
              className="absolute -left-3 top-5 h-0.5 w-2 rounded-full bg-blue-500"
            />
            <span
              aria-hidden="true"
              className="absolute -right-2 top-0 h-2 w-0.5 rotate-[28deg] rounded-full bg-blue-500"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.11em] text-blue-700">
                Schritt 1 · erforderlich
              </span>

              <span className="rounded-full bg-blue-600 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.08em] text-white shadow-sm">
                ★ Jetzt starten
              </span>
            </div>

            <h2 className="mt-2 text-[20px] font-black leading-tight tracking-tight text-slate-950">
              Starte mit deiner ersten Mannschaft.
            </h2>

            <p className="mt-1 max-w-[520px] text-[11px] font-semibold leading-4 text-slate-500">
              Dieser Schritt ist erforderlich, bevor du Spieler, Spiele,
              Statistiken und das Taktikboard nutzen kannst.
            </p>
          </div>
        </div>

        {/* Ablauf */}
        <div className="hidden items-center justify-center gap-2 border-l border-blue-100 px-4 lg:flex">
          <OnboardingFlowStep
            number="1"
            icon="👥"
            title="Mannschaft"
            subtitle="anlegen"
            active
          />

          <span className="text-lg font-black text-blue-500">
            →
          </span>

          <OnboardingFlowStep
            number="2"
            icon="👤"
            title="Spieler"
            subtitle="hinzufügen"
          />

          <span className="text-lg font-black text-slate-400">
            →
          </span>

          <OnboardingFlowStep
            number="3"
            icon="🚀"
            title="Loslegen"
            subtitle="durchstarten"
          />
        </div>

        {/* Danach verfügbar + CTA */}
        <div className="flex h-full flex-col justify-center border-l border-blue-100 px-5 py-4">
          <p className="text-[9px] font-black uppercase tracking-[0.12em] text-blue-600">
            Danach verfügbar
          </p>

          <div className="mt-2 grid grid-cols-3 gap-2">
            <UnlockFeature
              icon="👥"
              label="Spieler"
            />
            <UnlockFeature
              icon="📊"
              label="Statistik"
            />
            <UnlockFeature
              icon="🧠"
              label="Taktikboard"
            />
          </div>

          <button
            type="button"
            disabled
            title="Die Mannschaftsanlage verbinden wir im nächsten Schritt."
            className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-[11px] font-black text-white shadow-sm opacity-90"
          >
            + Erste Mannschaft anlegen
          </button>

          <p className="mt-1.5 text-center text-[9px] font-bold text-slate-400">
            🔒 Erster Schritt zum Start
          </p>
        </div>
      </div>
    </section>
  );
}

function OnboardingFlowStep({
  number,
  icon,
  title,
  subtitle,
  active = false,
}: {
  number: string;
  icon: string;
  title: string;
  subtitle: string;
  active?: boolean;
}) {
  return (
    <div
      className={[
        "flex min-w-[92px] flex-col items-center rounded-2xl border px-3 py-2.5 text-center",
        active
          ? "border-blue-500 bg-white shadow-sm"
          : "border-slate-200 bg-white/80",
      ].join(" ")}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={[
            "flex size-5 items-center justify-center rounded-full text-[9px] font-black",
            active
              ? "bg-blue-600 text-white"
              : "bg-slate-300 text-slate-600",
          ].join(" ")}
        >
          {number}
        </span>

        <span className="text-base leading-none">
          {icon}
        </span>
      </div>

      <p
        className={[
          "mt-1.5 text-[10px] font-black",
          active
            ? "text-blue-700"
            : "text-slate-700",
        ].join(" ")}
      >
        {title}
      </p>

      <p
        className={[
          "text-[9px] font-bold",
          active
            ? "text-blue-500"
            : "text-slate-400",
        ].join(" ")}
      >
        {subtitle}
      </p>
    </div>
  );
}

function UnlockFeature({
  icon,
  label,
}: {
  icon: string;
  label: string;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center">
      <div className="flex size-8 items-center justify-center rounded-xl bg-blue-50 text-sm">
        {icon}
      </div>

      <span className="mt-1 whitespace-nowrap text-[9px] font-black text-slate-700">
        {label}
      </span>
    </div>
  );
}

type IconProps = {
  className?: string;
};

function TrendIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 17 9 11l4 4 8-8" />
      <path d="M15 7h6v6" />
    </svg>
  );
}

function CalendarIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="16"
        rx="2"
      />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

function TargetIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function FlagIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 21V4" />
      <path d="M5 5h11l-2 4 2 4H5" />
    </svg>
  );
}

function TrophyIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 4h8v4a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H4v1a4 4 0 0 0 4 4" />
      <path d="M16 6h4v1a4 4 0 0 1-4 4" />
      <path d="M12 12v4" />
      <path d="M9 20h6" />
      <path d="M10 16h4v4h-4z" />
    </svg>
  );
}
