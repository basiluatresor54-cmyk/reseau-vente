
/* ---------- Garde-fou : la copie du téléphone abîmée ou en retard n'efface jamais rien en ligne ----------
   Une ligne absente du téléphone n'est supprimée en ligne que si quelqu'un l'a vraiment supprimée ici.
   Sinon (mémoire pleine, copie abîmée, application ouverte deux fois), elle est relue depuis le serveur. */
(() => {
  if(typeof openShop !== 'function' || typeof saveMeta !== 'function' || typeof applyRow !== 'function') return;
  const DEL = k => (k || KEY) + '_del', read = k => { try{ return JSON.parse(localStorage.getItem(k) || 'null'); }catch(_){ return null; } };
  const shopOf = k => { try{ const t = localStorage.getItem(k); return t ? (window.__unpack ? window.__unpack(k, t) : JSON.parse(t)) : null; }catch(_){ return null; } };
  const ids = s => { const o = new Set(); for(const [kind, arr] of KINDS) for(const x of (s && s[arr]) || []) if(x && x.id != null) o.add(kind + ':' + x.id); return o; };
  const missing = (s, h) => { const o = ids(s); return Object.keys(h || {}).filter(k => h[k] !== 'x' && !o.has(k)); };
  const mine = () => ONLINE.shop && ONLINE.role !== 'livreur' && KEY === 'stock_online_' + ONLINE.shop.id;
  /* Avant d'ouvrir : la copie du téléphone correspond-elle à ce que le serveur connaît ? */
  function repair(id, role){ const k = 'stock_online_' + id, m = read(k + '_sync'); if(!m || !m.h) return; const raw = localStorage.getItem(k), s = shopOf(k);
    if(!s || typeof s !== 'object'){ if(raw) localStorage.removeItem(k); localStorage.removeItem(k + '_sync'); localStorage.removeItem(DEL(k)); return; }
    if(role === 'livreur') return; const ok = new Set(read(DEL(k)) || []), lost = missing(s, m.h).filter(x => !ok.has(x)); if(!lost.length) return;
    lost.forEach(x => { delete m.h[x]; }); m.last = null; localStorage.setItem(k + '_sync', JSON.stringify(m)); }
  const o0 = openShop; openShop = function(shop){ if(shop && shop.id) try{ repair(shop.id, shop.role); }catch(e){ console.error(e); } return o0.apply(this, arguments); };
  /* Ce que la personne supprime est noté avant l'enregistrement */
  let last = ''; const noteDel = () => { if(!mine()) return; const L = missing(S, META.h), t = L.length ? JSON.stringify(L) : ''; if(t && KEY + t === last) return; try{ t ? localStorage.setItem(DEL(), t) : localStorage.removeItem(DEL()); last = KEY + t; }catch(_){} };
  /* L'application ouverte deux fois sur le même téléphone : on repart de la copie de l'autre, plus ce qui a été fait ici */
  let other = false;
  function adopt(keep){ other = false; if(!mine()) return 0; const m = read(KEY + '_sync'), s = shopOf(KEY); if(!m || !m.h || !s) return 0; repair(ONLINE.shop.id, ONLINE.role); const work = computeDirty(), was = S.settings; S = load(); META = loadMeta(); if(keep) S.settings = was;
    for(const x of work){ const a = S[ARR[x.kind]], i = a.findIndex(y => String(y.id) === x.id); if(x.deleted){ if(i >= 0) a.splice(i, 1); } else if(i >= 0) a[i] = x.data; else a.push(x.data); } return work.length; }
  window.addEventListener('storage', e => { if(e.key !== KEY || !e.newValue || !mine()) return; other = true; setTimeout(function go(){ if(!other) return; if(!$('#ov').hidden) return setTimeout(go, 1500); try{ if(adopt()) rawSave(); render(); scheduleSync(300); }catch(x){ console.error(x); } }, 400); });
  const s0 = save; save = function(){ try{ if(other) adopt(true); noteDel(); }catch(e){ console.error(e); } return s0.apply(this, arguments); };
  /* Le repère de lecture n'avance sur le téléphone que si les données y sont vraiment */
  let fresh = false, failAt = 0; const a0 = applyRow; applyRow = function(){ const r = a0.apply(this, arguments); if(r) fresh = true; return r; };
  const m0 = saveMeta; saveMeta = function(){ if(fresh && ONLINE.shop && (storageOK || Date.now() - failAt > 3e5)){ rawSave(); if(storageOK) fresh = false; else failAt = Date.now(); } if(!storageOK) return; return m0.apply(this, arguments); };
  window.__garde = {repair, adopt};
})();
