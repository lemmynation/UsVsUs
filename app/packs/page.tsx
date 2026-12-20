import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { T } from "@/components/i18n/language";
import { PageShell } from "@/components/layout/page-shell";
import { MyPacks } from "@/components/premium/my-packs";

export const metadata: Metadata = {
  title: "My packs — Us vs. Us",
  description: "See which packs this phone can use and restore access with a code.",
  robots: { index: false },
};

export default function PacksPage() {
  return (
    <PageShell className="gap-8">
      <Wordmark className="self-start" />
      <h1 className="font-heading text-3xl font-extrabold">
        <T text="My packs" />
      </h1>
      <MyPacks />
      <Link
        href="/"
        className="text-primary inline-flex min-h-11 items-center self-center font-medium underline underline-offset-4"
      >
        <T text="Back to the game" />
      </Link>
    </PageShell>
  );
}
