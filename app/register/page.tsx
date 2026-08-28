"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const router = useRouter();

  const [firstName, setFirstName] =
    useState("");

  const [lastName, setLastName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [passwordConfirm, setPasswordConfirm] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  async function handleRegister(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !password ||
      !passwordConfirm
    ) {
      setErrorMessage(
        "Bitte fülle alle Felder aus.",
      );

      return;
    }

    if (password.length < 8) {
      setErrorMessage(
        "Das Passwort muss mindestens 8 Zeichen lang sein.",
      );

      return;
    }

    if (password !== passwordConfirm) {
      setErrorMessage(
        "Die Passwörter stimmen nicht überein.",
      );

      return;
    }

    setLoading(true);

    const {
      data,
      error,
    } = await supabase.auth.signUp({
      email: email.trim(),
      password,

      options: {
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
        },

        emailRedirectTo:
          `${window.location.origin}/dashboard`,
      },
    });

    setLoading(false);

    if (error) {
      setErrorMessage(
        getRegisterErrorMessage(
          error.message,
        ),
      );

      return;
    }

    if (!data.session) {
      setSuccessMessage(
        "Dein Konto wurde erstellt. Bitte bestätige deine E-Mail-Adresse.",
      );

      return;
    }

    setSuccessMessage(
      "Dein Konto wurde erfolgreich erstellt.",
    );

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-lg">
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
            Erstelle deinen persönlichen Trainer-Account.
          </p>
        </div>

        <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl sm:p-8">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
              Kostenlos starten
            </p>

            <h2 className="mt-2 text-2xl font-black text-white">
              Registrieren
            </h2>
          </div>

          <form
            onSubmit={handleRegister}
            className="mt-7 space-y-5"
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="firstName"
                  className="mb-2 block text-sm font-bold text-slate-200"
                >
                  Vorname
                </label>

                <input
                  id="firstName"
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(event) =>
                    setFirstName(
                      event.target.value,
                    )
                  }
                  placeholder="Max"
                  disabled={loading}
                  className={inputClassName}
                />
              </div>

              <div>
                <label
                  htmlFor="lastName"
                  className="mb-2 block text-sm font-bold text-slate-200"
                >
                  Nachname
                </label>

                <input
                  id="lastName"
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(event) =>
                    setLastName(
                      event.target.value,
                    )
                  }
                  placeholder="Mustermann"
                  disabled={loading}
                  className={inputClassName}
                />
              </div>
            </div>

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
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-bold text-slate-200"
              >
                Passwort
              </label>

              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value,
                  )
                }
                placeholder="Mindestens 8 Zeichen"
                disabled={loading}
                className={inputClassName}
              />
            </div>

            <div>
              <label
                htmlFor="passwordConfirm"
                className="mb-2 block text-sm font-bold text-slate-200"
              >
                Passwort wiederholen
              </label>

              <input
                id="passwordConfirm"
                type="password"
                autoComplete="new-password"
                value={passwordConfirm}
                onChange={(event) =>
                  setPasswordConfirm(
                    event.target.value,
                  )
                }
                placeholder="Passwort wiederholen"
                disabled={loading}
                className={inputClassName}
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
                ? "Konto wird erstellt..."
                : "Kostenlos registrieren"}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-800 pt-6 text-center">
            <p className="text-sm text-slate-400">
              Du hast bereits ein Konto?{" "}
              <Link
                href="/login"
                className="font-black text-cyan-400 transition hover:text-cyan-300"
              >
                Jetzt anmelden
              </Link>
            </p>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-slate-600">
          Mit der Registrierung startest du im kostenlosen Tarif.
        </p>
      </div>
    </main>
  );
}

const inputClassName = [
  "h-12 w-full rounded-xl",
  "border border-slate-700",
  "bg-slate-950 px-4",
  "text-white outline-none transition",
  "placeholder:text-slate-600",
  "focus:border-cyan-400",
  "focus:ring-4",
  "focus:ring-cyan-400/10",
  "disabled:cursor-not-allowed",
  "disabled:opacity-60",
].join(" ");

function getRegisterErrorMessage(
  message: string,
): string {
  const normalized =
    message.toLowerCase();

  if (
    normalized.includes(
      "already registered",
    )
  ) {
    return "Für diese E-Mail-Adresse existiert bereits ein Konto.";
  }

  if (
    normalized.includes(
      "password",
    )
  ) {
    return "Das Passwort erfüllt die Anforderungen nicht.";
  }

  if (
    normalized.includes(
      "email",
    )
  ) {
    return "Bitte prüfe deine E-Mail-Adresse.";
  }

  return "Die Registrierung ist fehlgeschlagen. Bitte versuche es erneut.";
}