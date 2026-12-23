"use client";

import Link from "next/link";
import { useT } from "@/components/i18n/language";
import { shortTitle } from "@/lib/seo";

/** Links to landing pages, named after what each page is about. */
export function OccasionLinks({ links }: { links: { slug: string; emoji: string; title: string }[] }) {
  const t = useT();
  return (
    <ul className="flex flex-col gap-2">
      {links.map(({ slug, emoji, title }) => (
        <li key={slug}>
          <Link
            href={`/play/${slug}`}
            className="flex min-h-11 items-center gap-3 rounded-2xl bg-white/5 px-4 py-2 text-base font-semibold hover:bg-white/10"
          >
            <span aria-hidden>{emoji}</span>
            {shortTitle(t(title))}
          </Link>
        </li>
      ))}
    </ul>
  );
}
