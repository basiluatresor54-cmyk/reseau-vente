"""Plafond IA propre à une boutique."""
src=open("/home/claude/integration/ia2.py").read();exec(src[:src.index("\nwith sync_playwright()")])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);get('/yesai');c,g=dev(b,p,'tel');login(g,1,s1);g.goto(B);g.wait_for_selector('#rpBar');g.wait_for_timeout(1500);T=g.evaluate("JSON.parse(localStorage.getItem('stock_online_auth')).access_token")
    L=lambda:api(T,{'shop':s1,'task':'state'})[1]['left'];ask={'shop':s1,'today':'2027-01-01','task':'chat','talk':[{'me':True,'text':'x'}]};nx('ok')
    rpc=lambda f:g.evaluate("async a=>{const r=await sb.rpc(a[0],{p_shop:a[1]});return r.error?r.error.message:r.data}",[f,s1])
    t('sans réglage : 300 partout',L()==300 and rpc('mk_ai_left')==300,(L(),rpc('mk_ai_left')))
    Q(f"insert into private.ia_limits values ('{s1}',2000,2000)");t('boutique à 2000',L()==2000 and rpc('mk_ai_left')==2000)
    Q(f"insert into private.ia_usage(shop_id,month,used) values ('{s1}',to_char(now() at time zone 'Africa/Lubumbashi','YYYY-MM'),300) on conflict(shop_id,month) do update set used=300");z=api(T,ask);t('après 300 : continue',z[0]==200 and z[1]['left']==1699,z)
    Q(f"update private.ia_usage set used=2000 where shop_id='{s1}'");t('à 2000 : arrêt',api(T,ask)[0]==429)
    t('une boutique ne peut pas changer son plafond','denied' in str(g.evaluate("async()=>{const r=await sb.schema('private').from('ia_limits').select('*');return JSON.stringify(r.error||r.data)}")).lower() or 'schema' in str(g.evaluate("async()=>{const r=await sb.schema('private').from('ia_limits').select('*');return JSON.stringify(r.error||r.data)}")).lower())
    print(outils.ok,'OK,',outils.bad,'à corriger');b.close()
