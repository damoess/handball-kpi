"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: HomeIcon,
  },
  {
    name: "Mannschaften",
    href: "/teams",
    icon: TeamsIcon,
  },
  {
    name: "Spieler",
    href: "/spieler",
    icon: PlayerIcon,
  },
  {
    name: "Spiele",
    href: "/spiele",
    icon: BallIcon,
  },
  {
    name: "Statistik",
    href: "/statistik",
    icon: ChartIcon,
  },
  {
    name: "Einstellungen",
    href: "/settings",
    icon: SettingsIcon,
  },
];

export default function BottomNav() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  return (
    <nav
      aria-label="Hauptnavigation"
      className="border-t border-slate-200 bg-white/95 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        width: "100vw",
        maxWidth: "none",
        zIndex: 50,
        paddingTop: "8px",
        paddingBottom:
          "max(8px, env(safe-area-inset-bottom))",
      }}
    >
      <div
        className="flex items-stretch gap-2 px-3"
        style={{
          width: "100%",
          maxWidth: "none",
        }}
      >
        {navigation.map((item) => {
          const active =
            isActive(item.href);

          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={
                active ? "page" : undefined
              }
              className={cn(
                [
                  "group flex h-[68px] min-w-0",
                  "flex-1 flex-col",
                  "items-center justify-center",
                  "gap-1 rounded-2xl",
                  "transition-all duration-200",
                ].join(" "),
                active
                  ? [
                      "bg-slate-950",
                      "text-white",
                      "shadow-md",
                    ].join(" ")
                  : [
                      "text-slate-500",
                      "hover:bg-slate-100",
                      "hover:text-slate-950",
                    ].join(" "),
              )}
              style={{
                width: "16.6667%",
                flexBasis: "16.6667%",
              }}
            >
              <Icon
                className={cn(
                  "h-6 w-6",
                  active &&
                    "scale-110",
                )}
              />

              <span className="truncate text-[11px] font-black">
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

type IconProps = {
  className?: string;
};

function HomeIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9 21v-7h6v7" />
    </svg>
  );
}

function TeamsIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="2.5" />
      <circle cx="16" cy="8" r="2.5" />
      <circle cx="12" cy="6" r="2.5" />
      <path d="M3.5 19c.3-3.2 1.9-5 4.5-5 1.2 0 2.2.4 3 1.2" />
      <path d="M20.5 19c-.3-3.2-1.9-5-4.5-5-1.2 0-2.2.4-3 1.2" />
      <path d="M7.5 20c.4-3.7 2-5.8 4.5-5.8s4.1 2.1 4.5 5.8" />
    </svg>
  );
}

function BallIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 4.2c2.5 2 5.5 2 8 0" />
      <path d="M8 19.8c2.5-2 5.5-2 8 0" />
      <path d="M4.2 8c2 2.5 2 5.5 0 8" />
      <path d="M19.8 8c-2 2.5-2 5.5 0 8" />
      <path d="M7.5 7.5 16.5 16.5" />
      <path d="M16.5 7.5 7.5 16.5" />
    </svg>
  );
}

function PlayerIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="7.5" r="3.5" />
      <path d="M5.5 21c.5-5 2.7-7.5 6.5-7.5S18 16 18.5 21" />
    </svg>
  );
}

function ChartIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-7" />
      <path d="M22 20V8" />
    </svg>
  );
}

function SettingsIcon({
  className,
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21h-4v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6V3h4v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1H21v4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}
