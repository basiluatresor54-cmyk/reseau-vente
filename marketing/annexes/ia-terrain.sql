-- IA : point du livreur (livreur), message de suivi (équipe) ; plan du matin ; suivi de l'IA par boutique pour BASILUA TECH.
do $do$ declare d text := pg_get_functiondef('public.ia_take(uuid,text)'::regprocedure); e text; begin
  e := replace(replace(d, '''address'', ''chat'')', '''address'', ''chat'', ''follow'')'), '  else raise exception ''ia_denied''; end if;', '  elsif p_task = ''round'' then
    if r <> ''livreur'' then raise exception ''ia_denied''; end if;
  else raise exception ''ia_denied''; end if;');
  if e !~ '''round''' or e !~ '''follow''' then raise exception 'ia_take inattendue'; end if; execute e; end $do$;

-- Plan du matin : une notification par patron ou gérant, seulement s'il y a quelque chose à faire. Aucun nom de client. Calcul simple, sans IA.
create or replace function private.plan_matin_de(p_shop uuid, p_day date) returns text language plpgsql stable security definer set search_path to '' as $$
declare t text := to_char(p_day, 'YYYY-MM-DD'); n_late int; n_day int; n_noliv int; n_web int := 0; low text[]; o text[] := '{}';
begin
  select count(distinct coalesce(i.data->>'ord', i.id)) filter (where coalesce(nullif(i.data->>'ddate',''), i.data->>'date') < t), count(distinct coalesce(i.data->>'ord', i.id)) filter (where coalesce(nullif(i.data->>'ddate',''), i.data->>'date') = t),
         count(distinct coalesce(i.data->>'ord', i.id)) filter (where coalesce(i.data->>'liv','') = '' and coalesce(nullif(i.data->>'ddate',''), i.data->>'date') <= t)
    into n_late, n_day, n_noliv from public.items i where i.shop_id = p_shop and i.kind = 'move' and not i.deleted and i.data->>'type' = 'vente' and i.data->>'status' in ('attente', 'encours');
  with mv as (select i.data d, i.data->>'pid' pid, case when i.data->>'qty' ~ '^-?\d+(\.\d+)?$' then (i.data->>'qty')::numeric else 0 end q from public.items i where i.shop_id = p_shop and i.kind = 'move' and not i.deleted and i.data ? 'pid'
         and (i.data->>'type' in ('entree', 'perte', 'ajust') or (i.data->>'type' = 'vente' and i.data->>'status' = 'livre'))),
    pr as (select i.id, i.data from public.items i where i.shop_id = p_shop and i.kind = 'product' and not i.deleted),
    ln as (select case when jsonb_typeof(p.data->'kit') = 'array' then k->>'pid' else m.pid end pid, m.q * case when jsonb_typeof(p.data->'kit') = 'array' then (k->>'q')::numeric else 1 end * case when m.d->>'type' in ('entree', 'ajust') then 1 else -1 end q
           from mv m join pr p on p.id = m.pid left join lateral jsonb_array_elements(case when jsonb_typeof(p.data->'kit') = 'array' then p.data->'kit' end) k on true)
  select array_agg(x.n order by x.s, x.n) into low from (select p.data->>'name' n, coalesce((select sum(ln.q) from ln where ln.pid = p.id), 0) s from pr p where jsonb_typeof(p.data->'kit') is distinct from 'array' and coalesce(p.data->>'archived', 'false') <> 'true' and coalesce(p.data->>'hidden', 'false') <> 'true'
      and p.data->>'alert' ~ '^\d+(\.\d+)?$' and (p.data->>'alert')::numeric > 0 and exists (select 1 from ln where ln.pid = p.id) and coalesce((select sum(ln.q) from ln where ln.pid = p.id), 0) <= (p.data->>'alert')::numeric) x;
  if n_late > 0 then o := o || (n_late || ' commande' || case when n_late > 1 then 's' else '' end || ' en retard'); end if;
  if n_day > 0 then o := o || (n_day || ' à livrer aujourd''hui'); end if;
  -- la tournée du jour est déjà annoncée à 5 h : seule, elle ne refait pas une notification
  if n_late = 0 and n_noliv = 0 and coalesce(cardinality(low), 0) = 0 then return null; end if;
  if n_noliv > 0 then o := o || (n_noliv || ' sans livreur'); end if;
  if cardinality(low) > 0 then o := o || ('stock bas : ' || array_to_string(low[1:2], ', ') || case when cardinality(low) > 2 then ' et ' || (cardinality(low) - 2) || ' autre' || case when cardinality(low) > 3 then 's' else '' end else '' end); end if;
  return nullif(array_to_string(o, ' · '), '');
end $$;
create or replace function private.plan_matin() returns int language plpgsql security definer set search_path to '' as $$
declare r record; b text; n int := 0; d date := (now() at time zone 'Africa/Kinshasa')::date;
begin
  for r in select s.id, s.name, array_agg(distinct p.user_id) us from public.shops s join public.push_subs p on p.shop_id = s.id join public.members m on m.shop_id = s.id and m.user_id = p.user_id and m.role in ('proprietaire', 'gerant') where private.shop_active(s.id) group by s.id, s.name loop
    begin b := private.plan_matin_de(r.id, d); if b is null then continue; end if;
      perform private.notify_user(u, 'Votre plan du matin · ' || left(r.name, 40), left(b, 170) || E'\nOuvrez l''Agent IA : « Mon plan du jour ».') from unnest(r.us) u; n := n + cardinality(r.us);
    exception when others then raise warning 'plan_matin % : %', r.id, sqlerrm; end;
  end loop; return n; end $$;
revoke all on function private.plan_matin_de(uuid, date), private.plan_matin() from public, anon, authenticated;

-- BASILUA TECH : combien l'IA sert et coûte, par boutique. Des nombres seulement : aucune question, aucune vente, aucun client.
create or replace function public.admin_ai_usage() returns table(shop_id uuid, name text, rv_used int, rv_max int, mk_used int, mk_max int, tokens_in bigint, tokens_out bigint) language plpgsql stable security definer set search_path to '' as $$
begin if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH' using errcode = '42501'; end if;
  return query select s.id, s.name, coalesce(a.used, 0)::int, private.ia_quota(s.id), coalesce(k.used, 0)::int, private.mk_ai_max(s.id), (coalesce(a.tokens_in, 0) + coalesce(k.tokens_in, 0))::bigint, (coalesce(a.tokens_out, 0) + coalesce(k.tokens_out, 0))::bigint
    from public.shops s left join private.ia_usage a on a.shop_id = s.id and a.month = to_char(now() at time zone 'Africa/Lubumbashi', 'YYYY-MM') left join private.mk_ai k on k.shop_id = s.id and k.month = private.mk_ai_month() order by 3 desc, 2; end $$;
create or replace function public.admin_set_ai_limit(p_shop uuid, p_rv int, p_mk int) returns void language plpgsql security definer set search_path to '' as $$
begin if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH' using errcode = '42501'; end if;
  if p_rv is null or p_mk is null or p_rv not between 0 and 20000 or p_mk not between 0 and 20000 then raise exception 'Nombre entre 0 et 20000'; end if;
  insert into private.ia_limits values (p_shop, p_rv, p_mk) on conflict (shop_id) do update set rv = excluded.rv, mk = excluded.mk; end $$;
revoke all on function public.admin_ai_usage(), public.admin_set_ai_limit(uuid, int, int) from public, anon; grant execute on function public.admin_ai_usage(), public.admin_set_ai_limit(uuid, int, int) to authenticated;

-- Chaque matin à 6 h 30 (Kinshasa) ; appliqué en ligne.
-- select cron.schedule('plan-du-matin', '30 5 * * *', 'select private.plan_matin();');
