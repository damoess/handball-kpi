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
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (cancelled) {
        return;
      }

      if (userError || !user) {
        setSelectedTeamIdState("");

        window.localStorage.removeItem(
          STORAGE_KEY,
        );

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

      const validStoredTeam =
        storedTeamId &&
        teamIds.includes(storedTeamId);

      const nextTeamId =
        validStoredTeam
          ? storedTeamId
          : teamIds[0] ?? "";

      setSelectedTeamIdState(
        nextTeamId,
      );

      if (nextTeamId) {
        window.localStorage.setItem(
          STORAGE_KEY,
          nextTeamId,
        );
      } else {
        window.localStorage.removeItem(
          STORAGE_KEY,
        );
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
    } else {
      window.localStorage.removeItem(
        STORAGE_KEY,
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