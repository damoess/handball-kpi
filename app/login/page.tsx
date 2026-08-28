"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] =
    useState("");
  const [successMessage, setSuccessMessage] =
    useState("");

  async function handleLogin(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!email.trim() || !password) {
      setErrorMessage(
        "Bitte gib deine E-Mail-Adresse und dein Passwort ein.",
      );
      return;
    }

    setLoading(true);

    const { error } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    setLoading(false);

    if (error) {
      setErrorMessage(
        "Die Anmeldung ist fehlgeschlagen. Bitte prüfe deine Zugangsdaten.",
      );
      return;
    }

    setSuccessMessage(
      "Anmeldung erfolgreich. Du wirst weitergeleitet.",
    );

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <img
            src="/icon.png"
            alt="Handball KPI"
            className="mx-auto h-28 w-28 rounded-3xl object-cover shadow-2xl"
          />

          <h1 className="mt-5 text-3xl font-black tracking-tight text-white">
            Handball KPI
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Melde dich bei deiner Trainerplattform an.
          </p>
        </div>

        <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl sm:p-8">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
              Willkommen zurück
            </p>

            <h2 className="mt-2 text-2xl font-black text-white">
              Anmelden
            </h2>
          </div>

          <form
            onSubmit={handleLogin}
            className="mt-7 space-y-5"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-bold text-slate-200"
              >
                E-Mail-Adresse
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="trainer@verein.de"
                disabled={loading}
                className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-4">
                <label
                  htmlFor="password"
                  className="text-sm font-bold text-slate-200"
                >
                  Passwort
                </label>

                <Link
                  href="/forgot-password"
                  className="text-xs font-bold text-cyan-400 transition hover:text-cyan-300"
                >
                  Passwort vergessen?
                </Link>
              </div>

              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="Dein Passwort"
                disabled={loading}
                className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-red-800 bg-red-950/60 px-4 py-3 text-sm font-semibold text-red-200"
              >
                {errorMessage}
              </div>
            ) : null}

            {successMessage ? (
              <div
                role="status"
                className="rounded-xl border border-emerald-800 bg-emerald-950/60 px-4 py-3 text-sm font-semibold text-emerald-200"
              >
                {successMessage}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-cyan-400 px-4 text-sm font-black text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cyan-400/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Anmeldung läuft..."
                : "Anmelden"}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-800 pt-6 text-center">
            <p className="text-sm text-slate-400">
              Noch kein Konto?{" "}
              <Link
                href="/register"
                className="font-black text-cyan-400 transition hover:text-cyan-300"
              >
                Jetzt registrieren
              </Link>
            </p>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-600">
          Handball KPI · Live analysieren · Gewinnen
        </p>
      </div>
    </main>
  );
}