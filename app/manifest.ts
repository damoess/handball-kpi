import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Handball KPI",
    short_name: "Handball KPI",

    description:
      "Trainerplattform für Live-Erfassung und Handball-Statistiken",

    start_url: "/dashboard",
    scope: "/",

    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],

    orientation: "landscape",

    background_color: "#0f172a",
    theme_color: "#020617",

    lang: "de",

    categories: [
      "sports",
      "productivity",
    ],

    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}