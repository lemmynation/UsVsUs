import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage, Section } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Premium packs — Us vs. Us",
  description: "Premium packs are not for sale. All current games are free to play.",
  alternates: { canonical: "/premium" },
};

export default function PremiumPage() {
  return (
    <LegalPage
      title="Premium packs"
      intro="Premium packs are not for sale. All current games are free to play."
      other={{ href: "/support", label: "Support" }}
    >
      <Section title="Planned pricing">
        <p>
          XWATERLEMON SOFTWARE DEVELOPMENT SERVICE owns and operates playusvsus.com. We develop browser games and plan
          to offer optional digital packs for PHP 49 to PHP 499 per pack.
        </p>
        <p>
          We plan to use PayMongo for online payments once approved. Checkout is currently disabled. For questions,
          email <ContactEmail />.
        </p>
      </Section>
      <Section title="Coming soon">
        <p>
          A host may see pack ideas and proposed prices in the lobby. Showing interest does not create an order, take a
          payment or reserve a pack.
        </p>
      </Section>
      <Section title="Already have a code?">
        <p>
          Open{" "}
          <Link className="font-medium underline" href="/packs">
            My packs
          </Link>{" "}
          to restore access. A code works on up to three phones in total. Keep it private and enter it only on
          playusvsus.com.
        </p>
      </Section>
    </LegalPage>
  );
}
