import "./globals.css";

import type { Metadata } from "next";
import { Geist } from "next/font/google";

import { cn } from "../lib/utils";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "Handball KPI",
    template: "%s | Handball KPI",
  },

  description:
    "Trainerplattform für Live-Erfassung und Handball-Statistiken",

  applicationName: "Handball KPI",

  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Handball KPI",
  },

  formatDetection: {
    telephone: false,
  },

  icons: {
    icon: [
      {
        url: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],

    apple: [
      {
        url: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      className={cn(
        "font-sans",
        geist.variable,
      )}
    >
      <body className="min-h-screen bg-slate-100">
        {children}
      </body>
    </html>
  );
}