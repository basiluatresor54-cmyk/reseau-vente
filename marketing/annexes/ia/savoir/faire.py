"""Fabrique ia/guide.ts : ce que l'assistant IA sait de l'application (guides publics + nouveautés)."""
import re,json
src=open('/home/claude/integration/ia/savoir/extraire.py').read();exec(src[:src.index("a=tx(")])
D='/home/claude/integration/ia/savoir/';rd=lambda f:open(D+f).read().strip()
a=tx('guide.html');b=tx('guide-livreur.html')
a=a[a.index('\n# Rechercher partout')if '\n# Rechercher partout' in a else a.index('# ★'if '# ★' in a else '# Votre journée'):] if True else a
drop=[r"J'ai oublié mon mot de passe\. Contactez[^\n]*",r"Mot de passe oublié \? Contactez BASILUA TECH\.",r"Formules : 1 mois[^\n]*",r"Mot de passe oublié : demandez au patron, qui contacte BASILUA TECH\.",r"[^\n]*Télécharger (le guide )?en PDF[^\n]*",r"WhatsApp BASILUA TECH : \+243[^\n]*",r"Besoin d'aide, abonnement[^\n]*"]
for d in drop: a=re.sub(d,'',a);b=re.sub(d,'',b)
b=b[b.index('# ⏱') if '# ⏱' in b else b.index('# 1 '):]
cl=lambda t:re.sub(r'\n{2,}','\n',re.sub(r'[ ]{2,}',' ',t)).strip()
a,b=cl(a),cl(b);N=rd('chemins.txt');M=rd('metiers.txt');K=rd('marketing.txt')
o='/* Fabriqué par ia/savoir/faire.py : ne pas modifier à la main. */\n'
o+='export const SHORT = '+json.dumps(N+'\n\n'+M+'\n\n'+K,ensure_ascii=False)+';\n'
o+='export const LONG = '+json.dumps(a,ensure_ascii=False)+';\nexport const COURIER = '+json.dumps(b,ensure_ascii=False)+';\n'
open('/home/claude/integration/ia/guide.ts','w').write(o);print(len(N),len(M),len(K),len(a),len(b));print(a[:200]);print(b[:200])
