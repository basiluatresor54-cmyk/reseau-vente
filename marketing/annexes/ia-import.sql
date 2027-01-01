-- IA pour les importateurs : lire une capture et écrire au fournisseur (patron et gérant) ; plan du matin avec les commandes import.
do $do$ declare d text := pg_get_functiondef('public.ia_take(uuid,text)'::regprocedure); e text; begin
  e := replace(d, '''xlask'')', '''xlask'', ''impread'', ''supplier'')'); if e !~ '''supplier''' then raise exception 'ia_take inattendue'; end if; execute e;
  d := pg_get_functiondef('private.plan_matin_de(uuid,date)'::regprocedure);
  e := replace(d, 'n_web int := 0;', 'n_imp int; n_arr int; n_aco int;');
  e := replace(e, '  if n_late > 0 then o', '  select count(*) filter (where i.data->>''step'' in (''acompte'', ''commande'', ''entrepot'', ''expedie'') and i.data->>''eta'' ~ ''^\d{4}-\d\d-\d\d$'' and i.data->>''eta'' < t), count(*) filter (where i.data->>''step'' = ''arrive''),
         count(*) filter (where i.data->>''step'' = ''acompte'' and coalesce(i.data->''steps''->>''acompte'', i.data->>''date'') <= to_char(p_day - 3, ''YYYY-MM-DD''))
    into n_imp, n_arr, n_aco from public.items i where i.shop_id = p_shop and i.kind = ''move'' and not i.deleted and i.data->>''type'' = ''cmd'';
  if n_imp > 0 then o := o || (n_imp || '' commande'' || case when n_imp > 1 then ''s'' else '''' end || '' import en retard''); end if;
  if n_arr > 0 then o := o || (n_arr || '' arrivée'' || case when n_arr > 1 then ''s'' else '''' end || '' à remettre''); end if;
  if n_aco > 0 then o := o || (n_aco || '' acompte'' || case when n_aco > 1 then ''s'' else '''' end || '' pas encore commandé'' || case when n_aco > 1 then ''s'' else '''' end); end if;
  if n_late > 0 then o');
  e := replace(e, 'if n_late = 0 and n_noliv = 0 and', 'if n_late = 0 and n_noliv = 0 and n_imp = 0 and n_arr = 0 and n_aco = 0 and');
  if e !~ 'n_aco > 0' or e !~ 'n_aco = 0' or e !~ 'n_aco int' then raise exception 'plan inattendu'; end if; execute e; end $do$;
