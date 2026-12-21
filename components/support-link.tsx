"use client";

import { ArrowUpRight } from "lucide-react";
import { T } from "@/components/i18n/language";
import { buttonVariants } from "@/components/ui/button";
import { measure } from "@/lib/analytics/measurement";
import { cn } from "@/lib/utils";

export function SupportLink({ placement }: { placement: "home" | "quiz_results" | "chaos_results" }) {
  return (
    <a
      href="https://ko-fi.com/xwaterlemon"
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => measure("support_kofi_click", { placement })}
      className={cn(
        buttonVariants({ variant: placement === "home" ? "outline" : "ghost" }),
        "h-auto min-h-11 max-w-full self-center rounded-full px-4 py-2 text-center font-semibold whitespace-normal hover:text-(--us-yellow) focus-visible:ring-(--us-yellow) motion-reduce:transition-none",
      )}
    >
      <span aria-hidden>☕</span>
      <T text="Support us on Ko-fi" />
      <ArrowUpRight aria-hidden />
    </a>
  );
}
