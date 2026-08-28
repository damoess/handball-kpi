"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

type ClockMode =
  | "full"
  | "display"
  | "controls";

type Props = {
  matchId: string;
  onTimeChange?: (totalSeconds: number) => void;
  mode?: ClockMode;
};

type StoredClockState = {
  seconds: number;
  running: boolean;
  updatedAt: number;
};

type ClockUpdateDetail = {
  matchId: string;
  seconds: number;
  running: boolean;
  updatedAt: number;
};

const FIRST_HALF_END = 30 * 60;
const MATCH_END = 60 * 60;
const CLOCK_EVENT_NAME =
  "handball-game-clock-update";

export default function GameClock({
  matchId,
  onTimeChange,
  mode = "full",
}: Props) {
  const storageKey =
    `handball-game-clock-${matchId}`;

  const [seconds, setSeconds] =
    useState(0);
  const [running, setRunning] =
    useState(false);
  const [hydrated, setHydrated] =
    useState(false);

  const intervalRef =
    useRef<ReturnType<typeof setInterval> | null>(
      null,
    );

  const secondsRef = useRef(0);
  const runningRef = useRef(false);

  const applyClockState = useCallback(
    (
      nextSeconds: number,
      nextRunning: boolean,
    ) => {
      const normalizedSeconds = Math.min(
        Math.max(
          Math.floor(nextSeconds),
          0,
        ),
        MATCH_END,
      );

      secondsRef.current = normalizedSeconds;
      runningRef.current = nextRunning;

      setSeconds(normalizedSeconds);
      setRunning(nextRunning);
    },
    [],
  );

  const broadcastClockState = useCallback(
    (
      nextSeconds: number,
      nextRunning: boolean,
      updatedAt: number,
    ) => {
      window.dispatchEvent(
        new CustomEvent<ClockUpdateDetail>(
          CLOCK_EVENT_NAME,
          {
            detail: {
              matchId,
              seconds: nextSeconds,
              running: nextRunning,
              updatedAt,
            },
          },
        ),
      );
    },
    [matchId],
  );

  const updateClock = useCallback(
    (
      nextSeconds: number,
      nextRunning: boolean,
      updatedAt = Date.now(),
    ) => {
      const normalizedSeconds = Math.min(
        Math.max(
          Math.floor(nextSeconds),
          0,
        ),
        MATCH_END,
      );

      applyClockState(
        normalizedSeconds,
        nextRunning,
      );

      const storedState: StoredClockState = {
        seconds: normalizedSeconds,
        running: nextRunning,
        updatedAt,
      };

      window.localStorage.setItem(
        storageKey,
        JSON.stringify(storedState),
      );

      broadcastClockState(
        normalizedSeconds,
        nextRunning,
        updatedAt,
      );
    },
    [
      applyClockState,
      broadcastClockState,
      storageKey,
    ],
  );

  useEffect(() => {
    const storedValue =
      window.localStorage.getItem(storageKey);

    if (!storedValue) {
      applyClockState(0, false);
      setHydrated(true);
      return;
    }

    try {
      const storedState = JSON.parse(
        storedValue,
      ) as StoredClockState;

      let restoredSeconds = Math.min(
        Math.max(
          Math.floor(
            storedState.seconds ?? 0,
          ),
          0,
        ),
        MATCH_END,
      );

      let restoredRunning =
        Boolean(storedState.running);

      if (restoredRunning) {
        const elapsedSeconds = Math.max(
          0,
          Math.floor(
            (Date.now() -
              Number(
                storedState.updatedAt ??
                  Date.now(),
              )) /
              1000,
          ),
        );

        const targetSeconds =
          restoredSeconds + elapsedSeconds;

        if (
          restoredSeconds <
            FIRST_HALF_END &&
          targetSeconds >=
            FIRST_HALF_END
        ) {
          restoredSeconds =
            FIRST_HALF_END;
          restoredRunning = false;
        } else if (
          restoredSeconds >=
            FIRST_HALF_END &&
          targetSeconds >= MATCH_END
        ) {
          restoredSeconds = MATCH_END;
          restoredRunning = false;
        } else {
          restoredSeconds =
            targetSeconds;
        }
      }

      applyClockState(
        restoredSeconds,
        restoredRunning,
      );

      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          seconds: restoredSeconds,
          running: restoredRunning,
          updatedAt: Date.now(),
        } satisfies StoredClockState),
      );
    } catch {
      applyClockState(0, false);
      window.localStorage.removeItem(
        storageKey,
      );
    }

    setHydrated(true);
  }, [
    applyClockState,
    storageKey,
  ]);

  useEffect(() => {
    function handleClockUpdate(
      event: Event,
    ) {
      const customEvent =
        event as CustomEvent<ClockUpdateDetail>;

      if (
        customEvent.detail?.matchId !==
        matchId
      ) {
        return;
      }

      applyClockState(
        customEvent.detail.seconds,
        customEvent.detail.running,
      );
    }

    window.addEventListener(
      CLOCK_EVENT_NAME,
      handleClockUpdate,
    );

    return () => {
      window.removeEventListener(
        CLOCK_EVENT_NAME,
        handleClockUpdate,
      );
    };
  }, [
    applyClockState,
    matchId,
  ]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    onTimeChange?.(seconds);
  }, [
    hydrated,
    onTimeChange,
    seconds,
  ]);

  useEffect(() => {
    if (!hydrated || !running) {
      if (intervalRef.current) {
        clearInterval(
          intervalRef.current,
        );
        intervalRef.current = null;
      }

      return;
    }

    intervalRef.current =
      setInterval(() => {
        const currentSeconds =
          secondsRef.current;

        if (
          currentSeconds <
            FIRST_HALF_END &&
          currentSeconds + 1 >=
            FIRST_HALF_END
        ) {
          updateClock(
            FIRST_HALF_END,
            false,
          );
          return;
        }

        if (
          currentSeconds >=
            FIRST_HALF_END &&
          currentSeconds + 1 >=
            MATCH_END
        ) {
          updateClock(
            MATCH_END,
            false,
          );
          return;
        }

        updateClock(
          currentSeconds + 1,
          true,
        );
      }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(
          intervalRef.current,
        );
        intervalRef.current = null;
      }
    };
  }, [
    hydrated,
    running,
    updateClock,
  ]);

  function toggleRunning() {
    if (
      !hydrated ||
      seconds >= MATCH_END
    ) {
      return;
    }

    updateClock(
      seconds,
      !running,
    );
  }

  function goToHalftime() {
    if (!hydrated) {
      return;
    }

    if (seconds < FIRST_HALF_END) {
      updateClock(
        FIRST_HALF_END,
        false,
      );
      return;
    }

    if (
      seconds === FIRST_HALF_END &&
      !running
    ) {
      updateClock(
        FIRST_HALF_END,
        true,
      );
    }
  }

  function resetClock() {
    const confirmed =
      window.confirm(
        "Spieluhr wirklich auf 00:00 zurücksetzen?",
      );

    if (!confirmed) {
      return;
    }

    updateClock(0, false);
  }

  const formattedTime =
    formatTime(seconds);

  const status = getClockStatus(
    seconds,
    running,
  );

  if (mode === "display") {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-14 min-w-[172px] shrink-0 items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-3 text-white shadow-inner">
          <span
            aria-hidden="true"
            className={[
              "size-2.5 shrink-0 rounded-full",
              status.headerDotClass,
            ].join(" ")}
          />

          <div className="min-w-0">
            <p className="truncate text-[9px] font-black uppercase tracking-[0.15em] text-slate-300">
              {status.label}
            </p>

            <p className="font-mono text-2xl font-black leading-none tabular-nums text-white">
              {formattedTime}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleRunning}
          disabled={
            !hydrated ||
            seconds >= MATCH_END
          }
          className={[
            "flex h-14 min-w-[66px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[10px] font-black transition",
            running
              ? "border-amber-300/30 bg-amber-400/10 text-amber-100 hover:bg-amber-400/20"
              : "border-emerald-300/30 bg-emerald-400/10 text-emerald-100 hover:bg-emerald-400/20",
            "disabled:cursor-not-allowed disabled:opacity-40",
          ].join(" ")}
        >
          <span className="text-base leading-none">
            {running ? "⏸" : "▶"}
          </span>

          <span>
            {running ? "Pause" : "Start"}
          </span>
        </button>

        <button
          type="button"
          onClick={goToHalftime}
          disabled={
            !hydrated ||
            seconds > FIRST_HALF_END ||
            running
          }
          title={
            seconds < FIRST_HALF_END
              ? "Zur Halbzeit auf 30:00 springen"
              : "Zweite Halbzeit starten"
          }
          className={[
            "flex h-14 min-w-[68px] items-center justify-center gap-1",
            "rounded-xl border border-blue-300 bg-blue-600 px-2.5",
            "text-xs font-black text-white shadow-sm transition",
            "hover:bg-blue-500",
            "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300/40",
            "disabled:cursor-not-allowed disabled:border-white/10",
            "disabled:bg-slate-800 disabled:text-slate-400 disabled:opacity-100",
          ].join(" ")}
        >
          <span className="text-lg leading-none">
            ⏭
          </span>

          <span>
            {seconds < FIRST_HALF_END
              ? "HZ"
              : "2. HZ"}
          </span>
        </button>

        <button
          type="button"
          onClick={resetClock}
          disabled={!hydrated}
          title="Spieluhr zurücksetzen"
          className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xl font-black text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          ↺
        </button>
      </div>
    );
  }

  const controls = (
    <div className="flex min-w-0 items-center gap-2">
      <button
        type="button"
        onClick={toggleRunning}
        disabled={
          !hydrated ||
          seconds >= MATCH_END
        }
        className={[
          "flex h-9 min-w-[76px] items-center justify-center gap-1 rounded-lg border px-3 text-[10px] font-black transition",
          running
            ? "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
            : "border-green-200 bg-green-50 text-green-900 hover:bg-green-100",
          "disabled:cursor-not-allowed disabled:opacity-40",
        ].join(" ")}
      >
        <span className="text-sm leading-none">
          {running ? "⏸" : "▶"}
        </span>

        <span>
          {running ? "Pause" : "Start"}
        </span>
      </button>

      <button
        type="button"
        onClick={goToHalftime}
        disabled={
          !hydrated ||
          seconds > FIRST_HALF_END ||
          running
        }
        title={
          seconds < FIRST_HALF_END
            ? "Zur Halbzeit auf 30:00 springen"
            : "Zweite Halbzeit starten"
        }
        className="flex h-9 min-w-[72px] items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 text-[10px] font-black text-blue-900 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span className="text-sm leading-none">
          ⏭
        </span>

        <span>
          {seconds < FIRST_HALF_END
            ? "HZ"
            : "2. HZ"}
        </span>
      </button>

      <button
        type="button"
        onClick={resetClock}
        disabled={!hydrated}
        title="Spieluhr zurücksetzen"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-base font-black text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        ↺
      </button>
    </div>
  );

  if (mode === "controls") {
    return controls;
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <div
        className={[
          "flex h-11 min-w-[126px] shrink-0 items-center gap-2 rounded-lg border px-3",
          status.containerClass,
        ].join(" ")}
      >
        <span
          className={[
            "h-2.5 w-2.5 shrink-0 rounded-full",
            status.dotClass,
          ].join(" ")}
        />

        <div className="min-w-0">
          <p className="text-[7px] font-black uppercase tracking-[0.16em] text-slate-500">
            {status.label}
          </p>

          <p className="font-mono text-xl font-black leading-none tabular-nums text-slate-950">
            {formattedTime}
          </p>
        </div>
      </div>

      {controls}
    </div>
  );
}

function formatTime(
  totalSeconds: number,
): string {
  const minutes = Math.floor(
    totalSeconds / 60,
  );

  const seconds =
    totalSeconds % 60;

  return `${String(minutes).padStart(
    2,
    "0",
  )}:${String(seconds).padStart(
    2,
    "0",
  )}`;
}

function getClockStatus(
  seconds: number,
  running: boolean,
): {
  label: string;
  dotClass: string;
  headerDotClass: string;
  containerClass: string;
} {
  if (seconds >= MATCH_END) {
    return {
      label: "Spiel beendet",
      dotClass: "bg-red-500",
      headerDotClass: "bg-red-400",
      containerClass:
        "border-red-200 bg-red-50",
    };
  }

  if (
    seconds === FIRST_HALF_END &&
    !running
  ) {
    return {
      label: "Halbzeit",
      dotClass: "bg-amber-500",
      headerDotClass: "bg-amber-400",
      containerClass:
        "border-amber-200 bg-amber-50",
    };
  }

  if (running) {
    return {
      label:
        seconds < FIRST_HALF_END
          ? "1. Halbzeit"
          : "2. Halbzeit",
      dotClass:
        "bg-green-500 animate-pulse",
      headerDotClass:
        "bg-green-400 animate-pulse",
      containerClass:
        "border-green-200 bg-green-50",
    };
  }

  return {
    label:
      seconds < FIRST_HALF_END
        ? "1. Halbzeit · Pause"
        : "2. Halbzeit · Pause",
    dotClass: "bg-slate-400",
    headerDotClass: "bg-slate-400",
    containerClass:
      "border-slate-200 bg-slate-50",
  };
}
