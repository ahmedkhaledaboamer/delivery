import type { MetadataRoute } from "next";
import { en } from "@/i18n/dictionaries/en";

/** /manifest.webmanifest — name, colours and icons when the site is saved to a home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "APEX AORA — Delivery across Dubai",
    short_name: "APEX AORA",
    description: en.meta.description,
    // "/" sends visitors to /en or /ar (src/proxy.ts).
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#05030c",
    theme_color: "#05030c",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
