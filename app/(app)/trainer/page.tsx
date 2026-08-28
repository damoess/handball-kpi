import Link from "next/link";

import TrainerPinLogin from "@/components/trainer/TrainerPinLogin";

export default function TrainerPage() {
  return (
    <main className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">
              Handball KPI
            </p>

            <p className="text-base font-black text-slate-950">
              Trainerplattform
            </p>
          </div>

          <Link
            href="/"
            className={[
              "rounded-lg border border-slate-300 bg-white px-3 py-2",
              "text-sm font-bold text-slate-700 transition",
              "hover:bg-slate-100",
              "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200",
            ].join(" ")}
          >
            ← Zurück
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <TrainerPinLogin />
      </div>
    </main>
  );
}