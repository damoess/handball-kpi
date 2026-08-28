"use client";

import Link from "next/link";
import {
  FormEvent,
  useState,
} from "react";

import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] =
    useState("");
  const [loading, setLoading] =
    useState(false);
  const [message, setMessage] =
    useState("");
  const [errorMessage, setErrorMessage] =
    useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const cleanedEmail =
      email.trim();

    if (!cleanedEmail) {
      setErrorMessage(
        "Bitte gib deine E-Mail-Adresse ein.",
      );
      return;
    }

    setLoading(true);
    setMessage("");
    setErrorMessage("");

    try {
      const redirectTo =
        `${window.location.origin}/reset-password`;

      const { error } =
        await supabase.auth.resetPasswordForEmail(
          cleanedEmail,
          {
            redirectTo,
          },
        );

      if (error) {
        console.error(
          "Passwort-Reset konnte nicht gestartet werden:",
          error.message,
        );

        setErrorMessage(
          "Die Reset-Mail konnte nicht gesendet werden. Bitte prüfe die E-Mail-Adresse und versuche es erneut.",
        );
        return;
      }

      setMessage(
        "Die Reset-Mail wurde versendet. Öffne die E-Mail und klicke auf den Link, um ein neues Passwort festzulegen.",
      );
    } catch (error) {
      console.error(
        "Unerwarteter Fehler beim Passwort-Reset:",
        error,
      );

      setErrorMessage(
        "Es ist ein unerwarteter Fehler aufgetreten. Bitte versuche es erneut.",
      );
    } finally {
      setLoading(false);
    }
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
              Passwort vergessen?
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Gib die E-Mail-Adresse deines bestehenden Accounts ein.
              Wir senden dir einen Link zum Zurücksetzen des Passworts.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8"
          >
            <label
              htmlFor="email"
              className="block text-sm font-bold text-slate-700"
            >
              E-Mail-Adresse
            </label>

            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(
                  event.target.value,
                )
              }
              autoComplete="email"
              inputMode="email"
              disabled={loading}
              placeholder="name@beispiel.de"
              className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
            />

            {errorMessage ? (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-5 text-red-700"
              >
                {errorMessage}
              </p>
            ) : null}

            {message ? (
              <p
                role="status"
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold leading-5 text-emerald-700"
              >
                {message}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {loading
                ? "Reset-Mail wird gesendet …"
                : "Reset-Mail senden"}
            </button>
          </form>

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
