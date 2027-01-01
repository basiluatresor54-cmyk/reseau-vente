-- IA : discussion libre (équipe), en plus de adresse (équipe) et « pourquoi mes ventes changent » (patron, gérant). Seule la liste des tâches change.
create or replace function public.ia_take(p_shop uuid, p_task text) returns integer language plpgsql security definer set search_path to '' as $$
declare r text := private.my_role(p_shop); m text := to_char(now() at time zone 'Africa/Lubumbashi', 'YYYY-MM'); u int; q int := private.ia_quota();
  n int := case when p_task = 'stock' then 3 else 1 end;
begin
  if r is null then raise exception 'ia_denied'; end if;
  if p_task in ('ask', 'stock', 'receipt', 'report', 'ad', 'why') then
    if r not in ('proprietaire', 'gerant') then raise exception 'ia_denied'; end if;
  elsif p_task in ('order', 'order_photo', 'help', 'address', 'chat') then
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
