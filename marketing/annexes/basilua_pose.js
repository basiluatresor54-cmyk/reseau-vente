
/* ---------- Écran posé (iPhone) : en-tête de taille fixe, pas de zoom ni de saut, arrivée en fondu ---------- */
(() => {
  const css = document.createElement('style'); css.id = 'posecss'; css.textContent = `
/* 1. En-tête : même hauteur sur tous les onglets et pendant le défilement (Safari déplaçait la page quand il rétrécissait) */
#top,html.lg #top,html.lg body.lgscroll #top{padding-top:calc(12px + env(safe-area-inset-top));padding-bottom:14px;transition:background-color .35s,box-shadow .35s}
html.lg body.lgscroll #top h1{font-size:19px}html.lg body.lgscroll #top .logo{width:40px;height:40px}
@media (max-width:899px){html.lg body.lgmini nav.nav{transform:none;opacity:1}}
#top .grow{min-width:0;flex:1 1 0}#top p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#top .logo{flex:none}
@media (max-width:480px){#top{gap:6px}#top .grow{margin:0 2px 0 4px}#top .ntbell{margin:0}#top h1,html.lg body.lgscroll #top h1{font-size:15px;letter-spacing:-.03em}#top .syncpill{padding:6px 4px;width:80px;text-align:center;font-size:11.5px;overflow:hidden;text-overflow:ellipsis}}
@media (max-width:400px){#top{gap:5px}#top .syncpill{font-size:11px;width:78px}}
/* 2. Pas de rebond ni de glissement de la page entière, pas de zoom au double toucher */
html{overscroll-behavior:none;overflow-x:clip}body{overscroll-behavior:none}
html,body{touch-action:manipulation}
/* 3. L'iPhone zoome dès qu'une case a une écriture de moins de 16 points */
@media (hover:none) and (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([name=joincode]):not([style*="font-size:20px"]):not(.jnF input),select,textarea{font-size:max(16px,1em)!important}}
/* 4. Changement d'onglet et ouverture : simple fondu */
@keyframes poseIn{0%{opacity:0}100%{opacity:1}}
html.fx #main.enter > *,html.fx.glass #main.enter > *,html.fx.glass #main.enter > *:nth-child(n+9){animation:poseIn .22s ease-out both!important;animation-delay:0s!important}
html.fx body.land #main,html.fx body.land .top,html.fx.glass body.land #main,html.fx.glass body.land .top,html.fx body.land nav.nav{animation:poseIn .3s ease-out both!important}
`; document.head.appendChild(css);
})();
