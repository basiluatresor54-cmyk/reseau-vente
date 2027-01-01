-- IA : photos (stock, reçu, capture), aide, bilan du soir, textes de publicité. Une liste de produits en photo compte pour 3 demandes. Aucune donnée touchée.
create or replace function public.ia_take(p_shop uuid, p_task text) returns integer language plpgsql security definer set search_path to '' as $$
declare r text := private.my_role(p_shop); m text := to_char(now() at time zone 'Africa/Lubumbashi', 'YYYY-MM'); u int; q int := private.ia_quota();
  n int := case when p_task = 'stock' then 3 else 1 end;
begin
  if r is null then raise exception 'ia_denied'; end if;
  if p_task in ('ask', 'stock', 'receipt', 'report', 'ad') then
    if r not in ('proprietaire', 'gerant') then raise exception 'ia_denied'; end if;
  elsif p_task in ('order', 'order_photo', 'help') then
    if r not in ('proprietaire', 'gerant', 'vendeur') then raise exception 'ia_denied'; end if;
  else raise exception 'ia_denied'; end if;
  if not private.shop_active(p_shop) then raise exception 'ia_inactive'; end if;
  if n > q then raise exception 'ia_quota'; end if;
  insert into private.ia_usage(shop_id, month, used) values (p_shop, m, n)
    on conflict (shop_id, month) do update set used = private.ia_usage.used + n where private.ia_usage.used + n <= q
    returning used into u;
  if u is null then raise exception 'ia_quota'; end if;
  return q - u;
end $$;
revoke all on function public.ia_take(uuid, text) from public, anon; grant execute on function public.ia_take(uuid, text) to authenticated, service_role;
drop function if exists public.ia_done(uuid, integer, integer, boolean);
create or replace function public.ia_done(p_shop uuid, p_in integer, p_out integer, p_ok boolean, p_n integer default 1) returns void language sql security definer set search_path to '' as $$
  update private.ia_usage set tokens_in = tokens_in + greatest(coalesce(p_in, 0), 0), tokens_out = tokens_out + greatest(coalesce(p_out, 0), 0),
    failed = failed + case when p_ok then 0 else 1 end, used = greatest(0, used - case when p_ok then 0 else least(3, greatest(1, coalesce(p_n, 1))) end)
  where shop_id = p_shop and month = to_char(now() at time zone 'Africa/Lubumbashi', 'YYYY-MM') $$;
revoke all on function public.ia_done(uuid, integer, integer, boolean, integer) from public, anon, authenticated; grant execute on function public.ia_done(uuid, integer, integer, boolean, integer) to service_role;
