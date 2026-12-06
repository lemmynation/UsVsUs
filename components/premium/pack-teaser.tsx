"use client";

import { useEffect, useState } from "react";
import { preferenceChange } from "@/lib/analytics/preferences";
import { useT } from "@/components/i18n/language";
import { Button } from "@/components/ui/button";
import { trackClient } from "@/lib/client-api";
import type { PremiumView } from "@/types/premium";

/**
 * While payments are off, the host sees the mode's packs as "coming soon" with the proposed
 * price. Nothing is for sale here: it only counts interest, in the pack itself
 * (premium_interest) and, separately, at that price (premium_price_interest).
 */
export function PackTeaser({ roomId, packs }: { roomId: string; packs: NonNullable<PremiumView["comingSoon"]> }) {
  const t = useT();
  // "<event>:<slug>" for each button already tapped.
  const [tapped, setTapped] = useState<string[]>([]);
  const slugs = packs.map((p) => p.slug).join(",");

  useEffect(() => {
    const report = () => {
      if (slugs) trackClient("premium_pack_viewed", { packs: slugs, comingSoon: true }, roomId);
    };
    report();
    window.addEventListener(preferenceChange, report);
    return () => window.removeEventListener(preferenceChange, report);
  }, [slugs, roomId]);

  return (
    <section aria-labelledby="teaser-heading" className="flex flex-col gap-2">
      <h2 id="teaser-heading" className="text-muted-foreground text-sm font-semibold tracking-wide uppercase">
        {t("Premium packs")}
      </h2>
      <p className="text-base font-semibold">{t("Coming soon — no payment required")}</p>
      {packs.map((pack) => (
        <div key={pack.slug} className="bg-card flex flex-col gap-3 rounded-2xl p-4">
          <div className="flex min-w-0 flex-col">
            <span className="text-base font-bold">
              {pack.emoji} {pack.name}
            </span>
            <span className="text-muted-foreground text-sm">{t(pack.tagline)}</span>
            <span className="text-sm font-semibold">{t("Proposed price: {price}", { price: pack.price })}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["premium_interest", t("I'd play this")],
                ["premium_price_interest", t("I'd pay {price}", { price: pack.price })],
              ] as const
            ).map(([event, label]) => {
              const key = `${event}:${pack.slug}`;
              const done = tapped.includes(key);
              return (
                <Button
                  key={event}
                  variant="outline"
                  className="flex-1"
                  disabled={done}
                  aria-pressed={done}
                  onClick={() => {
                    setTapped((list) => [...list, key]);
                    trackClient(event, { pack: pack.slug }, roomId);
                  }}
                >
                  {done ? t("Noted 💌") : label}
                </Button>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
