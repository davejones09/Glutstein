/* Herausforderungen: Siegchance je Regel und Kampf. node tools/heraus-sim.js index.html [Level] */
const fs=require('fs');
const src=fs.readFileSync(process.argv[2],'utf8').split('/*ENGINE-START*/')[1].split('/*ENGINE-END*/')[0];
const A=new Function(src+';return {BASE,SETS,CATS,STRONG,newBattle,simulate,botDeck,rarRoom,MAXLVL,MAXSTAR,rng};')();
const L=+process.argv[3]||15, N=200;
const NORMAL=A.BASE.filter(c=>!A.SETS[c.set].foe&&!A.SETS[c.set].ev);
const OFF=JSON.parse(process.env.OFF||'[-4,-2,-1]'), HARD=JSON.parse(process.env.HARD||'{"vorteil":1,"schild":3,"ohneheld":4,"zerfall":2,"elem":1,"jung":1,"vier":1,"keindia":1}');
const RULES={bronze:c=>c.r===0,elem:null,vier:null,keindia:c=>c.r<3,zweisets:null,vorteil:null,ohneheld:null,schild:null,zerfall:null,jung:null};
function pdeck(rid){ let pool=NORMAL.filter(c=>!RULES[rid]||RULES[rid](c)); if(rid==='elem'){ const cat=['feuer','wasser','erde','schatten','licht'][Math.floor(Math.random()*5)]; pool=pool.filter(c=>c.cat===cat); }
  if(rid==='zweisets'){ const s=[...new Set(NORMAL.map(c=>c.set))].sort(()=>Math.random()-.5).slice(0,2); pool=pool.filter(c=>s.includes(c.set)); }
  const n=rid==='vier'?4:8, ids=[]; pool=pool.slice().sort(()=>Math.random()-.5).sort((a,b)=>b.r-a.r);
  for(const c of pool){ if(ids.length>=n) break; if(A.rarRoom(ids,c.r)) ids.push(c.id); }
  const lv=rid==='jung'?9:L; return ids.map(id=>({id,lvl:lv,star:Math.min(A.MAXSTAR,Math.ceil(lv/5))})); }
function enemy(rid,k,pd){ const avg=Math.round(pd.reduce((a,c)=>a+c.lvl,0)/pd.length), maxR=Math.max(...pd.map(c=>A.BASE.find(b=>b.id===c.id).r));
  let lvl=Math.max(1,avg+OFF[k]-(HARD[rid]||0)); if(rid==='jung') lvl=Math.min(9,lvl);
  const seed=Math.floor(Math.random()*1e9); let d=A.botDeck(seed,1,{n:pd.length,r:maxR,l:lvl});
  if(rid==='vorteil'){ const cnt={}; pd.forEach(x=>{ const c=A.BASE.find(b=>b.id===x.id).cat; cnt[c]=(cnt[c]||0)+1; }); const main=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0], beat=Object.keys(A.STRONG).filter(c=>A.STRONG[c]===main);
    const pool=NORMAL.filter(c=>beat.includes(c.cat)&&c.r<=maxR).sort(()=>Math.random()-.5).sort((a,b)=>b.r-a.r), ids=[]; for(const c of pool){ if(ids.length>=pd.length) break; if(A.rarRoom(ids,c.r)) ids.push(c.id); }
    d=ids.map(id=>({id,lvl,star:Math.min(A.MAXSTAR,Math.ceil(lvl/5))})); }
  return d.map(c=>({id:c.id,lvl:Math.min(c.lvl,lvl+1,rid==='jung'?9:99),star:c.star})); }
for(const rid of Object.keys(RULES)){ const out=[]; for(let k=0;k<3;k++){ let w=0; for(let i=0;i<N;i++){ const pd=pdeck(rid), ed=enemy(rid,k,pd), B=A.newBattle(pd,ed);
  if(rid==='ohneheld') B.p.hp=B.p.maxHp=Math.round(B.p.maxHp*.3); if(rid==='schild') B.e.pile.concat(B.e.lanes).forEach(x=>{ if(x) x.k.schild=(x.k.schild||0)+1; }); if(rid==='zerfall') B.decay=.05;
  if(A.simulate(B).over==='p') w++; } out.push(Math.round(w/N*100)+'%'); } console.log(rid.padEnd(9),out.join('  ')); }
