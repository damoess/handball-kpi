"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import PageHeader from "@/components/ui/PageHeader";

type Club = {
  id: string;
  name: string;
};

export default function VereinePage() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [newClub, setNewClub] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const [errorMessage, setErrorMessage] = useState<string | null>(
    null
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(
    null
  );

  const loadClubs = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from("clubs")
      .select("id, name")
      .order("name");

    if (error) {
      setErrorMessage(
        `Die Vereine konnten nicht geladen werden: ${error.message}`
      );
      setIsLoading(false);
      return;
    }

    setClubs(data ?? []);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadClubs();
  }, [loadClubs]);

  function clearMessages() {
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function createClub(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const clubName = newClub.trim();

    if (!clubName) {
      setErrorMessage("Bitte gib einen Vereinsnamen ein.");
      return;
    }

    clearMessages();
    setIsCreating(true);

    const { error } = await supabase
      .from("clubs")
      .insert({ name: clubName });

    if (error) {
      setErrorMessage(
        `Der Verein konnte nicht angelegt werden: ${error.message}`
      );
      setIsCreating(false);
      return;
    }

    setNewClub("");
    setSuccessMessage(`„${clubName}“ wurde erfolgreich angelegt.`);
    setIsCreating(false);

    await loadClubs();
    setSuccessMessage(`„${clubName}“ wurde erfolgreich angelegt.`);
  }

  function startEditing(club: Club) {
    clearMessages();
    setEditingId(club.id);
    setEditingName(club.name);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingName("");
    setErrorMessage(null);
  }

  async function saveClub(
    event: FormEvent<HTMLFormElement>,
    club: Club
  ) {
    event.preventDefault();

    const clubName = editingName.trim();

    if (!clubName) {
      setErrorMessage("Der Vereinsname darf nicht leer sein.");
      return;
    }

    clearMessages();
    setSavingId(club.id);

    const { error } = await supabase
      .from("clubs")
      .update({ name: clubName })
      .eq("id", club.id);

    if (error) {
      setErrorMessage(
        `Der Verein konnte nicht gespeichert werden: ${error.message}`
      );
      setSavingId(null);
      return;
    }

    setEditingId(null);
    setEditingName("");
    setSavingId(null);

    await loadClubs();
    setSuccessMessage(`„${clubName}“ wurde erfolgreich gespeichert.`);
  }

  async function deleteClub(club: Club) {
    const confirmed = window.confirm(
      `Möchtest du den Verein „${club.name}“ wirklich löschen?`
    );

    if (!confirmed) {
      return;
    }

    clearMessages();
    setDeletingId(club.id);

    const { error } = await supabase
      .from("clubs")
      .delete()
      .eq("id", club.id);

    if (error) {
      setErrorMessage(
        `Der Verein konnte nicht gelöscht werden: ${error.message}`
      );
      setDeletingId(null);
      return;
    }

    if (editingId === club.id) {
      setEditingId(null);
      setEditingName("");
    }

    setDeletingId(null);

    await loadClubs();
    setSuccessMessage(`„${club.name}“ wurde erfolgreich gelöscht.`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vereine"
        subtitle="Verwalte deine Vereine und lege neue Clubs für die Trainerplattform an."
      />

      <div
        aria-live="polite"
        aria-atomic="true"
        className="space-y-3"
      >
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
            {successMessage}
          </div>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Neuer Verein</CardTitle>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Gib den Namen des Vereins ein. Teams und Spieler können
            anschließend dem Verein zugeordnet werden.
          </p>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={createClub}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="min-w-0 flex-1">
              <label
                htmlFor="new-club-name"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Vereinsname
              </label>

              <Input
                id="new-club-name"
                value={newClub}
                onChange={(event) => {
                  setNewClub(event.target.value);
                  clearMessages();
                }}
                placeholder="Zum Beispiel: TV Musterstadt"
                disabled={isCreating}
                autoComplete="organization"
              />
            </div>

            <Button
              type="submit"
              disabled={isCreating || !newClub.trim()}
              className="w-full sm:w-auto"
            >
              {isCreating ? "Wird gespeichert …" : "Verein anlegen"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <section
        aria-labelledby="vereine-liste"
        className="space-y-4"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">
              Verwaltung
            </p>

            <h2
              id="vereine-liste"
              className="mt-1 text-xl font-black text-slate-950"
            >
              Angelegte Vereine
            </h2>
          </div>

          {!isLoading ? (
            <p className="text-sm font-semibold text-slate-500">
              {clubs.length}{" "}
              {clubs.length === 1 ? "Verein" : "Vereine"}
            </p>
          ) : null}
        </div>

        {isLoading ? (
          <Card>
            <CardContent>
              <div
                role="status"
                className="flex min-h-28 items-center justify-center"
              >
                <p className="text-sm font-semibold text-slate-500">
                  Vereine werden geladen …
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {!isLoading && clubs.length === 0 ? (
          <Card>
            <CardContent>
              <div className="py-8 text-center">
                <div
                  aria-hidden="true"
                  className="text-4xl"
                >
                  🏟️
                </div>

                <h3 className="mt-4 text-lg font-black text-slate-950">
                  Noch keine Vereine vorhanden
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Lege oben den ersten Verein an. Danach kannst du
                  Mannschaften und Spieler zuordnen.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {!isLoading && clubs.length > 0 ? (
          <div className="space-y-4">
            {clubs.map((club) => {
              const isEditing = editingId === club.id;
              const isSaving = savingId === club.id;
              const isDeleting = deletingId === club.id;
              const isBusy = isSaving || isDeleting;

              return (
                <Card
                  key={club.id}
                  className="transition-shadow hover:shadow-md"
                >
                  <CardContent>
                    {isEditing ? (
                      <form
                        onSubmit={(event) =>
                          saveClub(event, club)
                        }
                        className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor={`club-${club.id}`}
                            className="mb-2 block text-sm font-bold text-slate-700"
                          >
                            Vereinsname bearbeiten
                          </label>

                          <Input
                            id={`club-${club.id}`}
                            value={editingName}
                            onChange={(event) => {
                              setEditingName(event.target.value);
                              clearMessages();
                            }}
                            disabled={isBusy}
                            autoFocus
                            autoComplete="organization"
                          />
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                          <Button
                            type="submit"
                            disabled={
                              isBusy || !editingName.trim()
                            }
                            className="w-full sm:w-auto"
                          >
                            {isSaving
                              ? "Wird gespeichert …"
                              : "Speichern"}
                          </Button>

                          <Button
                            type="button"
                            variant="secondary"
                            onClick={cancelEditing}
                            disabled={isBusy}
                            className="w-full sm:w-auto"
                          >
                            Abbrechen
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
                            Verein
                          </p>

                          <h3 className="mt-2 break-words text-xl font-black text-slate-950 sm:text-2xl">
                            {club.name}
                          </h3>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => startEditing(club)}
                            disabled={
                              isBusy || editingId !== null
                            }
                            className="w-full sm:w-auto"
                          >
                            Bearbeiten
                          </Button>

                          <Button
                            type="button"
                            variant="danger"
                            onClick={() => deleteClub(club)}
                            disabled={isBusy}
                            className="w-full sm:w-auto"
                          >
                            {isDeleting
                              ? "Wird gelöscht …"
                              : "Löschen"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : null}
      </section>
    </div>
  );
}