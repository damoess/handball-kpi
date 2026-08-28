import Link from "next/link";
import {
  Activity,
  BarChart3,
  BrainCircuit,
  ChevronRight,
  ClipboardList,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";

const features = [
  {
    icon: Activity,
    title: "Live-Erfassung",
    text: "Spielaktionen direkt während des Spiels erfassen – schnell, übersichtlich und nah am Geschehen.",
  },
  {
    icon: BarChart3,
    title: "Statistiken & KPIs",
    text: "Wurfquoten, Assists, technische Fehler, Torwartleistung und weitere Kennzahlen automatisch auswerten.",
  },
  {
    icon: BrainCircuit,
    title: "Digitales Taktikboard",
    text: "Aufstellungen, Laufwege und Spielsituationen mit dem eigenen Kader planen und visualisieren.",
  },
  {
    icon: UsersRound,
    title: "Mannschaftsmanagement",
    text: "Mannschaften, Spieler, Trainer und Saisons zentral organisieren und jederzeit im Blick behalten.",
  },
];

const workflow = [
  "Mannschaft anlegen",
  "Spiel vorbereiten",
  "Live erfassen",
  "Analysieren",
  "Besser trainieren",
];

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(circle_at_18%_15%,rgba(37,99,235,0.24),transparent_34%),radial-gradient(circle_at_82%_20%,rgba(239,68,68,0.14),transparent_30%)]"
        />

        <nav className="relative mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-white text-base font-black text-slate-950 shadow-xl">
              KPI
            </div>

            <div>
              <p className="text-lg font-black tracking-tight">
                Handball KPI
              </p>
              <p className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
                Coaching Intelligence
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2.5 text-sm font-black text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              Anmelden
            </Link>

            <Link
              href="/register"
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500"
            >
              Zugang anfragen
            </Link>
          </div>
        </nav>

        <section className="relative mx-auto grid w-full max-w-[1440px] items-center gap-10 px-6 pb-16 pt-10 lg:grid-cols-[0.9fr_1.1fr] lg:px-10 lg:pb-20 lg:pt-14">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-blue-300">
              <Sparkles className="size-3.5" />
              Die digitale Trainerplattform für Handball
            </div>

            <h1 className="mt-5 max-w-[760px] text-5xl font-black leading-[0.98] tracking-[-0.045em] sm:text-6xl xl:text-7xl">
              Deine Mannschaft.
              <span className="block text-blue-400">
                Deine Daten.
              </span>
              Deine Entscheidungen.
            </h1>

            <p className="mt-6 max-w-[640px] text-base font-semibold leading-7 text-slate-300 sm:text-lg">
              Plane deine Mannschaft, erfasse Spiele live,
              analysiere Leistung und entwickle dein Team
              gezielt weiter – in einer Plattform.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-black text-white shadow-xl shadow-blue-950/40 transition hover:-translate-y-0.5 hover:bg-blue-500"
              >
                Zugang anfragen
                <ChevronRight className="size-4" />
              </Link>

              <a
                href="#features"
                className="rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-black text-white transition hover:bg-white/10"
              >
                Funktionen entdecken
              </a>
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5" />
                Für Trainerteams
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LockKeyhole className="size-3.5" />
                Kontrollierter Zugang
              </span>
            </div>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-6 rounded-full bg-blue-500/10 blur-3xl"
            />

            <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-slate-900/90 p-3 shadow-2xl shadow-black/40">
              <div className="rounded-[22px] border border-slate-700/60 bg-slate-100 p-4 text-slate-950">
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-white px-4 py-3 shadow-sm">
                  <div>
                    <p className="text-[8px] font-black uppercase tracking-[0.16em] text-slate-400">
                      Aktive Mannschaft
                    </p>
                    <p className="mt-1 text-lg font-black">
                      SG Beispiel · wC1
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-950 px-4 py-2 text-right text-white">
                    <p className="text-[8px] font-black uppercase tracking-widest text-red-400">
                      Team Status
                    </p>
                    <p className="text-sm font-black">
                      Bereit für die Saison
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {[
                    ["Nächstes Spiel", "Sa. · 16:00"],
                    ["Siegquote", "67 %"],
                    ["Training", "92 %"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                        {label}
                      </p>
                      <p className="mt-2 text-xl font-black">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-[1.15fr_0.85fr]">
                  <div className="rounded-2xl bg-slate-950 p-4 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[8px] font-black uppercase tracking-widest text-blue-400">
                          Live Match
                        </p>
                        <p className="mt-1 text-lg font-black">
                          Entscheidungen in Echtzeit.
                        </p>
                      </div>

                      <span className="rounded-full bg-red-500/15 px-3 py-1 text-[9px] font-black text-red-300">
                        LIVE
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-4 gap-2">
                      {[12, 8, 5, 3].map((value, index) => (
                        <div
                          key={value}
                          className="rounded-xl bg-white/5 p-3 text-center"
                        >
                          <p className="text-lg font-black">
                            {value}
                          </p>
                          <p className="mt-1 text-[7px] font-bold uppercase text-slate-500">
                            {["Tore", "Assists", "Paraden", "TF"][index]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                    <p className="text-[8px] font-black uppercase tracking-widest text-blue-600">
                      Taktikboard
                    </p>

                    <div className="relative mt-3 h-32 overflow-hidden rounded-xl border-2 border-blue-300 bg-blue-100">
                      <div className="absolute inset-y-0 left-1/2 border-l-2 border-blue-300" />
                      <div className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-300" />

                      <div className="absolute -left-[8%] top-1/2 h-[78%] w-[28%] -translate-y-1/2 rounded-r-full border-2 border-blue-300" />
                      <div className="absolute -right-[8%] top-1/2 h-[78%] w-[28%] -translate-y-1/2 rounded-l-full border-2 border-blue-300" />

                      <div className="absolute left-0 top-1/2 h-[48%] w-[8%] -translate-y-1/2 border-y-2 border-r-2 border-blue-300" />
                      <div className="absolute right-0 top-1/2 h-[48%] w-[8%] -translate-y-1/2 border-y-2 border-l-2 border-blue-300" />

                      <div className="absolute left-[18%] top-1/2 h-[88%] w-[20%] -translate-x-1/2 -translate-y-1/2 rounded-r-full border-r-2 border-dashed border-blue-400" />
                      <div className="absolute right-[18%] top-1/2 h-[88%] w-[20%] translate-x-1/2 -translate-y-1/2 rounded-l-full border-l-2 border-dashed border-blue-400" />

                      {[
                        ["LA", "22%", "70%"],
                        ["RL", "37%", "43%"],
                        ["RM", "49%", "62%"],
                        ["RR", "64%", "42%"],
                        ["RA", "78%", "69%"],
                      ].map(([name, left, top]) => (
                        <div
                          key={name}
                          className="absolute flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-[8px] font-black text-white shadow"
                          style={{ left, top }}
                        >
                          {name}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section
        id="features"
        className="border-y border-white/10 bg-white/[0.025]"
      >
        <div className="mx-auto w-full max-w-[1440px] px-6 py-14 lg:px-10">
          <div className="max-w-3xl">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-400">
              Eine Plattform. Ein Trainerteam. Ein Ziel.
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              Alles, was dein Trainerteam braucht.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-[22px] border border-white/10 bg-white/[0.04] p-5 transition hover:-translate-y-1 hover:bg-white/[0.06]"
                >
                  <div className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06]">
                    <Icon className="size-5 text-blue-400" />
                  </div>

                  <h3 className="mt-4 text-base font-black">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-400">
                    {feature.text}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-[1440px] items-center gap-10 px-6 py-16 lg:grid-cols-2 lg:px-10">
        <div className="relative overflow-hidden rounded-[28px] border border-blue-400/20 bg-blue-500/10 p-4">
          <div className="aspect-[16/9] rounded-[22px] border-2 border-blue-400/40 bg-blue-100 p-4 text-slate-950">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[8px] font-black uppercase tracking-widest text-blue-700">
                  Digitales Taktikboard
                </p>
                <p className="mt-1 text-lg font-black">
                  Deine Mannschaft auf dem Feld.
                </p>
              </div>

              <span className="rounded-lg bg-white px-3 py-1.5 text-[9px] font-black shadow-sm">
                Spielzug 01
              </span>
            </div>

            <div className="relative mt-4 h-[calc(100%-64px)] min-h-[230px] overflow-hidden rounded-2xl border-2 border-blue-300 bg-blue-50">
              <div className="absolute inset-y-0 left-1/2 border-l-2 border-blue-200" />
              <div className="absolute left-1/2 top-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-200" />

              <div className="absolute -left-[7%] top-1/2 h-[78%] w-[28%] -translate-y-1/2 rounded-r-full border-2 border-blue-300" />
              <div className="absolute -right-[7%] top-1/2 h-[78%] w-[28%] -translate-y-1/2 rounded-l-full border-2 border-blue-300" />

              <div className="absolute left-0 top-1/2 h-[48%] w-[7%] -translate-y-1/2 border-y-2 border-r-2 border-blue-300" />
              <div className="absolute right-0 top-1/2 h-[48%] w-[7%] -translate-y-1/2 border-y-2 border-l-2 border-blue-300" />

              <div className="absolute left-[18%] top-1/2 h-[90%] w-[21%] -translate-x-1/2 -translate-y-1/2 rounded-r-full border-r-2 border-dashed border-blue-400" />
              <div className="absolute right-[18%] top-1/2 h-[90%] w-[21%] translate-x-1/2 -translate-y-1/2 rounded-l-full border-l-2 border-dashed border-blue-400" />

              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <path
                  d="M35 48 C43 35, 52 72, 66 43"
                  fill="none"
                  stroke="rgb(239 68 68)"
                  strokeWidth="1.1"
                  strokeDasharray="3 3"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d="M63 43 L60.5 42 M63 43 L61.5 46"
                  fill="none"
                  stroke="rgb(239 68 68)"
                  strokeWidth="1.1"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {[
                ["LK", "18%", "72%"],
                ["MB", "34%", "48%"],
                ["LM", "49%", "64%"],
                ["JD", "64%", "43%"],
                ["FZ", "80%", "69%"],
              ].map(([name, left, top]) => (
                <div
                  key={name}
                  className="absolute flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-white bg-slate-950 text-[9px] font-black text-white shadow-lg"
                  style={{ left, top }}
                >
                  {name}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-400">
            Mehr als Statistik
          </p>

          <h2 className="mt-3 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Taktik wird sichtbar.
          </h2>

          <p className="mt-5 max-w-xl text-base font-semibold leading-7 text-slate-300">
            Plane Aufstellungen, Laufwege und Spielsituationen
            direkt mit deinem Kader. Nutze die Spieler deiner
            Mannschaft und bring deine Idee vom Trainerkopf auf
            das digitale Spielfeld.
          </p>

          <div className="mt-6 rounded-[22px] border border-white/10 bg-white/[0.04] p-5">
            <p className="text-lg font-black leading-7">
              „Von der Idee auf dem Taktikboard bis zur
              Auswertung auf dem Spielfeld – alles in einer
              Plattform.“
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.025]">
        <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-10">
          <p className="text-center text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
            Dein Workflow
          </p>

          <div className="mx-auto mt-6 flex max-w-5xl flex-wrap items-center justify-center gap-2">
            {workflow.map((item, index) => (
              <div
                key={item}
                className="flex items-center gap-2"
              >
                <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-black">
                  {index === 0 ? (
                    <UsersRound className="size-3.5 text-blue-400" />
                  ) : index === 1 ? (
                    <ClipboardList className="size-3.5 text-blue-400" />
                  ) : index === 2 ? (
                    <Activity className="size-3.5 text-blue-400" />
                  ) : index === 3 ? (
                    <BarChart3 className="size-3.5 text-blue-400" />
                  ) : (
                    <BrainCircuit className="size-3.5 text-blue-400" />
                  )}
                  {item}
                </div>

                {index < workflow.length - 1 ? (
                  <ChevronRight className="size-4 text-slate-600" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1100px] px-6 py-16 text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-400">
          Handball KPI
        </p>

        <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
          Bereit für smarteren Handball?
        </h2>

        <p className="mx-auto mt-4 max-w-2xl text-base font-semibold leading-7 text-slate-400">
          Bring Mannschaft, Spielanalyse und Taktik in einer
          Plattform zusammen.
        </p>

        <div className="mt-7 flex justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-3.5 text-sm font-black text-white transition hover:bg-blue-500"
          >
            Zugang anfragen
            <ChevronRight className="size-4" />
          </Link>

          <Link
            href="/login"
            className="rounded-2xl border border-white/15 px-6 py-3.5 text-sm font-black text-white transition hover:bg-white/10"
          >
            Anmelden
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-6 py-6 text-xs font-bold text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <p>© Handball KPI</p>
          <p>
            Deine Mannschaft. Deine Daten. Deine Entscheidungen.
          </p>
        </div>
      </footer>
    </main>
  );
}
