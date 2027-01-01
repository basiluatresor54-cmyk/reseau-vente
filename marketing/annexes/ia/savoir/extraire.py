import re,html
def tx(f):
    s=open('/home/claude/integration/reseau-vente/'+f).read();s=re.sub(r'<(script|style|head|nav).*?</\1>','',s,flags=re.S)
    s=re.sub(r'<h([1-3])[^>]*>',r'\n\n# ',s);s=re.sub(r'<(li|tr|p|summary|h4|div)[^>]*>','\n',s);s=re.sub(r'<[^>]+>',' ',s);s=html.unescape(s)
    s=re.sub(r'[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]','',s);s=re.sub(r'[ \t\xa0]+',' ',s);s=re.sub(r' ?\n ?','\n',s);return re.sub(r'\n{2,}','\n',s).strip()
a=tx('guide.html');b=tx('guide-livreur.html');open('/tmp/g1.txt','w').write(a);open('/tmp/g2.txt','w').write(b);print(len(a),len(b))
