import type { Metadata } from "next";
import Link from "next/link";
import { ContactEmail, LegalPage, Section } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Use — Us vs. Us",
  description: "The rules for playing Us vs. Us and buying packs.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      intro="Short version: be kind, play with people who want to play, and packs aren't refundable unless the law says so. By playing you agree to these terms."
      other={{ href: "/privacy", label: "Privacy" }}
    >
      <Section title="Who can play">
        <p>
          You need to be at least 13. If you&apos;re under 18, you need a parent or guardian&apos;s permission to play,
          and especially before paying for anything.
        </p>
      </Section>

      <Section title="Playing fair">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Don&apos;t use nicknames, drawings, descriptions or feedback that are illegal, hateful, sexually explicit,
            bullying, or that share someone else&apos;s private information.
          </li>
          <li>
            Don&apos;t try to break, overload, cheat or copy the service, or get into rooms you weren&apos;t invited to.
          </li>
          <li>
            Share room codes and links only with people you want in your game. A host can remove players, and we may
            remove content or block access when these rules are broken.
          </li>
        </ul>
      </Section>

      <Section title="What you make and share">
        <p>
          Your drawings and words stay yours. You let us store them and show them to the people in your room, including
          on a connected TV and on the recap, so the game can work. Others in the room can screenshot or share what they
          see, so don&apos;t put in anything you wouldn&apos;t want passed on.
        </p>
      </Section>

      <Section title="Just for fun">
        <p>
          Questions, scores, badges and recaps are entertainment. They aren&apos;t advice, an assessment of anyone, or a
          measure of a relationship.
        </p>
      </Section>

      <Section title="Premium packs">
        <ul className="list-disc space-y-2 pl-5">
          <li>A pack is a one-time purchase. The price is shown in Philippine pesos before you pay.</li>
          <li>Payment happens on PayMongo&apos;s checkout page, under their terms too.</li>
          <li>
            A pack unlocks for everyone in the room, and follows the buying phone to other rooms it hosts. There are no
            accounts:{" "}
            <Link href="/packs" className="text-primary font-medium underline underline-offset-4">
              My packs
            </Link>{" "}
            shows a restore code that brings the pack back on up to 3 phones. Keep it private. Without the code,
            clearing your browser data or switching phones loses the pack.
          </li>
          <li>
            <strong>No refunds</strong>, except where the law requires one, and these cases: if you paid for a pack the
            room already had, or were charged twice, we refund the extra payment.
          </li>
          <li>
            Paid and the pack didn&apos;t unlock, or lost your restore code? Email <ContactEmail /> with the room code
            and the date and method you paid. We&apos;ll unlock it, or refund the payment where we can&apos;t. Refunds
            go back through PayMongo to the way you paid.
          </li>
        </ul>
      </Section>

      <Section title="The service">
        <p>
          The game is provided as it is. We try to keep it working but can&apos;t promise it will never be down, lose a
          game or contain mistakes, and we may change or stop features. As far as the law allows, we aren&apos;t liable
          for indirect losses, and our total liability to you is limited to what you paid us in the past 12 months.
          Nothing here removes rights that consumer law gives you.
        </p>
      </Section>

      <Section title="Law and changes">
        <p>
          Philippine law applies, without taking away protections the law where you live gives you. We may update these
          terms; the date above shows the latest version.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions or reports: <ContactEmail />. How we handle data is in the{" "}
          <Link href="/privacy" className="text-primary font-medium underline underline-offset-4">
            Privacy notice
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
