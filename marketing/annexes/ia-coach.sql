-- Assistant IA (apprendre l'application) : permis à toute l'équipe, livreur compris. Même plafond du mois que le reste.
do $do$ declare d text := pg_get_functiondef('public.ia_take(uuid,text)'::regprocedure); e text; begin
  e := replace(d, '  elsif p_task = ''round'' then', '  elsif p_task = ''coach'' then null;
  elsif p_task = ''round'' then');
  if e !~ '''coach'' then null' then raise exception 'ia_take inattendue'; end if; execute e; end $do$;
