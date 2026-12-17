import type { MetadataRoute } from "next";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Smart Revision";

/** Web app manifest: installable on mobile with the same mark as the favicon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    description:
      "Structured revision for secondary school: notes, past papers, marked feedback and one plan that covers it all.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1565c0",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
