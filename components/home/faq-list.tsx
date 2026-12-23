import { useId } from "react";
import { T } from "@/components/i18n/language";
import type { FaqItem } from "@/lib/faq";

/** Questions that open to their answers, no JS needed: the answers are always in the page for search engines. */
export function FaqList({ items }: { items: FaqItem[] }) {
  const headingId = useId(); // visited pages stay in the document, so a fixed id could repeat
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="font-heading text-xl font-extrabold">
        <T text="Questions people ask" />
      </h2>
      {items.map((item) => (
        <details key={item.question} className="bg-card group rounded-2xl px-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 text-base font-semibold [&::-webkit-details-marker]:hidden">
            <T text={item.question} />
            <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-180">
              ▾
            </span>
          </summary>
          <p className="text-muted-foreground pb-4 text-base">
            <T text={item.answer} />
          </p>
        </details>
      ))}
    </section>
  );
}
