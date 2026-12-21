import type { ownerReport } from "@/lib/analytics/owner-report";
import type { RetainedCounts } from "@/lib/rooms/store";
import { Button } from "@/components/ui/button";

type Report = ReturnType<typeof ownerReport>;
const labels: Record<string, string> = {
  cohort: "Activity",
  experience: "Experience",
  mode: "Mode",
  size: "Group size",
  platform: "Platform",
  build: "Build",
  campaign: "Campaign",
};
const display = (label: string) =>
  ({
    exclude_tests: "Exclude known internal tests",
    quick_party: "Mind Match",
    chain_reactions: "Mutation Machine",
    qa: "QA",
    non_mobile: "Non-mobile",
  })[label] ?? label.replaceAll("_", " ");
const protect = (value: number) => (value > 0 && value < 5 ? "<5" : value.toLocaleString("en-US"));
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-card border-border flex min-w-0 flex-col gap-4 rounded-3xl border p-5">
      <h2 className="font-heading text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
function Bars({ items, privateCounts = false }: { items: Report["journey"]; privateCounts?: boolean }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <dl className="grid gap-2 text-sm">
      {items.map(({ label, count }) => (
        <div key={label} className="grid grid-cols-[minmax(7rem,1fr)_1fr_3rem] items-center gap-2">
          <dt className="capitalize">{display(label)}</dt>
          <dd className="bg-muted h-2 rounded-full" aria-hidden>
            <div
              className="bg-primary h-full rounded-full"
              style={{ width: privateCounts && count < 5 ? "0%" : (count / max) * 100 + "%" }}
            />
          </dd>
          <dd className="text-right font-bold tabular-nums">{privateCounts ? protect(count) : count}</dd>
        </div>
      ))}
    </dl>
  );
}
function Cards({ pairs }: { pairs: Record<string, number | string> }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {Object.entries(pairs).map(([label, v]) => (
        <div key={label} className="bg-muted/60 flex flex-col-reverse justify-end gap-1 rounded-2xl p-3">
          <dt className="text-muted-foreground text-sm">{label}</dt>
          <dd className="font-heading text-xl font-extrabold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function OwnerView({
  report: r,
  totals: t,
  ratings,
  days,
  asOf,
}: {
  report: Report;
  totals: RetainedCounts | null;
  ratings: number[] | null;
  days: number;
  asOf: string;
}) {
  const health = r.health;
  const rate = (v: Report["retention"]["d1"]) =>
    r.historyComplete && v.denominator >= 5 && v.value !== null
      ? Math.round(v.value * 100) + "% (" + v.numerator + "/" + v.denominator + ")"
      : "Insufficient data";
  const ratio = ({ numerator: n, denominator: d }: { numerator: number; denominator: number }) =>
    !r.capped && d >= 5 ? protect(n) + " / " + d : "Insufficient data";
  const visibleSources = r.bySource.filter((x) => x.browsers >= 5);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-primary font-bold tracking-wide uppercase">Owner overview</span>
        <span className="text-muted-foreground">Event refresh · {asOf} UTC</span>
      </div>
      <Panel title="Retained records">
        {t ? (
          <>
            <Cards
              pairs={{
                Rooms: t.rooms,
                "Player records": t.players,
                "Mind Match sessions": t.sessions,
                "Finished status": t.finished,
                "Rooms past expiry": t.expired,
                "Mutation matches": t.matches,
                Recaps: t.recaps,
                "Payment rows": t.payments,
              }}
            />
            <p className="text-muted-foreground text-sm">
              All retained activity, including tests. Filters below apply to events only. A finished status can include
              an early ending. Players can appear in multiple rooms.
            </p>
          </>
        ) : (
          <p role="status">Database counts unavailable.</p>
        )}
        <p className="text-sm">
          Feedback · Last {days} days across all groups ·{" "}
          {ratings === null
            ? "Unavailable"
            : ratings.length < 5
              ? "Insufficient data (" + protect(ratings.length) + ")"
              : (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) +
                " / 4 from " +
                ratings.length +
                (ratings.length === 1000 ? " most recent ratings (capped)" : " ratings")}
        </p>
      </Panel>
      <form method="get" className="grid grid-cols-2 items-end gap-3 md:grid-cols-4">
        <input type="hidden" name="days" value={days} />
        {Object.entries(r.controls).map(([name, values]) => (
          <label key={name} className="flex min-w-0 flex-col gap-1 text-sm font-semibold">
            {labels[name]}
            <select
              aria-label={labels[name]}
              name={name}
              defaultValue={r.selected[name]}
              className="bg-card border-border focus-visible:ring-ring min-h-11 w-full rounded-xl border px-2 capitalize focus-visible:ring-2"
            >
              <option value="">All</option>
              {values.map((value) => (
                <option key={value} value={value}>
                  {name === "build" ? value : display(value)}
                </option>
              ))}
            </select>
          </label>
        ))}
        <Button type="submit">Apply filters</Button>
      </form>
      <p className="text-muted-foreground text-sm">
        Last {days} days · Missing dimensions appear under unknown. Group size uses only observations with a recorded
        headcount. Select a period above to reset filters.
      </p>
      <Panel title="Decision metrics">
        <Cards
          pairs={{
            "Consented browsers": protect(r.visitors),
            "Rooms with starts": r.qualified,
            "Starts incl. replays": r.starts,
            "Completion signals": r.completed,
          }}
        />
        <p className="text-sm">
          Of {r.landings} landing views, {r.unknown} lacked a visitor ID. Identified landing browsers ·{" "}
          {protect(r.identified)}. {r.attributed} of {r.created} room creations had both a known source and a consented
          creator ID.
        </p>
        <p className="text-muted-foreground text-sm">
          {r.missingStarts} completion signals have no matching room start in this selection. {r.replays} duplicate
          deliveries excluded across all activity in the period. Check filters and retention before treating a gap as an
          error.
        </p>
      </Panel>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <div className="grid min-w-0 gap-5">
          <Panel title="From arrival to rematch">
            <p className="text-muted-foreground text-sm">
              Each bar counts the named action or distinct rooms. One person can take several actions. These counts do
              not form a conversion rate.
            </p>
            <Bars items={r.journey} />
          </Panel>
          <Panel title="Mutation Machine">
            <Bars items={r.mutation} />
          </Panel>
          <Panel title="Technical health">
            <p>
              {health.samples} timed responses · {health.success} successful · {health.errors} outside 2xx
            </p>
            <p>
              Median {health.p50} · 95th percentile {health.p95}
            </p>
            <Bars
              items={[
                { label: "409 conflict", count: health.conflicts },
                { label: "Known stale conflicts", count: health.stale },
                { label: "429 rate limited", count: health.limits },
                { label: "Restored connections", count: health.reconnects },
                { label: "Error reports", count: health.faults },
              ]}
            />
            <p className="text-muted-foreground text-sm">
              Room reads are sampled at 5%. Other routes can be unsampled. A conflict can protect a valid turn. We only
              see interruptions that later reconnect.
            </p>
          </Panel>
        </div>
        <div className="grid min-w-0 gap-5">
          <Panel title="Activity evidence">
            <Bars items={r.cohortsByName} privateCounts />
            <p className="text-muted-foreground text-sm">
              Event counts. Unknown includes old records and unverified visits. Only dedicated study environments can
              identify external cohorts.
            </p>
          </Panel>
          <Panel title="Growth and retention">
            <dl className="grid gap-1">
              <div className="flex flex-wrap justify-between gap-1">
                <dt>Visit → room</dt>
                <dd>{ratio(r.visitToRoom)}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-1">
                <dt>Invite conversion</dt>
                <dd>{ratio(r.inviteConversion)}</dd>
              </div>
            </dl>
            <p className="text-muted-foreground text-sm">
              Consenting browsers with a later creation after a landing or a join after an invite open, within this
              selection. These links cannot establish which invite caused a join.
            </p>
            {visibleSources.length === 0 ? (
              <p>Insufficient data by source</p>
            ) : (
              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Source breakdown">
                <table className="w-full text-left text-sm">
                  <caption className="mb-2 text-left font-semibold">Landing and invitation traffic</caption>
                  <thead>
                    <tr>
                      {["Source", "Views", "Browsers", "Rooms", "Joins", "Starts", "Finishes"].map((h) => (
                        <th key={h} scope="col" className="p-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSources.map((row) => (
                      <tr key={row.source} className="border-t">
                        <td className="p-2">{row.source}</td>
                        {[row.views, row.browsers, row.rooms, row.joins, row.starts, row.finishes].map((v, i) => (
                          <td key={i} className="p-2 text-right">
                            {protect(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-muted-foreground text-sm">
              At least five identified landing or invite browsers per displayed source. Joins use the joining browser’s
              source. Games use the source of an identified creator in this window. Campaign labels do not establish
              independent traffic. GA4, Vercel and ad spend are unavailable here.
            </p>
          </Panel>
          <Panel title="Repeat play">
            <p>Browsers with multiple starts · {protect(r.repeats)}</p>
            <dl className="grid gap-2">
              {(
                [
                  ["Day 1", "d1"],
                  ["Day 7", "d7"],
                  ["Day 30", "d30"],
                  ["Returned later", "returning"],
                ] as const
              ).map(([label, k]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2">
                  <dt>{label}</dt>
                  <dd className="font-semibold">{rate(r.retention[k])}</dd>
                </div>
              ))}
            </dl>
            <p className="text-muted-foreground text-sm">
              First observed play on a consenting browser within this selection. Requires 31 days of earlier v2
              coverage, five eligible browsers and complete observation days. A browser can be shared or reset.
            </p>
          </Panel>
          <Panel title="Commercial signals">
            <Bars items={r.commerce} />
            <p>Retained entitlements · {t?.entitlements ?? "Unavailable"}</p>
            <p className="text-muted-foreground text-sm">
              Verified payments, refunds, reconciled revenue, Ko-fi clicks and confirmed donations are unavailable here.
              Clicks and expressed interest establish no income.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
