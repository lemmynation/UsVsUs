import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage, Section } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Support — Us vs. Us",
  description:
    "XWATERLEMON SOFTWARE DEVELOPMENT SERVICE runs Us vs. Us. Contact us for game help, privacy requests or safety reports.",
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return (
    <LegalPage
      title="Support"
      intro="XWATERLEMON SOFTWARE DEVELOPMENT SERVICE runs Us vs. Us. Contact us for game help, privacy requests or safety reports."
      other={{ href: "/privacy", label: "Privacy" }}
    >
      <Section title="Get help">
        <p>
          Email <ContactEmail /> with the page you were on, your browser and the approximate time the issue happened.
          Tell us what you expected and what you saw.
        </p>
        <p>
          Leave out room links, restore codes, login tokens and financial details. If you attach a screenshot, cover
          other players’ names and answers.
        </p>
      </Section>
      <Section title="Pack access">
        <p>
          Use{" "}
          <Link className="font-medium underline" href="/packs">
            My packs
          </Link>{" "}
          to restore an existing pack. Checkout is disabled. For an unexpected charge, see{" "}
          <Link className="font-medium underline" href="/refund">
            refunds and payment questions
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
