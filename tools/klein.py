"""Kleine Kartenbilder (216×324) für Deck, Album und Händler erzeugen.
Läuft vor build.py, wenn neue Kartenbilder dazukommen: python3 tools/klein.py
Die großen Bilder gibt es weiter für Kartenansicht und Kampf."""
import os, re
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B=os.path.join(ROOT,'bilder'); K=os.path.join(B,'klein'); os.makedirs(K,exist_ok=True)
eng=open(os.path.join(ROOT,'engine.js'),encoding='utf-8').read()
ids=set(re.findall(r"\n \['([a-z0-9]+)','",eng))
n=0
for f in os.listdir(B):
    m=re.match(r'^([a-z0-9]+)(-s\d*)?\.jpg$',f)
    if not m or m.group(1) not in ids: continue
    src=os.path.join(B,f); dst=os.path.join(K,f)
    if os.path.exists(dst) and os.path.getmtime(dst)>=os.path.getmtime(src): continue
    im=Image.open(src).convert('RGB'); im=im.resize((216,324),Image.LANCZOS); im.save(dst,quality=72,optimize=False); n+=1
print(n,'kleine Bilder neu, insgesamt',len(os.listdir(K)))
