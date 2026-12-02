// Unlocks a pack for an event paid outside the checkout (invoice, bank transfer). Records a 'manual'
// payment for the real amount, then calls grant_entitlement: the room gets the pack and the host's
// phone owns it (restore code on /packs), exactly like a checkout purchase. Prints what it did.
//
//   node --env-file=.env.vercel-production scripts/grant-pack.mjs --room ABC234 --pack chaos-night --amount 499 --ref INV-2026-001
//   add --dry-run to check everything without writing.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const joinCode = opt("room")?.toUpperCase();
const slug = opt("pack");
const pesos = Number(opt("amount"));
const ref = opt("ref");
const dryRun = args.includes("--dry-run");
if (!joinCode || !slug || !(pesos > 0) || !ref || !/^[\w.-]{1,40}$/.test(ref)) {
  console.error("Usage: --room <join code> --pack <slug> --amount <pesos paid> --ref <invoice ref> [--dry-run]");
  process.exit(2);
}
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
  console.error("Set the Supabase variables (use --env-file=…).");
  process.exit(2);
}
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

const { data: room } = await db
  .from("rooms")
  .select("id, mode, status, host_player_id")
  .eq("join_code", joinCode)
  .in("status", ["LOBBY", "IN_GAME", "WRAPPED"])
  .maybeSingle();
if (!room) fail(`No open room with code ${joinCode}.`);
const { data: pack } = await db.from("packs").select("id, slug, mode_scope, active").eq("slug", slug).maybeSingle();
if (!pack?.active) fail(`No active pack "${slug}".`);
if (!pack.mode_scope.includes(room.mode)) fail(`"${slug}" isn't sold for ${room.mode} rooms.`);
if (!room.host_player_id) fail("The room has no host right now; ask the organiser to rejoin first.");

console.log(`Room ${joinCode} (${room.mode}, ${room.status}) · pack ${slug} · ₱${pesos} · ref ${ref}`);
if (dryRun) {
  console.log("Dry run: nothing written.");
  process.exit(0);
}

const { data: payment, error } = await db
  .from("payments")
  .insert({
    room_id: room.id,
    pack_id: pack.id,
    provider: "manual",
    provider_payment_id: `manual:${ref}`,
    amount_minor: Math.round(pesos * 100),
    currency: "PHP",
    created_by_player_id: room.host_player_id,
  })
  .select("id")
  .single();
if (error) fail(`Couldn't record the payment: ${error.message}`);

const { data: result, error: grantError } = await db.rpc("grant_entitlement", {
  p_payment_id: payment.id,
  p_provider_payment_id: `manual:${ref}`,
  p_now: new Date().toISOString(),
});
if (grantError) fail(`Recorded payment ${payment.id} but the grant failed: ${grantError.message}`);
console.log(`✓ ${result}. The organiser's restore code is on their phone at /packs (payment ${payment.id}).`);
