import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { ErrorReporter } from "@/components/analytics/error-reporter";
import { Suspense } from "react";
import { MeasurementControls } from "@/components/analytics/measurement-controls";
import { SITE_DESCRIPTION } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// `subsets` only picks what is preloaded; accented and Vietnamese letters still load when a page uses them.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false, // only room codes use it
});

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const title = "Us vs. Us — Free online party game for couples and friends";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title,
  description: SITE_DESCRIPTION,
  applicationName: "Us vs. Us",
  openGraph: {
    type: "website",
    siteName: "Us vs. Us",
    title,
    description: SITE_DESCRIPTION,
    locale: "en_PH",
  },
  twitter: { card: "summary_large_image" },
  // Lets search and AI results show long excerpts and big pictures.
  robots: { "max-snippet": -1, "max-image-preview": "large" },
};

export const viewport: Viewport = {
  themeColor: "#1a1326",
  width: "device-width",
  initialScale: 1,
};

// Same storage key and values as lib/fx-pref.ts.
const FX_PREF_SCRIPT = `try{var f=localStorage.getItem("uvu:fx");if(f==="simple"||f==="off")document.documentElement.dataset.fx=f}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
      // The script below sets data-fx before React loads, so React mustn't flag it as a mismatch.
      suppressHydrationWarning
    >
      <head>
        {/* Effects: Off/Simple (settings menu) must apply before the first paint, not a moment after. */}
        <script dangerouslySetInnerHTML={{ __html: FX_PREF_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <ErrorReporter />
        {children}
        <Suspense fallback={null}>
          {/* Web Analytics also runs on Preview: Vercel files those visits under the Preview environment, apart from production. */}
          <MeasurementControls
            speed={process.env.VERCEL_ENV === "production"}
            vercel={process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview"}
          />
        </Suspense>
      </body>
    </html>
  );
}
