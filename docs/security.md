# Security notes (audit 2026-12-05)

What protects the site, and what still needs the owner. Code rules live in CLAUDE.md.

## In the code

- **Database**: reached only by the server with the secret key. Every table has RLS on and no policies;
  every SQL function is `security definer` with EXECUTE revoked from `anon`/`authenticated` (checked
  on production 2026-12-05). The browser's publishable key can only use Realtime.
- **Players**: random 32-byte `uvu_session` cookie (httpOnly, Secure, SameSite=Lax); only its SHA-256 is stored.
- **Cross-site writes**: `proxy.ts` refuses API writes that a browser makes for another website
  (`lib/same-origin.ts`). Without it, a hostile page could overwrite a player's session cookie and with it
  the packs that follow their phone.
- **Payments**: a pack unlocks only after the server asks PayMongo itself; webhook signatures are HMAC-checked;
  the fake checkout is refused in production; return links use `APP_URL`, never the Host header.
- **Admin**: `ADMIN_TOKEN` (≥ 16 chars) compared in constant time; the cookie holds an HMAC, not the token;
  login is limited to 5 tries per 15 minutes per address.
- **Headers** (`next.config.ts`): HSTS (Vercel), nosniff, no framing, `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`, Permissions-Policy.

## CSP and ads

There is no `script-src` yet. Next's nonce CSP needs every page rendered per request, which this app's
partial prerendering (`cacheComponents`) does not allow. When an ad network is chosen:

1. Ship its domains in `Content-Security-Policy-Report-Only` first (`script-src 'self' 'unsafe-inline' <ad
   domains>`, `frame-src <ad domains>`, `connect-src 'self' https://*.supabase.co wss://*.supabase.co <ad
   domains>`, `img-src 'self' data: blob: <ad domains>`), with a `report-to` endpoint, for a week.
2. Enforce it once the reports are clean. Allow only the network's documented hosts, never `https:` or `*`.
3. Keep ads off room, game and payment pages (`/room/`, `/packs`, `/admin/`): ad scripts run with the page's
   full access, so they could read what the page shows.

## Needs the owner

- **Realtime channels are public.** Anyone who knows a room's id (members, kicked players) can send fake
  `room_changed` pings or emoji reactions to that room with the public key. No data leaks: pings carry
  nothing and phones only show the fixed emoji. It's a nuisance, and it causes extra refetches. Fix: Supabase dashboard
  → Realtime → Settings → turn off "Allow public access", plus a migration with a `realtime.messages`
  policy letting `anon` receive (and use presence) but not send broadcasts, plus `private: true` on the
  channels in `hooks/use-room.ts`, `hooks/use-spectator.ts` and `lib/realtime/server.ts`. Test it on a
  preview deployment, never first in production.
- **Rotate secrets** if `.env.vercel-production` was ever shared or pasted anywhere: Supabase secret key,
  `ADMIN_TOKEN`, `CRON_SECRET`. It has never been committed to git (checked).
- **Before turning payments on**: set `PAYMONGO_WEBHOOK_SECRET` (without it webhooks are ignored and only
  "Check payment" unlocks) and `APP_URL`.
- **Vercel**: turn on Firewall / Bot protection and the Attack Challenge Mode playbook. The in-memory rate
  limits count per server instance; the shared ones (create/join/checkout/admin login/restore) hold
  everywhere.
- **Supabase**: keep the old paused dev project paused (or delete it) so no second copy of the schema is reachable.
- **Pen test**: worth one before money and ads scale; scope it to a preview deployment with its own database.
