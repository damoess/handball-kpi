"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { supabase } from "@/lib/supabase";

type TeamContextValue = {
  selectedTeamId: string;
  setSelectedTeamId: (teamId: string) => void;
};

const STORAGE_KEY =
  "handball-kpi-selected-team";

const USER_METADATA_KEY =
  "handball_kpi_selected_team";

const TeamContext =
  createContext<TeamContextValue | null>(null);

export function TeamProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [
    selectedTeamId,
    setSelectedTeamIdState,
  ] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function restoreTeam() {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (cancelled) {
        return;
      }

      const user = session?.user ?? null;

      if (sessionError || !user) {
        // Wichtig:
        // Die letzte Mannschaft NICHT aus localStorage löschen.
        // So bleibt die Auswahl auch über Browser-Neustarts
        // und erneute Anmeldungen erhalten.
        setSelectedTeamIdState("");
        return;
      }

      const { data, error } =
        await supabase
          .from("teams")
          .select("id")
          .eq("user_id", user.id)
          .order("name", {
            ascending: true,
          });

      if (cancelled) {
        return;
      }

      if (error) {
        console.error(
          "Mannschaften konnten im TeamContext nicht geladen werden:",
          error.message,
        );
        return;
      }

      const teamIds = (data ?? []).map(
        (team) => team.id as string,
      );

      const storedTeamId =
        window.localStorage.getItem(
          STORAGE_KEY,
        );

      const metadataTeamId =
        typeof user.user_metadata?.[
          USER_METADATA_KEY
        ] === "string"
          ? (user.user_metadata[
              USER_METADATA_KEY
            ] as string)
          : "";

      const validStoredTeam =
        Boolean(storedTeamId) &&
        teamIds.includes(
          storedTeamId as string,
        );

      const validMetadataTeam =
        Boolean(metadataTeamId) &&
        teamIds.includes(metadataTeamId);

      const nextTeamId =
        validStoredTeam
          ? (storedTeamId as string)
          : validMetadataTeam
            ? metadataTeamId
            : teamIds[0] ?? "";

      setSelectedTeamIdState(
        nextTeamId,
      );

      if (nextTeamId) {
        window.localStorage.setItem(
          STORAGE_KEY,
          nextTeamId,
        );

        if (
          metadataTeamId !== nextTeamId
        ) {
          void persistTeamForUser(
            user,
            nextTeamId,
          );
        }
      }
    }

    void restoreTeam();

    return () => {
      cancelled = true;
    };
  }, []);

  function setSelectedTeamId(
    teamId: string,
  ) {
    setSelectedTeamIdState(teamId);

    if (teamId) {
      window.localStorage.setItem(
        STORAGE_KEY,
        teamId,
      );

      void persistCurrentUserTeam(
        teamId,
      );
    }
  }

  const value = useMemo(
    () => ({
      selectedTeamId,
      setSelectedTeamId,
    }),
    [selectedTeamId],
  );

  return (
    <TeamContext.Provider
      value={value}
    >
      {children}
    </TeamContext.Provider>
  );
}

export function useTeam() {
  const context =
    useContext(TeamContext);

  if (!context) {
    throw new Error(
      "useTeam muss innerhalb von TeamProvider verwendet werden.",
    );
  }

  return context;
}

async function persistCurrentUserTeam(
  teamId: string,
) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return;
  }

  await persistTeamForUser(
    user,
    teamId,
  );
}

async function persistTeamForUser(
  user: {
    user_metadata?: Record<
      string,
      unknown
    >;
  },
  teamId: string,
) {
  const {
    error: updateError,
  } =
    await supabase.auth.updateUser({
      data: {
        ...(user.user_metadata ??
          {}),
        [USER_METADATA_KEY]:
          teamId || null,
      },
    });

  if (updateError) {
    console.error(
      "Mannschaftsauswahl konnte nicht in Supabase gespeichert werden:",
      updateError.message,
    );
  }
}
