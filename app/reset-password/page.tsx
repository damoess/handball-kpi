"use client";

import Link from "next/link";
import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const [password, setPassword] =
    useState("");
  const [passwordRepeat, setPasswordRepeat] =
    useState("");

  const [checkingSession, setCheckingSession] =
    useState(true);
  const [hasRecoverySession, setHasRecoverySession] =
    useState(false);
  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");
  const [errorMessage, setErrorMessage] =
    useState("");

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const {
        data: { session },
      } =
        await supabase.auth.getSession();

      if (!mounted) return;

      if (session) {
        setHasRecoverySession(true);
      }

      setCheckingSession(false);
    }

    void checkSession();

    const {
      data: { subscription },
    } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!mounted) return;

          if (
            event ===
              "PASSWORD_RECOVERY" ||
            session
          ) {
            setHasRecoverySession(true);
            setCheckingSession(false);
          }
        },
      );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setMessage("");
    setErrorMessage("");

    if (password.length < 8) {
      setErrorMessage(
        "Das neue Passwort muss mindestens 8 Zeichen lang sein.",
      );
      return;
    }

    if (
      password !== passwordRepeat
    ) {
      setErrorMessage(
        "Die beiden Passwörter stimmen nicht überein.",
      );
      return;
    }

    setLoading(true);

    try {
      const { error } =
        await supabase.auth.updateUser({
          password,
        });

      if (error) {
        console.error(
          "Passwort konnte nicht geändert werden:",
          error.message,
        );

        setErrorMessage(
          "Das Passwort konnte nicht geändert werden. Der Reset-Link ist möglicherweise abgelaufen. Fordere dann bitte eine neue Reset-Mail an.",
        );
        return;
      }

      setMessage(
        "Dein Passwort wurde geändert. Du kannst dich jetzt mit dem neuen Passwort anmelden.",
      );

      setPassword("");
      setPasswordRepeat("");
    } catch (error) {
      console.error(
        "Unerwarteter Fehler beim Setzen des Passworts:",
        error,
      );

      setErrorMessage(
        "Es ist ein unerwarteter Fehler aufgetreten. Bitte versuche es erneut.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm font-bold text-slate-500">
          Reset-Link wird geprüft …
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center">
        <section className="w-full rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-8">
          <div className="text-center">
            <img
              src="/icon.png"
              alt="Handball KPI"
              className="mx-auto h-16 w-16 rounded-2xl object-cover shadow-lg"
            />

            <p className="mt-5 text-xs font-black uppercase tracking-[0.18em] text-blue-600">
              Handball KPI
            </p>

            <h1 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
              Neues Passwort
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Vergib jetzt ein neues Passwort für deinen bestehenden Account.
            </p>
          </div>

          {!hasRecoverySession &&
          !message ? (
            <div className="mt-7 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm font-semibold leading-6 text-amber-800">
              Der Reset-Link konnte nicht bestätigt werden oder ist abgelaufen.
              Fordere bitte eine neue Reset-Mail an.

              <div className="mt-3">
                <Link
                  href="/forgot-password"
                  className="font-black text-amber-950 underline underline-offset-2"
                >
                  Neue Reset-Mail anfordern
                </Link>
              </div>
            </div>
          ) : null}

          {hasRecoverySession &&
          !message ? (
            <form
              onSubmit={handleSubmit}
              className="mt-8"
            >
              <label
                htmlFor="password"
                className="block text-sm font-bold text-slate-700"
              >
                Neues Passwort
              </label>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value,
                  )
                }
                autoComplete="new-password"
                disabled={loading}
                placeholder="Mindestens 8 Zeichen"
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-950 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              />

              <label
                htmlFor="password-repeat"
                className="mt-5 block text-sm font-bold text-slate-700"
              >
                Passwort wiederholen
              </label>

              <input
                id="password-repeat"
                type="password"
                value={passwordRepeat}
                onChange={(event) =>
                  setPasswordRepeat(
                    event.target.value,
                  )
                }
                autoComplete="new-password"
                disabled={loading}
                placeholder="Passwort erneut eingeben"
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-950 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              />

              {errorMessage ? (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-5 text-red-700"
                >
                  {errorMessage}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {loading
                  ? "Passwort wird geändert …"
                  : "Neues Passwort speichern"}
              </button>
            </form>
          ) : null}

          {message ? (
            <div className="mt-7">
              <p
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold leading-5 text-emerald-700"
              >
                {message}
              </p>

              <Link
                href="/login"
                className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800"
              >
                Zur Anmeldung
              </Link>
            </div>
          ) : null}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center">
            <Link
              href="/login"
              className="text-sm font-black text-blue-700 transition hover:text-blue-900"
            >
              ← Zurück zur Anmeldung
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
