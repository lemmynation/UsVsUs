-- Corporate / concierge events paid outside the checkout (bank transfer, invoice): the owner records
-- the payment with scripts/grant-pack.mjs as provider 'manual', and grant_entitlement unlocks it exactly
-- like a checkout payment (room entitlement + the host's phone owns it, with a restore code).
-- Safe to re-run.

alter table payments drop constraint if exists payments_provider_check;
alter table payments add constraint payments_provider_check check (provider in ('paymongo', 'fake', 'manual'));

-- Rollback (only if no manual payments exist):
--   alter table payments drop constraint payments_provider_check;
--   alter table payments add constraint payments_provider_check check (provider in ('paymongo', 'fake'));
