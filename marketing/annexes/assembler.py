"""Copie de travail : ajoute le bloc à la fin de l'application (rien n'est enlevé) et construit le module marketing dans marketing/."""
import subprocess,re,shutil,os,hashlib,json
I='/home/claude/integration'; js=open(I+'/ancien-lien/sources/basilua_marketing.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_ia.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_commandes.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_rapide.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_place.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_equipe.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_ia2.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_ia3.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_fiche.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_import.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_agent.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_ia4.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_ia5.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_coach.js',encoding='utf-8').read()+open(I+'/ancien-lien/sources/basilua_pose.js',encoding='utf-8').read()+('' if __import__('os').environ.get('SANS_GARDE') else open(I+'/ancien-lien/sources/basilua_garde.js',encoding='utf-8').read()); mark='/* ---------- BASILUA Marketing :'
p=I+'/reseau-vente/index.html'; s=open(p,encoding='utf-8').read()
if mark in s: s=s[:s.index('\n'+mark)]+'\n</script>\n</body>\n</html>\n'
end='</script>\n</body>\n</html>'; k=s.rindex(end); s=s[:k].rstrip('\n')+'\n'+js+end+'\n'
b=re.search(r"const APP_BUILD = '([^']*)'",s).group(1); v=hashlib.sha256(re.sub(r"const APP_BUILD = '[^']*'",'',s).encode()).hexdigest()[:10]
s=s.replace(f"const APP_BUILD = '{b}'",f"const APP_BUILD = '{v}'"); open(p,'w',encoding='utf-8').write(s); json.dump({'v':v},open(I+'/reseau-vente/version.json','w'),separators=(',',':'))
w=open(I+'/reseau-vente/sw.js').read(); open(I+'/reseau-vente/sw.js','w').write(re.sub(r"const VERSION = '[^']*'",f"const VERSION = '{v}'",w,count=1))
url=re.search(r"const SB_URL = '([^']*)'",s).group(1); key=re.search(r"const SB_KEY = '([^']*)'",s).group(1); assert key.startswith('sb_publishable_')
shops=','.join(re.findall(r"'([^']+)'",re.search(r'const MK_SHOPS = (.*);',js).group(1))) # même liste pour la carte et le module
if os.environ.get('TEST'):
    url,key=os.environ['TEST'].split('|')
    if not os.environ.get('MA_BOUTIQUE'): shops=''
r=subprocess.run(['npx','next','build'],cwd=I+'/marketing',env={**os.environ,'BASE_PATH':'/reseau-vente/marketing','NEXT_PUBLIC_HOST_URL':url,'NEXT_PUBLIC_HOST_KEY':key,'NEXT_PUBLIC_HOST_SHOPS':shops},capture_output=True,text=True); assert r.returncode==0,r.stdout[-1500:]+r.stderr[-1500:]
out='/tmp/rv-local/reseau-vente/marketing' if os.environ.get('TEST') else I+'/reseau-vente/marketing'; shutil.copytree(I+'/marketing/out',out,dirs_exist_ok=True) # anciens fichiers gardés : des pages ouvertes s'en servent encore
print('ok',v,url,sum(len(f) for _,_,f in os.walk(out)),'fichiers')
