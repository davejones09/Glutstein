import hashlib, json, os, runpy
# Kleine Kartenbilder für Deck, Album und Laden auf Stand bringen (braucht Pillow, sonst bleibt alles wie es ist).
try: runpy.run_path('tools/klein.py')
except ImportError: print('Pillow fehlt, kleine Kartenbilder nicht aktualisiert')
s=open('src.html',encoding='utf8').read()
js=open('engine.js',encoding='utf8').read()+'\n'+open('content.js',encoding='utf8').read()+'\n'+open('intro.js',encoding='utf8').read()+'\n'+open('app.js',encoding='utf8').read()
assert s.count('/*JS*/')==1
html=s.replace('/*JS*/',js)
open('index.html','w',encoding='utf8').write(html)

# Offline-Speicher für die Web-App: alle Dateien des Spiels mit einem Fingerabdruck ihres Inhalts.
# Bei einem Update lädt die App nur Dateien neu, deren Fingerabdruck sich geändert hat.
files={'./':'','manifest.webmanifest':''}
def fp(p):
    with open(p,'rb') as fh: return hashlib.sha1(fh.read()).hexdigest()[:10]
files['index.html']=hashlib.sha1(html.encode()).hexdigest()[:10]
files['./']=files['index.html']
files['manifest.webmanifest']=fp('manifest.webmanifest')
for d in ['bilder','musik','sfx','ton']:
    for root,_,fs in os.walk(d):
        for f in sorted(fs):
            p=os.path.join(root,f).replace(os.sep,'/'); files[p]=fp(p)
h=hashlib.sha1(json.dumps(files,sort_keys=True).encode())
sw=open('sw-vorlage.js',encoding='utf8').read().replace('/*VERSION*/',h.hexdigest()[:10]).replace('/*DATEIEN*/',json.dumps(files,ensure_ascii=False))
open('sw.js','w',encoding='utf8').write(sw)
print('index.html und sw.js gebaut,',len(files),'Dateien im Offline-Speicher')
