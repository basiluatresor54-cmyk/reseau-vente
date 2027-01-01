-- IA : plafond du mois propre à une boutique (sinon le plafond commun de 300). Modifiable seulement par BASILUA TECH, côté serveur.
create table if not exists private.ia_limits (shop_id uuid primary key references public.shops(id) on delete cascade, rv int not null check (rv between 0 and 20000), mk int not null check (mk between 0 and 20000));
revoke all on private.ia_limits from public, anon, authenticated;
create or replace function private.ia_quota(p_shop uuid) returns integer language sql stable set search_path to '' as $$ select coalesce((select rv from private.ia_limits where shop_id = p_shop), private.ia_quota()) $$;
create or replace function private.mk_ai_max(p_shop uuid) returns integer language sql stable set search_path to '' as $$ select coalesce((select mk from private.ia_limits where shop_id = p_shop), private.mk_ai_max()) $$;
revoke all on function private.ia_quota(uuid), private.mk_ai_max(uuid) from public, anon, authenticated;
-- Les quatre fonctions existantes lisent le plafond de la boutique ; le reste de leur texte ne change pas.
do $do$ declare f regprocedure; d text; begin
  foreach f in array array['public.ia_left(uuid)', 'public.ia_take(uuid,text)', 'public.mk_ai_left(uuid)', 'public.mk_ai_take(uuid)']::regprocedure[] loop
    d := replace(replace(pg_get_functiondef(f), 'private.ia_quota()', 'private.ia_quota(p_shop)'), 'private.mk_ai_max()', 'private.mk_ai_max(p_shop)');
    if d !~ '(ia_quota|mk_ai_max)\(p_shop\)' then raise exception 'fonction inattendue : %', f; end if; execute d;
  end loop; end $do$;
