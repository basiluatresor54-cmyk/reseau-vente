
/* ---------- IA de Claude : lire une commande WhatsApp, répondre à une question sur la boutique ---------- */
(function(){
  if(typeof A === 'undefined' || typeof ONLINE === 'undefined' || typeof sb === 'undefined') return;
  const ERR = {not_configured:"L'IA n'est pas encore allumée : il faut mettre la clé Claude sur le serveur. Contactez BASILUA TECH.", quota:"Le nombre de demandes à l'IA de ce mois est atteint. Elle revient le 1er du mois prochain.",
    subscription_expired:"Votre abonnement est terminé : renouvelez-le pour utiliser l'IA.", denied:"Vous n'avez pas accès à cette fonction de l'IA.", ai_key:"La clé Claude n'est pas valable. Contactez BASILUA TECH.",
    ai_credit:"Le crédit Claude de BASILUA TECH est épuisé. Contactez BASILUA TECH.", ai_unavailable:"L'IA ne répond pas pour le moment. Réessayez dans un instant.", login:'Reconnectez-vous puis réessayez.', bad:'Demande incomplète.', net:'Pas de connexion internet. Réessayez.',
    too_long:'Il y a trop de lignes sur cette photo. Prenez-la en deux fois.', too_big:'Photo trop lourde. Réessayez avec une autre photo.'};
  async function call(body){ if(!ONLINE.shop) return {error:'login'}; if(navigator.onLine === false) return {error:'net'};
    try{ const {data, error} = await sb.functions.invoke('ia', {body:Object.assign({shop:ONLINE.shop.id, today:today()}, body)});
      if(!error) return data || {error:'ai_unavailable'};
      try{ const j = await error.context.json(); return {error:(j && j.error) || 'ai_unavailable'}; }catch(_){ return {error:/fetch|network|Failed/i.test(error.message || '') ? 'net' : 'ai_unavailable'}; } }
    catch(e){ return {error:'net'}; } }
  window.__iaCall = call; window.__iaErr = e => ERR[e] || ERR.ai_unavailable;
  const staff = () => ONLINE.shop && ['proprietaire', 'gerant', 'vendeur'].includes(ONLINE.role);
  const boss = () => ONLINE.shop && ['proprietaire', 'gerant'].includes(ONLINE.role);

  /* --- 1) Lire une commande collée --- */
  function orderText(o){ const L = [];
    if(o.client) L.push('Nom : ' + o.client); if(o.phone) L.push('Téléphone : ' + o.phone); if(o.addr) L.push('Adresse : ' + o.addr); if(o.city) L.push('Ville : ' + o.city);
    const items = (o.items || []).filter(x => prod(x.id));
    const line = x => { const P = prod(x.id); let t = P.name + ' x ' + x.qty; if(x.total && (!x.cur || x.cur === P.cur) && !(x.qty > 1 && num(x.total) <= num(P.sell))) t += ' = ' + x.total + ' ' + (P.cur === '$' ? '$' : 'FC'); return t; };
    if(items.length === 1) L.push('Produit : ' + line(items[0])); else items.forEach(x => L.push(line(x)));
    if(o.time) L.push('Heure : ' + o.time.replace(':', 'h'));
    if(o.note) L.push('Note : ' + o.note); return L.join('\n'); }
  window.__iaOrderText = orderText;
  async function readOrder(){ const tx = document.getElementById('pasteTx'), go = document.getElementById('pasteGo'), msg = document.getElementById('pasteMsg'), b = document.getElementById('iaRead'); if(!tx || !go) return;
    const raw = tx.value.trim(); if(!raw){ toast("Collez d'abord le message du client"); return; }
    b.disabled = true; const t0 = b.textContent; b.textContent = 'Lecture…'; if(msg) msg.textContent = "L'IA de Claude lit le message…";
    const r = await call({task:'order', text:raw, products:S.products.filter(p => !p.hidden).map(p => ({id:p.id, name:p.name})), cities:typeof cities === 'function' ? cities().filter(c => c && c !== 'Sans ville') : []});
    b.disabled = false; b.textContent = t0;
    if(r.error || !r.order){ if(msg) msg.innerHTML = `<span class="red">${esc(ERR[r.error] || ERR.ai_unavailable)}</span>`; return; }
    const o = r.order; window.__iaOrig = raw; tx.value = orderText(o); go.click();
    const f = document.getElementById('mf'); if(f){ if(o.date && f.elements.ddate) f.elements.ddate.value = o.date; if(o.time && f.elements.dtime) f.elements.dtime.value = o.time; if(window.__iaAdr) window.__iaAdr(f, o.adr); }
    if(msg) msg.insertAdjacentHTML('afterbegin', `<b>Lu par l'IA de Claude.</b> ${o.items && o.items.length ? '' : '<span class="red">Aucun produit reconnu : choisissez-le. </span>'}<button type="button" class="link" id="iaOrig" style="font-size:13px">Revoir le message d'origine</button><br>`);
    const og = document.getElementById('iaOrig'); if(og) og.onclick = () => { tx.value = window.__iaOrig || ''; og.remove(); }; }
  new MutationObserver(() => { const go = document.getElementById('pasteGo'); if(go && !document.getElementById('iaRead') && staff()){ go.insertAdjacentHTML('afterend', `<button type="button" class="btn sm" id="iaRead" title="Pour les messages mélangés : plusieurs produits, adresse longue…">Lire avec l'IA</button>`); document.getElementById('iaRead').onclick = readOrder; } })
    .observe(document.body, {childList:true, subtree:true});

  /* --- 2) Poser une question : l'IA répond avec les chiffres de la boutique --- */
  const r2 = v => Math.round(v * 100) / 100, $u = v => r2(v) + ' $';
  function facts(){ const t = today(), d = s => new Date(s + 'T12:00:00'), add = (s, n) => { const x = d(s); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    const ws = weekStart(), lws = add(ws, -7), mo = t.slice(0, 7), pm = (() => { const x = d(t.slice(0, 8) + '01'); x.setMonth(x.getMonth() - 1); return x.toISOString().slice(0, 7); })();
    const P = [['Aujourd\'hui (' + t + ')', x => x === t], ['Hier', x => x === add(t, -1)], ['Cette semaine (depuis ' + ws + ')', x => x >= ws && x <= t], ['Semaine passée', x => x >= lws && x < ws],
      ['Ce mois (' + mo + ')', x => (x || '').slice(0, 7) === mo], ['Mois passé (' + pm + ')', x => (x || '').slice(0, 7) === pm], ['Cette année', x => (x || '').slice(0, 4) === t.slice(0, 4)], ['Depuis le début', () => true]];
    const per = P.map(([lab, ok]) => { const r = {n:0, q:0, ca:0, cost:0, comm:0, dep:0, loss:0};
      S.moves.forEach(m => { if(m.type === 'vente' && m.status === 'livre' && ok(mday(m))){ r.n++; r.q += num(m.qty); r.ca += saleUSD(m); r.cost += num(m.qty) * num(m.costU); r.comm += m.liv ? num(m.qty) * num(m.commU) : 0; }
        else if(m.type === 'depense' && ok(m.date)) r.dep += moneyUSD(m); else if(m.type === 'perte' && ok(m.date)) r.loss += num(m.qty) * num(m.costU); });
      return `${lab} : ${r.n} vente(s) livrée(s), ${r.q} pièce(s), chiffre d'affaires ${$u(r.ca)}, coût d'achat ${$u(r.cost)}, commissions livreurs ${$u(r.comm)}, dépenses ${$u(r.dep)}, pertes ${$u(r.loss)}, bénéfice net ${$u(r.ca - r.cost - r.comm - r.dep - r.loss)}`; });
    const st = stockAt(), byP = {}; S.moves.forEach(m => { if(m.type === 'vente' && m.status === 'livre' && (mday(m) || '').slice(0, 7) === mo){ const x = byP[m.pid] = byP[m.pid] || {q:0, a:0}; x.q += num(m.qty); x.a += saleUSD(m); } });
    const prods = S.products.filter(p => !p.hidden).map(p => `${p.name} : prix ${p.sell} ${p.cur}, stock au dépôt ${qAt(st, '', p.id)}, stock chez les livreurs ${r2(inHands(st, p.id))}, vendu ce mois ${(byP[p.id] || {}).q || 0} pièce(s) pour ${$u((byP[p.id] || {}).a || 0)}${num(p.alert) ? ', alerte stock bas à ' + p.alert : ''}`);
    const livs = S.livreurs.map(l => { const s = livStats(l.id); return `${l.name} (${l.city || 'sans ville'}) : ${r2(s.hand)} pièce(s) en main, ${s.nPend} commande(s) à livrer, doit verser ${$u(s.toRemit)}, commissions à lui payer ${$u(s.toPay)}, ${s.nLiv} livraison(s) au total`; });
    const pend = S.moves.filter(m => m.type === 'vente' && (m.status === 'attente' || m.status === 'encours')), late = pend.filter(m => (m.ddate || m.date) < t);
    let cl = []; try{ cl = clientsList().filter(c => c.n).sort((a, b) => b.total - a.total).slice(0, 15).map(c => `${c.name || 'Sans nom'} : ${c.n} achat(s), ${$u(c.total)} livrés, dernier achat le ${c.last || '?'}`); }catch(_){ }
    return ['BOUTIQUE : ' + (S.settings.shop || ''), 'Montants en dollars ($), taux ' + (typeof rate === 'function' ? rate() : '') + ' FC pour 1 $.', '', 'VENTES PAR PÉRIODE', ...per, '',
      `COMMANDES À LIVRER : ${pend.length} (dont ${late.length} en retard), pour ${$u(pend.reduce((a, m) => a + saleUSD(m), 0))}`, '', 'PRODUITS', ...prods, '', 'LIVREURS', ...(livs.length ? livs : ['Aucun livreur']), '',
      'MEILLEURS CLIENTS', ...(cl.length ? cl : ['Aucun'])].join('\n').slice(0, 11500); }
  window.__iaFacts = facts;
  const EX = ["Combien j'ai gagné cette semaine ?", 'Quel livreur me doit le plus ?', 'Quels produits se vendent le mieux ce mois ?', 'Quels produits vont bientôt manquer ?', 'Comment va ce mois par rapport au mois passé ?'];
  A.iaask = async q0 => { if(!boss()){ toast("Réservé au patron et au gérant"); return; }
    sheet("Demander à l'IA", `<p class="note" style="margin-bottom:8px">Posez une question sur votre boutique. L'IA de Claude répond avec vos chiffres.</p>
      <div class="f"><textarea id="iaQ" rows="2" maxlength="500" placeholder="Ex : Combien j'ai gagné cette semaine ?">${esc(typeof q0 === 'string' ? q0 : '')}</textarea></div>
      <div class="chips" style="flex-wrap:wrap;margin:8px 0">${EX.map(x => `<button class="chip iaEx">${esc(x)}</button>`).join('')}</div>
      <button class="btn primary block" id="iaGo">Demander</button><div id="iaOut" style="margin-top:12px"></div><p class="note" id="iaLeft" style="margin-top:8px"></p>`);
    const Q = $('#iaQ'), out = $('#iaOut'), go = $('#iaGo');
    document.querySelectorAll('#shb .iaEx').forEach(b => b.onclick = () => { Q.value = b.textContent; go.click(); });
    go.onclick = async () => { const q = Q.value.trim(); if(!q){ Q.focus(); return; } go.disabled = true; out.innerHTML = '<p class="note">L\'IA réfléchit…</p>';
      const r = await call({task:'ask', question:q, facts:facts()}); go.disabled = false;
      if(r.error || !r.answer){ out.innerHTML = `<div class="card"><span class="red">${esc(ERR[r.error] || ERR.ai_unavailable)}</span></div>`; return; }
      out.innerHTML = `<div class="card" id="iaAns" style="font-size:15.5px;line-height:1.5;white-space:pre-line">${esc(r.answer)}</div>${r.flagged && r.flagged.length ? `<p class="note" style="margin-top:6px">Calcul fait par l'IA (${esc(r.flagged.join(', '))}) : vérifiez-le si c'est important.</p>` : ''}`;
      if(typeof r.left === 'number') $('#iaLeft').textContent = r.left + ' demande(s) à l\'IA restantes ce mois.'; };
    if(Q.value) go.click(); };
  try{ if(typeof ACT_PERM !== 'undefined') delete ACT_PERM.iaask; }catch(_){ }

  // Dans « Rechercher partout » et dans « Plus »
  if(typeof gsSheet === 'function'){ const g0 = gsSheet; gsSheet = function(){ const r = g0.apply(this, arguments); try{ const i = $('#gsIn'); if(boss() && i){ i.insertAdjacentHTML('afterend', `<button class="btn block" id="iaFromGs" style="margin-top:8px">Demander à l'IA (une question sur vos chiffres)</button>`); $('#iaFromGs').onclick = () => A.iaask(i.value || ''); } }catch(_){ } return r; }; }
  const rr = render;
  render = function(){ const out = rr.apply(this, arguments); try{ const M = document.getElementById('main');
      if(M && view === 'plus' && boss() && !M.querySelector('#iaCard')){ const h = `<div class="card" id="iaCard" style="margin-bottom:12px;display:flex;align-items:center;gap:10px"><div style="flex:1"><b style="font-size:16px">Demander à l'IA</b><div class="note">« Combien j'ai gagné cette semaine ? », « Quel livreur me doit le plus ? »</div></div><button class="btn primary" data-a="iaask">Demander</button></div>`;
        const a = M.querySelector('#fmCard') || M.querySelector('#pubCard'); if(a) a.insertAdjacentHTML('beforebegin', h); else { const g = M.querySelector('[data-a="gsearch"]'), gc = g ? [...M.children].find(c => c.contains(g)) : null; if(gc) gc.insertAdjacentHTML('afterend', h); else M.insertAdjacentHTML('afterbegin', h); } }
    }catch(e){ console.error(e); } return out; };
})();
