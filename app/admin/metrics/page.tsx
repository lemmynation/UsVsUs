import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { OwnerView } from "@/components/admin/owner-view";
import { Wordmark } from "@/components/brand/wordmark";
import { LoadingCard } from "@/components/layout/loading-card";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminToken, isAdmin } from "@/lib/admin";
import { ownerReport } from "@/lib/analytics/owner-report";
import { RETENTION_DAYS } from "@/lib/retention";
import { getRoomStore } from "@/lib/rooms/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Metrics — Us vs. Us",
  robots: { index: false, follow: false },
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** Enough for a beta; the page says so if a window holds more. */
const MAX_EVENTS = 100_000;
const WINDOWS = [7, 30, 90] as const;

export default function MetricsPage(props: PageProps<"/admin/metrics">) {
  return (
    <PageShell className="max-w-5xl">
      <Suspense fallback={<LoadingCard label="Crunching numbers…" />}>
        <MetricsContent searchParams={props.searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function MetricsContent({ searchParams }: { searchParams: PageProps<"/admin/metrics">["searchParams"] }) {
  await connection();
  if (!adminToken()) notFound();
  const query = await searchParams;
  const param = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : undefined);

  if (!(await isAdmin())) return <LoginForm error={param("login")} />;

  const days = WINDOWS.find((n) => String(n) === param("days")) ?? 7;
  // Private server audit, without cookies, query strings, identifiers or report contents.
  console.info("[admin] authorized metrics read", days);
  const now = new Date();
  const from = new Date(now.getTime() - days * DAY_MS);
  // An extra week before the 31-day lead-in establishes v2 coverage even with gaps, and
  // retention can tell a new player from one who was already playing before the window.
  const store = getRoomStore();
  const [events, totals, ratings] = await Promise.all([
    store.listEvents(new Date(from.getTime() - 38 * DAY_MS).toISOString(), MAX_EVENTS),
    store.retainedCounts(now.toISOString()).catch(() => null),
    store.ratingSample(from.toISOString(), 1000).catch(() => null),
  ]);
  const report = ownerReport(
    events,
    from,
    now,
    Object.fromEntries(Object.keys(query).map((k) => [k, param(k)])),
    events.length >= MAX_EVENTS,
  );

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <Wordmark />
          <h1 className="font-heading text-2xl font-extrabold">Metrics</h1>
        </div>
        <form action="/api/admin/logout" method="post">
          <Button type="submit" variant="ghost">
            Log out
          </Button>
        </form>
      </header>

      <nav aria-label="Time period" className="bg-muted flex flex-wrap gap-1 self-start rounded-xl p-1">
        {WINDOWS.map((d) => (
          <Link
            key={d}
            href={`/admin/metrics?days=${d}`}
            aria-current={d === days ? "page" : undefined}
            className={cn(
              "flex h-11 items-center rounded-lg px-4 text-sm font-medium",
              d === days ? "bg-background shadow-sm" : "text-muted-foreground",
            )}
          >
            Last {d} days
          </Link>
        ))}
      </nav>

      {events.length >= MAX_EVENTS && (
        <p role="status" className="text-destructive text-sm">
          Showing the first {MAX_EVENTS.toLocaleString()} events only — numbers for this period are incomplete.
        </p>
      )}

      <OwnerView
        report={report}
        totals={totals}
        ratings={ratings}
        days={days}
        asOf={now.toISOString().slice(0, 16).replace("T", " ")}
      />

      <CleanupPanel query={param} />
    </>
  );
}

function LoginForm({ error }: { error?: string }) {
  const message =
    error === "wrong" ? "That token isn't right." : error === "slow" ? "Too many tries. Wait 15 minutes." : null;
  return (
    <>
      <Wordmark />
      <form action="/api/admin/login" method="post" className="flex flex-col gap-4">
        <h1 className="font-heading text-2xl font-extrabold">Metrics</h1>
        <div className="flex flex-col gap-2">
          <Label htmlFor="admin-token">Admin token</Label>
          <Input
            id="admin-token"
            name="token"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={message ? true : undefined}
            aria-describedby={message ? "admin-token-error" : undefined}
          />
          {message && (
            <p id="admin-token-error" role="alert" className="text-destructive text-sm">
              {message}
            </p>
          )}
        </div>
        <Button type="submit" size="lg">
          Log in
        </Button>
      </form>
    </>
  );
}

function CleanupPanel({ query }: { query: (key: string) => string | undefined }) {
  const cleaned = query("cleaned") === "1";
  const n = (key: string) => Number(query(key) ?? 0) || 0;
  return (
    <section aria-labelledby="cleanup-heading" className="bg-card flex flex-col gap-3 rounded-xl p-4">
      <h2 id="cleanup-heading" className="font-heading text-xl font-bold">
        Data cleanup
      </h2>
      <p className="text-muted-foreground text-sm">
        Deletes rooms (with their players, answers and results) {RETENTION_DAYS.rooms} days after they expire, question
        history after {RETENTION_DAYS.questionHistory} days, and usage events and feedback after {RETENTION_DAYS.events}{" "}
        days. Paid payment records are kept. Runs automatically every day once deployed.
      </p>
      {cleaned && (
        <p role="status" className="text-sm">
          Done: removed {n("rooms")} rooms, {n("questionHistory")} history rows, {n("events")} events, {n("feedback")}{" "}
          feedback entries and {n("paymentEvents")} webhook ids.
        </p>
      )}
      <form action="/api/admin/cleanup" method="post">
        <Button type="submit" variant="secondary">
          Run cleanup now
        </Button>
      </form>
    </section>
  );
}
