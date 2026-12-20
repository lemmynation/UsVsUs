import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { PageShell } from "@/components/layout/page-shell";

/** Published on the legal pages for questions and data requests. */
export const CONTACT_EMAIL = "playusvsus@gmail.com";
/** Change whenever the Terms or the Privacy notice change. */
const LAST_UPDATED = "20 December 2026";

const LINK = "text-primary inline-flex min-h-11 items-center font-medium underline underline-offset-4";

/** Legal text is English only on purpose: no machine translation of something people agree to. */
export function LegalPage({
  title,
  intro,
  other,
  children,
}: {
  title: string;
  intro: string;
  other: { href: "/terms" | "/privacy" | "/support" | "/refund" | "/premium"; label: string };
  children: React.ReactNode;
}) {
  return (
    <PageShell>
      <Wordmark className="self-start" />
      <article lang="en" className="flex flex-col gap-6 text-base leading-relaxed">
        <header className="flex flex-col gap-2">
          <h1 className="font-heading text-3xl font-extrabold">{title}</h1>
          <p className="text-muted-foreground">{intro}</p>
          <p className="text-muted-foreground text-sm">Last updated {LAST_UPDATED}</p>
        </header>

        {children}

        <nav className="flex flex-wrap gap-x-6">
          <Link href={other.href} className={LINK}>
            {other.label}
          </Link>
          <Link href="/" className={LINK}>
            Back to the game
          </Link>
        </nav>
      </article>
    </PageShell>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-heading text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function ContactEmail() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary font-medium break-all underline underline-offset-4">
      {CONTACT_EMAIL}
    </a>
  );
}
