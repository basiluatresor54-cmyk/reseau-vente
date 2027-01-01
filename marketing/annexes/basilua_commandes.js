
/* ---------- Commandes à confirmer : lien intelligent pour le client et file de confirmation ----------
   Ajout seulement. Le client confirme, corrige son adresse ou choisit son jour sur sa page ; sa réponse revient seule ici (champ « cf » de la commande).
   cf.s : wait = lien envoyé, ok = confirmée, nr = ne répond pas (cf.n essais), stop = le client demande d'annuler. cf.by : client ou shop. */
(() => {
  if(typeof ONLINE === 'undefined' || typeof orderLines !== 'function') return;
  // Ouverture progressive : même liste que le serveur (private.lk_shops). Mettre null pour l'ouvrir à toutes.
  const LK_SHOPS = null;
  const open = () => !!ONLINE.shop && (!LK_SHOPS || LK_SHOPS.includes(ONLINE.shop.id));
  const staff = () => open() && (ONLINE.role === 'proprietaire' || (['gerant', 'vendeur'].includes(ONLINE.role) && (canDo('ventes') || canDo('livraisons'))));
  try{ for(const k of ['cfsend', 'cfok', 'cfnr', 'cfday', 'cfno', 'cfkeep']) ACT_PERM[k] = 'livraisons'; }catch(_){}
  const live = m => !!m && m.type === 'vente' && (m.status === 'attente' || m.status === 'encours');
  const keyOf = m => String(m.ord || m.id), linesOf = m => { const L = orderLines(m).filter(live); return L.length ? L : [m]; };
  const cf = m => (m && m.cf && typeof m.cf === 'object' ? m.cf : {});
  const find = id => S.moves.find(x => String(x.id) === String(id));
  const orders = () => { const seen = new Set(), out = []; for(const m of S.moves){ if(!live(m) || seen.has(keyOf(m))) continue; seen.add(keyOf(m)); out.push(m); } return out; };
  const todo = m => cf(m).s === 'stop' || (m.status === 'attente' && cf(m).s !== 'ok');
  const names = m => linesOf(m).map(x => pname(x.pid) + (x.qty > 1 ? ' × ' + x.qty : '')).join(', ');
  const sum = m => { const by = {}; linesOf(m).forEach(x => { by[x.cur || '$'] = (by[x.cur || '$'] || 0) + x.qty * num(x.price); }); return Object.entries(by).map(([c, v]) => amt(v, c)).join(' + '); };
  const feeTxt = m => { const f = linesOf(m).find(x => num(x.fee) > 0); return f ? ', plus la livraison ' + amt(num(f.fee), f.feeCur || '$') : ''; };
  // Écrit la même réponse sur toutes les lignes de la commande
  function mark(m, patch, extra){ const ids = new Set(linesOf(m).filter(live).map(x => x.id)); S.moves = S.moves.map(x => ids.has(x.id) ? Object.assign({}, x, extra || {}, {cf:Object.assign({}, patch, {by:'shop', at:new Date().toISOString()})}) : x); save(); }

  /* Ville écrite dans l'adresse, comparée aux villes des livreurs. Un nom de rue n'est pas une ville. */
  const flat = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const TOWNS = ['Kinshasa', 'Lubumbashi', 'Kolwezi', 'Likasi', 'Fungurume', 'Kasumbalesa', 'Kipushi', 'Kambove', 'Kakanda', 'Sakania', 'Bukama', 'Dilolo', 'Kamina', 'Kalemie', 'Manono', 'Pweto', 'Kongolo', 'Mbuji-Mayi', 'Kananga', 'Tshikapa', 'Mwene-Ditu', 'Kabinda', 'Lodja', 'Ilebo', 'Goma', 'Bukavu', 'Uvira', 'Butembo', 'Bunia', 'Kindu', 'Kisangani', 'Isiro', 'Matadi', 'Boma', 'Muanda', 'Mbanza-Ngungu', 'Kikwit', 'Bandundu', 'Mbandaka', 'Gemena', 'Lisala', 'Gbadolite'].map(n => [flat(n), n]);
  const STREET = /(?:^| )(?:avenue|av|ave|rue|route|chaussee|boulevard|bld|bd|arret|quartier|q|qtier|ecole|hotel|coin|rond point|marche|pharmacie|eglise)(?: (?:de|du|la|le|des|l))* $/;
  function townIn(addr){ const s = ' ' + flat(addr) + ' ', out = []; for(const [k, n] of TOWNS) for(let i = s.indexOf(' ' + k + ' '); i >= 0; i = s.indexOf(' ' + k + ' ', i + 1)) if(!STREET.test(s.slice(0, i + 1))){ out.push(n); break; } return out.length === 1 ? out[0] : ''; }
  function townWarn(addr, lid, ship){ const c = townIn(addr); if(!c || ship) return ''; const L = lid && liv(lid), same = l => l && flat(l.city) === flat(c); if(same(L)) return '';
    const there = S.livreurs.filter(same); if(there.length) return L ? `L'adresse est à ${c}, mais ${L.name} livre à ${L.city || 'une autre ville'}. À ${c}, vous avez ${there.map(l => l.name).join(', ')}.` : `À ${c}, vous avez ${there.map(l => l.name).join(', ')}.`;
    return `Vous n'avez pas de livreur à ${c}. Prévenez le client avant de promettre un jour, ou proposez l'envoi par agence.`; }
  const warnOf = m => townWarn(m.addr, m.liv, typeof shipOf === 'function' ? shipOf(linesOf(m)[0]) : m.ship);

  /* Liens secrets : demandés d'avance, pour que WhatsApp s'ouvre au premier toucher */
  const TK = {}; let tkShop = '', closed = false;
  const link = m => { const k = TK[keyOf(m)]; return k ? new URL('commande/', location.href.split(/[?#]/)[0]).href + '#' + k : ''; };
  async function links(list){ if(!sb || !ONLINE.shop) return false; if(tkShop !== ONLINE.shop.id){ tkShop = ONLINE.shop.id; closed = false; for(const k in TK) delete TK[k]; }
    const need = list.filter(m => m && !TK[keyOf(m)]).slice(0, 100); if(!need.length) return true; if(closed || navigator.onLine === false) return false; const shop = ONLINE.shop.id;
    const {data, error} = await sb.rpc('order_links_get', {p_shop:shop, p_ids:need.map(m => String(m.id))}); if(!ONLINE.shop || ONLINE.shop.id !== shop) return false;
    if(error){ if(error.code === 'PGRST202' || /lk_closed/.test(error.message || '')) closed = true; return false; } Object.assign(TK, data || {}); return need.every(m => TK[keyOf(m)]); }
  // Message modifiable (Plus → Messages aux clients). Le lien est toujours présent, même s'il a été oublié dans le texte.
  const DEF = "Bonjour {client} 👋\n\nC'est *{boutique}*. Votre commande : {produit}, {total}.\n\nTouchez ce lien pour confirmer et choisir votre jour de livraison :\n{lien}\n\nMerci 🙏";
  const fillLink = (t, V) => { if(!t.includes('{lien}')) t = t.trimEnd() + '\n\n{lien}'; return t.replace(/\{(\w+)\}/g, (a, x) => Object.prototype.hasOwnProperty.call(V, x) ? V[x] : a).replace(/Bonjour  👋/, 'Bonjour 👋').replace(/[ \t]+\n/g, '\n'); };
  const text = m => fillLink(msgTpl('lien'), {client:(m.client || '').trim().split(/\s+/)[0] || '', boutique:S.settings.shop || 'la boutique', produit:names(m), total:sum(m) + feeTxt(m), quand:whenTxt(m), quantite:String(linesOf(m).reduce((t, x) => t + num(x.qty), 0)), lien:link(m)});
  if(typeof MSG_KEYS !== 'undefined' && !MSG_KEYS.includes('lien')){ MSG_KEYS.unshift('lien'); MSG_LBL.lien = 'Lien de confirmation'; MSG_WHEN.lien = 'bouton « Envoyer le lien »'; MSG_DEF.lien = DEF;
    const mv = msgVars; msgVars = function(m){ const V = mv.apply(this, arguments); try{ V.total = sum(m); V.lien = 'https://…/commande/#…'; }catch(_){} return V; };
    const ms = msgsSheet; msgsSheet = function(k){ const r = ms.apply(this, arguments); try{ const c = document.getElementById('mk-lien'); if(c && !open()) c.style.display = 'none'; else if(c) c.querySelector('.f').insertAdjacentHTML('beforebegin', '<p class="note" style="margin-top:6px">Mots en plus : <b>{total}</b> le prix · <b>{lien}</b> la page du client. Sans {lien}, il est ajouté à la fin.</p>'); }catch(_){} return r; }; }
  const goTo = url => { const a = document.createElement('a'); a.href = url; a.rel = 'noopener'; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); };
  let asking = false;
  A.cfsend = async id => { let m = find(id); if(!m || asking) return; if(!m.phone){ toast('Ajoutez d’abord le numéro du client'); return; }
    const sent = () => { if(cf(m).s !== 'ok' && cf(m).s !== 'stop') mark(m, {s:'wait', n:num(cf(m).n)}); redraw(m); };
    if(link(m)){ window.open(waLink(m.phone, text(m)), '_blank', 'noopener'); sent(); return; }
    asking = true; toast('Préparation du lien…');
    try{ await syncNow(); await links([m]); }catch(_){ } asking = false; m = find(id) || m;
    if(!link(m)){ toast(navigator.onLine === false ? 'Pas de connexion : le lien partira au retour d’internet' : 'Le lien n’est pas prêt. Réessayez dans un instant'); return; }
    goTo(waLink(m.phone, text(m))); sent(); };
  A.cfok = id => { const m = find(id); if(!m) return; mark(m, {s:'ok'}); toast('Commande confirmée'); redraw(m); };
  A.cfnr = id => { const m = find(id); if(!m) return; const n = num(cf(m).n) + 1; mark(m, {s:'nr', n}); toast(n >= 3 ? 'Noté : 3 essais sans réponse' : 'Noté : à rappeler'); redraw(m); };
  A.cfkeep = id => { const m = find(id); if(!m) return; mark(m, {s:'ok'}); toast('Commande gardée'); redraw(m); };
  A.cfno = async id => { let m = find(id); if(!m) return; const ids = new Set(linesOf(m).filter(live).map(x => x.id)), c = cf(m), why = c.s === 'stop' ? 'Le client a annulé' + (c.why ? ' : ' + c.why : '') : num(c.n) >= 3 ? `Le client ne répond pas (${num(c.n)} essais)` : '';
    if(!await ask(`Annuler la commande de ${esc(m.client || 'ce client')} ? (${esc(names(m))})`, 'Annuler la commande')) return;
    if(ids.size > 1){ S.moves = S.moves.map(x => { if(!ids.has(x.id)) return x; const y = Object.assign({}, x, {status:'annule'}); delete y.ldate; return y; }); } else setStatus([...ids][0], 'annule', true);
    if(why) S.moves = S.moves.map(x => ids.has(x.id) && x.status === 'annule' ? Object.assign({}, x, {cancelReason:why, cancelAt:today()}) : x);
    save(); render(); toast('Commande annulée'); if(window.__nx && window.__nx.on()) window.__nx.paint(); else if(shown()) paint(); else saleSheet(id); };
  A.cfday = id => { const m = find(id); if(!m) return; const d = (m.ddate || m.date) > today() ? m.ddate || m.date : addDays(today(), 1);
    sheet('Autre jour', `<p class="note" style="margin-bottom:10px">${esc(m.client || 'Client')} · ${esc(names(m))}</p><form id="cfdf"><div class="row2">${field('Jour choisi par le client *', `<input type="date" name="d" required min="${today()}" value="${esc(d)}">`)}${field('Heure', `<input type="time" name="h" value="${esc(m.dtime || '')}">`)}</div><button class="btn primary block">Confirmer pour ce jour</button></form>`);
    $('#cfdf').onsubmit = e => { e.preventDefault(); e.stopPropagation(); const E = e.target.elements; if(!E.d.value) return; mark(m, {s:'ok'}, {ddate:E.d.value, dtime:E.h.value}); toast('Confirmée pour le ' + dAbs(E.d.value, 1)); if(window.__nx && window.__nx.back()) return; A.cfopen(); }; };

  const when = at => { if(!at) return ''; const d = new Date(at); if(isNaN(d)) return ''; const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return (k === today() ? "aujourd'hui" : k === addDays(today(), -1) ? 'hier' : 'le ' + fmtDate(k)) + ' à ' + hhmm(d); };
  function state(m){ const c = cf(m), n = num(c.n); if(c.s === 'stop') return ['bad', 'Le client demande d’annuler' + (c.why ? ' : ' + c.why : '')];
    if(c.s === 'ok') return ['ok', (c.by === 'client' ? 'Confirmée par le client ' : 'Confirmée ') + when(c.at) + (c.a0 != null ? '. Adresse corrigée' : '') + (c.d0 ? '. Jour changé' : '')];
    if(c.s === 'nr') return [n >= 3 ? 'bad' : 'warn', `Ne répond pas : ${n} essai${n > 1 ? 's' : ''}, dernier ${when(c.at)}`];
    if(c.s === 'wait') return ['warn', 'Lien envoyé ' + when(c.at) + (n ? ` (${n} appel${n > 1 ? 's' : ''} sans réponse)` : '') + '. Pas encore de réponse']; return ['', 'Pas encore confirmée']; }
  const tag = m => { const [k, s] = state(m); return `<div class="cfS ${k}">${esc(s)}</div>`; };
  const tools = m => { const c = cf(m), id = esc(m.id); if(c.s === 'stop') return `<div class="btns"><button class="btn ghost-bad" data-a="cfno:${id}">Annuler la commande</button><button class="btn" data-a="cfkeep:${id}">Il la garde</button></div>${m.phone ? `<a class="btn block" style="margin-top:8px" href="tel:${esc(m.phone)}">Appeler ${esc((m.client || 'le client').split(' ')[0])}</a>` : ''}`;
    const w = warnOf(m), rk = window.__risk && c.s !== 'ok' ? window.__risk({phone:m.phone, addr:m.addr, items:linesOf(m).map(x => ({pid:x.pid, qty:num(x.qty)})), ids:linesOf(m).map(x => x.id)}) : []; return `${rk.length ? `<p class="cfW">${rk.map(esc).join('<br>')}</p>` : ''}${w ? `<p class="cfW">${esc(w)}</p>` : ''}${m.phone ? `<div class="btns"><button class="btn wa" data-a="cfsend:${id}">${ico('wa')} ${c.s === 'wait' || c.s === 'nr' ? 'Renvoyer le lien' : c.s === 'ok' ? 'Lien de suivi' : 'Envoyer le lien'}</button><a class="btn" href="tel:${esc(m.phone)}">Appeler</a></div>` : '<p class="note">Pas de numéro : ajoutez-le pour envoyer le lien.</p>'}
      ${m.status === 'encours' ? '' : `<div class="cfA" role="group" aria-label="Réponse du client"><button data-a="cfok:${id}"${c.s === 'ok' ? ' class="on"' : ''}>Confirmée</button><button data-a="cfnr:${id}">Ne répond pas</button><button data-a="cfday:${id}">Autre jour</button></div>`}${num(c.n) >= 3 && c.s !== 'ok' ? `<button class="btn ghost-bad block" style="margin-top:8px" data-a="cfno:${id}">Annuler : 3 essais sans réponse</button>` : ''}`; };
  const card = m => `<div class="card cfC" data-cf="${esc(m.id)}"><button class="cfT" data-a="sale:${esc(m.id)}"><span><b>${esc(m.client || 'Client')}</b><small>${esc(names(m))}</small><small>${esc(whenTxt(m))}${m.liv ? ' · ' + esc(lname(m.liv)) : ''}</small></span><b class="num">${sum(m)}</b></button>${tag(m)}${tools(m)}</div>`;

  /* La file */
  let tab = 'todo';
  const rank = m => { const c = cf(m); return c.s === 'stop' ? 0 : !c.s ? 1 : c.s === 'nr' ? 2 : 3; }, at = m => (m.ddate || m.date) + (m.dtime || '99');
  const lists = () => { const O = orders(); return {todo:O.filter(todo).sort((a, b) => rank(a) - rank(b) || at(a).localeCompare(at(b))), ok:O.filter(m => cf(m).s === 'ok').sort((a, b) => at(a).localeCompare(at(b)))}; };
  // Avis que le client a accepté de laisser publier, pour ce produit
  window.__avisOk = pid => avis().filter(x => x.p && x.r >= 4 && String(x.x || '').trim().length > 2 && linesOf(find(x.m)).some(l => l.pid === pid));
  const avis = () => Object.values(LN).filter(x => x && x.r && find(x.m)).sort((a, b) => String(b.t).localeCompare(String(a.t)));
  const X = {web:() => [], webCard:() => ''}; // commandes écrites par les clients, à accepter
  function body(){ const L = lists(), V = avis(), W = X.web(), tabs = [['todo', 'À confirmer', L.todo.length + W.length], ['ok', 'Confirmées', L.ok.length], ['avis', 'Avis', V.length]];
    const empty = {todo:['Tout est confirmé', 'Les nouvelles commandes arriveront ici.'], ok:['Aucune commande confirmée', 'Envoyez le lien, ou notez la réponse du client.'], avis:['Pas encore d’avis', 'Le client peut donner son avis sur la même page, après la livraison.']}[tab];
    const html = tab === 'avis' ? (V.length ? `<div class="card" style="margin-bottom:10px"><b class="num" style="font-size:22px">${(V.reduce((t, x) => t + x.r, 0) / V.length).toFixed(1).replace('.', ',')} sur 5</b><div class="note">${V.length} avis</div></div><div class="list">${V.slice(0, 60).map(x => { const m = find(x.m); return `<div class="it"><div class="m"><div class="t">${x.r} sur 5 · ${esc(m ? m.client || 'Client' : 'Client')}</div>${x.x ? `<div class="d" style="white-space:normal">${esc(x.x)}</div>` : ''}<div class="d">${m ? esc(pname(m.pid)) + ' · ' : ''}${x.p ? 'Accord donné pour le montrer' : 'À garder pour vous'}</div></div></div>`; }).join('')}</div>` : '') : (tab === 'todo' ? W.map(X.webCard).join('') : '') + L[tab].slice(0, 60).map(card).join('') + (L[tab].length > 60 ? `<p class="note">Et ${L[tab].length - 60} autres, après celles-ci.</p>` : '');
    return `<div class="seg" id="cfTabs" style="margin-bottom:12px;display:grid;grid-template-columns:1.2fr 1.2fr 1fr">${tabs.map(([k, l, n]) => `<button type="button" data-a="cftab:${k}" class="${k === tab ? 'on' : ''}">${l} (${n})</button>`).join('')}</div>${tab === 'todo' && X.top ? X.top() : ''}${html || `<div class="card empty"><b>${empty[0]}</b>${empty[1]}</div>`}`; }
  const shown = () => !!document.querySelector('#shb #cfTabs') && !$('#ov').hidden;
  const paint = () => { const b = $('#shb'), y = b.scrollTop; b.innerHTML = body(); b.scrollTop = y; };
  function redraw(m){ if(window.__nx && window.__nx.on()) return window.__nx.paint(); if(shown()) return paint(); const c = document.querySelector('#shb #cfBox'); if(c){ const x = find(c.dataset.id); if(x && live(x)) c.outerHTML = box(x); } }
  A.cftab = k => { tab = k; paint(); $('#shb').scrollTop = 0; };
  A.cfopen = k => { if(!staff()) return; tab = ['todo', 'ok', 'avis'].includes(k) ? k : 'todo'; sheet('Commandes à confirmer', body()); links(lists().todo.concat(lists().ok)).catch(() => {}); if(X.load) X.load(); };

  /* Réponses arrivées du serveur : mises aussi dans la commande si une ancienne copie l'avait effacée */
  let LN = {}, lnShop = ''; const slot = () => KEY + '_cf', keep = () => { try{ localStorage.setItem(slot(), JSON.stringify(LN)); }catch(_){} };
  const loadLN = () => { if(!ONLINE.shop || lnShop === ONLINE.shop.id) return; lnShop = ONLINE.shop.id; LN = {}; try{ LN = JSON.parse(localStorage.getItem(slot()) || '{}') || {}; }catch(_){} };
  async function news(){ if(!sb || !staff() || closed) return false; loadLN(); const shop = ONLINE.shop.id, first = !LN._t, since = LN._t || '2000-01-01T00:00:00Z'; if(LN._off && Date.now() - LN._off < 36e5) return false;
    const {data, error} = await sb.from('order_links').select('ord,move_id,reply,replied_at,rating,review,review_ok,rated_at').eq('shop_id', shop).or(`replied_at.gt."${since}",rated_at.gt."${since}"`).order('created_at', {ascending:false}).limit(500);
    if(!ONLINE.shop || ONLINE.shop.id !== shop) return false; if(error){ if(error.code === '42P01' || error.code === 'PGRST205'){ LN._off = Date.now(); keep(); } return false; } delete LN._off; if(!data.length) return false;
    let fix = false; const said = [];
    for(const x of data){ for(const k of ['replied_at', 'rated_at']) if(x[k] && x[k] > (LN._t || '')) LN._t = x[k];
      if(x.rating){ const old = LN[x.ord]; LN[x.ord] = {m:x.move_id, r:x.rating, x:x.review || '', p:!!x.review_ok, t:x.rated_at}; if(!first && (!old || old.t !== x.rated_at)) said.push([x.move_id, 'a donné son avis']); }
      const R = x.reply && x.reply.cf; if(!R || !R.at || x.replied_at <= since) continue; let mine = false;
      S.moves = S.moves.map(m => { if(!live(m) || (String(m.ord || '') !== x.ord && String(m.id) !== x.move_id)) return m; mine = true; if(cf(m).at && cf(m).at.slice(0, 19) >= R.at.slice(0, 19)) return m; fix = true; return Object.assign({}, m, x.reply); });
      if(mine && !first) said.push([x.move_id, R.s === 'stop' ? 'demande d’annuler' : 'a confirmé sa commande']); }
    keep(); if(fix) scheduleSync(1200);
    if(said.length){ const m = find(said[0][0]); toast(`${(m && m.client) || 'Un client'} ${said[0][1]}${said.length > 1 ? ` (+ ${said.length - 1})` : ''}`); if(shown()) paint(); } return fix || said.length > 0; }
  if(typeof forgetShop === 'function'){ const f0 = forgetShop; forgetShop = function(id){ try{ if(id) localStorage.removeItem('stock_online_' + id + '_cf'); }catch(_){} return f0.apply(this, arguments); }; }
  const p0 = pull; pull = async function(){ const r = await p0.apply(this, arguments); let x = false; try{ x = await news(); }catch(e){ console.error(e); } return r || x; };

  /* Fiche d'une commande */
  const box = m => `<div class="card cfC" id="cfBox" data-id="${esc(m.id)}"><b>Confirmation du client</b>${tag(m)}${tools(m)}</div>`;
  const ss = saleSheet; saleSheet = function(id){ const r = ss.apply(this, arguments); try{ const m = find(id), b = $('#shb'); if(!m || !b || !staff() || b.querySelector('#cfBox')) return r;
    if(live(m)){ b.insertAdjacentHTML('afterbegin', box(m)); links([m]).catch(() => {}); }
    else { loadLN(); const v = LN[keyOf(m)]; if(m.status === 'livre' && v && v.r) b.insertAdjacentHTML('afterbegin', `<div class="card" style="margin-bottom:12px"><b>Avis du client : ${v.r} sur 5</b>${v.x ? `<p style="margin-top:4px">${esc(v.x)}</p>` : ''}</div>`); }
  }catch(e){ console.error(e); } return r; };
  const rs = rowSale; rowSale = function(m){ const h = rs.apply(this, arguments); try{ if(!open() || !live(m) || (m.status === 'encours' && !cf(m).s)) return h; const i = h.indexOf('<div class="d">🕐'); return i < 0 ? h : h.slice(0, i) + tag(m) + h.slice(i); }catch(_){ return h; } };

  /* Accueil, Ventes, et carte du livreur */
  const note = (id, L) => { const W = X.web().length, N = L.length + W, s = L.filter(m => cf(m).s === 'stop').length, w = L.filter(m => cf(m).s === 'wait').length; return `<button class="card cfN" id="${id}" data-a="cfopen"><span class="ic c-in">${N}</span><span><b>${N > 1 ? 'commandes à confirmer' : 'commande à confirmer'}</b><small>${W ? `${W} nouvelle${W > 1 ? 's' : ''} commande${W > 1 ? 's' : ''} écrite${W > 1 ? 's' : ''} par ${W > 1 ? 'des clients' : 'un client'}` : s ? `${s} client${s > 1 ? 's demandent' : ' demande'} d’annuler` : w === L.length ? 'Liens envoyés, réponses attendues' : 'Envoyez le lien avant de faire partir le livreur'}</small></span><span class="note" aria-hidden="true">›</span></button>`; };
  const rr = render; render = function(){ const out = rr.apply(this, arguments);
    try{ const M = $('#main'); if(!M || !open()) return out;
      if(staff() && (view === 'home' || (view === 'ventes' && saleTab !== 'livre' && saleTab !== 'annule')) && !M.querySelector('.cfN')){ const L = lists().todo;
        if(L.length || X.web().length){ const p = (view === 'home' && M.querySelector('#todoHome')) || M.querySelector('#lateCard,#lateBtn') || M.querySelector(view === 'home' ? '.kpis' : '.search'), h = note('cfN' + view, L); if(p) p.insertAdjacentHTML('beforebegin', h); else M.insertAdjacentHTML('afterbegin', h); }
        else if(view === 'ventes' && orders().length) { const p = M.querySelector('.search'); if(p) p.insertAdjacentHTML('beforebegin', '<button class="link cfN0" data-a="cfopen:ok" style="margin:0 0 10px">Voir les commandes confirmées et les avis</button>'); } }
      if(view === 'moi' && ONLINE.role === 'livreur') S.moves.forEach(m => { if(!live(m)) return; const c = document.getElementById('mv-' + m.id); if(!c || c.querySelector('.cfS')) return; const s = cf(m).s, h = s === 'ok' ? ['ok', cf(m).by === 'client' ? 'Le client a confirmé' : 'La boutique a confirmé'] : s === 'stop' ? ['bad', 'Le client demande d’annuler : appelez la boutique avant de partir'] : ['warn', 'Pas encore confirmée : appelez le client avant de partir']; c.firstElementChild.insertAdjacentHTML('afterend', `<div class="cfS ${h[0]}">${h[1]}</div>`); });
    }catch(e){ console.error(e); } return out; };
  window.__cf = {X, live, cf, find, orders, todo, names, sum, mark, card, linesOf, lists, townIn, townWarn, flat, link, links, staff, open, shown, paint, TOWNS};
  // Dès la saisie : pas de livreur dans cette ville
  const hint = e => { const f = e.target && e.target.form; if(!f || !staff() || !f.elements.addr || !f.elements.loc || !f.elements.client || !['addr', 'loc', 'shipOn'].includes(e.target.name)) return; const E = f.elements, w = townWarn(E.addr.value, E.loc.value, E.shipOn && E.shipOn.checked); let p = f.querySelector('#cfTown'); if(!w){ if(p) p.remove(); return; } if(!p){ p = document.createElement('p'); p.id = 'cfTown'; p.className = 'cfW'; p.setAttribute('role', 'status'); E.addr.closest('label').after(p); } if(p.textContent !== w) p.textContent = w; };
  document.addEventListener('input', hint); document.addEventListener('change', hint);
  const css = document.createElement('style'); css.textContent = `#main{overflow-x:clip}.cfC{margin-bottom:12px}.cfT{display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;margin-bottom:6px}.cfT span{min-width:0}.cfT small{display:block;color:var(--muted);font-size:13.5px;overflow-wrap:anywhere}.cfT .num{white-space:nowrap}
.cfS{font-size:13.5px;font-weight:650;color:var(--muted);margin:4px 0}.cfC .cfS{margin-bottom:10px}.cfS.ok{color:var(--ok,#15803d)}.cfS.warn{color:var(--warn,#b45309)}.cfS.bad{color:var(--bad,#dc2626)}
.cfA{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}.cfA button{min-height:44px;border-radius:12px;border:1px solid var(--line);font-weight:650;font-size:13.5px;padding:4px;color:inherit}.cfA .on{border-color:var(--ok,#15803d);color:var(--ok,#15803d)}
.cfW{font-size:13.5px;line-height:1.4;padding:9px 11px;border-radius:12px;border:1px solid var(--warn,#b45309);margin:0 0 10px}
.cfN{display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin:10px 0;border:1.5px solid var(--brand)}.cfN .ic{flex:none;font-weight:800}.cfN>span:nth-child(2){flex:1;min-width:0}.cfN small{display:block;color:var(--muted);font-size:13.5px}`; document.head.appendChild(css);
})();
