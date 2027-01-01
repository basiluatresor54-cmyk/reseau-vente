
/* ---------- BASILUA Marketing : carte dans « Plus » et entrée du menu de gauche (ordinateur) ----------
   Le module complet est dans le dossier marketing/. Il reprend cette connexion et cette boutique. Propriétaire et gérant seulement. */
(() => {
  if(typeof ONLINE === 'undefined') return;
  const MK = new URL('marketing/', location.href.split(/[?#]/)[0]).href;
  // Ouvert à toutes les boutiques le 01/01/2027 (accord de Mr Basilua). Pour refermer : remettre la liste, et base/marketing-ouvert-retour-arriere.sql.
  const MK_SHOPS = null;
  const mkOk = () => !!ONLINE.shop && ['proprietaire', 'gerant'].includes(ONLINE.role) && (!MK_SHOPS || MK_SHOPS.includes(ONLINE.shop.id));
  const ICO = '<svg class="i" viewBox="0 0 24 24"><path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1Z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/></svg>';
  let going = false;
  A.mkopen = async () => { if(going) return;
    if(!mkOk()){ toast('Réservé au propriétaire et au gérant.'); return; }
    going = true; toast('Ouverture de BASILUA Marketing…');
    // Une vente faite à l'instant part d'abord : Marketing la trouve dès l'ouverture. Quatre secondes au plus, jamais bloqué sans réseau.
    try{ const left = () => shopWritable() ? computeDirty().length : 0, end = Date.now() + 4000; clearTimeout(SYNC.t);
      while(navigator.onLine !== false && Date.now() < end){ if(SYNC.busy){ await new Promise(r => setTimeout(r, 120)); continue; } if(!left()) break; await Promise.race([syncNow(), new Promise(r => setTimeout(r, end - Date.now()))]); if(SYNC.state === 'error' || SYNC.state === 'offline') break; } }catch(_){}
    // Appareil pas encore à jour : l'ancien fichier hors connexion ouvrirait Stock à la place du module. On attend le nouveau.
    try{ const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration();
      if(reg && navigator.onLine !== false){
        const isMk = async () => (await (await fetch(MK, {cache:'no-store'})).text()).includes('/marketing/_next/');
        if(!await isMk()){ await reg.update(); for(let i = 0; i < 20 && !await isMk(); i++) await new Promise(r => setTimeout(r, 500)); } }
    }catch(_){}
    going = false; location.href = MK; };
  try{ if(typeof ACT_PERM !== 'undefined') delete ACT_PERM.mkopen; }catch(_){}
  const HASH = {'#plus':'plus', '#reglages':'reglages', '#perso':'perso'}; let back = HASH[location.hash] || ''; if(back) try{ history.replaceState(null, '', location.pathname + location.search); }catch(_){}
  window.addEventListener('pageshow', () => { going = false; });
  // WhatsApp d'envoi choisi dans Marketing sur ce téléphone Android : les boutons WhatsApp d'ici ouvrent la même application. Sans choix, rien ne change.
  const PK = {wa:'com.whatsapp', w4b:'com.whatsapp.w4b'};
  const toApp = href => { try{ if(!/Android/i.test(navigator.userAgent) || !mkOk()) return ''; const app = JSON.parse(localStorage.getItem('mk_sender') || '{}').app; if(!Object.prototype.hasOwnProperty.call(PK, app)) return '';
    const u = new URL(href, location.href), n = u.pathname.slice(1); if(u.hostname !== 'wa.me' || !/^\+?\d*$/.test(n)) return ''; const x = u.searchParams.get('text') || '';
    return 'intent://send?' + [n && 'phone=' + n.replace('+', ''), x && 'text=' + encodeURIComponent(x)].filter(Boolean).join('&') + '#Intent;scheme=whatsapp;package=' + PK[app] + ';end'; }catch(_){ return ''; } };
  const goApp = href => { const a = document.createElement('a'); a.href = href; a.dataset.mkwa = '1'; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); };
  const wo = window.open; window.open = function(u){ const x = typeof u === 'string' || u instanceof URL ? toApp(String(u)) : ''; if(x){ goApp(x); return null; } return wo.apply(window, arguments); };
  window.addEventListener('click', e => { if(e.defaultPrevented) return; const a = e.target && e.target.closest && e.target.closest('a[href*="wa.me/"]'); if(!a) return; const x = toApp(a.href); if(x){ e.preventDefault(); goApp(x); } });
  const r0 = render;
  render = function(){
    if(back && ONLINE.shop){ const to = back; back = ''; if(mkOk()) view = to; } // retour depuis le module
    const out = r0.apply(this, arguments);
    try{ if(!mkOk()) return out; const M = document.getElementById('main'), N = document.getElementById('nav');
      if(N && !N.querySelector('.mkNav')){ const p = N.querySelector('[data-a="nav:plus"]'), h = `<button class="mkNav" data-a="mkopen">${ICO}<span>Marketing</span></button>`; if(p) p.insertAdjacentHTML('beforebegin', h); }
      if(M && view === 'plus' && !M.querySelector('#mkTile')){
        const h = `<button class="bqTile" id="mkTile" data-a="mkopen"><b>BASILUA Marketing</b><small>Gestion intelligente des contacts, campagnes WhatsApp, prospects, clients et ventes.</small></button>`;
        const w = M.querySelector('#waTile'), t = M.querySelector('.bqTiles'); if(w) w.insertAdjacentHTML('beforebegin', h); else if(t) t.insertAdjacentHTML('beforeend', h); else M.insertAdjacentHTML('afterbegin', `<div class="bqTiles">${h}</div>`); }
    }catch(e){ console.error(e); } return out; };
  const css = document.createElement('style'); css.textContent = '.bqTile#mkTile{grid-column:1/-1;min-height:84px;background:linear-gradient(130deg,color-mix(in srgb,var(--g1,var(--brand)) 80%,#000),color-mix(in srgb,var(--g1,var(--brand)) 94%,#000));border:1px solid rgba(255,255,255,.22)}#mkTile b,#mkTile small{color:var(--brand-ink)}@media (max-width:899px){nav.nav .mkNav{display:none!important}}'; document.head.appendChild(css);
})();

/* ---------- BASILUA Marketing : refus respectés, déconnexion propre, nombres pour BASILUA TECH ---------- */
(() => {
  if(typeof ONLINE === 'undefined') return;
  const tail = k => String(k || '').replace(/\D/g, '').slice(-9), slot = () => KEY + '_mkout';
  // Vente envoyée : Marketing, s'il est ouvert dans un autre onglet de cet appareil, la lit aussitôt
  const pd0 = pushDirty; pushDirty = async function(){ let had = 0; try{ had = computeDirty().length; }catch(_){} const r = await pd0.apply(this, arguments); if(had) try{ localStorage.setItem('mk_ping', String(Date.now())); }catch(_){} return r; };
  let set = null, of = '', at = 0;
  const cached = () => { if(!ONLINE.shop) return new Set(); if(of !== ONLINE.shop.id){ of = ONLINE.shop.id; at = 0; try{ set = new Set(JSON.parse(localStorage.getItem(slot()) || '[]')); }catch(_){ set = new Set(); } } return set; };
  // Un refus noté dans le module compte aussi dans le message groupé et les relances
  window.MK_OUT = key => { const t = tail(key); return t.length === 9 && cached().has(t); };
  const load = async () => { if(!sb || !ONLINE.shop || !['proprietaire', 'gerant', 'vendeur'].includes(ONLINE.role)) return; const shop = ONLINE.shop.id; cached(); if(Date.now() - at < 60e3) return; at = Date.now();
    try{ const {data, error} = await sb.rpc('mk_refusals', {p_shop:shop}); if(error || !Array.isArray(data) || !ONLINE.shop || ONLINE.shop.id !== shop){ if(error) at = 0; return; }
      const l = [...new Set(data.map(tail))].sort(), old = [...cached()].sort(); if(l.join() === old.join()) return; set = new Set(l); localStorage.setItem(slot(), JSON.stringify(l)); if(!document.querySelector('.sheet') && document.activeElement === document.body) render(); }catch(_){ at = 0; } };
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') load(); }); window.addEventListener('online', load); setInterval(() => { if(document.visibilityState === 'visible') load(); }, 5 * 60e3);
  const r0 = render; let use = null, askAt = 0;
  render = function(){ const out = r0.apply(this, arguments); load();
    // BASILUA TECH ne voit que des nombres : jamais un client, un message ou une campagne
    try{ if(view === 'admin' && ONLINE.admin){ const M = document.getElementById('main'); if(Date.now() - askAt > 60e3){ askAt = Date.now(); sb.rpc('mk_admin_usage').then(({data, error}) => { if(!error && data){ use = data; if(view === 'admin') render(); } }, () => {}); }
      if(use && M && !M.querySelector('#mkUse')) M.insertAdjacentHTML('beforeend', `<div class="card" id="mkUse" style="margin-top:12px"><b>BASILUA Marketing</b><p class="note" style="margin:4px 0 0">${fmt(use.boutiques)} boutique(s), ${fmt(use.fiches)} fiche(s) client, ${fmt(use.campagnes)} campagne(s). Place utilisée : ${use.marketing_mo} Mo sur ${use.base_mo} Mo pour toute la base.</p></div>`); } }catch(e){ console.error(e); }
    return out; };
  /* Copies du module gardées sur cet appareil : effacées à la déconnexion, sauf si quelque chose n'est pas encore en ligne */
  const peek = name => new Promise(ok => { const q = indexedDB.open(name); q.onerror = () => ok(null); q.onupgradeneeded = () => { try{ q.transaction.abort(); }catch(_){} };
    q.onsuccess = () => { const db = q.result; if(!db.objectStoreNames.contains('kv')){ db.close(); return ok({}); }
      const t = db.transaction('kv'), st = t.objectStore('kv'), k = st.getAllKeys(), m = st.get('mk-state'), v = st.getAll(IDBKeyRange.bound('asset:', 'asset;')), w = st.getAll(IDBKeyRange.bound('mkq:', 'mkq;'));
      t.oncomplete = () => { db.close(); ok({wait:w.result.length, joined:!!(m.result && m.result.joined), rows:k.result.filter(x => /^(contact|campaign|event):/.test(x)).length, video:v.result.filter(a => a.kind === 'video').length}); }; t.onerror = () => { db.close(); ok(null); }; }; });
  const mine = async user => { let l = []; try{ l = (await indexedDB.databases()).map(d => d.name); }catch(_){ if(ONLINE.shop) l = [`basilua-mk-${ONLINE.shop.id}.${user}`]; } return l.filter(n => n && n.startsWith('basilua-mk-') && n.endsWith('.' + user)); };
  const clean = async (user, names, slotKey) => { for(const n of names){ await new Promise(ok => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => ok(); setTimeout(ok, 1500); }); const id = n.slice(11); for(const k of Object.keys(localStorage)) if(k.endsWith('@' + id)) localStorage.removeItem(k); } if(slotKey) localStorage.removeItem(slotKey); };
  window.mkForget = async id => { const u = ONLINE.user && ONLINE.user.id; for(const n of await mine(u || '')) if(n.startsWith('basilua-mk-' + id + '.')) await clean(u, [n]); };
  const l0 = logout;
  logout = async function(force){
    const user = ONLINE.user && ONLINE.user.id, slotKey = ONLINE.shop ? slot() : null; let del = [];
    try{ if(user){ let video = 0, wait = 0; for(const n of await mine(user)){ const x = await peek(n); if(!x) continue; if(x.wait || (!x.joined && x.rows)){ wait += x.wait || 1; continue; } if(x.video && force) continue; video += x.video || 0; del.push(n); }
      if(wait && !force && !await ask(`BASILUA Marketing : ${wait} changement(s) ne sont pas encore en ligne. Ils resteront gardés sur cet appareil et partiront à votre prochaine connexion ici. Pour les envoyer maintenant, ouvrez BASILUA Marketing avec internet.`, 'Se déconnecter')) return;
      if(video && !force && !await ask(`BASILUA Marketing : ${video} vidéo(s) existent seulement sur cet appareil et seront effacées. Vos contacts, campagnes et photos restent en ligne.`, 'Se déconnecter')) return; } }catch(e){ console.error(e); del = []; }
    await l0(force); if(!ONLINE.user && user) try{ await clean(user, del, slotKey); }catch(_){}
  };
})();

/* ---------- Coûts et commissions : écrans des personnes qui ne les voient pas ----------
   Le serveur n'envoie déjà plus ces montants. Ici, on retire seulement les lignes devenues vides ou fausses (0 $, « à compléter »). */
(() => {
  if(typeof ONLINE === 'undefined' || typeof costLvl !== 'function') return;
  const COST = /prix d.achat|co[uû]ts? |co[uû]t$|achat du pack|b[ée]n[ée]fice|marge|valeur du stock/i, COMM = /commission|gagn[ée]|reste à payer|mode de paiement|salaire|déjà payé/i;
  const FIELDS = ['buy', 'cost', 'supAmt', 'shipAmt', 'dutyAmt', 'extraAmt'], CFIELDS = ['comm', 'commMode'];
  function scrub(root){
    if(!root || !ONLINE.shop || !maskOn()) return; const l = costLvl(); if(l === 'liv') return; const hide = t => COST.test(t) || (l === '0' && COMM.test(t));
    root.querySelectorAll('.dl, .kpi, .kv > div').forEach(e => { const f = e.matches('.kpi') ? e.querySelector('.l') : e.matches('.dl') ? e.firstElementChild : e.querySelector('span'); if(f && hide(f.textContent)) e.remove(); });
    root.querySelectorAll('.it .d, .d').forEach(e => { if(/ · (achat|commission) /.test(e.textContent)) e.innerHTML = e.innerHTML.replace(/ · achat (?:<[^>]*>|[^·<])*(?=·|$)/, ' ').replace(/· commission (?:<[^>]*>|[^·<])*(?=·|$)/, l === '0' ? '' : '$&').replace(/· <span class="red">prix d'achat \?<\/span>/, ''); });
    root.querySelectorAll('form').forEach(f => { for(const n of FIELDS.concat(l === '0' ? CFIELDS : [])){ const i = f.elements[n]; if(!i || i.length > 1 && !i.tagName) continue; i.required = false; const box = i.closest('label.f') || i.closest('.f') || i.parentElement; if(box) box.style.display = 'none'; } });
    root.querySelectorAll('.donutrow').forEach(e => { const c = e.closest('.card'), h = c && c.previousElementSibling; if(h && h.matches('.sec')) h.remove(); if(c) c.remove(); });
    root.querySelectorAll('.kpi .s').forEach(e => { e.textContent = e.textContent.replace(/ · valeur .*$/, ''); });
    root.querySelectorAll('details > summary').forEach(e => { if(/^\W*Privé : fournisseur/.test(e.textContent)) e.parentElement.style.display = 'none'; });
    root.querySelectorAll('[data-a="goals"] b').forEach(e => { e.textContent = e.textContent.replace(' et de bénéfice', ''); });
    root.querySelectorAll('[data-a="goals"] .note').forEach(e => { if(COST.test(e.textContent)) e.textContent = ''; });
    if(l === '0'){ root.querySelectorAll('[data-a^="money:paiecomm"], [data-a^="releve:"], [data-a="money:depense"]').forEach(e => e.remove());
      root.querySelectorAll('table').forEach(t => { const r = t.rows[0]; if(!r) return; const k = [...r.cells].findIndex(c => /commission/i.test(c.textContent)); if(k >= 0) for(const x of [...t.rows]) if(x !== r && x.cells.length === r.cells.length) x.deleteCell(k); if(k >= 0) r.deleteCell(k); }); }
    root.querySelectorAll('.biCost, #cmdMarge, #kitSum').forEach(e => { e.style.display = 'none'; });
    root.querySelectorAll('.card, .warnbox, .sec, .note, p, button.it').forEach(e => { if(!e.children.length || e.matches('.note, p, .sec, button.it')){ const t = e.textContent; if(t.length < 260 && !e.querySelector('input,select,form') && hide(t)) e.remove(); } });
    root.querySelectorAll('.card').forEach(e => { if(!e.id && !e.textContent.trim() && !e.querySelector('img,input,svg,canvas')) e.remove(); });
  }
  const safe = r => { try{ scrub(r); }catch(e){ console.error(e); } };
  const r0 = render; render = function(){ const out = r0.apply(this, arguments); safe(document.getElementById('main')); return out; };
  const s0 = sheet; sheet = function(){ const out = s0.apply(this, arguments); safe(document.getElementById('shb')); return out; };
  // Les montants recalculés pendant la saisie (« bénéfice sur cette vente »…)
  const cut = h => { h = h.replace(/(?: · )?B[ée]n[ée]fice : [^·<]*/g, ''); return costLvl() === '0' ? h.replace(/Commission livreur : [^·<]*/g, '').replace(/^\s*·\s*/, '') : h; };
  new MutationObserver(() => { if(maskOn() && costLvl() !== 'liv') document.querySelectorAll('#shb .tot small').forEach(e => { const h = cut(e.innerHTML); if(h !== e.innerHTML) e.innerHTML = h; }); }).observe(document.body, {childList:true, subtree:true});
})();

/* ---------- BASILUA Marketing : même apparence. On dépose ici la couleur, la police, le style, le logo et le fond du moment ; le module les reprend tels quels. ---------- */
(() => {
  if(typeof render !== 'function') return;
  const H = document.documentElement, V = ['--brand','--brand-rgb','--brand-ink','--brand-soft','--brand-tx','--g1','--g2','--g1-rgb','--g2-rgb','--t1','--t2','--appfont'];
  let last = '';
  const put = () => { try{ if(typeof ONLINE === 'undefined' || !ONLINE.shop || !S || !S.settings) return; const st = S.settings, v = {}; for(const k of V){ const x = H.style.getPropertyValue(k).trim(); if(x) v[k] = x; }
      const w = document.querySelector('#wm b'), w2 = document.querySelector('#wm span'), P = persoGet(), n = st.shop || ONLINE.shop.name || '';
      const s = JSON.stringify({s:ONLINE.shop.id, c:H.className, t:H.dataset.theme, v, n, i:initials(n), l:st.logo && String(st.logo).length < 300000 ? st.logo : '', b:{color:st.color || '', grad:st.grad || '', font:st.font || ''}, z:P.zoom || '', p:['proprietaire', 'gerant'].includes(ONLINE.role) && st.wa ? '+' + phoneNorm(st.wa) : '', w:w ? [w.textContent, w2 ? w2.textContent : ''] : null});
      if(s !== last){ localStorage.setItem('stock_look', s); last = s; } }catch(_){ } };
  // Police choisie sur ce téléphone (réglage « Apparence » de Marketing) ; sinon celle de la boutique
  const f0 = applyFont; applyFont = function(){ const k = persoGet().font, st = S && S.settings; if(!k || !st || !FONTS.some(x => x[0] === k)) return f0.apply(this, arguments); const o = st.font; st.font = k; try{ return f0.apply(this, arguments); } finally { if(o === undefined) delete st.font; else st.font = o; } };
  const sf0 = A.setfont; if(sf0) A.setfont = function(){ const P = persoGet(); if(P.font){ delete P.font; persoSet(P); } return sf0.apply(this, arguments); };
  const rp0 = A.preset_perso; if(rp0) A.preset_perso = async function(){ await rp0.apply(this, arguments); applyFont(); };
  try{ if(S && S.settings) applyFont(); }catch(_){}
  // Apparence changée dans Marketing pendant que cette page attendait : on la reprend tout de suite
  const again = () => { try{ applyStyle(); applyTheme(); window.fxApply && window.fxApply(); applyZoom(); applyFont(); if(ONLINE.shop && document.activeElement === document.body) render(); }catch(_){ } };
  window.addEventListener('pageshow', e => { if(e.persisted) again(); });
  window.addEventListener('storage', e => { if(['stock_perso', 'stock_style', 'stock_theme', 'stock_glow', 'stock_tod'].includes(e.key)) again(); });
  let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(put, 60); };
  const r0 = render; render = function(){ const out = r0.apply(this, arguments); soon(); return out; };
  const a0 = A.mkopen; if(a0) A.mkopen = function(){ put(); return a0.apply(this, arguments); };
  new MutationObserver(soon).observe(H, {attributes:true, attributeFilter:['class', 'style', 'data-theme']}); soon();
})();
