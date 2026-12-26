/* Offline-Speicher der Web-App. Wird von build.py erzeugt, nicht von Hand bearbeiten (Vorlage: sw-vorlage.js). */
const VERSION='glutstein-/*VERSION*/';
const DATEIEN=/*DATEIEN*/;
/* Beim Update nur geänderte Dateien laden: Was den gleichen Fingerabdruck hat wie im alten Speicher, wird von dort übernommen. */
const LISTE='__dateien';
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const neu=await caches.open(VERSION);
    let alt=null, altFp={};
    for(const k of await caches.keys()){ if(k===VERSION||!k.startsWith('glutstein-')) continue; const c=await caches.open(k), l=await c.match(LISTE); if(l){ try{ alt=c; altFp=await l.json(); break; }catch(x){} } if(!alt) alt=c; }
    const todo=Object.entries(DATEIEN);
    let i=0;
    const worker=async()=>{ while(i<todo.length){ const [f,fp]=todo[i++];
      try{
        const hit=alt&&fp&&altFp[f]===fp?await alt.match(f):null;
        if(hit) await neu.put(f,hit); else await neu.add(new Request(f,{cache:'reload'}));
      }catch(x){}
    } };
    await Promise.all(Array.from({length:6},worker));
    await neu.put(LISTE,new Response(JSON.stringify(DATEIEN),{headers:{'content-type':'application/json'}}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION&&k.startsWith('glutstein-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const url=new URL(r.url);
  /* Schriften von Google: aus dem Speicher, im Hintergrund auffrischen. */
  if(url.origin!==location.origin){
    if(!/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
    e.respondWith(caches.open(VERSION).then(c=>c.match(r).then(hit=>{ const net=fetch(r).then(res=>{ c.put(r,res.clone()); return res; }).catch(()=>hit); return hit||net; })));
    return;
  }
  /* Musik wird mit Byte-Bereichen angefragt: dann das Netz nehmen, offline die ganze Datei aus dem Speicher. */
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{
    if(hit&&!r.headers.get('range')) return hit;
    return fetch(r).catch(()=>hit||caches.match(url.pathname.endsWith('/')?'index.html':r,{ignoreSearch:true}));
  }));
});
