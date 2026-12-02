"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiFetch } from "@/lib/client-api";
import { msg } from "@/lib/i18n";

type Owned = { slug: string; name: string; emoji: string; code: string; since: string };

const fetchOwned = () =>
  apiFetch<{ packs: Owned[] }>("/api/packs/mine").then(
    (r) => r.packs,
    () => [] as Owned[],
  );

/**
 * "My packs": what this phone owns, each with its restore code, and a form to restore a pack
 * bought on another phone. No account: the code is the proof of purchase.
 */
export function MyPacks() {
  const t = useT();
  const [packs, setPacks] = useState<Owned[] | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchOwned().then((owned) => alive && setPacks(owned));
    return () => {
      alive = false;
    };
  }, []);

  async function restore(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      const { outcome } = await apiFetch<{ outcome: "restored" | "already" }>("/api/packs/restore", {
        method: "POST",
        body: { code },
      });
      setNote({
        text:
          outcome === "restored"
            ? msg("Restored! It unlocks in every room you host.")
            : msg("This phone already has that pack."),
        error: false,
      });
      setCode("");
      setPacks(await fetchOwned());
    } catch (err) {
      setNote({
        text: err instanceof ApiError ? err.message : msg("Something went wrong. Please try again."),
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
    } catch {
      window.prompt(t("Copy your restore code:"), value); // clipboard blocked (in-app browsers)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="owned-heading" className="flex flex-col gap-3">
        <h2 id="owned-heading" className="font-heading text-xl font-bold">
          {t("On this phone")}
        </h2>
        {packs === null ? (
          <p className="text-muted-foreground">{t("Loading…")}</p>
        ) : packs.length === 0 ? (
          <p className="text-muted-foreground">{t("No packs on this phone yet.")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {packs.map((pack) => (
              <li key={pack.slug} className="bg-card flex flex-col gap-2 rounded-2xl p-4">
                <span className="text-lg font-bold">
                  {pack.emoji} {pack.name}
                </span>
                <span className="text-muted-foreground text-sm">{t("Restore code")}</span>
                <code className="font-mono text-sm break-all">{pack.code}</code>
                <Button variant="outline" onClick={() => void copy(pack.code)}>
                  {copied === pack.code ? t("Copied ✓") : t("Copy code")}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-muted-foreground text-sm">
          {t(
            "Keep the code somewhere safe (a screenshot works). It restores the pack on up to 3 phones. Don't share it.",
          )}
        </p>
      </section>

      <section aria-labelledby="restore-heading" className="flex flex-col gap-3">
        <h2 id="restore-heading" className="font-heading text-xl font-bold">
          {t("Restore a pack")}
        </h2>
        <form onSubmit={restore} className="flex flex-col gap-3" noValidate>
          <Label htmlFor="restore-code" className="text-base">
            {t("Restore code")}
          </Label>
          <Input
            id="restore-code"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={60}
            className="font-mono"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setNote(null);
            }}
            aria-invalid={note?.error ? true : undefined}
            aria-describedby={note ? "restore-note" : undefined}
          />
          <Button type="submit" size="lg" disabled={busy || code.trim().length === 0}>
            {busy ? t("Restoring…") : t("Restore")}
          </Button>
          {note && (
            <p
              id="restore-note"
              role={note.error ? "alert" : "status"}
              className={note.error ? "text-destructive" : ""}
            >
              {t(note.text)}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
