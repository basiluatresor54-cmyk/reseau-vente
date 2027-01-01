"""Résumé écrit par l'agent WhatsApp, collé dans l'application."""
src=open("/home/claude/integration/ia2.py").read();exec(src[:src.index("\nwith sync_playwright()")])
T="""✅ COMMANDE
Nom : Marie Ilunga
Téléphone : 0812345678
Ville : %s
Adresse : commune Ngaliema, quartier Binza, avenue Mbenseke 12, près de la pharmacie Salama
%s
Jour et heure : %s"""
NM=[('Huile Adeline Golden Hair',5),('Pommade Adeline Golden Hair',7),('Gamme complète Golden Hair',4),('Crème à lèvres Rose',2),('Pack Crème à lèvres Rose',3),('Savon Noir du Nigéria',9),('Sac de poitrine',8),('Anti Hémorroïdes',0),('Concombre Munene',1),('Winner Pesa Elengi',10),('Pack Puissance Winner',6)]
LP=[('Anti Hémorroïdes',30000,'FC'),('Concombre Munene',50000,'FC'),('Crème à lèvres Rose (1 pièce)',7,'$'),('Crème à lèvres Rose (Pack de 2 pièces)',10,'$'),('Gamme complète Golden Hair (Huile + Pommade)',15,'$'),('Huile Adeline Golden Hair',10,'$'),('PACK PUISSANCE WINNER – 100 000 FC',100000,'FC'),('Pommade Adeline Golden Hair',10,'$'),('Sac de poitrine',10,'$'),('Savon Noir du Nigéria',12000,'FC'),('Winner Pesa Elengi',30000,'FC')]
import json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c,g=dev(b,p,'tel');login(g,1,s1);g.goto(B);g.wait_for_selector('#rpBar');g.wait_for_timeout(1500)
    g.evaluate("""P=>{S.products=P.map((x,i)=>Object.assign({},S.products[0]||{},{id:'t'+i,name:x[0],sell:x[1],cur:x[2],buy:1,hidden:false,hide:false,kit:null}))}""",[list(x) for x in LP])
    g.evaluate("""()=>{const k=(a,l)=>S.products[a].kit=l.map(x=>({pid:'t'+x[0],q:x[1]}));k(3,[[2,2]]);k(4,[[5,1],[7,1]]);k(6,[[0,1],[1,1],[10,1]])}""")
    bad=0
    for n,i in NM:
        for q in(1,2):
            o=g.evaluate("t=>parseOrder(t)",T%('Kinshasa',f'Produit : {n} x {q}','dimanche à 15h'));ok=o.get('pid')==f't{i}' and o.get('qty')==q and o.get('dtime')=='15:00' and o.get('ddate')=='2027-01-03' and not o.get('price');bad+=not ok;print('OK' if ok else 'XX',n,q,o.get('pid'),o.get('qty'),o.get('dtime'),o.get('ddate'),o.get('price'))
    for w in('demain à 10h30',"aujourd'hui à 17h",'mardi matin','après-demain à 9h'): o=g.evaluate("t=>parseOrder(t)",T%('Lubumbashi','Produit : Savon Noir du Nigéria x 1',w));print(w,o.get('ddate'),o.get('dtime'),o.get('city'))
    g.evaluate("moveForm('vente')");g.wait_for_timeout(500);g.fill('#pasteTx',T%('Kinshasa','Produit : Huile Adeline Golden Hair x 2\nProduit : Savon Noir du Nigéria x 3\nProduit : Pack Crème à lèvres Rose x 1','demain à 10h30'));g.click('#pasteGo');g.wait_for_timeout(500);print(g.inner_text('#pasteMsg'));print(g.evaluate("(()=>{const f=document.querySelector('#mf').elements;return [f.pid.value,f.qty.value,f.client.value,f.phone.value,f.ddate.value,f.dtime.value,f.addr.value]})()"));g.screenshot(path='/tmp/r1.png');b.close()
