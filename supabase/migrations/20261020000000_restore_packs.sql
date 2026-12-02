-- Restore a pack on another phone. The buyer's restore code is their payment id
-- (a random UUID shown only to them on "My packs"), so it works as a bearer secret.
-- A code can own its pack on at most 3 phones (new phone, cleared browser,
-- in-app browser) so it can't be handed round a whole group chat.
-- Safe to re-run. Same access model: RLS on, no policies, server key only.

create index if not exists owned_packs_payment_idx on owned_packs (payment_id);

create or replace function restore_owned_pack(p_payment_id uuid, p_session_token_hash text, p_now timestamptz)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment payments;
  v_phones integer;
begin
  -- Lock the payment so two phones restoring at once can't both slip under the limit.
  select * into v_payment from payments where id = p_payment_id for update;
  if not found or v_payment.status not in ('paid', 'duplicate') then
    return 'not_found';
  end if;
  if exists (select 1 from owned_packs
              where session_token_hash = p_session_token_hash and pack_id = v_payment.pack_id) then
    return 'already';
  end if;
  select count(*) into v_phones from owned_packs where payment_id = p_payment_id;
  if v_phones >= 3 then
    return 'limit';
  end if;
  insert into owned_packs (session_token_hash, pack_id, payment_id, granted_at)
  values (p_session_token_hash, v_payment.pack_id, v_payment.id, p_now)
  on conflict (session_token_hash, pack_id) do nothing;
  return 'restored';
end;
$$;

revoke all on function restore_owned_pack from public, anon, authenticated;
grant execute on function restore_owned_pack to service_role;

-- Rollback: drop function if exists restore_owned_pack(uuid, text, timestamptz);
--           drop index if exists owned_packs_payment_idx;
