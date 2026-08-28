import {
  openDB,
  type DBSchema,
  type IDBPDatabase,
} from "idb";

export type OfflineEventStatus =
  | "pending"
  | "syncing"
  | "synced"
  | "failed";

export type OfflineMatchEvent = {
  localId: string;
  serverId?: string;

  matchId: string;
  playerId: string;
  eventType: string;

  minute: number;
  matchSecond: number;
  value: number;

  status: OfflineEventStatus;
  createdAt: string;
  updatedAt: string;

  errorMessage?: string;
};

interface HandballOfflineDatabase extends DBSchema {
  matchEvents: {
    key: string;
    value: OfflineMatchEvent;
    indexes: {
      "by-match-id": string;
      "by-status": OfflineEventStatus;
      "by-created-at": string;
    };
  };
}

const DATABASE_NAME = "handball-kpi-offline";
const DATABASE_VERSION = 1;
const EVENT_STORE = "matchEvents";

let databasePromise:
  | Promise<IDBPDatabase<HandballOfflineDatabase>>
  | null = null;

function getDatabase(): Promise<
  IDBPDatabase<HandballOfflineDatabase>
> {
  if (typeof window === "undefined") {
    throw new Error(
      "IndexedDB ist nur im Browser verfügbar.",
    );
  }

  if (!databasePromise) {
    databasePromise =
      openDB<HandballOfflineDatabase>(
        DATABASE_NAME,
        DATABASE_VERSION,
        {
          upgrade(database) {
            if (
              database.objectStoreNames.contains(
                EVENT_STORE,
              )
            ) {
              return;
            }

            const eventStore =
              database.createObjectStore(
                EVENT_STORE,
                {
                  keyPath: "localId",
                },
              );

            eventStore.createIndex(
              "by-match-id",
              "matchId",
            );

            eventStore.createIndex(
              "by-status",
              "status",
            );

            eventStore.createIndex(
              "by-created-at",
              "createdAt",
            );
          },
        },
      );
  }

  return databasePromise;
}

export function createLocalEventId(): string {
  if (
    typeof crypto !== "undefined" &&
    "randomUUID" in crypto
  ) {
    return crypto.randomUUID();
  }

  return [
    Date.now().toString(36),
    Math.random().toString(36).slice(2),
    Math.random().toString(36).slice(2),
  ].join("-");
}

export async function saveOfflineEvent(
  event: OfflineMatchEvent,
): Promise<void> {
  const database = await getDatabase();

  await database.put(EVENT_STORE, event);
}

export async function createOfflineEvent(
  event: {
    localId?: string;
    matchId: string;
    playerId: string;
    eventType: string;
    minute: number;
    matchSecond: number;
    value?: number;
  },
): Promise<OfflineMatchEvent> {
  const now = new Date().toISOString();

  const offlineEvent: OfflineMatchEvent = {
    localId:
      event.localId ?? createLocalEventId(),

    matchId: event.matchId,
    playerId: event.playerId,
    eventType: event.eventType,

    minute: event.minute,
    matchSecond: event.matchSecond,
    value: event.value ?? 1,

    status: "pending",
    createdAt: now,
    updatedAt: now,
  };

  await saveOfflineEvent(offlineEvent);

  return offlineEvent;
}

export async function getOfflineEvent(
  localId: string,
): Promise<OfflineMatchEvent | undefined> {
  const database = await getDatabase();

  return database.get(EVENT_STORE, localId);
}

export async function getAllOfflineEvents(): Promise<
  OfflineMatchEvent[]
> {
  const database = await getDatabase();

  const events =
    await database.getAll(EVENT_STORE);

  return sortEvents(events);
}

export async function getOfflineEventsForMatch(
  matchId: string,
): Promise<OfflineMatchEvent[]> {
  const database = await getDatabase();

  const events = await database.getAllFromIndex(
    EVENT_STORE,
    "by-match-id",
    matchId,
  );

  return sortEvents(events);
}

export async function getOfflineEventsByStatus(
  status: OfflineEventStatus,
): Promise<OfflineMatchEvent[]> {
  const database = await getDatabase();

  const events = await database.getAllFromIndex(
    EVENT_STORE,
    "by-status",
    status,
  );

  return sortEvents(events);
}

export async function getPendingOfflineEvents(): Promise<
  OfflineMatchEvent[]
> {
  const pendingEvents =
    await getOfflineEventsByStatus("pending");

  const failedEvents =
    await getOfflineEventsByStatus("failed");

  return sortEvents([
    ...pendingEvents,
    ...failedEvents,
  ]);
}

export async function countPendingOfflineEvents(
  matchId?: string,
): Promise<number> {
  const events = matchId
    ? await getOfflineEventsForMatch(matchId)
    : await getAllOfflineEvents();

  return events.filter(
    (event) =>
      event.status === "pending" ||
      event.status === "syncing" ||
      event.status === "failed",
  ).length;
}

export async function updateOfflineEventStatus(
  localId: string,
  status: OfflineEventStatus,
  options?: {
    serverId?: string;
    errorMessage?: string;
  },
): Promise<OfflineMatchEvent | null> {
  const database = await getDatabase();

  const existingEvent = await database.get(
    EVENT_STORE,
    localId,
  );

  if (!existingEvent) {
    return null;
  }

  const updatedEvent: OfflineMatchEvent = {
    ...existingEvent,
    status,
    updatedAt: new Date().toISOString(),
  };

  if (options?.serverId !== undefined) {
    updatedEvent.serverId =
      options.serverId;
  }

  if (options?.errorMessage !== undefined) {
    updatedEvent.errorMessage =
      options.errorMessage;
  } else if (status !== "failed") {
    delete updatedEvent.errorMessage;
  }

  await database.put(
    EVENT_STORE,
    updatedEvent,
  );

  return updatedEvent;
}

export async function markOfflineEventPending(
  localId: string,
): Promise<OfflineMatchEvent | null> {
  return updateOfflineEventStatus(
    localId,
    "pending",
  );
}

export async function markOfflineEventSyncing(
  localId: string,
): Promise<OfflineMatchEvent | null> {
  return updateOfflineEventStatus(
    localId,
    "syncing",
  );
}

export async function markOfflineEventSynced(
  localId: string,
  serverId: string,
): Promise<OfflineMatchEvent | null> {
  return updateOfflineEventStatus(
    localId,
    "synced",
    {
      serverId,
    },
  );
}

export async function markOfflineEventFailed(
  localId: string,
  errorMessage: string,
): Promise<OfflineMatchEvent | null> {
  return updateOfflineEventStatus(
    localId,
    "failed",
    {
      errorMessage,
    },
  );
}

export async function deleteOfflineEvent(
  localId: string,
): Promise<void> {
  const database = await getDatabase();

  await database.delete(
    EVENT_STORE,
    localId,
  );
}

export async function deleteOfflineEvents(
  localIds: string[],
): Promise<void> {
  if (localIds.length === 0) {
    return;
  }

  const database = await getDatabase();

  const transaction = database.transaction(
    EVENT_STORE,
    "readwrite",
  );

  for (const localId of localIds) {
    await transaction.store.delete(localId);
  }

  await transaction.done;
}

export async function clearOfflineEventsForMatch(
  matchId: string,
): Promise<void> {
  const database = await getDatabase();

  const transaction = database.transaction(
    EVENT_STORE,
    "readwrite",
  );

  const index =
    transaction.store.index("by-match-id");

  let cursor = await index.openCursor(matchId);

  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }

  await transaction.done;
}

export async function resetStuckSyncingEvents(): Promise<
  void
> {
  const syncingEvents =
    await getOfflineEventsByStatus("syncing");

  await Promise.all(
    syncingEvents.map((event) =>
      markOfflineEventPending(
        event.localId,
      ),
    ),
  );
}

function sortEvents(
  events: OfflineMatchEvent[],
): OfflineMatchEvent[] {
  return [...events].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
}
