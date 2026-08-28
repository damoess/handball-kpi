"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const mainMenu = [
  { name: "Dashboard", href: "/dashboard", icon: "⌂" },
  { name: "Spieler", href: "/spieler", icon: "♙" },
  { name: "Spiele", href: "/spiele", icon: "◉" },
  { name: "Statistik", href: "/statistik", icon: "▥" },
];

export default function Sidebar() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside className="sticky top-0 flex h-screen w-56 flex-col border-r border-slate-200 bg-white text-slate-950">
      <div className="px-5 pb-5 pt-6">
        <Link href="/dashboard" className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full border border-slate-300 text-lg">
            🏐
          </span>

          <span className="text-lg font-black tracking-tight">
            Handball KPI
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-2 px-4" aria-label="Hauptnavigation">
        {mainMenu.map((item) => {
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-black transition",
                active
                  ? "bg-slate-950 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100 hover:text-slate-950",
              )}
            >
              <span className="w-6 text-center text-lg">
                {item.icon}
              </span>

              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-4 pb-4">
        <Link
          href="/settings"
          className="flex min-h-11 items-center gap-3 rounded-xl px-4 text-sm font-black text-slate-700 transition hover:bg-slate-100"
        >
          <span className="w-6 text-center text-lg">⚙</span>
          <span>Einstellungen</span>
        </Link>

        <div className="mt-3 rounded-2xl bg-slate-950 px-4 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-white/10 text-sm font-black">
              N
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-black">
                Trainer
              </p>
              <p className="text-[10px] font-bold text-slate-400">
                Handball KPI
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
