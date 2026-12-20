import type { Metadata } from "next";
import { ContactEmail, LegalPage, Section } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Refunds and payment questions — Us vs. Us",
  description: "Us vs. Us is free to play. We do not accept payments or sell premium packs.",
  alternates: { canonical: "/refund" },
};

export default function RefundPage() {
  return (
    <LegalPage
      title="Refunds and payment questions"
      intro="Us vs. Us is free to play. We do not accept payments or sell premium packs."
      other={{ href: "/support", label: "Support" }}
    >
      <Section title="Unexpected charge">
        <p>
          If a charge mentions Us vs. Us, contact your bank or wallet provider through its official app or website. You
          can also email <ContactEmail /> with the date, amount and merchant name so we can investigate.
        </p>
        <p>Keep your card details, account numbers, PINs, passwords and one-time codes private.</p>
      </Section>
      <Section title="Your rights">
        <p>
          There is no paid checkout on this site. Nothing on this page limits your rights under applicable consumer law.
        </p>
      </Section>
    </LegalPage>
  );
}
