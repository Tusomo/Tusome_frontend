import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is deliberately off.
  //
  // With `cacheComponents: true` every route is a static shell, and a route that
  // reads `cookies()` inside a `<Suspense>` hole is resumed in a `'cache'` work
  // unit where the Next 16 runtime throws `DYNAMIC_SERVER_USAGE`. That turned
  // `/` and `/student` into production-only 500s that `next build` and local
  // `next start` never reproduced, and it made `export const dynamic =
  // "force-dynamic"` a build error. The app has no `"use cache"` scopes, so the
  // flag bought no caching; it only mandated the broken pattern.
  //
  // Keep it off unless every server-side cookie read is removed from a Suspense
  // hole first. `src/app/page.tsx` shows the static-hero + client probe pattern.
  turbopack: {
    // The Zoom Meeting SDK is not bundled: it loads inside a same-origin iframe
    // (`public/zoom/meeting.html`) as Zoom's official ES module, with React 18.3.1
    // pinned by an import map, so it never resolves the app's React 19. No SDK
    // aliases belong here.
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // No COOP/COEP here on purpose. Cross-origin isolation only grants
  // `SharedArrayBuffer`, which Zoom documents as "not required for the SDK to
  // function", and the stalled media engine was caused by the UMD bundle
  // resolving its chunks against this origin. Sending isolation headers would
  // also break cross-origin embeds on these pages for no benefit.
};

export default nextConfig;
