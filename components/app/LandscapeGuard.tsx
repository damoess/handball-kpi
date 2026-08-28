"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

type LandscapeGuardProps = {
  children: ReactNode;
};

export default function LandscapeGuard({
  children,
}: LandscapeGuardProps) {
  const [
    portraitTablet,
    setPortraitTablet,
  ] = useState(false);

  useEffect(() => {
    function checkOrientation() {
      const width =
        window.innerWidth;

      const height =
        window.innerHeight;

      const shortestSide =
        Math.min(
          width,
          height,
        );

      const longestSide =
        Math.max(
          width,
          height,
        );

      const hasTouch =
        navigator.maxTouchPoints >
        1;

      const looksLikeTablet =
        hasTouch &&
        shortestSide >= 600 &&
        longestSide <= 1400;

      const isPortrait =
        height > width;

      setPortraitTablet(
        looksLikeTablet &&
          isPortrait,
      );
    }

    checkOrientation();

    window.addEventListener(
      "resize",
      checkOrientation,
    );

    window.addEventListener(
      "orientationchange",
      checkOrientation,
    );

    return () => {
      window.removeEventListener(
        "resize",
        checkOrientation,
      );

      window.removeEventListener(
        "orientationchange",
        checkOrientation,
      );
    };
  }, []);

  return (
    <>
      {children}

      {portraitTablet ? (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950 px-8 text-white">
          <div className="max-w-md text-center">
            <div className="mx-auto flex size-20 items-center justify-center rounded-[24px] border border-white/10 bg-white/10 text-4xl shadow-2xl">
              ↻
            </div>

            <p className="mt-6 text-[10px] font-black uppercase tracking-[0.18em] text-blue-300">
              Handball KPI
            </p>

            <h1 className="mt-2 text-3xl font-black tracking-tight">
              Bitte Gerät drehen
            </h1>

            <p className="mt-3 text-sm font-semibold leading-6 text-slate-300">
              Handball KPI ist auf Tablets für die Nutzung im Querformat optimiert.
            </p>

            <div className="mx-auto mt-6 flex h-20 w-32 items-center justify-center rounded-2xl border-2 border-dashed border-white/30">
              <div className="h-10 w-16 rotate-90 rounded-lg border-2 border-blue-400 transition-transform">
                <div className="mx-auto mt-1 h-1 w-5 rounded-full bg-blue-400" />
              </div>
            </div>

            <p className="mt-5 text-xs font-bold text-slate-400">
              Sobald du das Tablet quer hältst, wird die App automatisch wieder freigegeben.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
