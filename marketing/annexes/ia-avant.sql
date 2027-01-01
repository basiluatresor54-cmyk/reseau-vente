-- Copie fidèle de ce qui est en ligne (essais seulement ; sert aussi de retour en arrière)
create table if not exists private.ia_usage(shop_id uuid not null references public.shops(id) on delete cascade, month text not null, used integer not null default 0, failed integer not null default 0, tokens_in bigint not null default 0, tokens_out bigint not null default 0, primary key(shop_id, month));
create or replace function private.ia_quota() returns integer language sql stable set search_path to '' as $$
  select coalesce((select (value #>> '{}')::int from public.app_config where key = 'ia_quota' and (value #>> '{}') ~ '^\d+$'), 300) $$;
revoke all on function private.ia_quota() from public, anon, authenticated;
create or replace function public.ia_left(p_shop uuid) returns integer language plpgsql stable security definer set search_path to '' as $$
begin
  if private.my_role(p_shop) is null then raise exception 'ia_denied'; end if;
  return private.ia_quota() - coalesce((select used from private.ia_usage where shop_id = p_shop and month = to_char(now() at time zone 'Africa/Lubumbashi', 'YYYY-MM')), 0);
end $$;
revoke all on function public.ia_left(uuid) from public, anon; grant execute on function public.ia_left(uuid) to authenticated, service_role;
drop function if exists public.ia_done(uuid, integer, integer, boolean, integer);
create or replace function public.ia_done(p_shop uuid, p_in integer, p_out integer, p_ok boolean) returns void language sql security definer set search_path to '' as $$
  update private.ia_usage set tokens_in = tokens_in + greatest(coalesce(p_in, 0), 0), tokens_out = tokens_out + greatest(coalesce(p_out, 0), 0),
    failed = failed + case when p_ok then 0 else 1 end, used = greatest(0, used - case when p_ok then 0 else 1 end)
  where shop_id = p_shop and month = to_char(now() at time zone 'Africa/Lubumbashi', 'YYYY-MM') $$;
revoke all on function public.ia_done(uuid, integer, integer, boolean) from public, anon, authenticated; grant execute on function public.ia_done(uuid, integer, integer, boolean) to service_role;
create or replace function public.ia_take(p_shop uuid, p_task text) returns integer language plpgsql security definer set search_path to '' as $$
declare r text := private.my_role(p_shop); m text := to_char(now() at time zone 'Africa/Lubumbashi', 'YYYY-MM'); u int; q int := private.ia_quota();
begin
  if r is null then raise exception 'ia_denied'; end if;
  if p_task = 'ask' and r not in ('proprietaire', 'gerant') then raise exception 'ia_denied'; end if;
  if p_task = 'order' and r not in ('proprietaire', 'gerant', 'vendeur') then raise exception 'ia_denied'; end if;
  if p_task not in ('ask', 'order') then raise exception 'ia_denied'; end if;
  if not private.shop_active(p_shop) then raise exception 'ia_inactive'; end if;
  insert into private.ia_usage(shop_id, month, used) values (p_shop, m, 1)
    on conflict (shop_id, month) do update set used = private.ia_usage.used + 1 where private.ia_usage.used < q
    returning used into u;
  if u is null then raise exception 'ia_quota'; end if;
  return q - u;
end $$;
revoke all on function public.ia_take(uuid, text) from public, anon; grant execute on function public.ia_take(uuid, text) to authenticated, service_role;
