import { z } from "zod";
import { MODES } from "@/types/room";
import { findPack } from "@/lib/premium/catalog";
import { approved, campaignFields } from "./campaign";
import type { ClientEventName } from "./events";

const pack = z
  .string()
  .max(40)
  .refine((slug) => !!findPack(slug));
const mode = z.enum(MODES);
const fields = z.strictObject(
  Object.fromEntries(
    campaignFields.map((key) => [
      key,
      z
        .string()
        .max(80)
        .refine((value) => approved(key, value) === value)
        .optional(),
    ]),
  ),
);
const empty = z.strictObject({});
const interest = z.strictObject({ pack });
const share = z.enum(["native", "copy"]);

// Browser measurements may contain only the fields actually emitted for this event.
const schemas = {
  landing_view: fields,
  creation_initiated: z.strictObject({ mode, experience: z.enum(["quick_party", "chain_reactions"]) }),
  invite_opened: fields,
  mode_selected: z.strictObject({ mode }),
  invite_shared: z.strictObject({ method: share }),
  wrapped_viewed: z.strictObject({ mode, game: z.literal("mutation_machine").optional() }),
  wrapped_shared: z.strictObject({ method: z.enum(["share", "download", "dare"]), share_method: share.optional() }),
  play_again_clicked: z.strictObject({ mode, game: z.enum(["quiz", "chaos"]) }),
  premium_pack_viewed: z.strictObject({
    packs: z
      .string()
      .max(256)
      .refine((s) => s.split(",").every((slug) => !!findPack(slug))),
    comingSoon: z.boolean().optional(),
  }),
  premium_interest: interest,
  premium_price_interest: interest,
  connection_restored: z.strictObject({
    seconds: z
      .int()
      .nonnegative()
      .max(7 * 86400),
  }),
  teams_view: fields,
  teams_inquiry: empty,
} satisfies Record<ClientEventName, z.ZodType>;

export function clientProperties(name: ClientEventName, raw: unknown): Record<string, unknown> | null {
  const result = schemas[name].safeParse(raw ?? {});
  return result.success ? result.data : null;
}
