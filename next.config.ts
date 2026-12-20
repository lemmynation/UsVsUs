import type { NextConfig } from "next";

// Partial prerendering needs Next's inline bootstrap. Restrict script origins
// and block handler attributes without forcing every page to render per request.
const preview = process.env.VERCEL_ENV === "preview";
const db = process.env.NEXT_PUBLIC_SUPABASE_URL;
const realtime =
  db && /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(db) ? db + " " + db.replace("https:", "wss:") : "";
const productionSources = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (preview ? " https://vercel.live" : ""),
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "frame-src 'self'" + (preview ? " https://vercel.live" : ""),
  ("connect-src 'self' " + realtime).trim(),
];

const csp = [
  ...(process.env.NODE_ENV === "production" ? productionSources : []),
  // Nobody may frame the game (clickjacking on host controls and checkout buttons).
  "frame-ancestors 'none'",
  "object-src 'none'",
  // An injected <base> can't repoint our relative script and API URLs.
  "base-uri 'self'",
  // Admin login posts only to this site.
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: csp },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...["/api/:path*", "/admin/:path*"].map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      })),
      // Only the empty measurement document may be embedded by the game itself.
      {
        source: "/analytics-frame.html",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'none'",
              "frame-ancestors 'self'",
              "object-src 'none'",
              "base-uri 'none'",
              "form-action 'none'",
              "script-src https://www.googletagmanager.com",
              "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
              "img-src https://*.google-analytics.com https://*.googletagmanager.com",
            ].join("; "),
          },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
