import { T } from "@/components/i18n/language";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Full-screen friendly state for expired / full / missing rooms and similar dead ends. */
export function StatusCard({
  emoji,
  title,
  message,
  action = { href: "/", label: "Start your own game" },
  secondary,
}: {
  emoji: string;
  title: string;
  message: string;
  action?: { href: string; label: string };
  /** A second way out, e.g. "Start your own game" under "Try another code". */
  secondary?: { href: string; label: string };
}) {
  return (
    <section role="status" className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <span aria-hidden className="text-6xl">
        {emoji}
      </span>
      <h1 className="font-heading text-3xl font-extrabold">
        <T text={title} />
      </h1>
      <p className="text-muted-foreground max-w-xs text-lg">
        <T text={message} />
      </p>
      <Link href={action.href} className={cn(buttonVariants({ size: "lg" }), "mt-2 w-full")}>
        <T text={action.label} />
      </Link>
      {secondary && (
        <Link href={secondary.href} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "w-full")}>
          <T text={secondary.label} />
        </Link>
      )}
    </section>
  );
}
