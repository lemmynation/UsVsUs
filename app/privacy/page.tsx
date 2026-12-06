import type { Metadata } from "next";
import { ContactEmail, LegalPage, Section } from "@/components/legal/legal-page";
import { RETENTION_DAYS } from "@/lib/retention";

export const metadata: Metadata = {
  title: "Privacy — Us vs. Us",
  description: "What Us vs. Us keeps, why, and for how long.",
  alternates: { canonical: "/privacy" },
};

/** Plain-language privacy notice (design doc §15). Periods come from lib/retention.ts. */
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro="Short version: no accounts, no real names needed, and game data is deleted after a while."
      other={{ href: "/terms", label: "Terms of Use" }}
    >
      <Section title="What we keep">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>The nickname you type</strong> and the room you join. A nickname doesn&apos;t have to be your real
            name.
          </li>
          <li>
            <strong>Your answers and scores</strong>, so the game can reveal them and build the Wrapped recap. Other
            players only see answers after each reveal.
          </li>
          <li>
            <strong>Drawings and short descriptions</strong> you make in Mutation Machine, stored as lines (not photos).
            Only the players you pass them to see them during the game; everyone in the room sees them at the reveal.
          </li>
          <li>
            <strong>A random cookie</strong> that keeps you in your room if you refresh and lets this phone keep the
            packs it bought. It lasts about a year and renews while you play. We store only a scrambled (hashed) version
            of it, never anything that identifies you.
          </li>
          <li>
            <strong>A TV or laptop you connect as a Party Screen</strong> gets its own random cookie (hashed the same
            way), which only lets it show what everyone in the room sees anyway. Unused TV codes are deleted after a
            day; a connected TV is forgotten with its room.
          </li>
          <li>
            <strong>Which questions your browser has seen</strong>, so your group doesn&apos;t get repeats.
          </li>
          <li>
            <strong>Anonymous usage events</strong> like &quot;a room was created&quot; or &quot;a game finished&quot;,
            plus error reports with personal details stripped out. These never include nicknames or answers.
          </li>
          <li>
            <strong>Where your visit came from</strong>: with your permission, public campaign labels and broad referral
            sources help us count which visits lead to games. We remember the first source for 30 days and the current
            session source for 30 minutes of inactivity.
          </li>
          <li>
            <strong>On your phone only</strong>: the nickname you used last (so you don&apos;t retype it), your
            language, unsent Mutation Machine drawings, whether you&apos;ve already sent feedback, and whether game
            sounds are on. These stay in your browser and are never sent to us.
          </li>
          <li>
            <strong>Feedback you choose to give</strong> after a game: a rating and, if you write one, a comment. We
            read it without names, and it&apos;s unlinked from your room when the room is deleted.
          </li>
          <li>
            <strong>A short-lived request count</strong> per network address, to stop spam. The address is stored
            scrambled and the count is cleared within minutes to a day.
          </li>
        </ul>
      </Section>

      <Section title="Payments">
        <p>
          Premium packs are paid through PayMongo on their own checkout page. Card and e-wallet details go to them,
          never to us. We keep a record of the purchase (amount, pack, date) for refunds and accounting, and note that
          your phone (its scrambled cookie) owns the pack, so it unlocks in every room you host from that phone.
          Clearing your browser data or switching phones forgets that, unless you use the restore code from My packs.
          That code is a random number linked only to the purchase, not to you.
        </p>
      </Section>

      <Section title="How long we keep it">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Rooms, nicknames, answers, drawings, scores and Wrapped recaps: deleted {RETENTION_DAYS.rooms} days after
            the room expires. Rooms expire within a day of being made.
          </li>
          <li>Question history: {RETENTION_DAYS.questionHistory} days.</li>
          <li>
            Anonymous usage events, error reports and feedback: about {Math.round(RETENTION_DAYS.events / 30)} months.
          </li>
          <li>
            Purchase records and which phone owns a pack: kept, so your packs keep working. The record isn&apos;t linked
            to your nickname.
          </li>
        </ul>
      </Section>

      <Section title="What we don't do">
        <p>No ads, no selling data, no tracking you across other sites. Shared Wrapped cards show nicknames only.</p>
      </Section>

      <Section title="Cookies">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>uvu_session</strong>: keeps your seat in a room and your packs. About a year, renewed while you
            play.
          </li>
          <li>
            <strong>uvu_src</strong>: where your visit came from. 30 days.
          </li>
          <li>
            <strong>uvu_display</strong>: only on a TV or laptop used as a Party Screen.
          </li>
        </ul>
        <p>
          Your optional analytics choice lasts 180 days in uvu_measure. If you allow measurement, uvu_session_src
          remembers the session campaign and Google Analytics may set first-party _ga cookies for up to 180 days,
          renewed on use. Tab storage prevents repeated event counts. Use the controls below to withdraw. Global Privacy
          Control and Do Not Track turn optional measurement off. Game membership works with either choice.
        </p>
      </Section>

      <Section title="Companies that help us run it">
        <ul className="list-disc space-y-2 pl-5">
          <li>Vercel hosts the website (server in Singapore) and sees technical details like your network address.</li>
          <li>
            With your permission, Google Analytics receives anonymous browser identifiers, public page categories,
            campaign labels and gameplay milestones. Vercel Web Analytics counts page visits and Vercel Speed Insights
            measures page performance, both without cookies. Providers receive network information when your browser
            connects. We disable Google advertising features.
          </li>
          <li>Supabase hosts the database, in Singapore.</li>
          <li>PayMongo handles payments, only if you buy a pack.</li>
        </ul>
        <p>
          So your data may be processed outside your country. They process it to run the service; we don&apos;t sell it
          or hand it to anyone else unless the law requires it.
        </p>
      </Section>

      <Section title="Age">
        <p>Us vs. Us is for ages 13 and up. Under 18s need a parent or guardian&apos;s permission.</p>
      </Section>

      <Section title="Your rights and how to reach us">
        <p>
          You can ask to see, correct or delete what we hold about you, or object to how we use it. Email{" "}
          <ContactEmail />. There are no accounts, so tell us the room code, your nickname and roughly when you played
          so we can find it. You can also complain to your data protection authority (in the Philippines, the National
          Privacy Commission).
        </p>
        <p>If this notice changes, the date at the top changes too.</p>
      </Section>
    </LegalPage>
  );
}
