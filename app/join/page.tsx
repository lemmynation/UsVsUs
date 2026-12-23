import { T } from "@/components/i18n/language";
import { Wordmark } from "@/components/brand/wordmark";
import { PageShell } from "@/components/layout/page-shell";
import { JoinCodeForm } from "@/components/room/join-code-form";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Join a game — Us vs. Us",
  description:
    "Got a 6-character code from your host? Enter it here and play in your phone's browser. No app, no sign-up.",
  path: "/join",
});

export default function JoinPage() {
  return (
    <PageShell>
      <Wordmark />
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-4xl font-extrabold">
          <T text="Join a room" />
        </h1>
        <p className="text-muted-foreground text-lg">
          <T text="Enter the 6-character code from your host." />
        </p>
      </div>
      <JoinCodeForm />
    </PageShell>
  );
}
