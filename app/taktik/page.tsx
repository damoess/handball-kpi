"use client";

import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

type BoardMode = "half" | "full";
type DrawingTool = "pass" | "shot" | "run" | "dribble";
type ActiveTool = "move" | "delete" | "draw" | DrawingTool;

type DrawingPoint = {
  x: number;
  y: number;
};

type FreehandStroke = {
  id: string;
  points: DrawingPoint[];
};

type TacticalArrow = {
  id: string;
  type: DrawingTool;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

type RecordedFrame = {
  at: number;
  tokens: Token[];
};

type RecordedPlay = {
  startTokens: Token[];
  frames: RecordedFrame[];
  duration: number;
};

type Token = {
  id: string;
  label: string;
  x: number;
  y: number;
  rotation?: number;
  playerId?: string;
  attachedTo?: string;
  team: "own" | "opponent" | "ball" | "marker" | "cone" | "bench" | "ladder";
};

type DashboardPlayer = {
  id: string;
  team_id: string;
  first_name: string | null;
  last_name: string | null;
  shirt_number: number | null;
  position: string | null;
};


type SavedTacticPlay = {
  id: string;
  user_id: string;
  team_id: string | null;
  name: string;
  mode: BoardMode;
  play_data: {
    recordedPlay: RecordedPlay;
    arrows: TacticalArrow[];
    freehandStrokes: FreehandStroke[];
  };
  created_at: string;
  updated_at: string;
};

type SaveFileHandle = {
  createWritable: () => Promise<{
    write: (data: Blob) => Promise<void>;
    close: () => Promise<void>;
  }>;
};

function playerInitials(player: DashboardPlayer) {
  const first = player.first_name?.trim().charAt(0) ?? "";
  const last = player.last_name?.trim().charAt(0) ?? "";
  const initials = `${first}${last}`.toUpperCase();

  return initials || String(player.shirt_number ?? "?");
}


function interpolateTokenSets(
  fromTokens: Token[],
  toTokens: Token[],
  progress: number,
): Token[] {
  const toById = new Map(
    toTokens.map((token) => [
      token.id,
      token,
    ]),
  );

  return fromTokens.map((fromToken) => {
    const toToken =
      toById.get(fromToken.id);

    if (!toToken) {
      return { ...fromToken };
    }

    return {
      ...toToken,
      x:
        fromToken.x +
        (toToken.x - fromToken.x) *
          progress,
      y:
        fromToken.y +
        (toToken.y - fromToken.y) *
          progress,
      rotation:
        fromToken.rotation !== undefined &&
        toToken.rotation !== undefined
          ? fromToken.rotation +
            (toToken.rotation -
              fromToken.rotation) *
              progress
          : toToken.rotation,
    };
  });
}

const PLAYBACK_TIME_SCALE = 1.30;
const PLAYBACK_START_HOLD_MS = 4000;

function easeInOutCubic(
  progress: number,
) {
  const t = Math.min(
    1,
    Math.max(0, progress),
  );

  return t < 0.5
    ? 4 * t * t * t
    : 1 -
        Math.pow(-2 * t + 2, 3) /
          2;
}

type PersistedBoardState = {
  mode: BoardMode;
  half: {
    tokens: Token[];
    arrows: TacticalArrow[];
    freehandStrokes: FreehandStroke[];
  };
  full: {
    tokens: Token[];
    arrows: TacticalArrow[];
    freehandStrokes: FreehandStroke[];
  };
};

const TACTIC_STORAGE_KEY = "handball-kpi-taktikboard-v3";

function tacticStorageKey(teamId: string) {
  return `${TACTIC_STORAGE_KEY}:${teamId || "no-team"}`;
}


const halfTokens: Token[] = [];
const fullTokens: Token[] = [];

export default function TaktikPage() {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const activeTacticStorageKeyRef = useRef(
    tacticStorageKey(""),
  );
  const recordingStartedAtRef = useRef<number | null>(null);
  const recordingStartTokensRef = useRef<Token[]>([]);
  const recordingFramesRef = useRef<RecordedFrame[]>([]);
  const playbackAnimationFrameRef = useRef<number | null>(null);
  const playbackStartedAtRef = useRef<number | null>(null);
  const playbackOffsetRef = useRef(0);
  const playbackStartHoldRemainingRef =
    useRef(0);
  const dragOffsetRef = useRef<{
    x: number;
    y: number;
  } | null>(null);
  const videoRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);

  // Speichert den letzten Stand jeder Ansicht separat.
  const halfModeTokensRef = useRef<Token[]>(halfTokens);
  const fullModeTokensRef = useRef<Token[]>(fullTokens);
  const halfModeArrowsRef = useRef<TacticalArrow[]>([]);
  const fullModeArrowsRef = useRef<TacticalArrow[]>([]);
  const halfModeStrokesRef = useRef<FreehandStroke[]>([]);
  const fullModeStrokesRef = useRef<FreehandStroke[]>([]);

  const [mode, setMode] =
    useState<BoardMode>("half");

  const [isHydrated, setIsHydrated] =
    useState(false);

  const [dashboardTeamId, setDashboardTeamId] =
    useState("");

  const [teamPlayers, setTeamPlayers] =
    useState<DashboardPlayer[]>([]);

  const [tokens, setTokens] =
    useState<Token[]>(halfTokens);

  const [draggedId, setDraggedId] =
    useState<string | null>(null);

  const [selectedRotatableId, setSelectedRotatableId] =
    useState<string | null>(null);

  const [rotatingObjectId, setRotatingObjectId] =
    useState<string | null>(null);

  const [activeTool, setActiveTool] =
    useState<ActiveTool>("move");

  const [arrows, setArrows] = useState<TacticalArrow[]>([]);
  const [draftArrow, setDraftArrow] = useState<TacticalArrow | null>(null);
  const [freehandStrokes, setFreehandStrokes] = useState<FreehandStroke[]>([]);
  const [draftStroke, setDraftStroke] = useState<FreehandStroke | null>(null);

  const [isRecording, setIsRecording] =
    useState(false);
  const [isPlaying, setIsPlaying] =
    useState(false);
  const [isPaused, setIsPaused] =
    useState(false);
  const [recordedPlay, setRecordedPlay] =
    useState<RecordedPlay | null>(null);
  const [isExportingVideo, setIsExportingVideo] =
    useState(false);
  const [videoExportStatus, setVideoExportStatus] =
    useState("");
  const [videoExportProgress, setVideoExportProgress] =
    useState<number | null>(null);
  const [pendingWebmFallback, setPendingWebmFallback] =
    useState<{
      blob: Blob;
      fileName: string;
    } | null>(null);
  const [pendingMp4Export, setPendingMp4Export] =
    useState<{
      blob: Blob;
      fileName: string;
    } | null>(null);

  // Parallelbewegung:
  // Beliebig viele Angreifer und Abwehrspieler können markiert und
  // anschließend als Gruppe gleichzeitig bewegt werden.
  const [parallelMode, setParallelMode] =
    useState(false);
  const [parallelSelectedIds, setParallelSelectedIds] =
    useState<string[]>([]);
  const parallelPhaseStartTokensRef =
    useRef<Token[] | null>(null);

  const [playLibraryOpen, setPlayLibraryOpen] =
    useState(false);
  const [playName, setPlayName] =
    useState("");
  const [savedPlays, setSavedPlays] =
    useState<SavedTacticPlay[]>([]);
  const [loadingSavedPlays, setLoadingSavedPlays] =
    useState(false);
  const [savingPlay, setSavingPlay] =
    useState(false);
  const [playLibraryMessage, setPlayLibraryMessage] =
    useState("");

  // iPad/Safari-Fallback:
  // Auf Touch-Geräten wandeln wir einen echten touchend auf BUTTON/LINK
  // kontrolliert in genau EINEN click um.
  //
  // preventDefault verhindert den späteren Safari-Synthetic-Click,
  // dadurch können Toggle-Buttons nicht versehentlich doppelt auslösen.
  // Spieler/Objekte sind DIVs und werden davon NICHT berührt.
  useEffect(() => {
    const isTouchDevice =
      navigator.maxTouchPoints > 0 ||
      window.matchMedia(
        "(pointer: coarse)",
      ).matches;

    if (!isTouchDevice) {
      return;
    }

    const handleTouchEnd = (
      event: TouchEvent,
    ) => {
      const target =
        event.target instanceof Element
          ? event.target
          : null;

      if (!target) return;

      const clickable =
        target.closest<
          HTMLButtonElement | HTMLAnchorElement
        >("button, a[href]");

      if (!clickable) return;

      // Eingabefelder, Spielfeldobjekte und deaktivierte Buttons
      // bleiben vollständig der normalen Browser-/React-Logik überlassen.
      if (
        clickable instanceof HTMLButtonElement &&
        clickable.disabled
      ) {
        return;
      }

      if (
        target.closest(
          '[data-board-object="true"]',
        )
      ) {
        return;
      }

      event.preventDefault();
      clickable.click();
    };

    document.addEventListener(
      "touchend",
      handleTouchEnd,
      {
        capture: true,
        passive: false,
      },
    );

    return () => {
      document.removeEventListener(
        "touchend",
        handleTouchEnd,
        true,
      );
    };
  }, []);

  // Beim Öffnen des Taktikboards wird immer der Stand der aktuell
  // im Dashboard gewählten Mannschaft geladen.
  // Jede Mannschaft bekommt damit ihren eigenen LastMode.
  useEffect(() => {
    try {
      const activeTeamId =
        window.localStorage.getItem(
          "handball-kpi-selected-team",
        ) ?? "";

      setDashboardTeamId(activeTeamId);

      const storageKey =
        tacticStorageKey(activeTeamId);

      activeTacticStorageKeyRef.current =
        storageKey;

      // Beim ersten Start der neuen teambezogenen Speicherung übernehmen
      // wir den bisherigen globalen Taktikboard-Stand einmalig für die
      // aktuell ausgewählte Mannschaft.
      let raw =
        window.localStorage.getItem(
          storageKey,
        );

      if (!raw && activeTeamId) {
        const legacyRaw =
          window.localStorage.getItem(
            TACTIC_STORAGE_KEY,
          );

        if (legacyRaw) {
          raw = legacyRaw;

          window.localStorage.setItem(
            storageKey,
            legacyRaw,
          );

          window.localStorage.removeItem(
            TACTIC_STORAGE_KEY,
          );
        }
      }

      // Vor dem Laden immer sauber auf einen leeren Mannschaftsstand setzen.
      halfModeTokensRef.current = [];
      fullModeTokensRef.current = [];
      halfModeArrowsRef.current = [];
      fullModeArrowsRef.current = [];
      halfModeStrokesRef.current = [];
      fullModeStrokesRef.current = [];

      if (raw) {
        const saved =
          JSON.parse(
            raw,
          ) as PersistedBoardState;

        halfModeTokensRef.current =
          saved.half?.tokens ?? [];
        fullModeTokensRef.current =
          saved.full?.tokens ?? [];
        halfModeArrowsRef.current =
          saved.half?.arrows ?? [];
        fullModeArrowsRef.current =
          saved.full?.arrows ?? [];
        halfModeStrokesRef.current =
          saved.half?.freehandStrokes ?? [];
        fullModeStrokesRef.current =
          saved.full?.freehandStrokes ?? [];

        const savedMode: BoardMode =
          saved.mode === "full"
            ? "full"
            : "half";

        setMode(savedMode);

        if (savedMode === "half") {
          setTokens(
            halfModeTokensRef.current,
          );
          setArrows(
            halfModeArrowsRef.current,
          );
          setFreehandStrokes(
            halfModeStrokesRef.current,
          );
        } else {
          setTokens(
            fullModeTokensRef.current,
          );
          setArrows(
            fullModeArrowsRef.current,
          );
          setFreehandStrokes(
            fullModeStrokesRef.current,
          );
        }
      } else {
        setMode("half");
        setTokens([]);
        setArrows([]);
        setFreehandStrokes([]);
      }
    } catch {
      // Falls ein alter/defekter Speicherstand existiert,
      // startet nur diese Mannschaft mit einem leeren Board.
      setMode("half");
      setTokens([]);
      setArrows([]);
      setFreehandStrokes([]);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Jede Änderung dauerhaft nur für die aktuell ausgewählte Mannschaft
  // im Browser speichern.
  useEffect(() => {
    if (!isHydrated) return;

    if (mode === "half") {
      halfModeTokensRef.current = tokens;
      halfModeArrowsRef.current = arrows;
      halfModeStrokesRef.current =
        freehandStrokes;
    } else {
      fullModeTokensRef.current = tokens;
      fullModeArrowsRef.current = arrows;
      fullModeStrokesRef.current =
        freehandStrokes;
    }

    const stateToSave: PersistedBoardState = {
      mode,
      half: {
        tokens:
          halfModeTokensRef.current,
        arrows:
          halfModeArrowsRef.current,
        freehandStrokes:
          halfModeStrokesRef.current,
      },
      full: {
        tokens:
          fullModeTokensRef.current,
        arrows:
          fullModeArrowsRef.current,
        freehandStrokes:
          fullModeStrokesRef.current,
      },
    };

    window.localStorage.setItem(
      activeTacticStorageKeyRef.current,
      JSON.stringify(stateToSave),
    );
  }, [
    isHydrated,
    mode,
    tokens,
    arrows,
    freehandStrokes,
  ]);

  function clearPlaybackAnimation() {
    if (playbackAnimationFrameRef.current !== null) {
      window.cancelAnimationFrame(
        playbackAnimationFrameRef.current,
      );
      playbackAnimationFrameRef.current = null;
    }
  }

  function normalizeRecordedTimeline(
    sourceFrames: RecordedFrame[],
  ): RecordedFrame[] {
    if (sourceFrames.length === 0) {
      return [];
    }

    // Der Trainer darf beim Erstellen zwischen zwei Aktionen überlegen,
    // ohne dass diese Denkpause später als Zeitlupe im Spielzug landet.
    //
    // Normale Pointer-Abstände bleiben praktisch unverändert.
    // Lange Pausen zwischen zwei Aktionen werden auf maximal 120 ms gekürzt.
    const MAX_IDLE_GAP_MS = 550;

    let previousSourceAt = 0;
    let normalizedAt = 0;

    return sourceFrames.map(
      (frame) => {
        const sourceGap =
          Math.max(
            0,
            frame.at -
              previousSourceAt,
          );

        const normalizedGap =
          Math.min(
            sourceGap,
            MAX_IDLE_GAP_MS,
          );

        normalizedAt +=
          normalizedGap;
        previousSourceAt =
          frame.at;

        return {
          at: normalizedAt,
          tokens: frame.tokens.map(
            (token) => ({
              ...token,
            }),
          ),
        };
      },
    );
  }

  function startRecording() {
    clearPlaybackAnimation();
    setIsPlaying(false);
    setIsPaused(false);
    playbackStartedAtRef.current = null;
    playbackOffsetRef.current = 0;
    playbackStartHoldRemainingRef.current = 0;

    recordingStartTokensRef.current =
      tokens.map((token) => ({ ...token }));
    recordingFramesRef.current = [];
    recordingStartedAtRef.current =
      performance.now();

    setRecordedPlay(null);
    setIsRecording(true);
    setActiveTool("move");
  }

  function stopRecording() {
    if (
      !isRecording ||
      recordingStartedAtRef.current === null
    ) {
      return;
    }

    const rawDuration =
      performance.now() -
      recordingStartedAtRef.current;

    const rawFrames =
      recordingFramesRef.current.length > 0
        ? recordingFramesRef.current
        : [
            {
              at: rawDuration,
              tokens: tokens.map((token) => ({
                ...token,
              })),
            },
          ];

    const frames =
      normalizeRecordedTimeline(
        rawFrames,
      );

    // Das Ende richtet sich nach der tatsächlich aufgezeichneten Bewegung
    // und nicht mehr nach langen Denkpausen während der Erstellung.
    const duration =
      Math.max(
        1,
        frames[
          frames.length - 1
        ]?.at ?? 1,
      );

    setRecordedPlay({
      startTokens:
        recordingStartTokensRef.current.map(
          (token) => ({ ...token }),
        ),
      frames,
      duration,
    });

    recordingStartedAtRef.current = null;
    setIsRecording(false);
  }

  function runPlaybackFrom(
    sourceOffset: number,
  ) {
    if (!recordedPlay || isRecording) return;

    clearPlaybackAnimation();
    setIsPlaying(true);
    setIsPaused(false);
    setDraggedId(null);

    const startTokens =
      recordedPlay.startTokens.map(
        (token) => ({ ...token }),
      );

    const frames = [
      {
        at: 0,
        tokens: startTokens,
      },
      ...recordedPlay.frames,
    ];

    if (sourceOffset <= 0) {
      setTokens(startTokens);
    }

    playbackOffsetRef.current =
      Math.min(
        sourceOffset,
        recordedPlay.duration,
      );
    playbackStartedAtRef.current =
      performance.now();

    function animate(now: number) {
      if (
        playbackStartedAtRef.current ===
        null
      ) {
        return;
      }

      const playbackElapsed =
        now -
        playbackStartedAtRef.current;

      const startHoldRemaining =
        playbackStartHoldRemainingRef.current;

      // Beim normalen "Abspielen" bleibt die Ausgangsposition
      // genauso wie im MP4 zuerst 4 Sekunden sichtbar.
      if (
        startHoldRemaining > 0 &&
        playbackElapsed <
          startHoldRemaining
      ) {
        setTokens(
          startTokens.map((token) => ({
            ...token,
          })),
        );

        playbackAnimationFrameRef.current =
          window.requestAnimationFrame(
            animate,
          );
        return;
      }

      // Wenn die 4-Sekunden-Ausgangsphase endet, starten wir
      // die Bewegungsuhr exakt JETZT neu. Sonst würden die bereits
      // vergangenen 4 Sekunden in den Bewegungsablauf hineinrechnen
      // und der Spielzug anschließend wie im Zeitraffer losschießen.
      if (startHoldRemaining > 0) {
        playbackStartHoldRemainingRef.current =
          0;
        playbackStartedAtRef.current =
          now;

        playbackAnimationFrameRef.current =
          window.requestAnimationFrame(
            animate,
          );
        return;
      }

      const movementElapsed =
        Math.max(
          0,
          now -
            playbackStartedAtRef.current,
        );

      const elapsed =
        playbackOffsetRef.current +
        movementElapsed /
          PLAYBACK_TIME_SCALE;

      if (
        elapsed >= recordedPlay!.duration
      ) {
        const lastFrame =
          frames[frames.length - 1];

        setTokens(
          lastFrame.tokens.map((token) => ({
            ...token,
          })),
        );

        setIsPlaying(false);
        setIsPaused(false);
        playbackStartedAtRef.current =
          null;
        playbackOffsetRef.current = 0;
        playbackStartHoldRemainingRef.current =
          0;
        playbackAnimationFrameRef.current =
          null;
        return;
      }

      let nextIndex = frames.findIndex(
        (frame) => frame.at >= elapsed,
      );

      if (nextIndex <= 0) {
        nextIndex = 1;
      }

      const previousFrame =
        frames[nextIndex - 1];
      const nextFrame =
        frames[nextIndex] ??
        frames[frames.length - 1];

      const frameDuration = Math.max(
        1,
        nextFrame.at -
          previousFrame.at,
      );

      const progress = Math.min(
        1,
        Math.max(
          0,
          (elapsed -
            previousFrame.at) /
            frameDuration,
        ),
      );

      const easedProgress =
        easeInOutCubic(progress);

      setTokens(
        interpolateTokenSets(
          previousFrame.tokens,
          nextFrame.tokens,
          easedProgress,
        ),
      );

      playbackAnimationFrameRef.current =
        window.requestAnimationFrame(
          animate,
        );
    }

    playbackAnimationFrameRef.current =
      window.requestAnimationFrame(
        animate,
      );
  }

  function playRecording() {
    if (!recordedPlay || isRecording) return;

    playbackOffsetRef.current = 0;
    playbackStartHoldRemainingRef.current =
      PLAYBACK_START_HOLD_MS;
    runPlaybackFrom(0);
  }

  function pausePlayback() {
    if (
      !isPlaying ||
      isPaused ||
      playbackStartedAtRef.current ===
        null
    ) {
      return;
    }

    const playbackElapsed =
      performance.now() -
      playbackStartedAtRef.current;

    const holdRemaining =
      playbackStartHoldRemainingRef.current;

    if (holdRemaining > 0) {
      if (
        playbackElapsed <
        holdRemaining
      ) {
        playbackStartHoldRemainingRef.current =
          holdRemaining -
          playbackElapsed;
      } else {
        playbackStartHoldRemainingRef.current =
          0;

        playbackOffsetRef.current =
          Math.min(
            recordedPlay?.duration ?? 0,
            playbackOffsetRef.current +
              (playbackElapsed -
                holdRemaining) /
                PLAYBACK_TIME_SCALE,
          );
      }
    } else {
      playbackOffsetRef.current =
        Math.min(
          recordedPlay?.duration ?? 0,
          playbackOffsetRef.current +
            playbackElapsed /
              PLAYBACK_TIME_SCALE,
        );
    }

    playbackStartedAtRef.current = null;
    clearPlaybackAnimation();
    setIsPaused(true);
  }

  function resumePlayback() {
    if (
      !recordedPlay ||
      !isPlaying ||
      !isPaused
    ) {
      return;
    }

    runPlaybackFrom(
      playbackOffsetRef.current,
    );
  }

  function recordCurrentTokenFrame(
    nextTokens: Token[],
  ) {
    if (
      !isRecording ||
      recordingStartedAtRef.current === null
    ) {
      return;
    }

    const at =
      performance.now() -
      recordingStartedAtRef.current;

    // Beim Ziehen nicht jeden einzelnen Browser-Pixel speichern.
    // ~30 Bilder/Sekunde reichen für eine flüssige Wiedergabe.
    const previous =
      recordingFramesRef.current[
        recordingFramesRef.current.length - 1
      ];

    if (
      previous &&
      at - previous.at < 20
    ) {
      recordingFramesRef.current[
        recordingFramesRef.current.length - 1
      ] = {
        at,
        tokens: nextTokens.map((token) => ({
          ...token,
        })),
      };
      return;
    }

    recordingFramesRef.current.push({
      at,
      tokens: nextTokens.map((token) => ({
        ...token,
      })),
    });
  }

  async function loadSavedPlays() {
    setLoadingSavedPlays(true);
    setPlayLibraryMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setPlayLibraryMessage(
          "Du musst angemeldet sein, um Spielzüge zu laden.",
        );
        return;
      }

      let query = supabase
        .from("tactic_plays")
        .select(
          "id, user_id, team_id, name, mode, play_data, created_at, updated_at",
        )
        .eq("user_id", user.id)
        .order("updated_at", {
          ascending: false,
        });

      if (dashboardTeamId) {
        query = query.eq(
          "team_id",
          dashboardTeamId,
        );
      }

      const { data, error } = await query;

      if (error) {
        console.error(
          "Spielzüge konnten nicht geladen werden:",
          error.message,
        );
        setPlayLibraryMessage(
          "Spielzüge konnten nicht geladen werden. Ist die Tabelle tactic_plays angelegt?",
        );
        return;
      }

      setSavedPlays(
        (data ?? []) as SavedTacticPlay[],
      );
    } finally {
      setLoadingSavedPlays(false);
    }
  }

  async function openPlayLibrary() {
    setPlayLibraryOpen(true);
    await loadSavedPlays();
  }

  async function saveCurrentPlayToDatabase() {
    if (!recordedPlay) {
      setPlayLibraryMessage(
        "Bitte zuerst einen Spielzug aufnehmen.",
      );
      return;
    }

    const cleanedName = playName.trim();

    if (!cleanedName) {
      setPlayLibraryMessage(
        "Bitte gib dem Spielzug zuerst einen Namen.",
      );
      return;
    }

    setSavingPlay(true);
    setPlayLibraryMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setPlayLibraryMessage(
          "Du musst angemeldet sein, um einen Spielzug zu speichern.",
        );
        return;
      }

      const { error } = await supabase
        .from("tactic_plays")
        .insert({
          user_id: user.id,
          team_id: dashboardTeamId || null,
          name: cleanedName,
          mode,
          play_data: {
            recordedPlay,
            arrows,
            freehandStrokes,
          },
        });

      if (error) {
        console.error(
          "Spielzug konnte nicht gespeichert werden:",
          error.message,
        );
        setPlayLibraryMessage(
          "Spielzug konnte nicht gespeichert werden. Ist die Tabelle tactic_plays angelegt?",
        );
        return;
      }

      setPlayLibraryMessage(
        "Spielzug gespeichert.",
      );
      await loadSavedPlays();
    } finally {
      setSavingPlay(false);
    }
  }

  async function deleteSavedPlay(
    savedPlay: SavedTacticPlay,
  ) {
    const confirmed = window.confirm(
      `Spielzug "${savedPlay.name}" wirklich löschen?`,
    );

    if (!confirmed) {
      return;
    }

    setPlayLibraryMessage("");

    const { error } = await supabase
      .from("tactic_plays")
      .delete()
      .eq("id", savedPlay.id);

    if (error) {
      console.error(
        "Spielzug konnte nicht gelöscht werden:",
        error.message,
      );
      setPlayLibraryMessage(
        "Spielzug konnte nicht gelöscht werden.",
      );
      return;
    }

    setSavedPlays((current) =>
      current.filter(
        (play) => play.id !== savedPlay.id,
      ),
    );

    setPlayLibraryMessage(
      `"${savedPlay.name}" wurde gelöscht.`,
    );
  }

  function loadPlayIntoBoard(
    savedPlay: SavedTacticPlay,
  ) {
    const loadedRecording =
      savedPlay.play_data.recordedPlay;

    clearPlaybackAnimation();
    setIsRecording(false);
    setIsPlaying(false);
    setIsPaused(false);
    playbackStartedAtRef.current = null;
    playbackOffsetRef.current = 0;

    setMode(savedPlay.mode);
    setRecordedPlay(loadedRecording);
    setTokens(
      loadedRecording.startTokens.map(
        (token) => ({ ...token }),
      ),
    );
    setArrows(
      savedPlay.play_data.arrows ?? [],
    );
    setFreehandStrokes(
      savedPlay.play_data
        .freehandStrokes ?? [],
    );
    setPlayName(savedPlay.name);
    setActiveTool("move");
    setDraggedId(null);
    setDraftArrow(null);
    setDraftStroke(null);

    if (savedPlay.mode === "half") {
      halfModeTokensRef.current =
        loadedRecording.startTokens.map(
          (token) => ({ ...token }),
        );
      halfModeArrowsRef.current =
        savedPlay.play_data.arrows ?? [];
      halfModeStrokesRef.current =
        savedPlay.play_data
          .freehandStrokes ?? [];
    } else {
      fullModeTokensRef.current =
        loadedRecording.startTokens.map(
          (token) => ({ ...token }),
        );
      fullModeArrowsRef.current =
        savedPlay.play_data.arrows ?? [];
      fullModeStrokesRef.current =
        savedPlay.play_data
          .freehandStrokes ?? [];
    }

    setPlayLibraryOpen(false);
  }

  async function convertWebmToMp4OnServer(
    webmBlob: Blob,
  ) {
    setVideoExportStatus(
      "MP4 wird auf dem Server erstellt …",
    );
    setVideoExportProgress(null);

    const formData =
      new FormData();

    formData.append(
      "video",
      webmBlob,
      "handball-kpi.webm",
    );

    const response =
      await fetch(
        "/api/convert-video",
        {
          method: "POST",
          body: formData,
        },
      );

    if (!response.ok) {
      let message =
        `MP4-Konvertierung fehlgeschlagen (${response.status}).`;

      try {
        const payload =
          (await response.json()) as {
            error?: string;
          };

        if (payload.error) {
          message = payload.error;
        }
      } catch {
        // Falls die API keine JSON-Fehlermeldung liefern konnte.
      }

      throw new Error(message);
    }

    const mp4Blob =
      await response.blob();

    if (mp4Blob.size < 1000) {
      throw new Error(
        `MP4 ist zu klein (${mp4Blob.size} Byte).`,
      );
    }

    return new Blob(
      [mp4Blob],
      {
        type: "video/mp4",
      },
    );
  }


  async function saveBlobWithPicker(
    blob: Blob,
    suggestedName: string,
    mimeType: string,
    extension: string,
  ) {
    const pickerWindow =
      window as Window & {
        showSaveFilePicker?: (
          options: {
            suggestedName?: string;
            types?: Array<{
              description: string;
              accept: Record<
                string,
                string[]
              >;
            }>;
          },
        ) => Promise<SaveFileHandle>;
      };

    if (
      pickerWindow.showSaveFilePicker
    ) {
      const fileHandle =
        await pickerWindow.showSaveFilePicker({
          suggestedName,
          types: [
            {
              description:
                extension === ".mp4"
                  ? "Handball KPI Video (MP4)"
                  : "Handball KPI Video (WebM)",
              accept: {
                [mimeType]: [
                  extension,
                ],
              },
            },
          ],
        });

      const writable =
        await fileHandle.createWritable();

      await writable.write(blob);
      await writable.close();
      return;
    }

    const url =
      URL.createObjectURL(blob);
    const link =
      document.createElement("a");

    link.href = url;
    link.download = suggestedName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  async function savePendingMp4Export() {
    if (!pendingMp4Export) {
      return;
    }

    try {
      await saveBlobWithPicker(
        pendingMp4Export.blob,
        pendingMp4Export.fileName,
        "video/mp4",
        ".mp4",
      );

      setPendingMp4Export(null);
      setVideoExportStatus(
        "MP4 gespeichert.",
      );
    } catch (error) {
      if (
        error instanceof DOMException &&
        error.name === "AbortError"
      ) {
        return;
      }

      console.error(
        "MP4 konnte nicht gespeichert werden:",
        error,
      );
    }
  }

  async function savePendingWebmFallback() {
    if (!pendingWebmFallback) {
      return;
    }

    try {
      await saveBlobWithPicker(
        pendingWebmFallback.blob,
        pendingWebmFallback.fileName,
        "video/webm",
        ".webm",
      );

      setPendingWebmFallback(null);
      setVideoExportStatus(
        "WebM gespeichert.",
      );
    } catch (error) {
      if (
        error instanceof DOMException &&
        error.name === "AbortError"
      ) {
        return;
      }

      console.error(
        "WebM konnte nicht gespeichert werden:",
        error,
      );
    }
  }


  function waitForAnimationFrame() {
    return new Promise<number>(
      (resolve) =>
        window.requestAnimationFrame(
          resolve,
        ),
    );
  }

  async function saveRecordingAsVideo(
    savedPlay?: SavedTacticPlay,
  ) {
    const exportRecordedPlay =
      savedPlay?.play_data.recordedPlay ??
      recordedPlay;

    const exportMode =
      savedPlay?.mode ?? mode;

    const exportArrows =
      savedPlay?.play_data.arrows ??
      arrows;

    const exportFreehandStrokes =
      savedPlay?.play_data.freehandStrokes ??
      freehandStrokes;

    const exportPlayName =
      savedPlay?.name ?? playName;

    if (
      !exportRecordedPlay ||
      isRecording ||
      isPlaying ||
      isExportingVideo
    ) {
      return;
    }

    if (
      typeof MediaRecorder === "undefined" ||
      typeof HTMLCanvasElement.prototype.captureStream !== "function"
    ) {
      window.alert(
        "Der Videoexport wird von diesem Browser leider nicht unterstützt.",
      );
      return;
    }

    const safeBaseName =
      (exportPlayName.trim() || "Handball-KPI-Spielzug")
        .replace(/[<>:"/\\|?*]+/g, "-")
        .replace(/\s+/g, " ")
        .trim();

    const mp4FileName =
      `${safeBaseName}.mp4`;
    const webmFileName =
      `${safeBaseName}.webm`;

    setPendingWebmFallback(null);
    setPendingMp4Export(null);
    setIsExportingVideo(true);
    setVideoExportStatus(
      "Video wird aufgenommen …",
    );
    setVideoExportProgress(null);
    setDraggedId(null);

    const exportWidth =
      exportMode === "half" ? 1080 : 1600;
    const exportHeight =
      exportMode === "half" ? 1080 : 800;

    const canvas =
      document.createElement("canvas");
    canvas.width = exportWidth;
    canvas.height = exportHeight;

    const canvasContext = canvas.getContext("2d");

    if (!canvasContext) {
      setIsExportingVideo(false);
      window.alert(
        "Der Videoexport konnte nicht gestartet werden.",
      );
      return;
    }

    // Fester non-null Alias für alle verschachtelten Render-Funktionen.
    // Dadurch entstehen keine "'ctx' is possibly null"-Fehler mehr.
    const ctx: CanvasRenderingContext2D = canvasContext;

    function drawCourt() {
      const sx =
        exportWidth /
        (exportMode === "half" ? 1000 : 2000);
      const sy = exportHeight / 1000;

      ctx.save();
      ctx.scale(sx, sy);

      ctx.fillStyle = "#9fd6f6";
      ctx.fillRect(
        8,
        8,
        exportMode === "half" ? 984 : 1984,
        984,
      );

      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 4;
      ctx.strokeRect(
        8,
        8,
        exportMode === "half" ? 984 : 1984,
        984,
      );

      if (exportMode === "half") {
        // HALBFELD:
        // Geometrie 1:1 aus HalfCourtLines() übernehmen.
        // Damit stimmen Taktikboard und Videoexport exakt überein.
        const halfGray = new Path2D(`
          M8 190
          A450 450 0 0 0 425 462
          L575 462
          A450 450 0 0 0 992 190
          L992 8
          L8 8
          Z
        `);

        const halfSix = new Path2D(`
          M125 8
          A300 300 0 0 0 425 308
          L575 308
          A300 300 0 0 0 875 8
          L125 8
          Z
        `);

        const halfSixLine = new Path2D(`
          M125 8
          A300 300 0 0 0 425 308
          L575 308
          A300 300 0 0 0 875 8
        `);

        const halfNineLine = new Path2D(`
          M8 190
          A450 450 0 0 0 425 462
          L575 462
          A450 450 0 0 0 992 190
        `);

        ctx.fillStyle = "#d7dbe0";
        ctx.fill(halfGray);

        ctx.fillStyle = "#1267b1";
        ctx.fill(halfSix);

        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 5;
        ctx.setLineDash([]);
        ctx.stroke(halfSixLine);

        ctx.lineWidth = 4;
        ctx.setLineDash([18, 14]);
        ctx.stroke(halfNineLine);
        ctx.setLineDash([]);

        // 7-m-Linie.
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(475, 358);
        ctx.lineTo(525, 358);
        ctx.stroke();

        // 4-m-Torwartlinie.
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(492, 208);
        ctx.lineTo(508, 208);
        ctx.stroke();

        // Tor.
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 4;
        ctx.fillRect(425, 0, 150, 24);
        ctx.strokeRect(425, 0, 150, 24);

        ctx.lineWidth = 3;
        [437, 461, 485, 509, 533, 557].forEach(
          (x) => {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, 24);
            ctx.stroke();
          },
        );
      } else {
        // GANZFELD:
        // Die Geometrie wird 1:1 aus FullCourtLines() übernommen.
        // Dadurch sehen Live-Taktikboard und Videoexport identisch aus.

        const leftGray = new Path2D(`
          M8 8
          L190 8
          A450 450 0 0 1 462 425
          L462 575
          A450 450 0 0 1 190 992
          L8 992
          Z
        `);

        const rightGray = new Path2D(`
          M1992 8
          L1810 8
          A450 450 0 0 0 1538 425
          L1538 575
          A450 450 0 0 0 1810 992
          L1992 992
          Z
        `);

        const leftSix = new Path2D(`
          M8 125
          A300 300 0 0 1 308 425
          L308 575
          A300 300 0 0 1 8 875
          Z
        `);

        const rightSix = new Path2D(`
          M1992 125
          A300 300 0 0 0 1692 425
          L1692 575
          A300 300 0 0 0 1992 875
          Z
        `);

        const leftNineLine = new Path2D(`
          M190 8
          A450 450 0 0 1 462 425
          L462 575
          A450 450 0 0 1 190 992
        `);

        const rightNineLine = new Path2D(`
          M1810 8
          A450 450 0 0 0 1538 425
          L1538 575
          A450 450 0 0 0 1810 992
        `);

        // Grauer 9-m-Bereich
        ctx.fillStyle = "#d7dbe0";
        ctx.fill(leftGray);
        ctx.fill(rightGray);

        // Blaue 6-m-Räume
        ctx.fillStyle = "#1267b1";
        ctx.fill(leftSix);
        ctx.fill(rightSix);

        // 6-m-Linien
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 5;
        ctx.setLineDash([]);
        ctx.stroke(leftSix);
        ctx.stroke(rightSix);

        // 9-m-Linien
        ctx.lineWidth = 4;
        ctx.setLineDash([18, 14]);
        ctx.stroke(leftNineLine);
        ctx.stroke(rightNineLine);
        ctx.setLineDash([]);

        // Mittellinie
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(1000, 8);
        ctx.lineTo(1000, 992);
        ctx.stroke();

        // Mittelkreis
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(
          1000,
          500,
          55,
          0,
          Math.PI * 2,
        );
        ctx.stroke();

        // 7-m-Linien
        ctx.lineWidth = 5;

        ctx.beginPath();
        ctx.moveTo(358, 475);
        ctx.lineTo(358, 525);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(1642, 475);
        ctx.lineTo(1642, 525);
        ctx.stroke();

        // 4-m-Torwartlinien
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;

        ctx.beginPath();
        ctx.moveTo(208, 492);
        ctx.lineTo(208, 508);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(1792, 492);
        ctx.lineTo(1792, 508);
        ctx.stroke();

        // Tore
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 4;

        ctx.fillRect(0, 425, 24, 150);
        ctx.strokeRect(0, 425, 24, 150);

        ctx.fillRect(1976, 425, 24, 150);
        ctx.strokeRect(1976, 425, 24, 150);
      }

      ctx.restore();
    }

    function drawArrow(
      arrow: TacticalArrow,
    ) {
      const x1 =
        (arrow.x1 / 100) * exportWidth;
      const y1 =
        (arrow.y1 / 100) * exportHeight;
      const x2 =
        (arrow.x2 / 100) * exportWidth;
      const y2 =
        (arrow.y2 / 100) * exportHeight;

      ctx.save();
      ctx.strokeStyle = "#0f172a";
      ctx.fillStyle = "#0f172a";
      ctx.lineWidth = Math.max(
        3,
        exportWidth / 400,
      );
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (arrow.type === "run") {
        ctx.setLineDash([
          exportWidth / 140,
          exportWidth / 180,
        ]);
      } else if (arrow.type === "dribble") {
        ctx.setLineDash([
          exportWidth / 220,
          exportWidth / 220,
        ]);
      } else {
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      const angle = Math.atan2(
        y2 - y1,
        x2 - x1,
      );
      const head = exportWidth / 65;

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 -
          head *
            Math.cos(angle - Math.PI / 6),
        y2 -
          head *
            Math.sin(angle - Math.PI / 6),
      );
      ctx.lineTo(
        x2 -
          head *
            Math.cos(angle + Math.PI / 6),
        y2 -
          head *
            Math.sin(angle + Math.PI / 6),
      );
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    function drawFreehand(
      stroke: FreehandStroke,
    ) {
      if (stroke.points.length < 2) return;

      ctx.save();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = Math.max(
        3,
        exportWidth / 400,
      );
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.beginPath();
      ctx.moveTo(
        (stroke.points[0].x / 100) *
          exportWidth,
        (stroke.points[0].y / 100) *
          exportHeight,
      );

      stroke.points.slice(1).forEach(
        (point) => {
          ctx.lineTo(
            (point.x / 100) *
              exportWidth,
            (point.y / 100) *
              exportHeight,
          );
        },
      );

      ctx.stroke();
      ctx.restore();
    }

    function drawToken(token: Token) {
      const rawX =
        (token.x / 100) * exportWidth;
      const rawY =
        (token.y / 100) * exportHeight;

      // Parkzone wird nicht exportiert.
      if (
        rawX < -80 ||
        rawY < -80 ||
        rawX > exportWidth + 80 ||
        rawY > exportHeight + 80
      ) {
        return;
      }

      // Kleiner Sicherheitsrand im Video, damit Spieler am Feldrand
      // vollständig sichtbar bleiben.
      const edgePadding =
        exportMode === "half" ? 34 : 30;
      const x = Math.min(
        exportWidth - edgePadding,
        Math.max(edgePadding, rawX),
      );
      const y = Math.min(
        exportHeight - edgePadding,
        Math.max(edgePadding, rawY),
      );

      const playerRadius =
        exportMode === "half"
          ? exportWidth * 0.028
          : exportHeight * 0.036;

      ctx.save();
      ctx.translate(x, y);

      if (
        token.team === "own" ||
        token.team === "opponent"
      ) {
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          playerRadius,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle =
          token.team === "own"
            ? "#020617"
            : "#ef4444";
        ctx.fill();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(
          3,
          playerRadius * 0.08,
        );
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.round(
          playerRadius * 0.72,
        )}px Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(token.label, 0, 1);
      } else if (token.team === "ball") {
        const ballSize =
          exportMode === "half"
            ? exportWidth * 0.034
            : exportHeight * 0.043;

        ctx.font = `${Math.round(ballSize)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⚽", 0, 1);
      } else if (token.team === "marker") {
        const r =
          exportMode === "half"
            ? exportWidth * 0.014
            : exportHeight * 0.018;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = "#facc15";
        ctx.fill();
        ctx.strokeStyle = "#a16207";
        ctx.lineWidth = Math.max(2, r * 0.18);
        ctx.stroke();
      } else if (token.team === "cone") {
        const size =
          exportMode === "half"
            ? exportWidth * 0.025
            : exportHeight * 0.035;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.72, size);
        ctx.lineTo(-size * 0.72, size);
        ctx.closePath();
        ctx.fillStyle = "#f97316";
        ctx.fill();
      } else if (token.team === "bench") {
        ctx.rotate(
          ((token.rotation ?? 0) *
            Math.PI) /
            180,
        );
        const w =
          exportMode === "half"
            ? exportWidth * 0.12
            : exportHeight * 0.16;
        const h = w * 0.2;
        ctx.fillStyle = "#d58a37";
        ctx.strokeStyle = "#a86422";
        ctx.lineWidth = Math.max(2, h * 0.12);
        ctx.fillRect(
          -w / 2,
          -h / 2,
          w,
          h,
        );
        ctx.strokeRect(
          -w / 2,
          -h / 2,
          w,
          h,
        );
      } else if (token.team === "ladder") {
        ctx.rotate(
          ((token.rotation ?? 0) *
            Math.PI) /
            180,
        );
        const w =
          exportMode === "half"
            ? exportWidth * 0.06
            : exportHeight * 0.075;
        const h = w * 2.15;

        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = Math.max(3, w * 0.08);

        ctx.beginPath();
        ctx.moveTo(-w / 2, -h / 2);
        ctx.lineTo(-w / 2, h / 2);
        ctx.moveTo(w / 2, -h / 2);
        ctx.lineTo(w / 2, h / 2);
        ctx.stroke();

        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = Math.max(3, w * 0.08);

        for (let index = 1; index <= 6; index += 1) {
          const rungY =
            -h / 2 +
            (index / 7) * h;
          ctx.beginPath();
          ctx.moveTo(-w / 2, rungY);
          ctx.lineTo(w / 2, rungY);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    function interpolateRecordedTokens(
      elapsed: number,
    ) {
      const frames = [
        {
          at: 0,
          tokens: exportRecordedPlay!.startTokens,
        },
        ...exportRecordedPlay!.frames,
      ];

      if (elapsed <= 0) {
        return frames[0].tokens.map(
          (token) => ({ ...token }),
        );
      }

      if (
        elapsed >= exportRecordedPlay!.duration
      ) {
        return frames[
          frames.length - 1
        ].tokens.map(
          (token) => ({ ...token }),
        );
      }

      let nextIndex = frames.findIndex(
        (frame) => frame.at >= elapsed,
      );

      if (nextIndex <= 0) {
        nextIndex = 1;
      }

      const previousFrame =
        frames[nextIndex - 1];
      const nextFrame =
        frames[nextIndex];
      const span = Math.max(
        1,
        nextFrame.at -
          previousFrame.at,
      );
      const progress = Math.min(
        1,
        Math.max(
          0,
          (elapsed -
            previousFrame.at) /
            span,
        ),
      );

      const easedProgress =
        easeInOutCubic(progress);

      const nextById = new Map(
        nextFrame.tokens.map(
          (token) => [
            token.id,
            token,
          ],
        ),
      );

      return previousFrame.tokens.map(
        (fromToken) => {
          const toToken =
            nextById.get(fromToken.id);

          if (!toToken) {
            return { ...fromToken };
          }

          return {
            ...toToken,
            x:
              fromToken.x +
              (toToken.x -
                fromToken.x) *
                easedProgress,
            y:
              fromToken.y +
              (toToken.y -
                fromToken.y) *
                easedProgress,
            rotation:
              fromToken.rotation !==
                undefined &&
              toToken.rotation !== undefined
                ? fromToken.rotation +
                  (toToken.rotation -
                    fromToken.rotation) *
                    easedProgress
                : toToken.rotation,
          };
        },
      );
    }

    let staticBackground:
      ImageBitmap | null = null;

    async function prepareStaticBackground() {
      // Spielfeld + Pfeile + Zeichnungen ändern sich während
      // eines Spielzugvideos nicht. Deshalb nur EINMAL rendern.
      ctx.clearRect(
        0,
        0,
        exportWidth,
        exportHeight,
      );

      drawCourt();
      exportArrows.forEach(drawArrow);
      exportFreehandStrokes.forEach(
        drawFreehand,
      );

      staticBackground =
        await createImageBitmap(canvas);
    }

    function drawFrame(
      frameTokens: Token[],
    ) {
      ctx.clearRect(
        0,
        0,
        exportWidth,
        exportHeight,
      );

      if (staticBackground) {
        ctx.drawImage(
          staticBackground,
          0,
          0,
        );
      } else {
        // Fallback, falls ImageBitmap im Browser nicht verfügbar ist.
        drawCourt();
        exportArrows.forEach(drawArrow);
        exportFreehandStrokes.forEach(
          drawFreehand,
        );
      }

      // Pro Videoframe werden jetzt nur noch die beweglichen
      // Objekte gezeichnet.
      frameTokens.forEach(drawToken);
    }

    try {
      await prepareStaticBackground();

      // Videoexport browser-synchron aufnehmen.
      // Das Board selbst läuft ebenfalls über requestAnimationFrame.
      // 60 FPS verhindern den sichtbar gröberen 30-FPS-Look.
      const stream =
        canvas.captureStream(60);

      const mimeCandidates = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
      ];

      const mimeType =
        mimeCandidates.find((candidate) =>
          MediaRecorder.isTypeSupported(
            candidate,
          ),
        ) ?? "";

      const recorder =
        new MediaRecorder(
          stream,
          mimeType
            ? {
                mimeType,
                videoBitsPerSecond:
                  6_000_000,
              }
            : {
                videoBitsPerSecond:
                  6_000_000,
              },
        );

      videoChunksRef.current = [];
      videoRecorderRef.current =
        recorder;

      recorder.ondataavailable = (
        event,
      ) => {
        if (event.data.size > 0) {
          videoChunksRef.current.push(
            event.data,
          );
        }
      };

      const stopped =
        new Promise<void>(
          (resolve, reject) => {
            recorder.onstop = () =>
              resolve();
            recorder.onerror = () =>
              reject(
                new Error(
                  "MediaRecorder-Fehler",
                ),
              );
          },
        );

      // Erstes Bild schon vor dem Recorder zeichnen.
      drawFrame(
        exportRecordedPlay.startTokens,
      );

      recorder.start(250);

      // Gleiche Ausgangszeit wie bei "Abspielen" im Taktikboard.
      const startHold =
        performance.now();

      while (
        performance.now() -
          startHold <
        PLAYBACK_START_HOLD_MS
      ) {
        drawFrame(
          exportRecordedPlay.startTokens,
        );
        await waitForAnimationFrame();
      }

      // Bewegungsphase.
      // Gleiche ruhigere Zeitbasis wie beim Abspielen im Board.
      const playbackStartedAt =
        performance.now();

      const exportPlaybackDuration =
        exportRecordedPlay.duration *
        PLAYBACK_TIME_SCALE;

      while (true) {
        const playbackElapsed =
          performance.now() -
          playbackStartedAt;

        if (
          playbackElapsed >=
          exportPlaybackDuration
        ) {
          break;
        }

        const sourceElapsed =
          playbackElapsed /
          PLAYBACK_TIME_SCALE;

        drawFrame(
          interpolateRecordedTokens(
            sourceElapsed,
          ),
        );

        await waitForAnimationFrame();
      }

      const finalTokens =
        interpolateRecordedTokens(
          exportRecordedPlay.duration,
        );

      // 0,7 Sekunden Endposition.
      const endHold =
        performance.now();
      while (
        performance.now() -
          endHold <
        700
      ) {
        drawFrame(finalTokens);

        await waitForAnimationFrame();
      }

      if (
        recorder.state ===
        "recording"
      ) {
        recorder.requestData();
        await new Promise((resolve) =>
          window.setTimeout(
            resolve,
            150,
          ),
        );
        recorder.stop();
      }

      await stopped;

      stream
        .getTracks()
        .forEach((track) =>
          track.stop(),
        );

      const blob = new Blob(
        videoChunksRef.current,
        {
          type:
            recorder.mimeType ||
            "video/webm",
        },
      );

      if (blob.size < 1000) {
        throw new Error(
          `Video ist zu klein (${blob.size} Byte).`,
        );
      }

      try {
        const finalVideoBlob =
          await convertWebmToMp4OnServer(
            blob,
          );

        setPendingMp4Export({
          blob: finalVideoBlob,
          fileName: mp4FileName,
        });

        setVideoExportStatus(
          "MP4 fertig – jetzt speichern.",
        );
        setVideoExportProgress(null);
      } catch (conversionError) {
        console.error(
          "MP4-Konvertierung fehlgeschlagen:",
          conversionError,
        );

        setPendingWebmFallback({
          blob,
          fileName: webmFileName,
        });

        setVideoExportStatus(
          "MP4 fehlgeschlagen – WebM ist bereit.",
        );
        setVideoExportProgress(null);
      }

    } catch (error) {
      console.error(
        "Videoexport fehlgeschlagen:",
        error,
      );

      window.alert(
        "Der Videoexport hat noch nicht funktioniert. Bitte schick mir die Fehlermeldung aus der Browser-Konsole.",
      );
    } finally {
      staticBackground = null;
      videoRecorderRef.current = null;
      setIsExportingVideo(false);

      // Fertige MP4/WebM bleibt sichtbar,
      // bis der Benutzer sie selbst gespeichert hat.

    }
  }

  function changeMode(nextMode: BoardMode) {
    if (isRecording || isPlaying) return;
    if (nextMode === mode) return;

    // Aktuellen Stand der sichtbaren Ansicht sichern.
    if (mode === "half") {
      halfModeTokensRef.current = tokens;
      halfModeArrowsRef.current = arrows;
      halfModeStrokesRef.current = freehandStrokes;
    } else {
      fullModeTokensRef.current = tokens;
      fullModeArrowsRef.current = arrows;
      fullModeStrokesRef.current = freehandStrokes;
    }

    setMode(nextMode);

    if (nextMode === "half") {
      setTokens(halfModeTokensRef.current);
      setArrows(halfModeArrowsRef.current);
      setFreehandStrokes(halfModeStrokesRef.current);
    } else {
      setTokens(fullModeTokensRef.current);
      setArrows(fullModeArrowsRef.current);
      setFreehandStrokes(fullModeStrokesRef.current);
    }

    setDraggedId(null);
    setDraftArrow(null);
    setDraftStroke(null);
    setActiveTool("move");
  }

  function addToken(
    team: Token["team"],
  ) {
    setTokens((current) => {
      let label = "";
      let playerId: string | undefined;

      if (team === "own") {
        const usedPlayerIds = new Set(
          current
            .filter(
              (token) =>
                token.team === "own" &&
                token.playerId,
            )
            .map((token) => token.playerId as string),
        );

        const nextPlayer = teamPlayers.find(
          (player) =>
            !usedPlayerIds.has(player.id),
        );

        // Alle Spieler der im Dashboard gewählten Mannschaft
        // sind bereits auf dem Board.
        if (!nextPlayer) {
          return current;
        }

        label = playerInitials(nextPlayer);
        playerId = nextPlayer.id;
      } else if (team === "opponent") {
        const usedNumbers = new Set(
          current
            .filter(
              (token) =>
                token.team === "opponent",
            )
            .map((token) => Number(token.label))
            .filter((value) =>
              Number.isInteger(value),
            ),
        );

        let nextNumber = 1;

        while (usedNumbers.has(nextNumber)) {
          nextNumber += 1;
        }

        label = String(nextNumber);
      } else if (team === "ball") {
        label = "●";
      }

      const spawn =
        team === "marker"
          ? { x: 40, y: mode === "half" ? 68 : 42 }
          : team === "cone"
            ? { x: 60, y: mode === "half" ? 68 : 58 }
            : team === "bench"
              ? { x: 70, y: mode === "half" ? 72 : 65 }
              : team === "ladder"
                ? { x: 30, y: mode === "half" ? 72 : 65 }
                : team === "ball"
                  ? { x: 50, y: mode === "half" ? 70 : 50 }
                  : { x: 50, y: mode === "half" ? 72 : 50 };

      return [
        ...current,
        {
          id:
            team === "own" && playerId
              ? `own-player-${playerId}`
              : `${team}-added-${Date.now()}-${Math.random()}`,
          label,
          x: spawn.x,
          y: spawn.y,
          playerId,
          rotation:
            team === "bench" ||
            team === "ladder"
              ? 0
              : undefined,
          team,
        },
      ];
    });
  }

  const loadDashboardTeamPlayers = useCallback(async () => {
    const activeTeamId =
      window.localStorage.getItem(
        "handball-kpi-selected-team",
      ) ?? "";

    setDashboardTeamId(activeTeamId);

    if (!activeTeamId) {
      setTeamPlayers([]);
      return;
    }

    const { data, error } = await supabase
      .from("players")
      .select(
        "id, team_id, first_name, last_name, shirt_number, position",
      )
      .eq("team_id", activeTeamId)
      .order("shirt_number", {
        ascending: true,
        nullsFirst: false,
      })
      .order("last_name", {
        ascending: true,
      });

    if (error) {
      console.error(
        "Spieler für das Taktikboard konnten nicht geladen werden:",
        error.message,
      );
      setTeamPlayers([]);
      return;
    }

    setTeamPlayers(
      (data ?? []) as DashboardPlayer[],
    );
  }, []);

  useEffect(() => {
    void loadDashboardTeamPlayers();
  }, [loadDashboardTeamPlayers]);

  function resetBoard() {
    clearPlaybackAnimation();
    setIsRecording(false);
    setIsPlaying(false);
    setIsPaused(false);
    playbackStartedAtRef.current = null;
    playbackOffsetRef.current = 0;
    setRecordedPlay(null);
    recordingStartedAtRef.current = null;

    // Reset räumt nur die aktuell sichtbare Ansicht komplett leer.
    // Der andere Modus behält seinen eigenen LastMode.
    const resetTokens: Token[] = [];

    setTokens(resetTokens);
    setArrows([]);
    setFreehandStrokes([]);

    if (mode === "half") {
      halfModeTokensRef.current = resetTokens;
      halfModeArrowsRef.current = [];
      halfModeStrokesRef.current = [];
    } else {
      fullModeTokensRef.current = resetTokens;
      fullModeArrowsRef.current = [];
      fullModeStrokesRef.current = [];
    }

    setDraggedId(null);
    setSelectedRotatableId(null);
    setParallelMode(false);
    setParallelSelectedIds([]);
    parallelPhaseStartTokensRef.current = null;
    setDraftArrow(null);
    setDraftStroke(null);
    setActiveTool("move");
  }

  function toggleParallelPlayer(id: string) {
    const token = tokens.find(
      (item) => item.id === id,
    );

    if (
      !token ||
      (token.team !== "own" &&
        token.team !== "opponent")
    ) {
      return;
    }

    setParallelSelectedIds((current) =>
      current.includes(id)
        ? current.filter(
            (selectedId) => selectedId !== id,
          )
        : [...current, id],
    );
  }

  function clearParallelSelection() {
    setParallelSelectedIds([]);
  }

  function moveToken(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string,
  ) {
    if (!boardRef.current) return;

    const rect =
      boardRef.current.getBoundingClientRect();

    const viewportPadding = 12;
    const sidebarWidth = 170;

    const leftLimit =
      viewportPadding - rect.left;

    const rightLimit =
      window.innerWidth -
      sidebarWidth -
      viewportPadding -
      rect.left;

    const topLimit =
      viewportPadding - rect.top;

    const bottomLimit =
      window.innerHeight -
      viewportPadding -
      rect.top;

    const xPixel = Math.min(
      rightLimit,
      Math.max(
        leftLimit,
        event.clientX - rect.left,
      ),
    );

    const yPixel = Math.min(
      bottomLimit,
      Math.max(
        topLimit,
        event.clientY - rect.top,
      ),
    );

    const pointerX =
      (xPixel / rect.width) * 100;
    const pointerY =
      (yPixel / rect.height) * 100;

    const rawX =
      pointerX -
      (dragOffsetRef.current?.x ?? 0);
    const rawY =
      pointerY -
      (dragOffsetRef.current?.y ?? 0);

    setTokens((current) => {
      const movingToken = current.find(
        (token) => token.id === id,
      );

      if (!movingToken) return current;

      // Nur freie Spielerbewegungen während einer laufenden Aufnahme
      // werden ganz leicht geglättet. Keine nachträgliche Veränderung
      // des fertigen Spielzugs und keine Glättung von Parallel-Zielpunkten.
      const shouldSmoothDrag =
        isRecording &&
        !parallelMode &&
        (movingToken.team === "own" ||
          movingToken.team === "opponent");

      const smoothingFactor = 0.78;

      const smoothedX = shouldSmoothDrag
        ? movingToken.x +
          (rawX - movingToken.x) *
            smoothingFactor
        : rawX;

      const smoothedY = shouldSmoothDrag
        ? movingToken.y +
          (rawY - movingToken.y) *
            smoothingFactor
        : rawY;

      // Objektabhängiger Sicherheitsabstand.
      // Halbfeld und Ganzfeld haben bewusst unterschiedliche Regeln:
      //
      // HALBFELD:
      // links/rechts bleiben echte Abstellflächen außerhalb des Feldes.
      // Nur oben/unten verhindern wir, dass Objekte verschwinden bzw.
      // in die untere Buttonleiste rutschen.
      //
      // GANZFELD:
      // die komplette Spielfläche darf genutzt werden – nur das Objekt
      // selbst bleibt vollständig sichtbar.
      const safeMarginPx =
        movingToken.team === "bench" ||
        movingToken.team === "ladder"
          ? 62
          : movingToken.team === "cone"
            ? 30
            : movingToken.team === "own" ||
                movingToken.team === "opponent"
              ? 24
              : movingToken.team === "ball"
                ? 17
                : 14;

      const safeMarginX =
        (safeMarginPx / rect.width) * 100;
      const safeMarginY =
        (safeMarginPx / rect.height) * 100;

      // Begrenzung bewusst je Feldmodus:
      //
      // HALBFELD:
      // links, rechts und oben dürfen als Abstell-/Parkflächen
      // außerhalb des eigentlichen Spielfelds genutzt werden.
      // Nur unten bleibt die Buttonleiste geschützt.
      //
      // GANZFELD:
      // oben, links und rechts darf der Mittelpunkt bis exakt
      // an den Spielfeldrand (0 bzw. 100). Nur unten bleibt
      // ein Sicherheitsabstand zur Buttonleiste.
      const x =
        mode === "half"
          ? smoothedX
          : Math.min(
              100,
              Math.max(
                0,
                smoothedX,
              ),
            );

      const y =
        mode === "half"
          ? Math.min(
              100 - safeMarginY,
              smoothedY,
            )
          : Math.min(
              100 - safeMarginY,
              Math.max(
                0,
                smoothedY,
              ),
            );

      const deltaX = x - movingToken.x;
      const deltaY = y - movingToken.y;

      const nextTokens = current.map(
        (token) => {
          if (token.id === id) {
            return {
              ...token,
              x,
              y,
            };
          }

          // Ball bleibt auch beim Festlegen eines Parallel-Zielpunkts
          // am Ballbesitzer angedockt.
          if (
            (movingToken.team === "own" ||
              movingToken.team === "opponent") &&
            token.team === "ball" &&
            token.attachedTo === movingToken.id
          ) {
            return {
              ...token,
              x: token.x + deltaX,
              y: token.y + deltaY,
            };
          }

          return token;
        },
      );

      // Im Parallelmodus werden beim Positionieren der Zielpunkte
      // bewusst KEINE Frames aufgenommen. Erst "Phase übernehmen"
      // erzeugt daraus eine echte synchrone Bewegung.
      if (!parallelMode) {
        recordCurrentTokenFrame(nextTokens);
      }

      return nextTokens;
    });
  }

  function applyParallelPhase() {
    if (
      !parallelMode ||
      parallelSelectedIds.length === 0
    ) {
      return;
    }

    const startTokens =
      parallelPhaseStartTokensRef.current;

    if (!startTokens) {
      return;
    }

    // Die Zielpositionen sind der aktuelle Board-Zustand.
    const targetTokens = tokens.map(
      (token) => ({ ...token }),
    );

    // Wenn keine Aufnahme läuft, starten wir automatisch eine,
    // damit die Phase anschließend direkt abspielbar/exportierbar ist.
    let baseAt = 0;

    if (
      !isRecording ||
      recordingStartedAtRef.current === null
    ) {
      recordingStartTokensRef.current =
        startTokens.map((token) => ({ ...token }));
      recordingFramesRef.current = [];
      recordingStartedAtRef.current =
        performance.now();
      setRecordedPlay(null);
      setIsRecording(true);
      baseAt = 0;
    } else {
      baseAt =
        performance.now() -
        recordingStartedAtRef.current;
    }

    // 1,2 Sekunden pro Parallelphase, ca. 30 FPS.
    // Alle markierten Spieler erhalten eigene Zielpunkte,
    // aber exakt dieselben Zeitstempel.
    const duration = 1200;
    const frameCount = 36;

    for (
      let frameIndex = 1;
      frameIndex <= frameCount;
      frameIndex += 1
    ) {
      const progress =
        frameIndex / frameCount;

      const easedProgress =
        easeInOutCubic(progress);

      // Nur die für die Parallelphase ausgewählten Spieler
      // bewegen sich in dieser Phase. Alle anderen Tokens bleiben
      // exakt an ihrer Startposition. So kann eine bereits vorhandene
      // Zielposition eines nicht ausgewählten Spielers nicht
      // versehentlich mitanimiert werden.
      const interpolated =
        startTokens.map((startToken) => {
          const targetToken =
            targetTokens.find(
              (token) =>
                token.id === startToken.id,
            );

          if (!targetToken) {
            return { ...startToken };
          }

          const isSelectedPlayer =
            parallelSelectedIds.includes(
              startToken.id,
            );

          // Ein angedockter Ball gehört zur Bewegung seines
          // ausgewählten Ballbesitzers und läuft synchron mit.
          const isAttachedBall =
            startToken.team === "ball" &&
            !!startToken.attachedTo &&
            parallelSelectedIds.includes(
              startToken.attachedTo,
            );

          if (
            !isSelectedPlayer &&
            !isAttachedBall
          ) {
            return { ...startToken };
          }

          return {
            ...targetToken,
            x:
              startToken.x +
              (targetToken.x -
                startToken.x) *
                easedProgress,
            y:
              startToken.y +
              (targetToken.y -
                startToken.y) *
                easedProgress,
            rotation:
              startToken.rotation !==
                undefined &&
              targetToken.rotation !==
                undefined
                ? startToken.rotation +
                  (targetToken.rotation -
                    startToken.rotation) *
                    easedProgress
                : targetToken.rotation,
          };
        });

      recordingFramesRef.current.push({
        at:
          baseAt +
          progress * duration,
        tokens: interpolated.map(
          (token) => ({ ...token }),
        ),
      });
    }

    // Nach der künstlich erzeugten Phase muss die reale Aufnahmezeit
    // um deren Dauer weiterlaufen, damit spätere Aktionen zeitlich
    // hinter der Parallelphase landen.
    if (
      recordingStartedAtRef.current !== null
    ) {
      recordingStartedAtRef.current -=
        duration;
    }

    parallelPhaseStartTokensRef.current =
      targetTokens.map((token) => ({
        ...token,
      }));

    setParallelSelectedIds([]);
  }

  function attachBallToNearestPlayer(
    ballId: string,
  ) {
    if (!boardRef.current) return;

    const rect =
      boardRef.current.getBoundingClientRect();

    setTokens((current) => {
      const ball = current.find(
        (token) =>
          token.id === ballId &&
          token.team === "ball",
      );

      if (!ball) return current;

      const players = current.filter(
        (token) =>
          token.team === "own" ||
          token.team === "opponent",
      );

      let nearestPlayer: Token | null = null;
      let nearestDistance =
        Number.POSITIVE_INFINITY;

      players.forEach((player) => {
        const dx =
          ((ball.x - player.x) / 100) *
          rect.width;
        const dy =
          ((ball.y - player.y) / 100) *
          rect.height;
        const distance = Math.hypot(dx, dy);

        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestPlayer = player;
        }
      });

      // Nur wenn der Ball wirklich nahe am Spieler
      // abgelegt wird, dockt er automatisch an.
      if (
        !nearestPlayer ||
        nearestDistance > 52
      ) {
        const nextTokens = current.map(
          (token) =>
            token.id === ballId
              ? {
                  ...token,
                  attachedTo: undefined,
                }
              : token,
        );

        recordCurrentTokenFrame(nextTokens);
        return nextTokens;
      }

      // Ball sichtbar an die "Hand" des Spielers setzen,
      // statt ihn mitten im Spielerkreis verschwinden zu lassen.
      const offsetX =
        (20 / rect.width) * 100;
      const offsetY =
        (-10 / rect.height) * 100;

      const nextTokens = current.map(
        (token) =>
          token.id === ballId
            ? {
                ...token,
                attachedTo:
                  nearestPlayer!.id,
                x:
                  nearestPlayer!.x +
                  offsetX,
                y:
                  nearestPlayer!.y +
                  offsetY,
              }
            : token,
      );

      recordCurrentTokenFrame(nextTokens);
      return nextTokens;
    });
  }

  function detachBall(ballId: string) {
    setTokens((current) => {
      const nextTokens = current.map(
        (token) =>
          token.id === ballId
            ? {
                ...token,
                attachedTo: undefined,
              }
            : token,
      );

      recordCurrentTokenFrame(nextTokens);
      return nextTokens;
    });
  }

  function handlePointerDown(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string,
  ) {
    if (!boardRef.current) return;

    const token = tokens.find(
      (item) => item.id === id,
    );

    if (!token) return;

    const rect =
      boardRef.current.getBoundingClientRect();

    const pointerX =
      ((event.clientX - rect.left) /
        rect.width) *
      100;
    const pointerY =
      ((event.clientY - rect.top) /
        rect.height) *
      100;

    // Merkt sich exakt die Stelle, an der der Spieler angefasst wurde.
    // Dadurch springt sein Mittelpunkt beim Klick nicht unter den Mauszeiger.
    dragOffsetRef.current = {
      x: pointerX - token.x,
      y: pointerY - token.y,
    };

    event.currentTarget.setPointerCapture(
      event.pointerId,
    );

    setDraggedId(id);

    // WICHTIG:
    // Beim reinen Anklicken wird noch NICHT bewegt und kein Frame erzeugt.
    // Erst ein echtes PointerMove verschiebt den Spieler.
  }

  function handlePointerMove(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string,
  ) {
    if (draggedId !== id) return;
    moveToken(event, id);
  }

  function handlePointerUp(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string,
  ) {
    if (
      event.currentTarget.hasPointerCapture(
        event.pointerId,
      )
    ) {
      event.currentTarget.releasePointerCapture(
        event.pointerId,
      );
    }

    setDraggedId(null);
    dragOffsetRef.current = null;

    const releasedToken = tokens.find(
      (token) => token.id === id,
    );

    if (releasedToken?.team === "ball") {
      attachBallToNearestPlayer(id);
    }
  }

  function rotateObject(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string,
  ) {
    if (!boardRef.current) return;

    const object = tokens.find((token) => token.id === id);
    if (!object) return;

    const rect = boardRef.current.getBoundingClientRect();
    const centerX = rect.left + (object.x / 100) * rect.width;
    const centerY = rect.top + (object.y / 100) * rect.height;

    const angle =
      (Math.atan2(event.clientY - centerY, event.clientX - centerX) *
        180) /
        Math.PI +
      90;

    setTokens((current) =>
      current.map((token) =>
        token.id === id ? { ...token, rotation: angle } : token,
      ),
    );
  }

  function handleRotationPointerDown(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string,
  ) {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setRotatingObjectId(id);
    rotateObject(event, id);
  }

  function handleRotationPointerMove(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string,
  ) {
    event.stopPropagation();
    if (rotatingObjectId !== id) return;
    rotateObject(event, id);
  }

  function handleRotationPointerUp(
    event: ReactPointerEvent<HTMLDivElement>,
  ) {
    event.stopPropagation();

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    setRotatingObjectId(null);
  }

  function boardPointFromClient(clientX: number, clientY: number) {
    if (!boardRef.current) return null;

    const rect = boardRef.current.getBoundingClientRect();
    return {
      x: Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100)),
    };
  }

  function startDrawing(event: ReactPointerEvent<SVGSVGElement>) {
    if (activeTool === "move" || activeTool === "delete") return;

    const point = boardPointFromClient(event.clientX, event.clientY);
    if (!point) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedRotatableId(null);

    if (activeTool === "draw") {
      setDraftStroke({
        id: `stroke-${Date.now()}-${Math.random()}`,
        points: [point],
      });
      return;
    }

    setDraftArrow({
      id: `arrow-${Date.now()}-${Math.random()}`,
      type: activeTool,
      x1: point.x,
      y1: point.y,
      x2: point.x,
      y2: point.y,
    });
  }

  function continueDrawing(event: ReactPointerEvent<SVGSVGElement>) {
    const point = boardPointFromClient(event.clientX, event.clientY);
    if (!point) return;

    if (draftStroke) {
      setDraftStroke((current) => {
        if (!current) return null;

        const last = current.points[current.points.length - 1];
        const distance = Math.hypot(point.x - last.x, point.y - last.y);

        // Verhindert unnötig viele Punkte und hält die Linie trotzdem weich.
        if (distance < 0.25) return current;

        return {
          ...current,
          points: [...current.points, point],
        };
      });
      return;
    }

    if (!draftArrow) return;
    setDraftArrow((current) =>
      current ? { ...current, x2: point.x, y2: point.y } : null,
    );
  }

  function finishDrawing(event: ReactPointerEvent<SVGSVGElement>) {
    if (draftStroke) {
      const point = boardPointFromClient(event.clientX, event.clientY);

      const finished = point
        ? {
            ...draftStroke,
            points: [...draftStroke.points, point],
          }
        : draftStroke;

      if (finished.points.length > 2) {
        setFreehandStrokes((current) => [...current, finished]);
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      setDraftStroke(null);
      return;
    }

    if (!draftArrow) return;

    const point = boardPointFromClient(event.clientX, event.clientY);
    const finished = point ? { ...draftArrow, x2: point.x, y2: point.y } : draftArrow;
    const distance = Math.hypot(finished.x2 - finished.x1, finished.y2 - finished.y1);

    if (distance > 1.2) {
      setArrows((current) => [...current, finished]);
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    setDraftArrow(null);
  }

  return (
    <div
      data-print-root="true"
      data-board-mode={mode}
      className="fixed inset-0 z-[9999] flex flex-col overflow-hidden bg-slate-950"
      style={{
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
      }}
    >
      <style>{`
        @media print {
          @page {
            size: landscape;
            margin: 10mm;
          }

          html,
          body {
            background: white !important;
            overflow: visible !important;
          }

          [data-print-hide="true"] {
            display: none !important;
          }

          [data-print-root="true"] {
            position: static !important;
            inset: auto !important;
            display: block !important;
            overflow: visible !important;
            background: white !important;
          }

          [data-print-main="true"] {
            display: block !important;
            min-height: auto !important;
          }

          [data-print-board-area="true"] {
            display: flex !important;
            width: 100% !important;
            min-height: auto !important;
            justify-content: center !important;
            align-items: center !important;
            background: white !important;
            padding: 0 !important;
          }

          [data-print-parking="true"] {
            display: none !important;
          }

          [data-print-board-wrap="true"] {
            display: flex !important;
            width: 100% !important;
            justify-content: center !important;
            align-items: center !important;
            padding: 0 !important;
          }

          [data-print-board="true"] {
            width: min(100%, 260mm) !important;
            height: auto !important;
            max-width: 260mm !important;
            max-height: 180mm !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            break-inside: avoid !important;
            print-color-adjust: exact !important;
            -webkit-print-color-adjust: exact !important;
          }

        }

        /* -------------------------------------------------------
           iPad / Tablet quer
           Desktop bleibt unverändert.
           ------------------------------------------------------- */
        @media (pointer: coarse) and (orientation: landscape) {
          button,
          a {
            -webkit-tap-highlight-color: transparent;
          }

          /* Im Ganzfeld brauchen wir links keine Abstell-/Parkzone.
             Dadurch gewinnt das eigentliche Feld sichtbar an Breite
             und damit – bei korrektem 2:1-Verhältnis – auch an Höhe. */
          [data-board-mode="full"] [data-print-parking="true"] {
            display: none !important;
            width: 0 !important;
          }

          /* Im Halbfeld bleibt die Parkzone erhalten, wird auf Tablets
             aber etwas kompakter, damit mehr Platz für Bedienung bleibt. */
          [data-board-mode="half"] [data-print-parking="true"] {
            width: 92px !important;
          }

          [data-print-board-wrap="true"] {
            padding-left: 2px !important;
            padding-right: 2px !important;
            padding-bottom: 50px !important;
          }

          [data-board-mode="full"] [data-print-board-wrap="true"] {
            padding-top: 4px !important;
            align-items: flex-start !important;
          }

          [data-board-mode="half"] [data-print-board-wrap="true"] {
            padding-top: 4px !important;
          }

          /* Ganzfeld: korrektes 2:1-Verhältnis beibehalten, aber den
             verfügbaren Tabletbereich konsequenter ausnutzen. */
          [data-board-mode="full"] [data-print-board="true"] {
            width: 100% !important;
            height: auto !important;
            max-height: calc(100dvh - 58px) !important;
            aspect-ratio: 2 / 1 !important;
          }

          /* Halbfeld minimal größer als Desktop, ohne die Toolbar
             unten zu überdecken. */
          [data-board-mode="half"] [data-print-board="true"] {
            width: calc(100dvh - 52px) !important;
            height: calc(100dvh - 52px) !important;
            max-width: 100% !important;
            max-height: calc(100dvh - 52px) !important;
            aspect-ratio: 1 / 1 !important;
          }

          /* Touchflächen nur minimal vergrößern. */
          [data-ipad-bottom-action="true"] {
            height: 44px !important;
            touch-action: manipulation;
          }

          /* Im Ganzfeld sitzt die Aktionsleiste direkt unter dem Feld
             statt ganz unten im großen freien Bereich. Das Spielfeld
             selbst und sein 2:1-Verhältnis bleiben unangetastet. */
          [data-board-mode="full"] [data-ipad-bottom-action="true"] {
            bottom: max(6px, calc(100dvh - 50vw + 27px)) !important;
          }

          [data-board-mode="full"] [data-ipad-parallel-helper="true"] {
            bottom: max(60px, calc(100dvh - 50vw + 83px)) !important;
          }

        }
      `}</style>
      <main data-print-main="true" className="relative flex min-h-0 flex-1">
        <section data-print-board-area="true" className="flex min-h-0 min-w-0 flex-1 bg-slate-200">
          <div data-print-parking="true" className="w-[118px] shrink-0 bg-slate-200" aria-hidden="true" />

          <div
            data-print-board-wrap="true"
            className={[
              "flex min-h-0 min-w-0 flex-1 justify-center px-2 pb-2",
              mode === "full" ? "items-start pt-[24px]" : "items-start pt-2",
            ].join(" ")}
          >
          <div
            data-print-board="true"
            ref={boardRef}
            onPointerDown={(event) => {
              const target = event.target as Element;

              if (!target.closest('[data-board-object="true"]')) {
                setSelectedRotatableId(null);
              }
            }}
            className="relative overflow-visible rounded-[18px] border-[3px] border-slate-900 bg-[#9fd6f6] shadow-2xl touch-none select-none"
            style={
              mode === "half"
                ? {
                    height: "calc(100dvh - 58px)",
                    width: "calc(100dvh - 58px)",
                    maxWidth: "100%",
                    maxHeight: "calc(100dvh - 58px)",
                    aspectRatio: "1 / 1",
                  }
                : {
                    width: "100%",
                    height: "auto",
                    maxHeight: "calc(100dvh - 40px)",
                    aspectRatio: "2 / 1",
                  }
            }
          >
            {mode === "half" ? (
              <HalfCourtLines />
            ) : (
              <FullCourtLines />
            )}

            <TacticalArrowLayer
              arrows={arrows}
              draftArrow={draftArrow}
              freehandStrokes={freehandStrokes}
              draftStroke={draftStroke}
              deleteMode={activeTool === "delete"}
              onDeleteArrow={(id) => {
                setArrows((current) => current.filter((arrow) => arrow.id !== id));
                setActiveTool("move");
              }}
              onDeleteStroke={(id) => {
                setFreehandStrokes((current) =>
                  current.filter((stroke) => stroke.id !== id),
                );
                setActiveTool("move");
              }}
            />

            {activeTool !== "move" && activeTool !== "delete" ? (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 z-30 h-full w-full cursor-crosshair touch-none"
                onPointerDown={startDrawing}
                onPointerMove={continueDrawing}
                onPointerUp={finishDrawing}
                onPointerCancel={finishDrawing}
                aria-label="Zeichenfläche für Taktiklinien"
              >
                <rect x="0" y="0" width="100" height="100" fill="transparent" />
              </svg>
            ) : null}

            {tokens.map((token) => (
              <div
                key={token.id}
                data-board-object="true"
                onPointerDown={(event) => {
                  // Doppelklick auf einen angedockten Ball:
                  // Ball freigeben, damit er separat weitergespielt werden kann.
                  if (
                    token.team === "ball" &&
                    token.attachedTo &&
                    event.detail >= 2
                  ) {
                    event.preventDefault();
                    event.stopPropagation();
                    setDraggedId(null);
                    detachBall(token.id);
                    return;
                  }

                  if (activeTool === "delete") {
                    event.preventDefault();
                    event.stopPropagation();
                    setTokens((current) => current.filter((item) => item.id !== token.id));
                    setSelectedRotatableId(null);
                    setActiveTool("move");
                    return;
                  }

                  if (activeTool !== "move") return;

                  // Parallelmodus:
                  // 1. Spieler anklicken = für diese Phase markieren.
                  // 2. Bereits markierten Spieler ziehen = seinen
                  //    individuellen Zielpunkt festlegen.
                  if (
                    parallelMode &&
                    (token.team === "own" ||
                      token.team === "opponent") &&
                    event.detail === 1 &&
                    !parallelSelectedIds.includes(
                      token.id,
                    )
                  ) {
                    event.preventDefault();
                    event.stopPropagation();
                    toggleParallelPlayer(token.id);
                    return;
                  }

                  if (
                    token.team === "bench" ||
                    token.team === "ladder"
                  ) {
                    setSelectedRotatableId(token.id);
                  } else {
                    setSelectedRotatableId(null);
                  }
                  handlePointerDown(event, token.id);
                }}
                onPointerMove={(event) =>
                  handlePointerMove(
                    event,
                    token.id,
                  )
                }
                onPointerUp={(event) =>
                  handlePointerUp(
                    event,
                    token.id,
                  )
                }
                onPointerCancel={(event) =>
                  handlePointerUp(
                    event,
                    token.id,
                  )
                }
                className={[
                  "absolute flex -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center active:cursor-grabbing",
                  playLibraryOpen
                    ? "z-0 invisible pointer-events-none"
                    : "z-20",
                  parallelMode &&
                  parallelSelectedIds.includes(
                    token.id,
                  )
                    ? "scale-105 ring-4 ring-emerald-400 ring-offset-2 ring-offset-slate-200"
                    : "",
                  draggedId === token.id
                    ? "scale-110 ring-4 ring-blue-400/40"
                    : "",
                ].join(" ")}
                style={{
                  left: `${token.x}%`,
                  top: `${token.y}%`,
                  transform:
                    token.team === "bench" ||
                    token.team === "ladder"
                      ? `translate(-50%, -50%) rotate(${token.rotation ?? 0}deg)`
                      : undefined,
                }}
              >
                {token.team === "own" ? (
                  <div
                    className="flex size-11 items-center justify-center rounded-full border-2 border-white bg-slate-950 text-[11px] font-black text-white shadow-lg"
                    title="Spielerin aus der im Dashboard gewählten Mannschaft"
                  >
                    {token.label}
                  </div>
                ) : token.team === "opponent" ? (
                  <div className="flex size-11 items-center justify-center rounded-full border-2 border-white bg-red-500 text-[11px] font-black text-white shadow-lg">
                    {token.label}
                  </div>
                ) : token.team === "ball" ? (
                  <div
                    className={[
                      "relative flex shrink-0 items-center justify-center rounded-full shadow-lg",
                      token.attachedTo
                        ? "ring-2 ring-white/80 ring-offset-1 ring-offset-slate-900/20"
                        : "",
                    ].join(" ")}
                    style={{
                      width: 30,
                      height: 30,
                      minWidth: 30,
                      minHeight: 30,
                      fontSize: 25,
                      lineHeight: 1,
                    }}
                    aria-label="Ball"
                  >
                    ⚽
                  </div>
                ) : token.team === "marker" ? (
                  <div
                    className="rounded-full shadow-md"
                    style={{
                      width: 22,
                      height: 22,
                      backgroundColor: "#facc15",
                      border: "3px solid #a16207",
                    }}
                    aria-label="Gelbe Markierung"
                  />
                ) : token.team === "cone" ? (
                  <div
                    style={{
                      width: 0,
                      height: 0,
                      borderLeft: "13px solid transparent",
                      borderRight: "13px solid transparent",
                      borderBottom: "26px solid #f97316",
                      filter:
                        "drop-shadow(0 3px 2px rgba(15,23,42,0.28))",
                    }}
                    aria-label="Oranges Hütchen"
                  />
                ) : token.team === "bench" ? (
                  <div className="relative flex items-center justify-center">
                    {/* einfache braune Holzbank */}
                    <div
                      className="h-5 w-24 rounded-[7px] border-2 border-[#a86422]"
                      style={{
                        background:
                          "linear-gradient(180deg, #efb866 0%, #d58a37 58%, #b96924 100%)",
                        boxShadow:
                          "inset 0 2px 0 rgba(255,255,255,0.38), 0 5px 6px rgba(15,23,42,0.28)",
                      }}
                      aria-label="Holzbank"
                    />

                    {selectedRotatableId === token.id ? (
                      <>
                        <div className="pointer-events-none absolute -top-8 left-1/2 h-8 w-px -translate-x-1/2 bg-slate-950" />
                        <div
                          className="absolute -top-11 left-1/2 z-40 flex size-6 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-white bg-slate-950 text-[12px] font-black text-white shadow-lg active:cursor-grabbing"
                          onPointerDown={(event) =>
                            handleRotationPointerDown(event, token.id)
                          }
                          onPointerMove={(event) =>
                            handleRotationPointerMove(event, token.id)
                          }
                          onPointerUp={handleRotationPointerUp}
                          onPointerCancel={handleRotationPointerUp}
                          title="Bank frei drehen"
                          aria-label="Bank frei drehen"
                        >
                          ↻
                        </div>
                      </>
                    ) : null}
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center">
                    <div
                      className="relative"
                      aria-label="Koordinationsleiter"
                      style={{
                        width: 52,
                        height: 112,
                        filter:
                          "drop-shadow(0 4px 3px rgba(15,23,42,0.30))",
                      }}
                    >
                      {/* dunkle Seitenbänder */}
                      <div
                        className="absolute rounded-full"
                        style={{
                          left: 3,
                          top: 0,
                          width: 5,
                          height: 112,
                          backgroundColor: "#0f172a",
                        }}
                      />
                      <div
                        className="absolute rounded-full"
                        style={{
                          right: 3,
                          top: 0,
                          width: 5,
                          height: 112,
                          backgroundColor: "#0f172a",
                        }}
                      />

                      {/* gelbe Sprossen */}
                      {[8, 26, 44, 62, 80, 98].map((top) => (
                        <div
                          key={top}
                          className="absolute rounded-full"
                          style={{
                            left: 4,
                            top,
                            width: 44,
                            height: 5,
                            backgroundColor: "#facc15",
                            border: "1px solid #a16207",
                          }}
                        />
                      ))}
                    </div>

                    {selectedRotatableId === token.id ? (
                      <>
                        <div className="pointer-events-none absolute -top-8 left-1/2 h-8 w-px -translate-x-1/2 bg-slate-950" />
                        <div
                          className="absolute -top-11 left-1/2 z-40 flex size-6 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-white bg-slate-950 text-[12px] font-black text-white shadow-lg active:cursor-grabbing"
                          onPointerDown={(event) =>
                            handleRotationPointerDown(event, token.id)
                          }
                          onPointerMove={(event) =>
                            handleRotationPointerMove(event, token.id)
                          }
                          onPointerUp={handleRotationPointerUp}
                          onPointerCancel={handleRotationPointerUp}
                          title="Leiter frei drehen"
                          aria-label="Leiter frei drehen"
                        >
                          ↻
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        </section>

        <aside
          data-print-hide="true"
          className="relative z-[100] flex min-h-0 w-[170px] shrink-0 flex-col overflow-hidden border-l border-white/10 bg-slate-950 px-2.5 py-2 pointer-events-auto"
        >
          <div className="px-1 text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
            Taktik
          </div>

          <div className="mt-1.5 rounded-2xl border border-white/10 bg-white/[0.035] p-1.5">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => changeMode("half")}
                className={[
                  "h-8 rounded-lg text-[10px] font-black transition-all",
                  mode === "half"
                    ? "bg-white text-slate-950 shadow-md"
                    : "text-slate-400 hover:bg-white/5 hover:text-white",
                ].join(" ")}
              >
                Halbfeld
              </button>

              <button
                type="button"
                onClick={() => changeMode("full")}
                className={[
                  "h-8 rounded-lg text-[10px] font-black transition-all",
                  mode === "full"
                    ? "bg-white text-slate-950 shadow-md"
                    : "text-slate-400 hover:bg-white/5 hover:text-white",
                ].join(" ")}
              >
                Ganzfeld
              </button>
            </div>

            <button
              type="button"
              onClick={resetBoard}
              title="Aktuelle Ansicht komplett leeren"
              className="mt-1.5 flex h-7 w-full items-center justify-center rounded-lg border border-white/10 text-[9px] font-bold text-slate-400 transition hover:border-white/20 hover:bg-white/5 hover:text-white"
            >
              ↺ Reset
            </button>

          </div>

          <div className="mt-2 px-1 text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
            Werkzeuge
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {[
              ["move", "↖", "Bewegen"],
              ["pass", "⇢", "Pass"],
              ["shot", "➜", "Torwurf"],
              ["run", "··➜", "Laufweg"],
              ["dribble", "〰➜", "Dribbling"],
              ["draw", "✎", "Zeichnen"],
            ].map(([tool, icon, label]) => (
              <button
                key={tool}
                type="button"
                onPointerDown={(event) => {
                  event.preventDefault();
                  setActiveTool(tool as ActiveTool);
                }}
                onClick={() => setActiveTool(tool as ActiveTool)}
                className={[
                  "group flex h-[48px] min-w-0 flex-col items-center justify-center rounded-xl border px-1 transition-all",
                  activeTool === tool
                    ? "border-white/70 bg-white text-slate-950 shadow-lg"
                    : "border-white/10 bg-white/[0.035] text-slate-300 hover:border-white/20 hover:bg-white/[0.07] hover:text-white",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-6 min-w-6 items-center justify-center rounded-lg px-1 text-[16px] font-black leading-none transition",
                    activeTool === tool
                      ? "bg-slate-950/10 text-slate-950"
                      : "bg-white/[0.06] text-white",
                  ].join(" ")}
                >
                  {icon}
                </span>
                <span className="mt-1 w-full truncate text-[8px] font-bold">
                  {label}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center gap-2 px-1">
            <div className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
              Objekte
            </div>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <div className="mt-0.5 px-1 text-[8px] font-semibold text-slate-500">
            {dashboardTeamId
              ? `${teamPlayers.length} Spieler aus Dashboard-Team`
              : "Keine Dashboard-Mannschaft gewählt"}
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => addToken("own")}
              disabled={teamPlayers.length === 0}
              className="flex h-[48px] flex-col items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Spielerin aus der Dashboard-Mannschaft hinzufügen"
              title={
                teamPlayers.length > 0
                  ? "Nächste Spielerin der Dashboard-Mannschaft hinzufügen"
                  : "Im Dashboard zuerst eine Mannschaft auswählen"
              }
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-950 text-[11px] font-black text-white shadow">+</span>
              <span className="mt-1 text-[8px] font-bold">Mein Team</span>
            </button>

            <button
              type="button"
              onClick={() => addToken("opponent")}
              className="flex h-[48px] flex-col items-center justify-center rounded-xl border border-red-300/40 bg-red-500 text-white shadow-sm transition-all hover:bg-red-600"
              aria-label="Gegner hinzufügen"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-red-600 text-[11px] font-black text-white shadow">+</span>
              <span className="mt-1 text-[8px] font-bold text-white">Gast</span>
            </button>

            <button
              type="button"
              onClick={() => addToken("ball")}
              className="flex h-[48px] flex-col items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/[0.06] text-lg leading-none">
                ⚽
              </span>
              <span className="mt-1 text-[8px] font-bold">Ball</span>
            </button>

            <button
              type="button"
              onClick={() => addToken("marker")}
              className="flex h-[48px] flex-col items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/[0.06] text-base font-black text-yellow-300">
                ●
              </span>
              <span className="mt-1 text-[8px] font-bold">Markierung</span>
            </button>

            <button
              type="button"
              onClick={() => addToken("cone")}
              className="flex h-[48px] flex-col items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/[0.06] text-base font-black text-orange-400">
                ▲
              </span>
              <span className="mt-1 text-[8px] font-bold">Hütchen</span>
            </button>

            <button
              type="button"
              onClick={() => addToken("bench")}
              className="flex h-[48px] flex-col items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/[0.06] text-base font-black text-amber-300">
                ▭
              </span>
              <span className="mt-1 text-[8px] font-bold">Bank</span>
            </button>

            <button
              type="button"
              onClick={() => addToken("ladder")}
              className="flex h-[48px] flex-col items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/[0.06] text-base font-black text-yellow-300">
                ▥
              </span>
              <span className="mt-1 text-[8px] font-bold leading-tight">
                Leiter
              </span>
            </button>
          </div>

          <div className="mt-auto pt-1.5">
            <button
              type="button"
              onPointerDown={(event) => {
                event.preventDefault();
                setActiveTool("delete");
              }}
              onClick={() => setActiveTool("delete")}
              style={{ transform: "none" }}
              className={[
                "flex h-9 w-full items-center justify-center gap-2 rounded-xl border text-[10px] font-black transition-all",
                activeTool === "delete"
                  ? "border-red-300 bg-red-500 text-white shadow-lg"
                  : "border-red-400/20 bg-red-500/[0.06] text-red-300 hover:border-red-300/40 hover:bg-red-500/[0.12]",
              ].join(" ")}
              title="Löschen aktivieren"
            >
              <span className="text-base leading-none">⌫</span>
              Löschen
            </button>
          </div>
        </aside>
      </main>

      {playLibraryOpen ? (
        <div
          data-print-hide="true"
          className="fixed inset-0 z-[2147483646] flex items-center justify-center bg-slate-950/55 p-6 backdrop-blur-sm"
          onPointerDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              setPlayLibraryOpen(false);
            }
          }}
        >
          <div className="flex max-h-[78vh] w-full max-w-[680px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                  Handball KPI
                </div>
                <div className="mt-1 text-lg font-black">
                  Spielzugbibliothek
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setPlayLibraryOpen(false)
                }
                className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-lg font-black text-slate-300 hover:bg-white/[0.08] hover:text-white"
                aria-label="Spielzugbibliothek schließen"
              >
                ×
              </button>
            </div>

            <div className="border-b border-white/10 p-5">
              <div className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                Aktuellen Spielzug speichern
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={playName}
                  onChange={(event) =>
                    setPlayName(
                      event.target.value,
                    )
                  }
                  placeholder="z. B. Kreuzung RL/RM"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-bold text-white outline-none placeholder:text-slate-500 focus:border-white/30"
                />

                <button
                  type="button"
                  onClick={
                    saveCurrentPlayToDatabase
                  }
                  disabled={
                    !recordedPlay ||
                    savingPlay
                  }
                  className="h-11 rounded-xl bg-white px-4 text-xs font-black text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingPlay
                    ? "Speichert…"
                    : "Speichern"}
                </button>
              </div>

              {playLibraryMessage ? (
                <div className="mt-2 text-xs font-semibold text-slate-300">
                  {playLibraryMessage}
                </div>
              ) : null}

              {videoExportStatus ? (
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-blue-400/20 bg-blue-400/10 px-3 py-2 text-[11px] font-bold text-blue-100">
                  <span className="flex-1">
                    {videoExportStatus}
                  </span>

                  {pendingMp4Export ? (
                    <button
                      type="button"
                      onClick={() => {
                        void savePendingMp4Export();
                      }}
                      className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[10px] font-black text-slate-950 transition hover:bg-slate-200"
                    >
                      MP4 speichern
                    </button>
                  ) : pendingWebmFallback ? (
                    <button
                      type="button"
                      onClick={() => {
                        void savePendingWebmFallback();
                      }}
                      className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[10px] font-black text-slate-950 transition hover:bg-slate-200"
                    >
                      WebM speichern
                    </button>
                  ) : null}
                </div>
              ) : null}

            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
                  Gespeicherte Spielzüge
                </div>

                <button
                  type="button"
                  onClick={loadSavedPlays}
                  className="text-[10px] font-black text-slate-400 hover:text-white"
                >
                  ↻ Aktualisieren
                </button>
              </div>

              {loadingSavedPlays ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-sm font-semibold text-slate-400">
                  Spielzüge werden geladen …
                </div>
              ) : savedPlays.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">
                  Noch keine Spielzüge gespeichert.
                </div>
              ) : (
                <div className="space-y-2">
                  {savedPlays.map(
                    (savedPlay) => (
                      <div
                        key={savedPlay.id}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-left transition hover:border-white/20 hover:bg-white/[0.07]"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-black text-white">
                            {savedPlay.name}
                          </div>
                          <div className="mt-1 text-[10px] font-semibold text-slate-500">
                            {savedPlay.mode ===
                            "half"
                              ? "Halbfeld"
                              : "Ganzfeld"}
                            {" · "}
                            {new Date(
                              savedPlay.updated_at,
                            ).toLocaleString(
                              "de-DE",
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void saveRecordingAsVideo(
                                savedPlay,
                              );
                            }}
                            disabled={isExportingVideo}
                            className="flex h-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] px-3 text-[10px] font-black text-white transition hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-40"
                            title={`${savedPlay.name} als Video exportieren`}
                          >
                            {isExportingVideo
                              ? videoExportProgress !== null
                                ? `${videoExportProgress}%`
                                : "Export…"
                              : "⬇ Export"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              loadPlayIntoBoard(
                                savedPlay,
                              )
                            }
                            className="flex h-8 items-center justify-center rounded-lg bg-white px-3 text-[10px] font-black text-slate-950 transition hover:bg-slate-200"
                            title={`${savedPlay.name} öffnen`}
                          >
                            Öffnen
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              void deleteSavedPlay(
                                savedPlay,
                              );
                            }}
                            className="flex h-8 items-center justify-center rounded-lg border border-red-400/30 bg-red-500/10 px-3 text-[10px] font-black text-red-300 transition hover:bg-red-500/20 hover:text-red-200"
                            title={`${savedPlay.name} löschen`}
                          >
                            🗑 Löschen
                          </button>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <button
        data-print-hide="true"
        data-ipad-bottom-action="true"
        type="button"
        onClick={() => {
          setParallelMode((current) => {
            const next = !current;

            if (next) {
              parallelPhaseStartTokensRef.current =
                tokens.map((token) => ({
                  ...token,
                }));
            } else {
              clearParallelSelection();
              parallelPhaseStartTokensRef.current =
                null;
            }

            return next;
          });
          setActiveTool("move");
          setSelectedRotatableId(null);
        }}
        disabled={isPlaying}
        className={[
          "flex h-10 w-[112px] items-center justify-center rounded-xl px-2 text-[11px] font-black text-white shadow-xl ring-1 ring-white/10 transition",
          parallelMode
            ? "bg-emerald-600 hover:bg-emerald-500"
            : "bg-slate-950 hover:bg-slate-800",
          isPlaying
            ? "cursor-not-allowed opacity-40"
            : "",
        ].join(" ")}
        style={{
          position: "fixed",
          right: 502,
          bottom: 2,
          zIndex: 2147483647,
        }}
        title={
          parallelMode
            ? "Parallelbewegung beenden"
            : "Parallelphase mit eigenen Zielpunkten erstellen"
        }
      >
        {parallelMode
          ? `✓ Parallel (${parallelSelectedIds.length})`
          : "⇉ Parallelphase"}
      </button>

      <button
        data-print-hide="true"
        data-ipad-bottom-action="true"
        type="button"
        onClick={
          isRecording
            ? stopRecording
            : startRecording
        }
        disabled={isPlaying}
        className={[
          "flex h-10 w-[96px] items-center justify-center rounded-xl px-2 text-[11px] font-black text-white shadow-xl ring-1 ring-white/10 transition",
          isRecording
            ? "bg-red-600 hover:bg-red-500"
            : "bg-slate-950 hover:bg-slate-800",
          isPlaying
            ? "cursor-not-allowed opacity-40"
            : "",
        ].join(" ")}
        style={{
          position: "fixed",
          right: 286,
          bottom: 2,
          zIndex: 2147483647,
        }}
        title={
          isRecording
            ? "Aufnahme stoppen"
            : "Spielzug aufnehmen"
        }
      >
        {isRecording ? "■ Stop" : "● Aufnahme"}
      </button>

      <button
        data-print-hide="true"
        data-ipad-bottom-action="true"
        type="button"
        onClick={() => {
          // Kein natives disabled verwenden:
          // Sonst kann Browser-/Global-CSS den Pause-Button
          // während der Wiedergabe optisch ausgrauen.
          if (!recordedPlay || isRecording) {
            return;
          }

          if (!isPlaying) {
            playRecording();
            return;
          }

          if (isPaused) {
            resumePlayback();
            return;
          }

          pausePlayback();
        }}
        aria-disabled={!recordedPlay || isRecording}
        className="flex h-10 w-[96px] items-center justify-center rounded-xl px-2 text-[11px] font-black shadow-xl ring-1 ring-white/10 transition"
        style={{
          position: "fixed",
          right: 182,
          bottom: 2,
          zIndex: 2147483647,
          backgroundColor:
            isPlaying && !isPaused
              ? "#f97316"
              : !recordedPlay || isRecording
                ? "#334155"
                : "#020617",
          color:
            isPlaying && !isPaused
              ? "#ffffff"
              : !recordedPlay || isRecording
                ? "#94a3b8"
                : "#ffffff",
          opacity:
            isPlaying && !isPaused
              ? 1
              : !recordedPlay || isRecording
                ? 0.4
                : 1,
          cursor:
            !recordedPlay || isRecording
              ? "not-allowed"
              : "pointer",
        }}
        title={
          !isPlaying
            ? "Aufgenommenen Spielzug abspielen"
            : isPaused
              ? "Spielzug fortsetzen"
              : "Spielzug pausieren"
        }
      >
        {!isPlaying
          ? "▶ Abspielen"
          : isPaused
            ? "▶ Weiter"
            : "⏸ Pause"}
      </button>

      <button
        data-print-hide="true"
        data-ipad-bottom-action="true"
        type="button"
        onClick={openPlayLibrary}
        className="flex h-10 w-[104px] items-center justify-center rounded-xl bg-slate-950 px-2 text-[11px] font-black text-white shadow-xl ring-1 ring-white/10 transition hover:bg-slate-800"
        style={{
          position: "fixed",
          right: 390,
          bottom: 2,
          zIndex: 2147483647,
        }}
        title="Spielzüge speichern und öffnen"
      >
        💾 Spielzüge
      </button>

      {parallelMode ? (
        <div
          data-print-hide="true"
          data-ipad-parallel-helper="true"
          className="fixed bottom-14 right-[182px] z-[2147483647] flex items-center gap-2 rounded-xl border border-emerald-300/30 bg-slate-950/95 px-3 py-2 text-[11px] font-bold text-white shadow-xl"
        >
          <span>
            1. Spieler markieren · 2. jeden zum Ziel ziehen
          </span>
          <button
            type="button"
            onClick={applyParallelPhase}
            disabled={
              parallelSelectedIds.length === 0 ||
              isPlaying
            }
            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-black text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ✓ Phase übernehmen
          </button>
          <button
            type="button"
            onClick={clearParallelSelection}
            className="rounded-lg border border-white/15 px-2 py-1.5 font-black text-slate-300 hover:bg-white/10"
            title="Auswahl aufheben"
          >
            Auswahl löschen
          </button>
        </div>
      ) : null}

      <button
        data-print-hide="true"
        data-ipad-bottom-action="true"
        type="button"
        onClick={() => window.print()}
        className="flex h-10 items-center rounded-xl bg-slate-950 px-4 text-xs font-black text-white shadow-xl ring-1 ring-white/10 transition hover:bg-slate-800"
        style={{
          position: "fixed",
          left: 112,
          bottom: 2,
          zIndex: 2147483647,
        }}
        title="Aktuelle Taktik drucken"
      >
        🖨 Drucken
      </button>

      <Link
        data-print-hide="true"
        data-ipad-bottom-action="true"
        href="/dashboard"
        className="flex h-10 items-center rounded-xl bg-slate-950 px-4 text-xs font-black text-white shadow-xl ring-1 ring-white/10 transition hover:bg-slate-800"
        style={{
          position: "fixed",
          left: 12,
          bottom: 2,
          zIndex: 2147483647,
        }}
      >
        ← Zurück
      </Link>
    </div>
  );
}

function TacticalArrowLayer({
  arrows,
  draftArrow,
  freehandStrokes,
  draftStroke,
  deleteMode,
  onDeleteArrow,
  onDeleteStroke,
}: {
  arrows: TacticalArrow[];
  draftArrow: TacticalArrow | null;
  freehandStrokes: FreehandStroke[];
  draftStroke: FreehandStroke | null;
  deleteMode: boolean;
  onDeleteArrow: (id: string) => void;
  onDeleteStroke: (id: string) => void;
}) {
  const visible = draftArrow ? [...arrows, draftArrow] : arrows;
  const visibleStrokes = draftStroke
    ? [...freehandStrokes, draftStroke]
    : freehandStrokes;

  function freehandPath(points: DrawingPoint[]) {
    if (points.length === 0) return "";

    if (points.length === 1) {
      return `M ${points[0].x} ${points[0].y}`;
    }

    let d = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length - 1; i++) {
      const current = points[i];
      const next = points[i + 1];
      const midX = (current.x + next.x) / 2;
      const midY = (current.y + next.y) / 2;
      d += ` Q ${current.x} ${current.y} ${midX} ${midY}`;
    }

    const last = points[points.length - 1];
    d += ` L ${last.x} ${last.y}`;
    return d;
  }

  function zigzagPath(arrow: TacticalArrow) {
    const dx = arrow.x2 - arrow.x1;
    const dy = arrow.y2 - arrow.y1;
    const length = Math.hypot(dx, dy);
    if (length < 0.01) return `M ${arrow.x1} ${arrow.y1}`;

    const ux = dx / length;
    const uy = dy / length;
    const px = -uy;
    const py = ux;
    const segments = Math.max(7, Math.floor(length / 2.8));
    const amplitude = 1.0;
    const points = [`M ${arrow.x1} ${arrow.y1}`];

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const side = i % 2 === 0 ? -1 : 1;
      points.push(
        `L ${arrow.x1 + dx * t + px * amplitude * side} ${arrow.y1 + dy * t + py * amplitude * side}`,
      );
    }
    points.push(`L ${arrow.x2} ${arrow.y2}`);
    return points.join(" ");
  }

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={[
        "absolute inset-0 z-10 h-full w-full",
        deleteMode ? "pointer-events-auto cursor-pointer" : "pointer-events-none",
      ].join(" ")}
      aria-hidden={!deleteMode}
    >
      <defs>
        <marker id="arrowHead" markerWidth="7" markerHeight="7" refX="6.2" refY="3.5" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="#0f172a" />
        </marker>
      </defs>

      {visibleStrokes.map((stroke) => {
        const d = freehandPath(stroke.points);
        const isDraft = stroke.id === draftStroke?.id;

        const handleDeleteStroke = (event: ReactPointerEvent<SVGPathElement>) => {
          if (!deleteMode || isDraft) return;
          event.preventDefault();
          event.stopPropagation();
          onDeleteStroke(stroke.id);
        };

        return (
          <g key={stroke.id}>
            <path
              d={d}
              fill="none"
              stroke="#0f172a"
              strokeWidth={2.2}
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {deleteMode && !isDraft ? (
              <path
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth={10}
                vectorEffect="non-scaling-stroke"
                pointerEvents="stroke"
                onPointerDown={handleDeleteStroke}
              />
            ) : null}
          </g>
        );
      })}

      {visible.map((arrow) => {
        const common = {
          fill: "none",
          stroke: "#0f172a",
          strokeWidth: 2.0,
          vectorEffect: "non-scaling-stroke" as const,
          markerEnd: "url(#arrowHead)",
          strokeLinecap: "round" as const,
          strokeLinejoin: "round" as const,
        };

        const dash =
          arrow.type === "pass"
            ? "6 4"
            : arrow.type === "run"
              ? "0.1 7"
              : undefined;

        const handleDelete = (event: ReactPointerEvent<SVGElement>) => {
          if (!deleteMode || arrow.id === draftArrow?.id) return;
          event.preventDefault();
          event.stopPropagation();
          onDeleteArrow(arrow.id);
        };

        if (arrow.type === "dribble") {
          const d = zigzagPath(arrow);
          return (
            <g key={arrow.id}>
              <path d={d} {...common} />
              {deleteMode && arrow.id !== draftArrow?.id ? (
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={8}
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="stroke"
                  onPointerDown={handleDelete}
                />
              ) : null}
            </g>
          );
        }

        return (
          <g key={arrow.id}>
            <line
              x1={arrow.x1}
              y1={arrow.y1}
              x2={arrow.x2}
              y2={arrow.y2}
              {...common}
              strokeDasharray={dash}
            />
            {deleteMode && arrow.id !== draftArrow?.id ? (
              <line
                x1={arrow.x1}
                y1={arrow.y1}
                x2={arrow.x2}
                y2={arrow.y2}
                stroke="transparent"
                strokeWidth={8}
                vectorEffect="non-scaling-stroke"
                pointerEvents="stroke"
                onPointerDown={handleDelete}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

function ToolButton({
  icon,
  label,
  active = false,
  disabled = false,
}: {
  icon: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={[
        "flex h-[62px] flex-col items-center justify-center rounded-xl border text-center",
        active
          ? "border-white bg-white text-slate-950"
          : disabled
            ? "border-white/10 bg-white/5 text-slate-600"
            : "border-white/10 bg-white/5 text-white",
      ].join(" ")}
    >
      <span className="text-lg font-black leading-none">
        {icon}
      </span>

      <span className="mt-1 text-[9px] font-black">
        {label}
      </span>
    </button>
  );
}

function PaletteItem({
  icon,
  label,
  disabled = false,
  onClick,
  tileClassName = "",
  iconClassName = "",
  ariaLabel,
}: {
  icon: string;
  label: string;
  disabled?: boolean;
  onClick?: () => void;
  tileClassName?: string;
  iconClassName?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel || label}
      title={ariaLabel || label}
      className={[
        "flex h-12 w-full items-center justify-center gap-2 rounded-xl border px-2 transition",
        disabled
          ? "border-white/5 bg-white/5 text-slate-600"
          : tileClassName ||
            "border-white/5 bg-white/10 text-white hover:bg-white/15",
      ].join(" ")}
    >
      {icon ? (
        <span
          className={[
            "flex size-7 items-center justify-center text-sm font-black",
            label ? "rounded-lg bg-white/10" : "",
            iconClassName,
          ].join(" ")}
        >
          {icon}
        </span>
      ) : null}

      {label ? (
        <span className="text-[9px] font-black">
          {label}
        </span>
      ) : null}
    </button>
  );
}

function HalfCourtLines() {
  return (
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="halfCourtClipBlue">
          <rect
            x="8"
            y="8"
            width="984"
            height="984"
          />
        </clipPath>
      </defs>

      {/* Grundfläche: Halbspielfeld 20 x 20 m */}
      <rect
        x="8"
        y="8"
        width="984"
        height="984"
        fill="#9fd6f6"
        stroke="#0f172a"
        strokeWidth="4"
      />

      <g clipPath="url(#halfCourtClipBlue)">
        {/* Bereich zwischen 6 m und 9 m */}
        <path
          d="
            M8 190
            A450 450 0 0 0 425 462
            L575 462
            A450 450 0 0 0 992 190
            L992 8
            L8 8
            Z
          "
          fill="#d7dbe0"
        />

        {/* 6-m-Torraum */}
        <path
          d="
            M125 8
            A300 300 0 0 0 425 308
            L575 308
            A300 300 0 0 0 875 8
            L875 8
            L125 8
            Z
          "
          fill="#1267b1"
        />

        {/* 6-m-Linie */}
        <path
          d="
            M125 8
            A300 300 0 0 0 425 308
            L575 308
            A300 300 0 0 0 875 8
          "
          fill="none"
          stroke="#0f172a"
          strokeWidth="5"
        />

        {/* 9-m-Linie */}
        <path
          d="
            M8 190
            A450 450 0 0 0 425 462
            L575 462
            A450 450 0 0 0 992 190
          "
          fill="none"
          stroke="#0f172a"
          strokeWidth="4"
          strokeDasharray="18 14"
        />

        {/* 7-m-Linie */}
        <line
          x1="475"
          y1="358"
          x2="525"
          y2="358"
          stroke="#0f172a"
          strokeWidth="5"
        />

        {/* 4-m-Torwartlinie */}
        <line
          x1="492"
          y1="208"
          x2="508"
          y2="208"
          stroke="#ffffff"
          strokeWidth="4"
        />
      </g>

      {/* Tor: 3 m breit */}
      <rect
        x="425"
        y="0"
        width="150"
        height="24"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="4"
      />

      <line x1="437" y1="0" x2="437" y2="24" stroke="#0f172a" strokeWidth="3" />
      <line x1="461" y1="0" x2="461" y2="24" stroke="#0f172a" strokeWidth="3" />
      <line x1="485" y1="0" x2="485" y2="24" stroke="#0f172a" strokeWidth="3" />
      <line x1="509" y1="0" x2="509" y2="24" stroke="#0f172a" strokeWidth="3" />
      <line x1="533" y1="0" x2="533" y2="24" stroke="#0f172a" strokeWidth="3" />
      <line x1="557" y1="0" x2="557" y2="24" stroke="#0f172a" strokeWidth="3" />
    </svg>
  );
}

function FullCourtLines() {
  return (
    <svg
      viewBox="0 0 2000 1000"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="fullCourtClipBlue">
          <rect
            x="8"
            y="8"
            width="1984"
            height="984"
          />
        </clipPath>
      </defs>

      <rect
        x="8"
        y="8"
        width="1984"
        height="984"
        fill="#9fd6f6"
        stroke="#0f172a"
        strokeWidth="4"
      />

      <g clipPath="url(#fullCourtClipBlue)">
        {/* Linker grauer 9-m-Bereich */}
        <path
          d="
            M8 8
            L190 8
            A450 450 0 0 1 462 425
            L462 575
            A450 450 0 0 1 190 992
            L8 992
            Z
          "
          fill="#d7dbe0"
        />

        {/* Rechter grauer 9-m-Bereich */}
        <path
          d="
            M1992 8
            L1810 8
            A450 450 0 0 0 1538 425
            L1538 575
            A450 450 0 0 0 1810 992
            L1992 992
            Z
          "
          fill="#d7dbe0"
        />

        {/* Linker 6-m-Raum */}
        <path
          d="
            M8 125
            A300 300 0 0 1 308 425
            L308 575
            A300 300 0 0 1 8 875
            Z
          "
          fill="#1267b1"
        />

        {/* Rechter 6-m-Raum */}
        <path
          d="
            M1992 125
            A300 300 0 0 0 1692 425
            L1692 575
            A300 300 0 0 0 1992 875
            Z
          "
          fill="#1267b1"
        />

        {/* 6-m-Linien */}
        <path
          d="
            M8 125
            A300 300 0 0 1 308 425
            L308 575
            A300 300 0 0 1 8 875
          "
          fill="none"
          stroke="#0f172a"
          strokeWidth="5"
        />

        <path
          d="
            M1992 125
            A300 300 0 0 0 1692 425
            L1692 575
            A300 300 0 0 0 1992 875
          "
          fill="none"
          stroke="#0f172a"
          strokeWidth="5"
        />

        {/* 9-m-Linien */}
        <path
          d="
            M190 8
            A450 450 0 0 1 462 425
            L462 575
            A450 450 0 0 1 190 992
          "
          fill="none"
          stroke="#0f172a"
          strokeWidth="4"
          strokeDasharray="18 14"
        />

        <path
          d="
            M1810 8
            A450 450 0 0 0 1538 425
            L1538 575
            A450 450 0 0 0 1810 992
          "
          fill="none"
          stroke="#0f172a"
          strokeWidth="4"
          strokeDasharray="18 14"
        />

        {/* Mittellinie */}
        <line
          x1="1000"
          y1="8"
          x2="1000"
          y2="992"
          stroke="#0f172a"
          strokeWidth="4"
        />

        <circle
          cx="1000"
          cy="500"
          r="55"
          fill="none"
          stroke="#0f172a"
          strokeWidth="4"
        />

        {/* 7-m-Linien */}
        <line
          x1="358"
          y1="475"
          x2="358"
          y2="525"
          stroke="#0f172a"
          strokeWidth="5"
        />

        <line
          x1="1642"
          y1="475"
          x2="1642"
          y2="525"
          stroke="#0f172a"
          strokeWidth="5"
        />

        {/* 4-m-Torwartlinien */}
        <line
          x1="208"
          y1="492"
          x2="208"
          y2="508"
          stroke="#ffffff"
          strokeWidth="4"
        />

        <line
          x1="1792"
          y1="492"
          x2="1792"
          y2="508"
          stroke="#ffffff"
          strokeWidth="4"
        />
      </g>

      {/* Tore links / rechts */}
      <rect
        x="0"
        y="425"
        width="24"
        height="150"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="4"
      />

      <rect
        x="1976"
        y="425"
        width="24"
        height="150"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="4"
      />
    </svg>
  );
}
