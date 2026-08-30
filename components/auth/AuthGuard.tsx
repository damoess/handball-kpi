"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase";

type AuthGuardProps = {
  children: ReactNode;
};

export default function AuthGuard({
  children,
}: AuthGuardProps) {
  const router = useRouter();

  const [checkingSession, setCheckingSession] =
    useState(true);

  const [authenticated, setAuthenticated] =
    useState(false);

  useEffect(() => {
    let active = true;

    async function checkCurrentUser() {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (!active) {
        return;
      }

      if (error || !user) {
        setAuthenticated(false);
        setCheckingSession(false);

        // Wer eine geschützte Seite direkt ohne Anmeldung öffnet,
        // landet weiterhin auf der Login-Seite.
        router.replace("/login");
        return;
      }

      setAuthenticated(true);
      setCheckingSession(false);
    }

    void checkCurrentUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) {
          return;
        }

        if (!session?.user) {
          setAuthenticated(false);
          setCheckingSession(false);

          // Beim bewussten Abmelden zurück auf die Landingpage.
          // Bei allen anderen Fällen ohne Session bleibt /login
          // das Ziel für geschützte Bereiche.
          if (event === "SIGNED_OUT") {
            router.replace("/");
          } else {
            router.replace("/login");
          }

          return;
        }

        setAuthenticated(true);
        setCheckingSession(false);
      },
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (checkingSession) {
    return <AuthLoadingScreen />;
  }

  if (!authenticated) {
    return <AuthLoadingScreen />;
  }

  return <>{children}</>;
}

function AuthLoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="text-center">
        <img
          src="/icon.png"
          alt="Handball KPI"
          className="mx-auto h-24 w-24 rounded-3xl object-cover shadow-2xl"
        />

        <div className="mt-6 flex items-center justify-center gap-3">
          <span className="h-3 w-3 animate-pulse rounded-full bg-cyan-400" />

          <p className="text-sm font-bold text-slate-300">
            Anmeldung wird geprüft …
          </p>
        </div>
      </div>
    </main>
  );
}
