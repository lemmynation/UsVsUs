"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/language";
import { Button } from "@/components/ui/button";

const SEEN_KEY = "uvu:first-game-tip";

/** On this phone's very first question ever: one line on how answering works. Shown once. */
export function FirstGameTip() {
  const t = useT();
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (window.localStorage.getItem(SEEN_KEY)) return;
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      return; // storage blocked: skip it rather than show it every game
    }
    // After mount on purpose: the server can't know whether this phone has played before.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(true);
  }, []);
  if (!show) return null;

  return (
    <section
      aria-label={t("How it works")}
      className="bg-card animate-in fade-in flex items-center gap-3 rounded-2xl p-3 duration-300"
    >
      <p className="min-w-0 flex-1 text-base">
        {t("👋 First game? Your answer stays secret until everyone's in, then you all see the results together.")}
      </p>
      <Button variant="ghost" onClick={() => setShow(false)}>
        {t("Got it")}
      </Button>
    </section>
  );
}
