"use client";

import { CONTACT_EMAIL } from "@/components/legal/legal-page";
import { useT } from "@/components/i18n/language";
import { buttonVariants } from "@/components/ui/button";
import { trackClient } from "@/lib/client-api";
import { cn } from "@/lib/utils";

/** Opens the phone's mail app with a short template. Nothing is stored: the inquiry lives in email. */
export function InquiryButton() {
  const t = useT();
  const subject = t("Team game night with Us vs. Us");
  const body = t("Group or company:\nHow many people:\nDate and time:\nOn site or online:\n");
  const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return (
    <a
      href={href}
      onClick={() => trackClient("teams_inquiry")}
      className={cn(buttonVariants({ size: "lg" }), "press-3d w-full text-xl")}
    >
      {t("Email us")} ✉️
    </a>
  );
}
