import {
  getPendingOfflineEvents,
  markOfflineEventFailed,
  markOfflineEventPending,
  markOfflineEventSynced,
  markOfflineEventSyncing,
  resetStuckSyncingEvents,
  type OfflineMatchEvent,
} from "@/lib/offline-db";

import { supabase } from "@/lib/supabase";

type SyncedMatchEventRow = {
  id: string;
};

export type LiveEventSyncStatus =
  | "idle"
  | "offline"
  | "syncing"
  | "success"
  | "error";

export type LiveEventSyncProgress = {
  status: LiveEventSyncStatus;
  total: number;
  completed: number;
  failed: number;
  currentEvent?: OfflineMatchEvent;
};

export type LiveEventSyncResult = {
  status: LiveEventSyncStatus;
  total: number;
  synced: number;
  failed: number;
};

type SyncPendingEventsOptions = {
  matchId?: string;
  onProgress?: (
    progress: LiveEventSyncProgress,
  ) => void;
};

let activeSyncPromise:
  | Promise<LiveEventSyncResult>
  | null = null;

export function isBrowserOnline(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }

  return navigator.onLine;
}

export async function syncPendingLiveEvents(
  options: SyncPendingEventsOptions = {},
): Promise<LiveEventSyncResult> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = runPendingEventSync(
    options,
  ).finally(() => {
    activeSyncPromise = null;
  });

  return activeSyncPromise;
}

async function runPendingEventSync(
  options: SyncPendingEventsOptions,
): Promise<LiveEventSyncResult> {
  if (!isBrowserOnline()) {
    return finishSync(options, {
      status: "offline",
      total: 0,
      synced: 0,
      failed: 0,
    });
  }

  try {
    await resetStuckSyncingEvents();

    const allPendingEvents =
      await getPendingOfflineEvents();

    const pendingEvents = options.matchId
      ? allPendingEvents.filter(
          (event) =>
            event.matchId === options.matchId,
        )
      : allPendingEvents;

    if (pendingEvents.length === 0) {
      return finishSync(options, {
        status: "success",
        total: 0,
        synced: 0,
        failed: 0,
      });
    }

    let synced = 0;
    let failed = 0;

    options.onProgress?.({
      status: "syncing",
      total: pendingEvents.length,
      completed: 0,
      failed: 0,
    });

    for (const event of pendingEvents) {
      if (!isBrowserOnline()) {
        await markOfflineEventPending(
          event.localId,
        );

        return finishSync(options, {
          status: "offline",
          total: pendingEvents.length,
          synced,
          failed,
        });
      }

      options.onProgress?.({
        status: "syncing",
        total: pendingEvents.length,
        completed: synced + failed,
        failed,
        currentEvent: event,
      });

      const result =
        await syncSingleLiveEvent(event);

      if (result === "synced") {
        synced += 1;
      } else if (result === "failed") {
        failed += 1;
      } else {
        return finishSync(options, {
          status: "offline",
          total: pendingEvents.length,
          synced,
          failed,
        });
      }

      options.onProgress?.({
        status: "syncing",
        total: pendingEvents.length,
        completed: synced + failed,
        failed,
        currentEvent: event,
      });
    }

    return finishSync(options, {
      status:
        failed > 0 ? "error" : "success",
      total: pendingEvents.length,
      synced,
      failed,
    });
  } catch {
    /*
     * Netzwerkfehler dürfen die Live-Erfassung nicht
     * unterbrechen. Die Events bleiben in IndexedDB
     * und werden beim nächsten Online-Versuch erneut
     * synchronisiert.
     */
    return finishSync(options, {
      status: "offline",
      total: 0,
      synced: 0,
      failed: 0,
    });
  }
}

type SingleSyncResult =
  | "synced"
  | "offline"
  | "failed";

export async function syncSingleLiveEvent(
  event: OfflineMatchEvent,
): Promise<SingleSyncResult> {
  if (!isBrowserOnline()) {
    await markOfflineEventPending(
      event.localId,
    );

    return "offline";
  }

  await markOfflineEventSyncing(
    event.localId,
  );

  try {
    const { data, error } = await supabase
      .from("match_events")
      .insert({
        client_event_id: event.localId,
        match_id: event.matchId,
        player_id: event.playerId,
        event_type: event.eventType,
        minute: event.minute,
        match_second: event.matchSecond,
        value: event.value,
      })
      .select("id")
      .single<SyncedMatchEventRow>();

    if (!error && data?.id) {
      await markOfflineEventSynced(
        event.localId,
        data.id,
      );

      return "synced";
    }

    if (error?.code === "23505") {
      const existingServerId =
        await findExistingServerEventId(
          event.localId,
        );

      if (existingServerId) {
        await markOfflineEventSynced(
          event.localId,
          existingServerId,
        );

        return "synced";
      }
    }

    if (isNetworkErrorMessage(error?.message)) {
      await markOfflineEventPending(
        event.localId,
      );

      return "offline";
    }

    await markOfflineEventFailed(
      event.localId,
      error?.message ??
        "Das Live-Ereignis konnte nicht synchronisiert werden.",
    );

    return "failed";
  } catch {
    /*
     * fetch() kann bei einem abrupten Verbindungsabbruch
     * eine TypeError-Exception werfen, statt einen
     * Supabase-Fehler zurückzugeben.
     */
    await markOfflineEventPending(
      event.localId,
    );

    return "offline";
  }
}

async function findExistingServerEventId(
  clientEventId: string,
): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from("match_events")
      .select("id")
      .eq(
        "client_event_id",
        clientEventId,
      )
      .maybeSingle<SyncedMatchEventRow>();

    if (error || !data?.id) {
      return null;
    }

    return data.id;
  } catch {
    return null;
  }
}

function finishSync(
  options: SyncPendingEventsOptions,
  result: LiveEventSyncResult,
): LiveEventSyncResult {
  options.onProgress?.({
    status: result.status,
    total: result.total,
    completed:
      result.synced + result.failed,
    failed: result.failed,
  });

  return result;
}

function isNetworkErrorMessage(
  message?: string,
): boolean {
  if (!message) {
    return false;
  }

  const normalizedMessage =
    message.toLowerCase();

  return (
    normalizedMessage.includes(
      "failed to fetch",
    ) ||
    normalizedMessage.includes(
      "networkerror",
    ) ||
    normalizedMessage.includes(
      "network request failed",
    ) ||
    normalizedMessage.includes(
      "load failed",
    )
  );
}
