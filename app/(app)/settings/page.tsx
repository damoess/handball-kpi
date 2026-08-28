"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import PageHeader from "@/components/ui/PageHeader";
import { supabase } from "@/lib/supabase";

type Profile = {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  subscription_plan: string;
  created_at: string;
};

export default function SettingsPage() {
  const [profile, setProfile] =
    useState<Profile | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      window.location.replace("/login");
      return;
    }

    const {
      data: profileData,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select(
        [
          "id",
          "email",
          "first_name",
          "last_name",
          "subscription_plan",
          "created_at",
        ].join(", "),
      )
      .eq("id", user.id)
      .single<Profile>();

    if (profileError) {
      console.error(
        "Profil konnte nicht geladen werden:",
        profileError.message,
      );

      setErrorMessage(
        "Das Benutzerprofil konnte nicht geladen werden.",
      );

      setLoading(false);
      return;
    }

    setProfile(profileData);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleLogout() {
    const confirmed = window.confirm(
      "Möchtest du dich wirklich abmelden?",
    );

    if (!confirmed) {
      return;
    }

    setLoggingOut(true);
    setErrorMessage("");

    const { error } =
      await supabase.auth.signOut({
        scope: "local",
      });

    if (error) {
      setErrorMessage(
        "Die Abmeldung ist fehlgeschlagen. Bitte versuche es erneut.",
      );

      setLoggingOut(false);
      return;
    }

    window.location.replace("/login");
  }

  if (loading) {
    return <SettingsLoadingScreen />;
  }

  const fullName = [
    profile?.first_name,
    profile?.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  const displayName =
    fullName || "Trainerkonto";

  const initials = getInitials(
    profile?.first_name,
    profile?.last_name,
  );

  const profileFields = [
    {
      label: "Vorname",
      value: profile?.first_name || "–",
    },
    {
      label: "Nachname",
      value: profile?.last_name || "–",
    },
    {
      label: "E-Mail-Adresse",
      value: profile?.email || "–",
    },
    {
      label: "Aktueller Tarif",
      value: formatPlan(
        profile?.subscription_plan,
      ),
      highlighted: true,
    },
    {
      label: "Mitglied seit",
      value: formatDate(
        profile?.created_at,
      ),
    },
    {
      label: "Konto-ID",
      value: shortenId(profile?.id),
      monospaced: true,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Einstellungen"
        subtitle="Verwalte dein Profil und deine aktuelle Anmeldung."
      />

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-800"
        >
          {errorMessage}
        </div>
      ) : null}

      <section
        aria-labelledby="settings-profile"
        className="space-y-4"
      >
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">
            Benutzerkonto
          </p>

          <h2
            id="settings-profile"
            className="mt-1 text-xl font-black text-slate-950"
          >
            Trainerprofil
          </h2>
        </div>

        <Card>
          <CardContent>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-2xl font-black text-cyan-400 shadow-sm">
                {initials}
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-slate-500">
                  Angemeldeter Trainer
                </p>

                <h3 className="mt-2 truncate text-2xl font-black text-slate-950">
                  {displayName}
                </h3>

                <p className="mt-1 truncate text-sm text-slate-500">
                  {profile?.email ??
                    "Keine E-Mail-Adresse"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section
        aria-labelledby="settings-details"
        className="space-y-4"
      >
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">
            Übersicht
          </p>

          <h2
            id="settings-details"
            className="mt-1 text-xl font-black text-slate-950"
          >
            Kontodaten
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {profileFields.map((field) => (
            <Card
              key={field.label}
              className="h-full"
            >
              <CardHeader>
                <CardTitle>
                  {field.label}
                </CardTitle>
              </CardHeader>

              <CardContent>
                <p
                  className={[
                    "break-words text-lg font-black",
                    field.highlighted
                      ? "text-cyan-700"
                      : "text-slate-950",
                    field.monospaced
                      ? "font-mono text-sm"
                      : "",
                  ].join(" ")}
                >
                  {field.value}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="settings-session"
        className="space-y-4"
      >
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">
            Sicherheit
          </p>

          <h2
            id="settings-session"
            className="mt-1 text-xl font-black text-slate-950"
          >
            Sitzung
          </h2>
        </div>

        <Card>
          <CardContent>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-950">
                  Auf diesem Gerät abmelden
                </h3>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  Deine Vereine, Teams, Spieler,
                  Spiele und Statistiken bleiben
                  gespeichert. Es wird nur die
                  Anmeldung auf diesem Gerät beendet.
                </p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className={[
                  "inline-flex min-h-11 shrink-0",
                  "items-center justify-center",
                  "rounded-xl bg-red-600 px-5 py-3",
                  "text-sm font-bold text-white",
                  "transition hover:bg-red-700",
                  "focus-visible:outline-none",
                  "focus-visible:ring-4",
                  "focus-visible:ring-red-300",
                  "disabled:cursor-not-allowed",
                  "disabled:opacity-60",
                ].join(" ")}
              >
                {loggingOut
                  ? "Abmeldung läuft..."
                  : "Abmelden"}
              </button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function SettingsLoadingScreen() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <div className="text-center">
        <img
          src="/icon.png"
          alt="Handball KPI"
          className="mx-auto h-20 w-20 rounded-2xl object-cover shadow-xl"
        />

        <div className="mt-5 flex items-center justify-center gap-3">
          <span className="h-3 w-3 animate-pulse rounded-full bg-cyan-500" />

          <p className="text-sm font-bold text-slate-500">
            Einstellungen werden geladen …
          </p>
        </div>
      </div>
    </div>
  );
}

function getInitials(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
): string {
  const firstInitial =
    firstName?.trim().charAt(0) ?? "";

  const lastInitial =
    lastName?.trim().charAt(0) ?? "";

  return (
    `${firstInitial}${lastInitial}`.toUpperCase() ||
    "HK"
  );
}

function formatPlan(
  plan: string | null | undefined,
): string {
  switch (plan) {
    case "pro":
      return "Pro";

    case "club":
      return "Verein";

    case "free":
    default:
      return "Kostenlos";
  }
}

function formatDate(
  dateValue: string | null | undefined,
): string {
  if (!dateValue) {
    return "–";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "–";
  }

  return new Intl.DateTimeFormat(
    "de-DE",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    },
  ).format(date);
}

function shortenId(
  id: string | null | undefined,
): string {
  if (!id) {
    return "–";
  }

  if (id.length <= 16) {
    return id;
  }

  return `${id.slice(0, 8)}…${id.slice(-6)}`;
}