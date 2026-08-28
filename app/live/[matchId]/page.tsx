"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";

import GameClock from "@/components/live/GameClock";
import LiveEventPanel from "@/components/matches/LiveEventPanel";
import { supabase } from "@/lib/supabase";

type ConnectionStatus =
  | "online"
  | "offline"
  | "checking";

type MatchScoreUpdateDetail = {
  matchId: string;
  ownScore: number;
  opponentScore: number;
};

type MatchScoreRequestDetail = {
  matchId: string;
  delta: 1 | -1;
};

type MatchScoreData = {
  home_score: number | null;
  away_score: number | null;
  home: boolean | null;
  is_home: boolean | null;
  status: string | null;
};

const MATCH_SCORE_EVENT_NAME =
  "handball-match-score-update";

const MATCH_SCORE_REQUEST_EVENT_NAME =
  "handball-opponent-score-request";

export default function LiveMatchPage() {
  const params =
    useParams<{ matchId: string }>();
  const searchParams =
    useSearchParams();
  const router = useRouter();

  const matchId = params.matchId;
  const teamId =
    searchParams.get("team");

  const [
    portraitTablet,
    setPortraitTablet,
  ] = useState(false);

  useEffect(() => {
    function checkOrientation() {
      const width = window.innerWidth;
      const height = window.innerHeight;

      const shortestSide = Math.min(
        width,
        height,
      );

      const longestSide = Math.max(
        width,
        height,
      );

      const hasTouch =
        navigator.maxTouchPoints > 1;

      const looksLikeTablet =
        hasTouch &&
        shortestSide >= 600 &&
        longestSide <= 1400;

      setPortraitTablet(
        looksLikeTablet &&
          height > width,
      );
    }

    checkOrientation();

    window.addEventListener(
      "resize",
      checkOrientation,
    );

    window.addEventListener(
      "orientationchange",
      checkOrientation,
    );

    return () => {
      window.removeEventListener(
        "resize",
        checkOrientation,
      );

      window.removeEventListener(
        "orientationchange",
        checkOrientation,
      );
    };
  }, []);

  const [
    connectionStatus,
    setConnectionStatus,
  ] =
    useState<ConnectionStatus>(
      "checking",
    );

  const [ownScore, setOwnScore] =
    useState(0);
  const [matchStatus, setMatchStatus] =
    useState<string | null>(null);
  const [finishing, setFinishing] =
    useState(false);
  const [
    opponentScore,
    setOpponentScore,
  ] = useState(0);

  const loadHeaderScore =
    useCallback(async () => {
      if (!matchId) {
        return;
      }

      const { data, error } =
        await supabase
          .from("matches")
          .select(
            "home_score, away_score, home, is_home, status",
          )
          .eq("id", matchId)
          .maybeSingle<MatchScoreData>();

      if (error || !data) {
        return;
      }

      const isHomeMatch =
        data.is_home ??
        data.home ??
        true;

      const loadedStatus =
        data.status?.toLowerCase() ??
        "planned";

      setMatchStatus(loadedStatus);

      if (loadedStatus === "planned") {
        const { error: statusError } =
          await supabase
            .from("matches")
            .update({ status: "live" })
            .eq("id", matchId);

        if (!statusError) {
          setMatchStatus("live");
        }
      }

      setOwnScore(
        isHomeMatch
          ? data.home_score ?? 0
          : data.away_score ?? 0,
      );

      setOpponentScore(
        isHomeMatch
          ? data.away_score ?? 0
          : data.home_score ?? 0,
      );
    }, [matchId]);

  useEffect(() => {
    void loadHeaderScore();
  }, [loadHeaderScore]);

  useEffect(() => {
    function handleScoreUpdate(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<MatchScoreUpdateDetail>;

      if (
        customEvent.detail?.matchId !==
        matchId
      ) {
        return;
      }

      setOwnScore(
        customEvent.detail.ownScore,
      );

      setOpponentScore(
        customEvent.detail.opponentScore,
      );
    }

    window.addEventListener(
      MATCH_SCORE_EVENT_NAME,
      handleScoreUpdate,
    );

    return () => {
      window.removeEventListener(
        MATCH_SCORE_EVENT_NAME,
        handleScoreUpdate,
      );
    };
  }, [matchId]);

  useEffect(() => {
    function updateConnectionStatus() {
      setConnectionStatus(
        navigator.onLine
          ? "online"
          : "offline",
      );
    }

    updateConnectionStatus();

    window.addEventListener(
      "online",
      updateConnectionStatus,
    );
    window.addEventListener(
      "offline",
      updateConnectionStatus,
    );

    return () => {
      window.removeEventListener(
        "online",
        updateConnectionStatus,
      );
      window.removeEventListener(
        "offline",
        updateConnectionStatus,
      );
    };
  }, []);

  const connectionConfig =
    useMemo(() => {
      if (
        connectionStatus === "online"
      ) {
        return {
          label: "Online",
          dotClassName:
            "bg-emerald-400",
          badgeClassName:
            "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
        };
      }

      if (
        connectionStatus === "offline"
      ) {
        return {
          label: "Offline",
          dotClassName:
            "bg-amber-400",
          badgeClassName:
            "border-amber-400/30 bg-amber-400/10 text-amber-100",
        };
      }

      return {
        label: "Prüfung",
        dotClassName:
          "bg-slate-400",
        badgeClassName:
          "border-white/15 bg-white/5 text-slate-200",
      };
    }, [connectionStatus]);

  function changeOpponentScore(
    delta: 1 | -1,
  ) {
    if (
      !matchId ||
      (delta < 0 && opponentScore === 0)
    ) {
      return;
    }

    window.dispatchEvent(
      new CustomEvent<MatchScoreRequestDetail>(
        MATCH_SCORE_REQUEST_EVENT_NAME,
        {
          detail: {
            matchId,
            delta,
          },
        },
      ),
    );
  }

  async function finishMatch() {
    if (!matchId || finishing) {
      return;
    }

    if (connectionStatus !== "online") {
      window.alert(
        "Zum Abschließen des Spiels wird eine Internetverbindung benötigt.",
      );
      return;
    }

    const confirmed = window.confirm(
      [
        "Spiel wirklich abschließen?",
        "",
        "Danach wird es in die Statistik aufgenommen.",
        "Du kannst es später über ‚Ergebnis bearbeiten‘ wieder öffnen.",
      ].join("\n"),
    );

    if (!confirmed) {
      return;
    }

    setFinishing(true);

    const { error } = await supabase
      .from("matches")
      .update({ status: "finished" })
      .eq("id", matchId);

    if (error) {
      setFinishing(false);
      window.alert(
        `Das Spiel konnte nicht abgeschlossen werden: ${error.message}`,
      );
      return;
    }

    setMatchStatus("finished");
    router.push("/spiele");
  }

  function handleBack() {
    router.push("/spiele");
  }

  if (portraitTablet) {
    return (
      <div className="fixed inset-0 z-[99999] flex h-dvh w-screen items-center justify-center overflow-hidden bg-slate-950 px-8 text-white">
        <div className="max-w-md text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-[24px] border border-white/10 bg-white/10 text-4xl shadow-2xl">
            ↻
          </div>

          <p className="mt-6 text-[10px] font-black uppercase tracking-[0.18em] text-blue-300">
            Handball KPI
          </p>

          <h1 className="mt-2 text-3xl font-black tracking-tight">
            Bitte Gerät drehen
          </h1>

          <p className="mt-3 text-sm font-semibold leading-6 text-slate-300">
            Handball KPI ist auf Tablets für die Nutzung im Querformat optimiert.
          </p>

          <div className="mx-auto mt-6 flex h-20 w-32 items-center justify-center rounded-2xl border-2 border-dashed border-white/30">
            <div className="h-10 w-16 rotate-90 rounded-lg border-2 border-blue-400">
              <div className="mx-auto mt-1 h-1 w-5 rounded-full bg-blue-400" />
            </div>
          </div>

          <p className="mt-5 text-xs font-bold text-slate-400">
            Sobald du das Tablet quer hältst, wird die Live-Erfassung automatisch wieder freigegeben.
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="flex h-dvh min-h-0 flex-col overflow-hidden bg-slate-100">
      <header className="relative z-20 shrink-0 border-b border-white/10 bg-slate-950 shadow-lg">
        <div className="relative flex min-h-[76px] items-center justify-between gap-3 px-3 py-2 sm:px-4">
          <div className="relative z-10 flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              className={[
                "inline-flex min-h-12 shrink-0 items-center justify-center",
                "rounded-xl border border-white/10 bg-white px-4",
                "text-sm font-black text-slate-950 shadow-sm",
                "transition hover:bg-slate-100",
                "focus-visible:outline-none",
                "focus-visible:ring-4",
                "focus-visible:ring-white/20",
              ].join(" ")}
            >
              <span
                aria-hidden="true"
                className="mr-2 text-base leading-none"
              >
                ←
              </span>

              Zurück
            </button>

            {matchId ? (
              <GameClock
                matchId={matchId}
                mode="display"
              />
            ) : null}
          </div>

          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 text-center xl:block">
            <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-400 sm:text-xs">
              Handball KPI
            </p>

            <h1 className="mt-0.5 whitespace-nowrap text-xl font-black leading-none text-white sm:text-2xl">
              Live-Erfassung
            </h1>
          </div>

          <div className="relative z-10 ml-auto flex min-w-0 items-center justify-end gap-2">
            <div className="flex h-14 shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-2.5 text-white shadow-inner">
              <div className="min-w-[90px] text-center">
                <p className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-300">
                  Spielstand
                </p>

                <p className="font-mono text-2xl font-black leading-none tabular-nums">
                  {ownScore} :{" "}
                  {opponentScore}
                </p>
              </div>

              <div className="flex items-center gap-2 border-l border-white/10 pl-3">
                <button
                  type="button"
                  onClick={() =>
                    changeOpponentScore(1)
                  }
                  aria-label="Gegnertor hinzufügen"
                  className={[
                    "inline-flex h-11 min-w-[82px] items-center justify-center",
                    "rounded-xl border border-red-300/40 bg-red-500/15 px-2.5",
                    "text-xs font-black text-red-50 shadow-sm transition",
                    "hover:bg-red-500/25",
                    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300/30",
                  ].join(" ")}
                >
                  Gegner +
                </button>

                <button
                  type="button"
                  onClick={() =>
                    changeOpponentScore(-1)
                  }
                  disabled={
                    opponentScore === 0
                  }
                  aria-label="Gegnertor entfernen"
                  className={[
                    "inline-flex h-11 min-w-[82px] items-center justify-center",
                    "rounded-xl border border-white/20 bg-white/10 px-2.5",
                    "text-xs font-black text-white shadow-sm transition",
                    "hover:bg-white/20",
                    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/20",
                    "disabled:cursor-not-allowed disabled:opacity-35",
                  ].join(" ")}
                >
                  Gegner −
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={finishMatch}
              disabled={
                finishing ||
                connectionStatus !== "online" ||
                matchStatus === "finished"
              }
              title={
                connectionStatus !== "online"
                  ? "Spiel kann nur online abgeschlossen werden"
                  : "Spiel abschließen und in die Statistik übernehmen"
              }
              className={[
                "inline-flex h-14 shrink-0 items-center justify-center rounded-xl border px-4",
                "text-sm font-black shadow-sm transition",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/30",
                matchStatus === "finished"
                  ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-100"
                  : "border-emerald-300 bg-emerald-500 text-white hover:bg-emerald-400",
                "disabled:cursor-not-allowed disabled:opacity-50",
              ].join(" ")}
            >
              {finishing
                ? "Wird abgeschlossen..."
                : matchStatus === "finished"
                  ? "✓ Abgeschlossen"
                  : "✓ Spiel abschließen"}
            </button>

            <div
              role="status"
              aria-label={`Verbindungsstatus: ${connectionConfig.label}`}
              className={[
                "inline-flex h-14 shrink-0 items-center gap-2",
                "rounded-xl border px-4 text-sm font-black",
                connectionConfig.badgeClassName,
              ].join(" ")}
            >
              <span
                aria-hidden="true"
                className={[
                  "size-2.5 rounded-full",
                  connectionConfig.dotClassName,
                  connectionStatus ===
                  "checking"
                    ? "animate-pulse"
                    : "",
                ].join(" ")}
              />

              <span>
                {connectionConfig.label}
              </span>
            </div>
          </div>
        </div>

        {connectionStatus ===
        "offline" ? (
          <div className="border-t border-amber-400/20 bg-amber-400/10 px-3 py-1.5 text-center">
            <p className="text-xs font-bold text-amber-100">
              Keine Internetverbindung.
              Bereits geladene Inhalte können
              weiterhin verfügbar sein.
            </p>
          </div>
        ) : null}
      </header>

      <div className="min-h-0 flex-1 overflow-hidden p-1.5 sm:p-2">
        {!matchId ? (
          <LiveErrorState
            title="Spiel fehlt"
            description="Die Live-Ansicht wurde ohne gültige Spiel-ID geöffnet."
            onBack={handleBack}
          />
        ) : !teamId ? (
          <LiveErrorState
            title="Mannschaft fehlt"
            description="Die Live-Ansicht wurde ohne Team-ID geöffnet. Öffne das Spiel erneut über die Spieleübersicht."
            onBack={handleBack}
          />
        ) : (
          <div className="h-full min-h-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:rounded-2xl">
            <LiveEventPanel
              matchId={matchId}
              teamId={teamId}
            />
          </div>
        )}
      </div>

    </main>
  );
}

type LiveErrorStateProps = {
  title: string;
  description: string;
  onBack: () => void;
};

function LiveErrorState({
  title,
  description,
  onBack,
}: LiveErrorStateProps) {
  return (
    <div className="flex h-full min-h-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 p-5 sm:rounded-2xl sm:p-8">
      <div className="w-full max-w-md text-center">
        <div
          aria-hidden="true"
          className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-red-100 text-2xl"
        >
          ⚠️
        </div>

        <h2 className="mt-4 text-xl font-black text-red-900">
          {title}
        </h2>

        <p className="mt-2 text-sm leading-6 text-red-700">
          {description}
        </p>

        <button
          type="button"
          onClick={onBack}
          className={[
            "mt-6 inline-flex min-h-11 items-center justify-center",
            "rounded-xl bg-red-700 px-5 py-3",
            "text-sm font-black text-white transition",
            "hover:bg-red-800",
            "focus-visible:outline-none",
            "focus-visible:ring-4",
            "focus-visible:ring-red-200",
          ].join(" ")}
        >
          Zur Spieleübersicht
        </button>
      </div>
    </div>
  );
}
