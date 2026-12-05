import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { ErrorReporter } from "@/components/analytics/error-reporter";
import { SpeedInsights } from "@/components/analytics/speed-insights";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext", "vietnamese"],
});

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["700", "800"],
});

const description =
  "A quick party game for couples, best friends and whole friend groups. Share a link, play from your phones.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: "Us vs. Us — How well do you really know your people?",
  description,
  openGraph: {
    type: "website",
    siteName: "Us vs. Us",
    title: "Us vs. Us — How well do you really know your people?",
    description,
    locale: "en_PH",
  },
  twitter: { card: "summary_large_image" },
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
        {/* Only on Vercel: locally and in tests there's no collector to send to. */}
        {process.env.VERCEL && <SpeedInsights />}
        {children}
      </body>
    </html>
  );
}
