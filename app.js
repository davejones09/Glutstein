/* ====== Wirtschaft ======
   Gold: aus Siegen, Truhen, Album und Saison. Kauft alle Truhen und Aufwertungen.
   Glutsteine: kaufen nur Aussehen (Spieltische). Hier dockt später Echtgeld an (buyIAP). Truhen, Karten und Sondermotive gibt es nie für Echtgeld. */
const CCOL={feuer:['#f6a04a','#d8562a','#5c1c0e'],wasser:['#6fc6dc','#2c88a8','#0d3344'],erde:['#a9cf6a','#62993a','#1e3a14'],schatten:['#b08ad6','#7c52a3','#261538'],licht:['#ffe08a','#c9962a','#4a3a12']};
const SCOL=s=>SETS[s].col||CCOL[SETS[s].cat][1];
const setCats=x=>SETS[x].cats.map(c=>CATS[c]).join(' & ');
const CHESTS={
  holz:{n:'Bronzetruhe',slots:3,gold:[30,60],price:300,src:'Jeder 5. Arena-Sieg'},
  silber:{n:'Silbertruhe',slots:4,gold:[80,150],price:800,src:'Tagesaufgaben'},
  gold:{n:'Goldtruhe',slots:5,gold:[200,350],price:2000,src:'Endgegner, Liga-Aufstieg'}
};
/* Seltenheit der Kreaturen nach Spielerlevel: Stützpunkte bei Level 1, 10, 20 und 30, dazwischen gleichmäßig. Ab 30 fest. */
const CHEST_ODDS={
  holz:[[1,[95,5,0,0]],[10,[85,13,2,0]],[25,[77,18,4,1]],[50,[74,20,5,1]],[100,[70,22,7,1]]],
  silber:[[1,[85,15,0,0]],[10,[68,26,6,0]],[25,[55,31,11,3]],[50,[50,33,13,4]],[100,[45,35,15,5]]],
  gold:[[1,[65,30,5,0]],[10,[45,38,15,2]],[25,[30,41,23,6]],[50,[25,41,25,9]],[100,[20,40,28,12]]]
};
function chestOdds(type,lv){
  const P=CHEST_ODDS[type]; lv=lv||S.plvl; if(lv<=P[0][0]) return P[0][1].slice(); if(lv>=P[P.length-1][0]) return P[P.length-1][1].slice();
  for(let i=0;i<P.length-1;i++){ const [a,x]=P[i],[b,y]=P[i+1]; if(lv<=b){ const t=(lv-a)/(b-a), o=x.map((v,k)=>v+(y[k]-v)*t), r=o.map(Math.round); r[0]+=100-r.reduce((u,v)=>u+v,0); return r; } }
}
/* Was eine Truhenkarte sein kann. Mindestens eine Kreatur, Gold höchstens einmal. */
const SLOT_W={kreatur:55,gegenstand:35,gold:10};
/* Gegenstandsqualität je Truhe: [Qualität, Gewicht]. Menge je Qualität. */
const CHEST_Q={holz:[[0,85],[1,15]],silber:[[0,50],[1,45],[2,5]],gold:[[1,50],[2,42],[3,8]]}, Q_AMOUNT=[[3,5],[2,4],[1,3],[1,1]];
/* Mehrfachkarten: in besseren Truhen gibt es eine Kreatur manchmal doppelt oder dreifach. */
const MULTI={silber:[[2,.15]],gold:[[3,.08],[2,.25]]};
const GEM_CHANCE=.02, GEM_FIND=[5,10];
const SKIN_CHANCE=.03, LOCKED_CHANCE=.02, STAR_WEIGHT=[0,1,.7,.45,.25,.1];
/* Verbessern (Stern): Doppelte + Gold. Leveln: Gegenstände passend zur Seltenheit + Gold, steigt mit jedem Level. */
const STAR_UP={2:{d:3,g:200},3:{d:6,g:600},4:{d:12,g:1500},5:{d:24,g:4000}}, DUP_GOLD=[15,30,70,160];
function lvlCost(L){ return {n:2+Math.floor(L*.8),g:20+15*L}; }
const ITEM_PRE={feuer:'Glut',wasser:'Gischt',erde:'Wurzel',schatten:'Nacht',licht:'Sonnen'}, ITEM_Q=['splitter','kristall','kern','herz'];
function itemName(cat,q){ return ITEM_PRE[cat]+ITEM_Q[q]; }
const SKIP_CHANCE={holz:.05,silber:.1,gold:.2};
/* Spielerlevel: Erfahrung aus Kämpfen und Tagesaufgaben. Höheres Level, bessere Kreaturen in Truhen. */
/* Kartenbinder-Level bis 100: am Anfang schnell (Level 10 nach gut 1000 XP), ab etwa 40 deutlich langsamer. */
const PMAX=100, XP={win:15,star:5,arena:10,lose:2,daily:30}, LV_MILE=[25,50,75,100], LV_GEMS=25;
function xpNeed(L){ return Math.round(60+4*Math.pow(L-1,1.75)); }
function lvChest(L){ return LV_MILE.includes(L)?'gold':(L<=20?L%5===0:L%10===0)?'silber':null; }
/* Kartenrücken: rein optisch, für Glutsteine. */
const BACKS={standard:{n:'Glutstein',p:0},abyss:{n:'Tiefsee',p:40},schmiede:{n:'Zwergenschmiede',p:40},mangrove:{n:'Mangroven',p:40},daemmerung:{n:'Dämmerung',p:40},totenwald:{n:'Totenwald',p:40},erwachen:{n:'Das Erwachen',p:40},kristall:{n:'Kristallsee',p:40},raeder:{n:'Räderwerk',p:40},
  glut:{n:'Glut',p:40},flut:{n:'Flut',p:40},hain:{n:'Hain',p:40},nacht:{n:'Nacht',p:40},sonne:{n:'Sonne',p:40},luft:{n:'Wolkenhimmel',p:40},
  bruecke:{n:'Brückenstadt',p:40},perle:{n:'Perlhafen',p:40},variete:{n:'Varieté',p:40},wueste:{n:'Wüstensand',p:40},orkan:{n:'Orkanflotte',p:40},stationnull:{n:'Station Null',p:0,earn:'Schließe Folge 1 ab'},teestunde:{n:'Tee um Fünf',p:0,earn:'Schließe Folge 2 ab'},zugfahrt:{n:'Der letzte Zug',p:0,earn:'Schließe Folge 3 ab'},
  champion:{n:'Champion',p:0,earn:'Erreiche die Glutliga'}};
/* Event-Rücken: gibt es nur für ein abgeschlossenes Event (Endgegner im vierten Abschnitt besiegt). Spiegelbruch kommt von der Turmspitze. */
const EV_BACK={abteilung:'teestunde',zug:'zugfahrt'};
/* Folgen-Rücken: nur für die geschaffte Folge (Gebiet → Rücken). */
const EP_BACK={5:'stationnull',6:'teestunde',7:'zugfahrt'};
['walgesang','roteschlucht','frostmark','sternenkurs','neonstadt','savanne','kirschbluete','riff','maerchen','amazonen','gladiatoren','hafengosse','mechkrieg','fremdwelt','welten','weihnacht','spiegelbruch'].forEach(k=>{
  BACKS[k]={n:SETS[k].n,p:0,earn:k==='spiegelbruch'?'Erreiche die Spitze des Spiegelturms':k==='weihnacht'?'Schließe das Weihnachtsevent ab':`Schließe das Event „${SETS[k].n}“ ab`}; });
function evBackKey(set){ return EV_BACK[set]||(BACKS[set]&&!SETS[set].story?set:null); }
function giveBack(k){ if(k&&BACKS[k]&&!S.backs.includes(k)){ S.backs.push(k); return true; } return false; }
/* Der Champion-Rücken ist nicht käuflich: er gehört dir, sobald du einmal die Glutliga erreicht hast. */
function champCheck(){ if(S.league>=4&&!S.backs.includes('champion')) S.backs.push('champion'); }
function backSrc(k){ return k==='standard'?'bilder/rueckseite.jpg':`bilder/ruecken-${k}.jpg`; }
/* Kartenrücken der Gegner: in der Kampagne passend zum Gebiet, Arena-Rivalen haben je einen festen, sonst zufällig. Nie dein eigener. */
const AREA_BACK=['glut','flut','hain','nacht','sonne','stationnull','teestunde','zugfahrt'];
function foeBack(c){
  const pool=Object.keys(BACKS).filter(k=>k!==S.back&&k!=='champion');
  if(c.mode==='kampagne'){ const k=AREA_BACK[c.stage.area]; if(k&&k!==S.back) return k; }
  if(c.mode==='event'&&S.ev){ const k=evBackKey(S.ev.set); if(k&&k!==S.back) return k; }
  if(c.mode==='turm'&&S.back!=='spiegelbruch') return 'spiegelbruch';
  const r=c.mode==='arena'&&c.rival?rng(hash('rb'+c.rival.s))():Math.random();
  return pool[Math.floor(r*pool.length)]||'standard';
}
const GEM_PROMO=20, GEM_BOSS=10, WIN_CHEST_EVERY=5, REPLAY_SHARE=.2, THREE_STAR_BONUS=50, HERO_GOLD=1.5, ALBUM_REWARD={gold:300,gems:15};
const SEASON_START=Date.UTC(2026,10,2), SEASON_DAYS=14;
/* Spieltische: Grundtisch gratis, weitere Farben günstig mit denselben Effekten, Thementische teurer mit eigenen Effekten und Geräuschen. */
const THEMES={
  tanne:{n:'Waldgrün',img:'bilder/tisch-gruen.jpg',c:['#173430','#0c1e1c','#234a43'],p:0,fx:'basis'},
  schiefer:{n:'Nachtblau',img:'bilder/tisch-blau.jpg',c:['#1c2a3d','#0d1521','#2b405c'],p:30,fx:'basis'},
  wein:{n:'Weinrot',img:'bilder/tisch-rot.jpg',c:['#3b1a24','#1e0b11','#572836'],p:30,fx:'basis'},
  asche:{n:'Aschgrau',img:'bilder/tisch-asche.jpg',c:['#2d2b29','#151413','#44403b'],p:30,fx:'basis'},
  schmiede:{n:'Schmiede',img:'bilder/tisch-schmiede.jpg',c:['#2a1a12','#140a06','#4a2a18'],p:100,fx:'schmiede'},
  tiefsee:{n:'Tiefsee',img:'bilder/tisch-tiefsee.jpg',c:['#0f2c30','#06161a','#18454b'],p:100,fx:'tiefsee'},
  totenwald:{n:'Totenwald',img:'bilder/tisch-totenwald.jpg',c:['#2a2016','#120d08','#3d3020'],p:100,fx:'totenwald'},
  kristall:{n:'Kristallsee',img:'bilder/tisch-kristall.jpg',c:['#123038','#08181d','#1d4a55'],p:100,fx:'kristall'},
  wolken:{n:'Wolkendeck',img:'bilder/tisch-wolken.jpg',c:['#2e1e14','#160e08','#4a3020'],p:100,fx:'wolken'},
  werkstatt:{n:'Werkstatt',img:'bilder/tisch-werkstatt.jpg',c:['#2a1810','#140a06','#46281a'],p:100,fx:'werkstatt'},
  winternacht:{n:'Winternacht',img:'bilder/tisch-winternacht.jpg',c:['#141c34','#080c1a','#22304f'],p:100,fx:'winternacht'},
  neonnacht:{n:'Neonnacht',img:'bilder/tisch-neonnacht.jpg',c:['#16141f','#08070e','#2a2236'],p:100,fx:'neonnacht'},
  leuchtwald:{n:'Leuchtwald',img:'bilder/tisch-leuchtwald.jpg',c:['#173418','#0a1a0b','#24492a'],p:100,fx:'leuchtwald'},
  hafenkeller:{n:'Hafenkeller',img:'bilder/tisch-hafenkeller.jpg',c:['#2a1e14','#140d08','#3e2c1c'],p:100,fx:'hafenkeller'},
  zwischenwelt:{n:'Zwischenwelt',img:'bilder/tisch-zwischenwelt.jpg',c:['#2a1430','#140818','#40204a'],p:150,fx:'zwischenwelt'},
  mechkrieg:{n:'Mechkrieg',img:'bilder/tisch-mechkrieg.jpg',c:['#2a2622','#141210','#403830'],p:100,fx:'mechkrieg'},
  saloon:{n:'Saloon',img:'bilder/tisch-saloon.jpg',c:['#1e3020','#0e1a10','#2e4a30'],p:100,fx:'saloon'},
  teehaus:{n:'Teehaus',img:'bilder/tisch-teehaus.jpg',c:['#2a1c16','#140c08','#40281e'],p:100,fx:'teehaus'},
  bruecke:{n:'Kommandobrücke',img:'bilder/tisch-bruecke.jpg',c:['#141a30','#080c18','#22284a'],p:100,fx:'bruecke'},
  /* Gibt es nur für Folge 3, nicht zu kaufen. */
  fuehrerstand:{n:'Führerstand',img:'bilder/tisch-fuehrerstand.jpg',c:['#2a1c12','#140c07','#3e2a1a'],p:0,earn:'Schließe Folge 3 ab',fx:'fuehrerstand'}
};
const EP_THEME={7:'fuehrerstand'};
const TFX={
  basis:{d:'Staub und flackernde Kerzen, manchmal ein Luftzug, Kaminknistern'},
  schmiede:{d:'Funken und Glut, Hammerschläge am Amboss'},
  tiefsee:{d:'Luftblasen und Lichtstrahlen, Blubbern aus der Tiefe'},
  totenwald:{d:'Bodennebel und Geisterlichter, Wind und knarzende Äste'},
  kristall:{d:'Glitzernde Lichtpunkte, Plätschern und Kristallklang'},
  wolken:{d:'Ziehende Wolken, Wind, knarrende Taue und ein ferner Propeller'},
  werkstatt:{d:'Dampfschwaden und Zahnräder, Uhrwerkticken und Zischen'},
  winternacht:{d:'Schneefall, flackernde Kerzen, dampfender Tee und Glöckchen'},
  neonnacht:{d:'Schräger Regen, flackernde Neonröhre, Datenpulse und Hologramm'},
  leuchtwald:{d:'Leuchtende Sporen, pulsierende Pilze und Eier, Zirpen aus dem Dickicht'},
  hafenkeller:{d:'Nebel, flackernde Laterne, Tropfen, Knarren und ein fernes Nebelhorn'},
  zwischenwelt:{d:'Der Riss atmet und reißt manchmal ganz auf: ein Blick in andere Welten'},
  mechkrieg:{d:'Glutfunken, rauchende Einschüsse und ab und zu ein Gefecht am Horizont'},
  saloon:{d:'Flackernde Laterne, Staub im Licht, leises Klavier und klackernde Chips'},
  teehaus:{d:'Fallende Kirschblüten, dampfender Matcha, Windspiel und Klangschale'},
  bruecke:{d:'Ziehende Sterne, Hologramm-Erde, blinkende Konsolen und Sternschnuppen'},
  fuehrerstand:{d:'Glut in der Feuerbüchse, dampfender Kaffee, Stampfen der Lok und ab und zu ein Pfiff'}
};
const IAP=[{id:'gs80',gems:80,price:'0,99 €'},{id:'gs500',gems:500,price:'4,99 €'},{id:'gs1200',gems:1200,price:'9,99 €'}];
function buyIAP(id){ /* Hier später den Zahlungsanbieter anbinden und bei Erfolg S.gems erhöhen. */ toast('Echtgeld-Käufe sind im Prototyp ausgeschaltet.'); }
const TASKS=[
  {k:'arenaWin',g:3,t:'Gewinne 3 Duelle in der Arena'},
  {k:'win',g:4,t:'Gewinne 4 Kämpfe'},
  {k:'kill',g:12,t:'Besiege 12 gegnerische Karten'},
  {k:'strong',g:6,t:'Triff 6-mal mit Elementvorteil'},
  {k:'gold',g:150,t:'Verdiene 150 Gold'},
  {k:'three',g:2,t:'Gewinne 2 Kämpfe mit 3 Sternen'}
];
/* Bilder: Karte → Datei. Sondermotiv: id-s. Nur Sondermotive mit eigenem Bild können in Truhen liegen. */
const ART={}; BASE.forEach(c=>ART[c.id]=`bilder/${c.id}.jpg`);
/* Sondermotive je Karte: Anzahl der Motive. Motiv 1 = id-s.jpg, Motiv 2 = id-s2.jpg. Jedes Motiv wird einzeln in Truhen gefunden. */
const SKINS={}; ['funkenwicht','glutwolf','brandbogner','flammenhexe','schlackenriese','aschendrache','tuempelgeist','gezeitenwache','perlentaucherin','nebelheilerin','sturmrufer','leviathan',
 'moosling','dornenhirsch','wurzelhueter','rudelfuehrerin','alteiche','waldkoenigin','nachtfalter','grabkriecher','schattendolch','kraehenschwarm','seelenhaendlerin','irrlicht','sonneneinhorn','sonnenloewe','lichtmagier','seraphin'].forEach(id=>SKINS[id]=1);
['speerwerferin','falknerin','schildmaid','pantherreiterin','kriegspriesterin','amazonenkoenigin','kryoschlaeferin','sheriff','kopfgeldjaegerin','kutschenraeuberin','runenjaegerin','sternenschmugglerin','strassenhackerin','schattenagentin'].forEach(id=>SKINS[id]=1);
SKINS.mitternachtsfuerstin=2; SKINS.lichtritter=2; SKINS.leuchtturmwaerterin=1;
/* Station Null: Sondermotive aus Folge 1. Sie gibt es nur in der Geschichte (STORY_REW), nicht in Truhen. */
['wartungsdrohne','sporenbrut','infizierter','androidin','reaktording'].forEach(id=>SKINS[id]=1); SKINS.kryoschlaeferin=2;
['taschendiebin','schmugglerin','mechanikerin','kommandantin','spiegelmerle','spiegeljuna','spiegellaura','spiegelseda'].forEach(id=>SKINS[id]=1);
SKINS.doktorlind=1;
/* Folge 3: Daniel im Dampf und Juna mit Mütze, nur aus der Geschichte. */
SKINS.lokfuehrer=1; SKINS.kryoschlaeferin=3; /* Gegner-Karte: Motiv kommt mit dem heroisch geschafften Gebiet (heroSkin in AREAS). */
const STORY_ONLY={wartungsdrohne:[1],sporenbrut:[1],infizierter:[1],androidin:[1],reaktording:[1],kryoschlaeferin:[2,3],doktorlind:[1],lokfuehrer:[1]};
['wahrsagerin','pilzhueterin','ghul','netzflickerin','fischerin','zirkusdirektor','fliegerass','totenherrin','dschinn','abgrundkoenigin','messingkoloss','runenschmiedin','messerwerferin','sphinx','geisterschiff','erwachter','schwanenritter','enterkapitaen','eklipsenwaechter','vampirjaegerin','himmelsschiff','mangrovenriese','tiefenkrake'].forEach(id=>SKINS[id]=1);
const SKIN_NAMES={mitternachtsfuerstin:['Fürstin','Fürst'],lichtritter:['Ritter','Ritterin'],kryoschlaeferin:['Ansteckung','Der Sprung','Mit Mütze'],lokfuehrer:['Im Dampf']};
for(const id in SKINS) for(let v=1;v<=SKINS[id];v++) ART[id+'-s'+(v>1?v:'')]=`bilder/${id}-s${v>1?v:''}.jpg`;
/* In Deck, Album und Laden reichen kleine Bilder (bilder/klein, erzeugt mit tools/klein.py). Spart auf dem iPad viel Speicher. */
let THUMB=false;
function skinSrc(id,v){ const p=v&&ART[id+'-s'+(v>1?v:'')]||ART[id]; return THUMB?p.replace('bilder/','bilder/klein/'):p; }
function skinName(id,v){ return (SKIN_NAMES[id]&&SKIN_NAMES[id][v-1])||'Motiv '+v; }
/* Freie Sets: jede Karte kommt erst in Truhen, wenn ihr Element in der Kampagne erreicht ist. Feuer nach 3 Gefechten, sonst nach dem Endgegner des Gebiets. */
const ELEM_GATE={feuer:3,wasser:BOSS_ID(1),erde:BOSS_ID(2),schatten:BOSS_ID(3),licht:BOSS_ID(4)};
function elemOpen(cat){ return !!(S.stars[ELEM_GATE[cat]]>0); }
const UNLOCK_AT={}; STAGES.forEach(st=>{ if(st.unlock) UNLOCK_AT[st.unlock]=st.id; });

const H1=['Kralle','Luna','Moritz','Sturm','Nacht','Eisen','Fuchs','Rabe','Pixel','Brumm','Zwerg','Glut','Mira','Tobi','Hexe','Wolf','Kaktus','Nebel','Rost','Jule','Okan','Finn','Lea','Bjarne','Sina','Dachs','Keks','Wicht','Ritter','Motte'];
const H2=['','_77','_92','07','_xD','3000','HD','_tv','2k','Lord','chen','_HH','_M','42','_gg','lein','XL','_01','23','Prime'];
const ROM=['','I','II','III','IV','V','VI','VII','VIII'], KEY='glutstein-save-v6';
const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toLocaleString('de-DE');
let S, tab='map', fCat='alle', fSet='alle', shopTab='truhen';
let B=null, ctx=null, infoCard=null, infoT=0, narr='', narrLog=[], result=null, skip=false, forfeit=false, battleId=0, tipDone=null;

function mkTable(lg){
  const L=LEAGUES[lg], hi=LEAGUES[lg+1]?LEAGUES[lg+1].lo+40:L.lo+800, r=rng((Math.random()*2147483647)|0), used=new Set(), rivals=[];
  while(rivals.length<20){
    const n=H1[Math.floor(r()*H1.length)]+H2[Math.floor(r()*H2.length)]; if(used.has(n)) continue; used.add(n);
    const t=Math.round(L.lo+r()*(hi-L.lo)); rivals.push({n,t,s:1+Math.floor(r()*2e9),p:+(t/1500).toFixed(3)});
  }
  return {lg,rivals};
}
function rivalLvl(r){ return Math.max(1,Math.min(PMAX,Math.round(3+r.t/40+(r.s%5)))); }
function okTable(t){ return t&&typeof t==='object'&&LEAGUES[t.lg]&&Array.isArray(t.rivals)&&t.rivals.length>=3&&t.rivals.every(r=>r&&typeof r.n==='string'&&isFinite(r.t)&&isFinite(r.s)&&isFinite(r.p)); }
function seasonIdx(){ return Math.floor((Date.now()-SEASON_START)/(SEASON_DAYS*864e5)); }
function fresh(){
  const decks=[STARTER.slice(),STARTER.slice(),STARTER.slice()];
  return {v:6,gold:150,gems:0,skips:0,items:Object.fromEntries(Object.keys(CATS).map(c=>[c,[0,0,0,0]])),chests:[],cards:Object.fromEntries(STARTER.map(id=>[id,{lvl:1,star:1,dup:0}])),decks,di:0,unlocked:[],setsOpen:[],stars:{},hstars:{},foeSets:[],campV:2,skinNew:{},hero:'sammler',heroes:FREE_HEROES.slice(),sex:'m',skins:{},skinOn:{},album:{},seen:{},stat:{fights:0,kills:0,best:null},lastSave:Date.now(),remind:'',ch:{wk:0,prog:{},all:0},chDecks:{},xp:0,plvl:1,back:'standard',backs:['standard'],
  vol:{m:.6,s:.8,a:.45,v:1},fxOff:false,introOff:false,muted:false,speed:1,opened:0,name:'Neuling_'+(100+Math.floor(Math.random()*900)),tr:0,league:0,aw:0,al:0,wins:0,theme:'tanne',themes:['tanne'],
  table:mkTable(0),daily:null,uid:Math.floor(Math.random()*1e9),tut:true,tipSeen:{},ach:{},flags:{},holo:{},holoOff:{},animSeen:{},animOff:{},evPlayed:[],evDone:[],turm:null,season:seasonIdx(),seasonBest:0,seasonMsg:null};
}
function cleanDeck(d,cards){ return [...new Set(Array.isArray(d)?d:[])].filter(id=>cards[id]).slice(0,DECK_MAX); }
function sane(j){
  const f=fresh(), s=Object.assign({},f,j); s.v=6;
  s.cards=j.cards&&typeof j.cards==='object'?j.cards:f.cards;
  for(const id in s.cards){ if(!CARD[id]) delete s.cards[id]; else{ const o=s.cards[id]; o.star=Math.min(MAXSTAR,Math.max(1,o.star|0)); o.lvl=Math.min(o.star*5,Math.max(1,o.lvl|0)); o.dup=Math.max(0,o.dup|0); } }
  STARTER.forEach(id=>{ if(!s.cards[id]) s.cards[id]={lvl:1,star:1,dup:0}; });
  s.items=Object.fromEntries(Object.keys(CATS).map(c=>[c,[0,1,2,3].map(q=>Math.max(0,((j.items||{})[c]||[])[q]|0))]));
  s.chests=(Array.isArray(j.chests)?j.chests:[]).filter(x=>x&&CHESTS[x.type]).slice(0,50);
  s.decks=(Array.isArray(j.decks)&&j.decks.length===3?j.decks:f.decks).map(d=>cleanDeck(d,s.cards));
  s.di=[0,1,2].includes(j.di)?j.di:0;
  s.unlocked=(Array.isArray(j.unlocked)?j.unlocked:[]).filter(id=>CARD[id]);
  s.setsOpen=(Array.isArray(j.setsOpen)?j.setsOpen:[]).filter(x=>SETS[x]);
  ['gold','gems','skips','opened','tr','aw','al','wins','seasonBest'].forEach(k=>s[k]=Math.max(0,s[k]|0));
  ['stars','hstars','skins','skinOn','album','tipSeen','ach','flags','seen','holo','holoOff','animSeen','animOff'].forEach(k=>s[k]=j[k]&&typeof j[k]==='object'?j[k]:{});
  s.league=Math.min(LEAGUES.length-1,Math.max(leagueOf(s.tr),s.league|0));
  s.speed=[1,2,4].includes(s.speed)?s.speed:1;
  const cl=v=>Math.min(1,Math.max(0,+v||0));
  s.vol=s.vol&&typeof s.vol==='object'?{m:cl(s.vol.m),s:cl(s.vol.s),a:s.vol.a==null?f.vol.a:cl(s.vol.a),v:s.vol.v==null?f.vol.v:cl(s.vol.v)}:f.vol;
  s.fxOff=!!s.fxOff; s.introOff=!!s.introOff; if(s.ev&&(!SETS[s.ev.set]||!Array.isArray(s.ev.pts)||!Array.isArray(s.ev.tasks))) s.ev=null; if(!Array.isArray(s.foeSets)) s.foeSets=[];
  if(s.league>=4&&Array.isArray(s.backs)&&!s.backs.includes('champion')) s.backs.push('champion');
  if(!Array.isArray(s.evPlayed)) s.evPlayed=[]; s.evPlayed=s.evPlayed.filter(x=>SETS[x]);
  if(!Array.isArray(s.evDone)) s.evDone=[]; s.evDone=s.evDone.filter(x=>SETS[x]);
  s.heroes=(Array.isArray(s.heroes)?s.heroes:[]).filter(k=>HEROES[k]); FREE_HEROES.slice().reverse().forEach(k=>{ if(!s.heroes.includes(k)) s.heroes.unshift(k); }); if(!s.heroes.includes(s.hero)) s.hero='sammler'; if(s.sex!=='w') s.sex=s.hero==='sammlerin'?'w':'m';
  /* Kampagne 16 statt 8: jedes alte Gefecht zählt für die beiden neuen an seiner Stelle. */
  if((s.campV|0)<2){ ['stars','hstars'].forEach(k=>{ const o=s[k]||{}, n={}; for(const id in o){ const x=+id-1, a=Math.floor(x/8), j=x%8; if(a<5){ n[a*16+2*j+1]=o[id]; n[a*16+2*j+2]=o[id]; } } s[k]=n; }); s.campV=2; }
  s.stat=Object.assign({fights:0,kills:0,best:null},s.stat||{}); if(!s.lastSave) s.lastSave=Date.now(); if(typeof s.remind!=='string') s.remind='';
  if(!s.ch||typeof s.ch!=='object') s.ch={wk:0,prog:{},all:0}; if(!s.chDecks||typeof s.chDecks!=='object') s.chDecks={};
  s.plvl=Math.min(PMAX,Math.max(1,s.plvl|0)); s.xp=Math.max(0,s.xp|0);
  s.backs=(Array.isArray(s.backs)?s.backs:[]).filter(b=>BACKS[b]); if(!s.backs.includes('standard')) s.backs.unshift('standard');
  /* Folgen-Rücken gibt es nur noch für die geschaffte Folge, wer sie schon hat, bekommt sie nachgereicht. */
  Object.entries(EP_BACK).forEach(([a,k])=>{ if(AREAS[a]&&s.stars[BOSS_ID(+a)]&&!s.backs.includes(k)) s.backs.push(k); });
  if(Array.isArray(s.themes)) Object.entries(EP_THEME).forEach(([a,k])=>{ if(AREAS[a]&&s.stars[BOSS_ID(+a)]&&!s.themes.includes(k)) s.themes.push(k); });
  if(!s.backs.includes(s.back)) s.back='standard';
  /* Sondermotive: früher 1 = besessen, jetzt Liste der gefundenen Motive. */
  for(const id in s.skins){ const v=s.skins[id]; s.skins[id]=Array.isArray(v)?v.filter(x=>x>=1&&x<=(SKINS[id]||0)):(v&&SKINS[id]?[1]:[]); if(!s.skins[id].length) delete s.skins[id]; }
  if(!s.skinNew||typeof s.skinNew!=='object') s.skinNew={};
  for(const id in s.holo){ if(!CARD[id]||!(s.holo[id]>0)) delete s.holo[id]; else s.holo[id]=s.holo[id]|0; }
  for(const id in s.skinOn){ const v=s.skinOn[id]|0; s.skinOn[id]=(s.skins[id]||[]).includes(v)?v:0; }
  s.name=(typeof s.name==='string'&&s.name.trim()?s.name.trim():f.name).slice(0,16);
  s.themes=(Array.isArray(s.themes)?s.themes:[]).filter(t=>THEMES[t]); if(!s.themes.includes('tanne')) s.themes.unshift('tanne');
  if(!s.themes.includes(s.theme)) s.theme='tanne';
  if(!okTable(s.table)||s.table.lg!==leagueOf(s.tr)) s.table=mkTable(leagueOf(s.tr));
  if(!Number.isFinite(s.season)) s.season=seasonIdx();
  /* Neue Story-Momente: was schon gespielt ist, gilt als gesehen (zum Nachholen gibt es „Geschichte ansehen“). */
  if(!s.seen.story2){ if(s.seen.intro) BEATS.forEach(([id,k])=>{ if(s.stars[id]) s.seen[k]=1; }); s.seen.story2=1; }
  return s;
}
const deck=()=>S.decks[S.di];
function load(){ try{ const j=JSON.parse(localStorage.getItem(KEY)); if(j&&j.v===6) return sane(j); }catch(e){} return fresh(); }
function persist(){ checkAch(); try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
function applyTheme(){ const t=THEMES[S.theme], st=document.documentElement.style; st.setProperty('--ruecken',`url(${backSrc(S.back)})`); st.setProperty('--tuch',t.c[0]); st.setProperty('--tuch-tief',t.c[1]); st.setProperty('--tuch-hell',t.c[2]); st.setProperty('--tisch',t.img?`url("${t.img}")`:'none'); if(typeof ambApply==='function') ambApply(); }
function addGold(n){ if(n<=0) return; S.gold+=n; track('gold',n); }
/* Erfahrung gutschreiben. Gibt die Aufstiege zurück, damit sie angezeigt werden können. */
let LVUP=[];
function addXp(n){
  if(S.plvl>=PMAX||n<=0) return; S.xp+=n;
  while(S.plvl<PMAX&&S.xp>=xpNeed(S.plvl)){ S.xp-=xpNeed(S.plvl); S.plvl++; const g=100+20*S.plvl, chest=lvChest(S.plvl), gems=LV_MILE.includes(S.plvl)?LV_GEMS:0; addGold(g); if(chest) S.chests.push({type:chest}); if(gems) S.gems+=gems; LVUP.push({lv:S.plvl,g,chest,gems}); }
  if(S.plvl>=PMAX) S.xp=0;
}
function showLvUp(){
  if(!LVUP.length||B||SQ||!$('#sheet').hidden) return; const u=LVUP.shift();
  openSheet(`<div class="lvup"><p class="eyebrow">Aufstieg</p><b class="lvnum">${u.lv}</b><h2>Kartenbinder-Level ${u.lv}</h2><p class="r-line"><span class="coin"></span>+${u.g} Gold</p>${u.chest?`<p class="r-line"><img src="bilder/truhe-${u.chest}.png" alt="" width="34" height="34">${CHESTS[u.chest].n} <small>liegt im Laden</small></p>`:''}${u.gems?`<p class="r-line"><span class="gem"></span>+${u.gems} Glutsteine <small>Meilenstein!</small></p>`:''}<p class="muted">In Truhen stecken jetzt öfter bessere Kreaturen.</p><button class="btn primary" data-act="close">Weiter</button></div>`);
  sfx('coin'); jingle('aufstieg');
}

/* ====== Sammlung und Truhen ======
   Freigeschaltet: Startkarten, Kampagnenkarten, und nach jedem Endgegner das ganze Set seines Gebiets. Gesperrte Karten kommen nur selten.
   Je höher eine Karte schon aufgewertet ist, desto seltener wird sie gezogen. */
function isUnlocked(id){ const c=CARD[id]; if(SETS[c.set].ev) return !!S.cards[id]; if(SETS[c.set].foe) return false; if(c.r===0) return true; if(SETS[c.set].free) return elemOpen(c.cat); return STARTER.includes(id)||S.unlocked.includes(id)||S.setsOpen.includes(c.set); }
function needLeft(o){ let n=0; for(let s=o.star+1;s<=MAXSTAR;s++) n+=STAR_UP[s].d; return n; }
function ownSkins(id){ return Array.isArray(S.skins[id])?S.skins[id]:[]; }
/* Holokarten: jede Karte aus einer Truhe kann mit kleiner Chance als Holo kommen. Rein optisch, zählt trotzdem als Doppelte. */
const HOLO_CHANCE=.02;
/* Animierte Motive: Sondermotiv v bewegt sich (Video bilder/<id>-s[v].mp4), sobald die Karte ★★★ hat. */
const ANIM={perlentaucherin:1};
function animSrc(id){ const v=ANIM[id]; return `bilder/${id}-s${v>1?v:''}.mp4`; }
function animOk(id){ const v=ANIM[id], o=S.cards[id]; return !!v&&!!o&&o.star>=3&&ownSkins(id).includes(v); }
function animOn(id,sk){ return animOk(id)&&(sk??skinOn(id))===ANIM[id]&&!(S.animOff&&S.animOff[id]); }
/* Neu erwachte Motive einmal feiern. */
function animCheck(quiet){ const fresh=Object.keys(ANIM).filter(id=>animOk(id)&&!S.animSeen[id]); fresh.forEach(id=>{ S.animSeen[id]=1; S.skinOn[id]=ANIM[id]; }); if(fresh.length){ persist(); if(quiet) setTimeout(()=>toast(`✦✦ Ein Motiv ist erwacht: ${fresh.map(id=>CARD[id].n).join(', ')}`),1200); else animMoment(fresh[0]); } }
function animMoment(id){ const o=S.cards[id]; openSheet(`<div class="animrev"><div class="big skinrev">${cardHTML({id,lvl:o.lvl,star:o.star,skin:ANIM[id]})}<span class="skinband">✦✦ Das Motiv erwacht ✦✦</span></div><div><p class="eyebrow">Animiertes Motiv</p><h2>${CARD[id].n}</h2><p class="muted">Mit ★★★ bewegt sich das Sondermotiv jetzt. Im Album kannst du die Animation an- und abschalten.</p><button class="btn primary block" data-act="close">Wunderbar</button></div></div>`); sfx('rare3'); }
function holoOn(id){ return !!(S.holo&&S.holo[id])&&!(S.holoOff&&S.holoOff[id]); }
function grant(id,skin){
  const o=S.cards[id]; let kind;
  if(!o){ S.cards[id]={lvl:1,star:1,dup:0}; kind='neu'; }
  else if(o.dup>=needLeft(o)){ const g=DUP_GOLD[CARD[id].r]; addGold(g); kind='gold'; }
  else{ o.dup++; kind='dup'; }
  const r={id,kind}; if(kind==='gold') r.gold=DUP_GOLD[CARD[id].r];
  if(Math.random()<HOLO_CHANCE){ const first=!S.holo[id]; S.holo[id]=(S.holo[id]||0)+1; r.holo=1; if(first) delete S.holoOff[id]; }
  if(skin){ const own=ownSkins(id), free=[]; for(let v=1;v<=(SKINS[id]||0);v++) if(!own.includes(v)&&!(STORY_ONLY[id]||[]).includes(v)) free.push(v);
    if(free.length){ const v=free[Math.floor(Math.random()*free.length)]; S.skins[id]=own.concat(v).sort(); S.skinOn[id]=v; (S.skinNew=S.skinNew||{})[id]=1; r.skin=v; } }
  return r;
}
/* Kartenhändler: alle 3 Stunden drei Karten zum Kaufen. Eine davon hast du schon (zählt als Doppelte), zwei sind ganz zufällig.
   Nur Karten, die du auch in Truhen ziehen könntest. Bezahlt wird nur mit Gold. */
const HD_EVERY=3*3600e3, HD_RAR=[50,30,15,5], HD_PRICE=[400,1200,3500,9000];
function hdSlot(){ return Math.floor((Date.now()-new Date().getTimezoneOffset()*60e3)/HD_EVERY); }
function hdLeft(){ const n=Date.now()-new Date().getTimezoneOffset()*60e3; return HD_EVERY-(n%HD_EVERY); }
function hdRoll(){
  const pool=BASE.filter(c=>isUnlocked(c.id)), take=[];
  const pickR=(list)=>{ const r=rollRar(HD_RAR); for(let d=0;d<=3;d++){ for(const x of [r-d,r+d]){ const a=list.filter(c=>c.r===x&&!take.includes(c.id)); if(a.length) return a[Math.floor(Math.random()*a.length)].id; } } return null; };
  const mine=pool.filter(c=>{ const o=S.cards[c.id]; return o&&o.dup<needLeft(o); });
  const own=pickR(mine); if(own) take.push(own);
  while(take.length<3){ const id=pickR(pool); if(!id) break; take.push(id); }
  return take.sort(()=>Math.random()-.5).map(id=>({id,b:0}));
}
function haendler(){ const k=hdSlot(); if(!S.haendler||S.haendler.k!==k){ S.haendler={k,o:hdRoll()}; persist(); } return S.haendler; }
/* Countdown im Laden mitlaufen lassen, bei neuer Ware frisch aufbauen. */
setInterval(()=>{ const el=document.getElementById('hd-cd'); if(!el||!S) return; if(S.haendler&&S.haendler.k!==hdSlot()) render(); else el.textContent='Neue Ware in '+hdTime(hdLeft()); },20000);
/* Was der Händler sagt: beim Öffnen ein Gruß, nach dem Kauf ein Kommentar. */
const HD_HI=['Frische Ware, gerade aus dem Zug.','Für dich mach ich einen Sonderpreis … nein, mach ich nicht.','Schau ruhig. Anfassen kostet extra.','Die da? Hab ich einem Drachen abgehandelt. Fast.','Gold hast du doch. Ich seh’s an deinem Gang.','Alle drei Stunden was Neues. Ich schlafe nie.','Ehrliche Preise. Na ja. Preise.'];
const HD_BUY=['Gute Wahl.','Die hätte ich auch genommen.','Beehren Sie mich bald wieder.','Kein Umtausch. War nur Spaß. Doch, kein Umtausch.','Die wird dir Glück bringen. Mir hat sie schon welches gebracht.'];
const HD_SOLD='Mehr hab ich gerade nicht. Komm später wieder.';
let hdSay='';
function hdTime(ms){ const m=Math.ceil(ms/60e3), h=Math.floor(m/60); return h?`${h}:${String(m%60).padStart(2,'0')} h`:`${m} min`; }
function rollRar(odds){ const v=Math.random()*100; let a=0; for(let i=0;i<4;i++){ a+=odds[i]; if(v<a) return i; } return 3; }
function weighted(pool){
  const w=pool.map(c=>{ const o=S.cards[c.id]; return o?STAR_WEIGHT[o.star]:1; }), sum=w.reduce((a,b)=>a+b,0); let v=Math.random()*sum;
  for(let i=0;i<pool.length;i++){ v-=w[i]; if(v<=0) return pool[i]; } return pool[pool.length-1];
}
/* Normale Truhen: keine Gegner- und keine Event-Karten. */
const NORMAL=BASE.filter(c=>!SETS[c.set].foe&&!SETS[c.set].ev);
/* Truhen aus einem Modus ziehen die Sets dieses Modus dreimal so oft. Alles bleibt überall ziehbar. */
const SRC_SETS={kampagne:['abyss','schmiede','variete','daemmerung','totenwald'],arena:['luft','bruecke','raeder','wueste'],heraus:['kristall','erwachen','mangrove','orkan','perle']};
const SRC_N={kampagne:'Kampagne',arena:'Arena',heraus:'Herausforderung'}, SRC_ICON={kampagne:'⚑',arena:'⚔',heraus:'✦'}, SRC_BOOST=3;
function setSrc(set){ return Object.keys(SRC_SETS).find(k=>SRC_SETS[k].includes(set))||null; }
function srcPick(pool,src){ if(!src||!SRC_SETS[src]) return weighted(pool); const w=pool.map(c=>SRC_SETS[src].includes(c.set)?SRC_BOOST:1), sum=w.reduce((a,b)=>a+b,0); let v=Math.random()*sum;
  for(let i=0;i<pool.length;i++){ v-=w[i]; if(v<=0) return pool[i]; } return pool[pool.length-1]; }
function drawCard(odds,src){
  const locked=NORMAL.filter(c=>!isUnlocked(c.id));
  if(locked.length&&Math.random()<LOCKED_CHANCE){ const r=rollRar(odds); for(let d=0;d<=r;d++){ const pool=locked.filter(c=>c.r===r-d); if(pool.length) return srcPick(pool,src).id; } }
  let r=rollRar(odds), pool=[];
  for(let d=0;d<4&&!pool.length;d++){ pool=NORMAL.filter(c=>isUnlocked(c.id)&&c.r===r-d); if(!pool.length) pool=NORMAL.filter(c=>isUnlocked(c.id)&&c.r===r+d); }
  return srcPick(pool.length?pool:NORMAL.filter(c=>isUnlocked(c.id)),src).id;
}
function pick(list){ const sum=list.reduce((a,x)=>a+x[1],0); let v=Math.random()*sum; for(const x of list){ v-=x[1]; if(v<=0) return x[0]; } return list[list.length-1][0]; }
function rnd2(a,b){ return a+Math.floor(Math.random()*(b-a+1)); }
/* Truhe öffnen: 3/4/5 Karten. Jede Karte ist Kreatur, Gegenstand oder Gold; selten Schnellsieg-Rolle oder Glutsteine. */
/* opt.ev: Eventtruhe – normale Karten mit Bronzetruhen-Chancen, keine Mehrfachkarten, Gegenstände eine Stufe schwächer. */
function openChest(type,slots,opt){
  opt=opt||{}; const C=CHESTS[type], odds=chestOdds(opt.ev?'holz':type), kinds=[]; track('chest');
  for(let i=0;i<(slots||C.slots);i++){ const opts=Object.entries(SLOT_W).filter(([k])=>k!=='gold'||!kinds.includes('gold')); kinds.push(pick(opts)); }
  if(!kinds.includes('kreatur')) kinds[Math.floor(Math.random()*kinds.length)]='kreatur';
  const notK=()=>kinds.map((k,i)=>k!=='kreatur'?i:-1).filter(i=>i>=0);
  if(Math.random()<SKIP_CHANCE[type]){ const f=notK(); if(f.length) kinds[f[Math.floor(Math.random()*f.length)]]='rolle'; else if(kinds.filter(k=>k==='kreatur').length>1) kinds[kinds.length-1]='rolle'; }
  if(type==='gold'&&Math.random()<GEM_CHANCE){ const f=kinds.map((k,i)=>k!=='kreatur'&&k!=='rolle'?i:-1).filter(i=>i>=0); if(f.length) kinds[f[0]]='steine'; else if(kinds.filter(k=>k==='kreatur').length>1) kinds[kinds.lastIndexOf('kreatur')]='steine'; }
  const cards=kinds.map(k=>{
    if(k==='kreatur'){ const id=drawCard(odds,opt.src); if(!S.stat.best||CARD[id].r>CARD[S.stat.best].r) S.stat.best=id;
      let m=1, v=Math.random(); for(const [n,p] of (opt.ev?[]:MULTI[type]||[])){ if(v<p){ m=n; break; } v-=p; }
      const g=Object.assign({t:'kreatur',mult:m},grant(id,!!SKINS[id]&&Math.random()<SKIN_CHANCE)); for(let q=1;q<m;q++){ const x=grant(id,false); if(x.gold) g.gold=(g.gold||0)+x.gold; } return g; }
    if(k==='gegenstand'){ const q=Math.max(0,pick(CHEST_Q[type])-(opt.ev?1:0)), cat=Object.keys(CATS)[Math.floor(Math.random()*5)], n=rnd2(...Q_AMOUNT[q]); S.items[cat][q]+=n; return {t:'gegenstand',cat,q,n}; }
    if(k==='gold'){ const n=rnd2(...C.gold); addGold(n); return {t:'gold',n}; }
    if(k==='rolle'){ S.skips++; return {t:'rolle',n:1}; }
    const n=rnd2(...GEM_FIND); S.gems+=n; return {t:'steine',n};
  });
  S.opened++;
  return {type,cards};
}
/* Gegenstand eines Gefechts: Element des Gebiets, Qualität nach Gefecht (1–3 Splitter, 4–5 Kristall, 6–7 Kern, Endgegner Herz). Heroisch doppelt. */
function stageItem(st,hero){ return {cat:st.cat,q:st.i<5?0:st.i<10?1:st.i<15?2:3,n:hero?2:1}; }
function giveItems(list){ list.forEach(x=>S.items[x.cat][x.q]+=x.n); }
function canLevel(id){ const o=S.cards[id]; if(!o||o.lvl>=o.star*5) return false; const c=lvlCost(o.lvl), d=CARD[id]; return S.items[d.cat][d.r]>=c.n&&S.gold>=c.g; }
function canStar(id){ const o=S.cards[id]; if(!o||o.star>=MAXSTAR) return false; const u=STAR_UP[o.star+1]; return o.dup>=u.d&&S.gold>=u.g; }
function canUp(id){ return canLevel(id)||canStar(id); }
function deckObjs(){ return deck().map(id=>({id,lvl:S.cards[id].lvl,star:S.cards[id].star,skin:skinOn(id),holo:holoOn(id)?1:0,anim:animOn(id)?1:0})); }
function deckLim(){ const d=deckObjs(); return {n:d.length,r:Math.max(...d.map(c=>CARD[c.id].r)),l:Math.max(1,Math.round(d.reduce((a,c)=>a+c.lvl,0)/d.length))}; }
function byDist(){ return S.table.rivals.slice().sort((a,b)=>Math.abs(a.t-S.tr)-Math.abs(b.t-S.tr)); }
function rivalDeck(r){ return botDeck(r.s,r.p,S.table.lg===0?deckLim():null); }
function drift(skipRival){ const L=LEAGUES[S.table.lg], hi=LEAGUES[S.table.lg+1]?LEAGUES[S.table.lg+1].lo+160:L.lo+1000; S.table.rivals.forEach(r=>{ if(r!==skipRival) r.t=Math.min(hi,Math.max(L.lo,r.t+Math.round((Math.random()-.45)*24))); }); }

/* ====== Tagesaufgaben, Erfolge, Saison ====== */
function dayKey(){ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function daily(){
  const k=dayKey(); if(S.daily&&S.daily.day===k) return S.daily;
  const r=rng(hash(k+':'+S.uid)), pool=TASKS.slice(), sets=[...new Set(Object.keys(S.cards).map(id=>CARD[id].set))];
  sets.forEach(x=>pool.push({k:'field:'+x,g:6,t:`Bringe 6 ${SETS[x].n}-Karten aufs Feld`}));
  const tasks=[]; while(tasks.length<3&&pool.length){ const t=pool.splice(Math.floor(r()*pool.length),1)[0]; tasks.push({k:t.k,g:t.g,t:t.t,p:0}); }
  S.daily={day:k,tasks,claimed:false}; return S.daily;
}
function track(k,n){ evTrack(k,n); const d=daily(); d.tasks.forEach(t=>{ if(t.k===k&&t.p<t.g) t.p=Math.min(t.g,t.p+(n||1)); }); }
function dailyDone(){ return daily().tasks.every(t=>t.p>=t.g); }
let pendingAch=[];
function flushAch(){ if(!pendingAch.length||!$('#sheet').hidden||B) return; toast(pendingAch.length===1?`Erfolg: ${pendingAch[0]} · abholen im Laden`:`${pendingAch.length} Erfolge · abholen im Laden`); pendingAch=[]; render(); }
function checkAch(){ if(!S) return; ACH.forEach(a=>{ if(!S.ach[a.id]){ let ok=false; try{ ok=a.ok(); }catch(e){} if(ok){ S.ach[a.id]=1; pendingAch.push(a.t); } } }); }
function achOpen(){ return ACH.filter(a=>S.ach[a.id]===1).length; }
function albumOpen(){ return Object.keys(SETS).filter(x=>allOf(x)&&!S.album[x]).length; }
function checkSeason(){
  const now=seasonIdx(); if(S.season===now) return;
  const best=Math.max(S.seasonBest,leagueOf(S.tr)), gems=5+5*best, gold=100*(best+1);
  S.gems+=gems; addGold(gold); S.tr=Math.floor(S.tr*.7); S.table=mkTable(leagueOf(S.tr)); S.season=now; S.seasonBest=leagueOf(S.tr);
  S.seasonMsg={best,gems,gold}; persist();
}
function seasonDaysLeft(){ const end=SEASON_START+(seasonIdx()+1)*SEASON_DAYS*864e5; return Math.max(1,Math.ceil((end-Date.now())/864e5)); }

/* ====== Musik und Töne ====== */
/* Musik: pro Bereich mehrere Stücke. Beim Betreten wird zufällig eins gewählt, danach wechseln sie sich ab. */
const POOLS={prolog:['prolog'],menue:['menue-2','menue'],karte:['karte','karte-2'],kampf:['kampf','kampf-2'],endgegner:['endgegner','endgegner-2'],arena:['arena','arena-2'],xmas:['weihnacht'],xmaskampf:['weihnacht-kampf']}, LOOPS=[].concat(...Object.values(POOLS)), JINGLES=['sieg','niederlage','truhe','aufstieg'];
let AC=null, mOut=null, sOut=null, aOut=null, vOut=null, mDuck=null, AU={}, curLoop=null, curCat=null, wantLoop='karte', duckT=0, menuFirst=true;
function audioInit(){
  if(AC) return true;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    mOut=AC.createGain(); sOut=AC.createGain(); aOut=AC.createGain(); vOut=AC.createGain(); mDuck=AC.createGain(); mOut.connect(mDuck); mDuck.connect(AC.destination); vOut.connect(AC.destination); sOut.connect(AC.destination); aOut.connect(AC.destination); applyVol(); ambStart(); sampleLoad();
    LOOPS.concat(JINGLES).forEach(n=>{
      const a=new Audio('musik/'+n+'.mp3'); a.preload='auto'; a.setAttribute('playsinline','');
      const g=AC.createGain(); g.gain.value=0; AC.createMediaElementSource(a).connect(g); g.connect(mOut); AU[n]={a,g};
      if(LOOPS.includes(n)) a.addEventListener('ended',()=>{ if(curLoop===n&&curCat) playTrack(nextTrack(curCat,n)); });
      a.play().then(()=>{ if(n!==curLoop) a.pause(); }).catch(()=>{});
    });
    return true;
  }catch(e){ AC=null; return false; }
}
function applyVol(){ if(!AC) return; const t=AC.currentTime; mOut.gain.setTargetAtTime(S.muted?0:S.vol.m,t,.05); sOut.gain.setTargetAtTime(S.muted?0:S.vol.s,t,.05); aOut.gain.setTargetAtTime(S.muted?0:S.vol.a*.6,t,.3); vOut.gain.setTargetAtTime(S.muted?0:S.vol.v,t,.05); }
function fade(g,to,dur){ const t=AC.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value,t); g.gain.linearRampToValueAtTime(to,t+dur); }
function nextTrack(cat,cur){ const p=POOLS[cat]||[cat]; if(p.length<2) return p[0]; const o=p.filter(x=>x!==cur); return o[Math.floor(Math.random()*o.length)]; }
function playTrack(n){
  const old=curLoop&&AU[curLoop]; if(old&&curLoop!==n){ fade(old.g,0,.7); const oa=old.a; setTimeout(()=>{ if(curLoop!==oa._n) oa.pause(); },800); }
  const nu=AU[n]; if(!nu) return; nu.a._n=n; curLoop=n;
  try{ nu.a.currentTime=0; }catch(e){}
  nu.a.play().catch(()=>{}); fade(nu.g,1,.9);
}
function music(cat,restart){
  wantLoop=cat; if(!AC) return;
  if(curCat===cat&&!restart) return;
  curCat=cat;
  let n; if(cat==='menue'&&menuFirst){ n=POOLS.menue[0]; menuFirst=false; } else n=nextTrack(cat,curLoop);
  playTrack(n);
}
function stopMusic(){ if(!AC||!curLoop) return; const o=AU[curLoop]; fade(o.g,0,.5); const a=o.a; setTimeout(()=>a.pause(),600); curLoop=null; curCat=null; }
function jingle(n,keepDuck){
  if(!AC||!AU[n]) return; const j=AU[n]; try{ j.a.currentTime=0; }catch(e){} j.g.gain.value=1; j.a.play().catch(()=>{});
  if(curLoop&&!keepDuck){ const g=AU[curLoop].g; fade(g,.25,.2); clearTimeout(duckT); duckT=setTimeout(()=>{ if(curLoop) fade(AU[curLoop].g,1,.8); },(j.a.duration||4)*1000); }
}
/* Weihnachtsmusik nur im Weihnachts-Event und am 24.12. im Menü. */
function xmasOn(){ return (S.ev&&S.ev.set==='weihnacht'&&S.ev.day===dayKey())||isXmas(); }
function tabMusic(){ if(xmasOn()&&(menuOn||tab==='event')) return 'xmas'; return menuOn?'menue':tab==='arena'?'arena':tab==='map'||tab==='event'||tab==='turm'?'karte':'menue'; }
function tone(f,d,type,vol,when,slide){
  const t=AC.currentTime+(when||0), o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(g); g.connect(sOut); o.start(t); o.stop(t+d+.02);
}
/* Echte Geräusche (Ordner sfx/). Fallen auf die erzeugten Töne zurück, solange sie noch laden. */
const SAMPLES=['muenze','schlag','karte','truhe','tod','klick','aufwerten','nein','funkeln','held','heilung','faehigkeit'], SBUF={}, SLAST={};
function sampleLoad(){ SAMPLES.forEach(n=>fetch('sfx/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>AC.decodeAudioData(b)).then(buf=>{ SBUF[n]=buf; }).catch(()=>{})); }
/* gap: Mindestabstand in Sekunden, damit sich schnelle Wiederholungen nicht stapeln. */
function sample(n,vol,rate,gap){ if(!AC||!SBUF[n]) return false; const t=AC.currentTime; if(gap&&SLAST[n]&&t-SLAST[n]<gap) return true; SLAST[n]=t;
  const src=AC.createBufferSource(), g=AC.createGain(); src.buffer=SBUF[n]; src.playbackRate.value=rate||1; g.gain.value=vol==null?1:vol; src.connect(g); g.connect(sOut); src.start(); return true; }
const SFX={
  tap:()=>sample('klick',.45,1,.04)||tone(620,.05,'triangle',.05), place:()=>sample('karte',.8,1,.05)||tone(240,.12,'triangle',.12,0,.6), hit:()=>sample('schlag',.6,1.05,.06)||tone(170,.1,'square',.06,0,.5),
  crit:()=>{ if(!sample('schlag',.9,.85,.06)) tone(220,.12,'square',.08,0,.4); tone(660,.08,'triangle',.04,.02); },
  die:()=>sample('tod',.7,1,.1)||tone(120,.25,'sawtooth',.06,0,.3), hero:()=>sample('held',.8,1,.15)||tone(90,.2,'sawtooth',.09,0,.5), heal:()=>sample('heilung',.6,1,.25)||tone(700,.18,'sine',.07,0,1.5),
  skill:()=>sample('faehigkeit',.45,1,.3), chest:()=>sample('truhe',.85)||tone(300,.15,'triangle',.08), up:()=>sample('aufwerten',.6)||SFX.coin(), need:()=>sample('nein',.5,1,.4),
  coin:()=>sample('muenze',.6,1,.08)||(tone(990,.08,'triangle',.07),tone(1480,.14,'triangle',.07,.07)),
  flip:()=>sample('karte',.7,1.1,.05)||(tone(500,.06,'triangle',.06),tone(900,.12,'sine',.05,.05)),
  rare1:()=>{ [660,880].forEach((f,i)=>tone(f,.25,'sine',.07,i*.09)); },
  rare2:()=>{ if(!sample('funkeln',.55)) [523,659,784,1047].forEach((f,i)=>tone(f,.35,'triangle',.07,i*.08)); },
  rare3:()=>{ if(!sample('funkeln',.75,.9)) [523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.6,'triangle',.08,i*.07)); tone(80,.8,'sine',.18,0,.5); }
};
function sfx(n){ if(!AC||skip) return; try{ if(AC.state==='suspended') AC.resume(); SFX[n]&&SFX[n](); }catch(e){} }
document.addEventListener('pointerdown',()=>{ if(audioInit()){ if(AC.state==='suspended') AC.resume(); if(!curLoop&&!B&&!IN) music(wantLoop); } },{capture:true});
document.addEventListener('visibilitychange',()=>{ if(!AC) return; if(document.hidden) AC.suspend(); else AC.resume(); });

/* ====== Tischeffekte: bewegte Teilchen am Tisch, Treffer-Effekte und Umgebungsgeräusche je Spieltisch ====== */
const FXC={cv:null,g:null,w:0,h:0,dpr:1,parts:[],bursts:[],kind:'',run:false,last:0,t:0,gears:0,top:0,sc:1,sp:{}};
function fxKind(){ return THEMES[S.theme].fx; }
function fxOn(){ return !S.fxOff&&!RM; }
function ambApply(){
  if(!FXC.cv){ FXC.cv=document.createElement('canvas'); FXC.cv.id='amb'; FXC.cv.setAttribute('aria-hidden','true'); document.body.appendChild(FXC.cv); FXC.g=FXC.cv.getContext('2d'); addEventListener('resize',fxSize); fxSize(); }
  const k=fxKind();
  if(k!==FXC.kind){ FXC.kind=k; FXC.parts=[]; FXC.sp={}; }
  FXC.cv.style.display=fxOn()?'block':'none'; fxSize();
  if(fxOn()&&!FXC.run){ FXC.run=true; FXC.last=performance.now(); requestAnimationFrame(fxLoop); }
  ambSound();
}
function fxSize(){ const c=FXC.cv, hd=document.querySelector('header'), top=hd&&$('#battle').hidden?Math.round(hd.getBoundingClientRect().bottom):0; c.style.top=top+'px'; FXC.top=top; FXC.sc=Math.max(innerWidth/1080,innerHeight/720); c.style.height=`calc(100% - ${top}px)`; FXC.dpr=Math.min(2,devicePixelRatio||1); FXC.w=innerWidth; FXC.h=innerHeight-top; c.width=FXC.w*FXC.dpr; c.height=FXC.h*FXC.dpr; FXC.g.setTransform(FXC.dpr,0,0,FXC.dpr,0,0); }
const rnd=(a,b)=>a+Math.random()*(b-a);
/* Ein Teilchen der Umgebung je Tisch. x/y in Pixeln, v Geschwindigkeit, l Lebenszeit in s. */
function spawnAmb(k,init){
  const W=FXC.w,H=FXC.h,p={t:0};
  if(k==='basis') Object.assign(p,{x:rnd(0,W),y:rnd(0,H),vx:rnd(-6,6),vy:rnd(-8,-2),r:rnd(.8,2),l:rnd(6,12),c:'255,226,170',a:rnd(.25,.6)});
  else if(k==='schmiede') Object.assign(p,{x:rnd(0,W),y:init?rnd(0,H):H+5,vx:rnd(-10,10),vy:rnd(-70,-30),r:rnd(1,2.4),l:rnd(3,7),c:Math.random()<.5?'255,170,60':'255,110,30',a:rnd(.5,.95),sway:rnd(0,6)});
  else if(k==='tiefsee') Object.assign(p,{x:rnd(0,W),y:init?rnd(0,H):H+10,vx:0,vy:rnd(-40,-15),r:rnd(1.5,5),l:rnd(8,16),c:'150,230,240',a:rnd(.25,.55),sway:rnd(0,6),ring:1});
  else if(k==='totenwald') Math.random()<.45?Object.assign(p,{x:rnd(-100,W),y:rnd(H*.72,H+20),vx:rnd(6,16),vy:0,r:rnd(60,140),l:rnd(10,18),c:'170,190,160',a:rnd(.05,.1),fog:1}):Object.assign(p,{x:rnd(0,W),y:rnd(H*.2,H),vx:rnd(-8,8),vy:rnd(-6,6),r:rnd(1.5,3),l:rnd(5,10),c:Math.random()<.5?'160,255,90':'190,120,255',a:rnd(.4,.8),glow:1,sway:rnd(0,6)});
  else if(k==='kristall') Object.assign(p,{x:rnd(0,W),y:rnd(0,H),vx:rnd(-3,3),vy:rnd(-4,2),r:rnd(1,2.6),l:rnd(2,5),c:Math.random()<.5?'255,250,230':'190,240,255',a:rnd(.5,1),star:1});
  else if(k==='wolken') Object.assign(p,{x:init?rnd(-200,W):-220,y:rnd(0,H),vx:rnd(12,28),vy:rnd(-1,1),r:rnd(80,180),l:rnd(14,26),c:'255,255,255',a:rnd(.04,.08),fog:1});
  else if(k==='werkstatt') Object.assign(p,{x:Math.random()<.5?rnd(-20,W*.25):rnd(W*.75,W+20),y:H+30,vx:rnd(-6,6),vy:rnd(-35,-15),r:rnd(20,45),l:rnd(4,8),c:'215,205,190',a:rnd(.05,.11),fog:1,grow:1});
  else if(k==='winternacht') Object.assign(p,{x:rnd(-40,W+40),y:init?rnd(0,H):-8,vx:rnd(-8,4),vy:rnd(18,42),r:rnd(.8,2.4),l:rnd(12,22),c:'240,246,255',a:rnd(.45,.9),sway:rnd(0,6)});
  else if(k==='neonnacht') Object.assign(p,{x:rnd(0,W+H*.25),y:init?rnd(0,H):rnd(-60,-10),vx:-150,vy:rnd(620,780),r:rnd(9,16),l:2,c:Math.random()<.15?'255,120,220':'170,215,255',a:rnd(.12,.28),rain:1});
  else if(k==='leuchtwald') Object.assign(p,{x:Math.random()<.5?rnd(0,W*.3):rnd(W*.7,W),y:init?rnd(0,H):H+6,vx:rnd(-4,4),vy:rnd(-22,-8),r:rnd(1,2.6),l:rnd(8,15),c:['140,255,120','120,240,255','220,140,255'][Math.floor(Math.random()*3)],a:rnd(.4,.85),glow:1,sway:rnd(0,6)});
  else if(k==='hafenkeller') Object.assign(p,{x:init?rnd(W*.3,W+150):W+rnd(100,200),y:rnd(H*.1,H),vx:rnd(-22,-9),vy:rnd(-2,2),r:rnd(70,150),l:rnd(14,24),c:'190,195,200',a:rnd(.05,.1),fog:1});
  else if(k==='zwischenwelt'){ const [rx,ry]=tp(.85,.11,40); Object.assign(p,{x:rx+rnd(-20,20),y:ry+rnd(-10,10),vx:rnd(-24,-4),vy:rnd(-6,18),r:rnd(2,4.5),l:rnd(4,8),c:Math.random()<.5?'220,150,255':'255,140,200',a:rnd(.5,.9),shardA:1,rot:rnd(0,6),vr:rnd(-2,2)}); if(init){ p.t=rnd(0,p.l*.8); p.x+=p.vx*p.t; p.y+=p.vy*p.t; } }
  else if(k==='mechkrieg') Object.assign(p,{x:Math.random()<.5?rnd(0,W*.25):rnd(W*.75,W),y:init?rnd(0,H):H+5,vx:rnd(-8,8),vy:rnd(-55,-25),r:rnd(.8,2),l:rnd(3,6),c:Math.random()<.6?'255,150,50':'255,200,90',a:rnd(.5,.9),sway:rnd(0,6),glow:1});
  else if(k==='saloon') Object.assign(p,{x:rnd(0,W*.4),y:rnd(0,H*.6),vx:rnd(-4,4),vy:rnd(-5,3),r:rnd(.7,1.8),l:rnd(6,12),c:'255,215,150',a:rnd(.25,.55)});
  else if(k==='teehaus') Object.assign(p,{x:rnd(-30,W+30),y:init?rnd(0,H):-10,vx:rnd(8,22),vy:rnd(14,30),r:rnd(2.5,4.5),l:rnd(14,24),c:Math.random()<.5?'255,170,200':'255,200,220',a:rnd(.55,.9),petal:1,rot:rnd(0,6),vr:rnd(-2,2),sway:rnd(0,6)});
  else if(k==='fuehrerstand'){ const [fx,fy]=tp(.1,.78,20); Object.assign(p,{x:fx+rnd(-30,30),y:init?rnd(fy-200,fy):fy+rnd(-10,20),vx:rnd(-6,22),vy:rnd(-60,-25),r:rnd(.8,2.2),l:rnd(2.5,5),c:Math.random()<.5?'255,170,60':'255,120,30',a:rnd(.5,.95),sway:rnd(0,6),glow:1}); }
  else if(k==='bruecke') Object.assign(p,{x:init?rnd(0,W):W+5,y:rnd(0,H),vx:rnd(-10,-3),vy:0,r:rnd(.5,1.3),l:rnd(30,60),c:Math.random()<.3?'190,210,255':'255,255,255',a:rnd(.3,.8),star:1});
  return p;
}
const AMB_N={fuehrerstand:24,mechkrieg:26,saloon:22,teehaus:22,bruecke:40,basis:28,schmiede:34,tiefsee:26,totenwald:24,kristall:30,wolken:9,werkstatt:12,winternacht:46,neonnacht:60,leuchtwald:30,hafenkeller:10,zwischenwelt:16};
/* Punkt im Tischbild (Bruchteil von Breite und Höhe) auf den Bildschirm umrechnen. cl hält ihn sichtbar. */
function tp(u,v,cl){ const sc=FXC.sc, x=(innerWidth-1080*sc)/2+u*1080*sc, y=(innerHeight-720*sc)/2+v*720*sc-FXC.top; return cl?[Math.min(FXC.w-cl,Math.max(cl,x)),Math.min(FXC.h-cl,Math.max(cl,y))]:[x,y]; }
function glowAt(g,x,y,r,c,a){ if(a<=0) return; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,`rgba(${c},${a})`); gr.addColorStop(1,`rgba(${c},0)`); g.fillStyle=gr; g.fillRect(x-r,y-r,r*2,r*2); }
function jag(g,x0,y0,x1,y1,n,amp){ g.beginPath(); g.moveTo(x0,y0); for(let i=1;i<n;i++){ const f=i/n; g.lineTo(x0+(x1-x0)*f+rnd(-amp,amp),y0+(y1-y0)*f+rnd(-amp,amp)); } g.lineTo(x1,y1); g.stroke(); }
/* Besondere Ebenen der neuen Thementische: Licht, Flackern, seltene Gäste und der große Moment am Riss. */
/* Lichter an Gegenständen im Tischbild: f flackert (Kerze, Laterne), p pulsiert, b blinkt (Konsolen). */
const TLIGHT={
  basis:[[.055,.06,'255,200,110','f'],[.93,.07,'255,200,110','f'],[.96,.85,'255,200,110','f'],[.04,.9,'255,200,110','f']],
  schmiede:[[.05,.9,'255,110,40','p',1.2],[.97,.3,'255,120,40','p',.8]],
  tiefsee:[[.06,.1,'110,220,255','p',1.4],[.03,.45,'140,230,240','p',.6]],
  totenwald:[[.05,.22,'150,255,90','p',1.1],[.94,.77,'150,255,90','p',.9],[.92,.12,'255,200,110','f'],[.05,.93,'255,200,110','f'],[.9,.6,'190,120,255','p',.7]],
  kristall:[[.06,.05,'200,240,255','t'],[.3,.03,'200,240,255','t'],[.95,.4,'200,240,255','t'],[.08,.95,'200,240,255','t'],[.75,.97,'200,240,255','t'],[.96,.06,'255,250,230','t']],
  wolken:[[.06,.13,'255,200,110','f']],
  werkstatt:[[.06,.1,'255,200,110','f']],
  mechkrieg:[[.12,.12,'255,150,40','p',1.3],[.36,.06,'255,160,50','p',2.1],[.95,.62,'255,160,50','p',1.7],[.18,.93,'255,160,50','p',1.5],[.08,.86,'255,140,40','p',1]],
  saloon:[[.11,.14,'255,200,110','f'],[.83,.3,'255,190,110','p',.7],[.93,.3,'255,190,110','p',.5]],
  teehaus:[[.11,.1,'255,170,90','f'],[.92,.62,'255,150,80','p',.6]],
  fuehrerstand:[[.1,.62,'255,130,40','p',1.6],[.06,.75,'255,110,30','f'],[.93,.55,'255,200,110','f']],
  bruecke:[[.11,.08,'90,200,255','p',1.2],[.22,.03,'90,210,255','b'],[.29,.03,'255,160,70','b'],[.96,.31,'90,210,255','b'],[.95,.83,'255,160,70','b'],[.3,.94,'90,210,255','b'],[.45,.94,'90,210,255','b'],[.6,.1,'90,210,255','b']]};
function fxLights(g,k,t,s){
  const L=TLIGHT[k]; if(!L) return; const P=FXC.sp, gust=P.gust&&t<P.gust?Math.max(.25,Math.abs(t-P.gust+.6)/.6):1;
  g.save(); g.globalCompositeOperation='lighter';
  L.forEach(([u,v,c,ty,sp],i)=>{ const [x,y]=tp(u,v,12); let f;
    if(ty==='f') f=(.6+.22*Math.sin(t*9+i*3)+.13*Math.sin(t*23+i*5)+(Math.random()<.02?-.3:0))*gust;
    else if(ty==='p') f=.55+.4*Math.sin(t*(sp||1)+i*1.7);
    else if(ty==='b') f=Math.sin(t*(1.3+i*.37)+i)>.2?1:.15;
    else f=Math.max(0,Math.sin(t*(.9+i*.31)+i*2))**8;
    glowAt(g,x,y,(ty==='t'?26:60)*s+10,c,.22*f); glowAt(g,x,y,ty==='t'?6:13,c,.45*f); if(ty==='t'&&f>.3){ g.strokeStyle=`rgba(${c},${.6*f})`; g.lineWidth=1; g.beginPath(); g.moveTo(x-9*f,y); g.lineTo(x+9*f,y); g.moveTo(x,y-9*f); g.lineTo(x,y+9*f); g.stroke(); } });
  g.restore();
}
function steamAt(g,x,y,t,s,n){ g.save(); g.lineCap='round'; for(let i=0;i<(n||3);i++){ const ph=(t*.35+i/3)%1, yy=y-ph*60*s-4, xx=x+(i-1)*6+Math.sin(t*1.7+i*2+ph*5)*6*(ph+.3); g.strokeStyle=`rgba(235,235,240,${.15*Math.sin(ph*Math.PI)})`; g.lineWidth=5+ph*9; g.beginPath(); g.moveTo(xx,yy); g.quadraticCurveTo(xx+Math.sin(t*2+i)*9,yy-12,xx+Math.sin(t+i)*5,yy-22); g.stroke(); } g.restore(); }
/* Seltene Gäste als Silhouette, die einmal über den Rand ziehen. */
function guest(g,P,key,t,dt,every,W,H,draw){
  if(!P[key+'t']) P[key+'t']=t+rnd(every[0]*.4,every[0]); const o=P[key];
  if(!o&&t>P[key+'t']){ const d=Math.random()<.5?1:-1; P[key]={x:d>0?-60:W+60,d,t:0,y:0}; }
  if(o){ o.t+=dt; if(draw(o)===false||o.x<-90||o.x>W+90){ P[key]=null; P[key+'t']=t+rnd(every[0],every[1]); } }
}
function fxSpecial(g,k,dt,W,H){
  const t=FXC.t, P=FXC.sp, s=FXC.sc;
  fxLights(g,k,t,s);
  if(k==='basis'){ if(!P.gt) P.gt=t+rnd(25,45); if(t>P.gt){ P.gust=t+1.2; P.gt=t+rnd(30,55); } }
  if(k==='schmiede'){ if(!P.ht) P.ht=t+rnd(6,12); if(t>P.ht){ P.ht=t+rnd(7,14); const [x,y]=tp(.06,.12,30); for(let i=0;i<22;i++){ const a=rnd(-Math.PI,0), sp=rnd(80,260); FXC.bursts.push({x,y,t:0,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,rot:0,vr:0,l:rnd(.4,.9),r:rnd(1,2),c:'255,190,80',g:520,line:1}); } fxSound('anvil'); } }
  if(k==='tiefsee') guest(g,P,'fish',t,dt,[20,35],W,H,o=>{ if(!o.y) o.y=rnd(H*.15,H*.85); o.x+=o.d*55*dt; g.fillStyle='rgba(10,30,40,.35)'; for(let i=0;i<9;i++){ const fx=o.x-o.d*((i%3)*16+Math.floor(i/3)*8), fy=o.y+(Math.floor(i/3)-1)*12+Math.sin(o.t*4+i)*3; g.beginPath(); g.ellipse(fx,fy,7,3,0,0,7); g.fill(); g.beginPath(); g.moveTo(fx-o.d*6,fy); g.lineTo(fx-o.d*11,fy-3); g.lineTo(fx-o.d*11,fy+3); g.fill(); } });
  if(k==='totenwald'){ if(!P.et) P.et=t+rnd(25,40); if(t>P.et){ P.eye=t+2.2; P.et=t+rnd(30,50); fxSound('whisper'); }
    if(P.eye&&t<P.eye){ const f=Math.sin((P.eye-t)/2.2*Math.PI); [[.1,.17],[.88,.9]].forEach(([u,v])=>{ const [x,y]=tp(u,v,18); g.save(); g.globalCompositeOperation='lighter'; glowAt(g,x-4,y,9,'120,255,90',.8*f); glowAt(g,x+4,y,9,'120,255,90',.8*f); g.restore(); }); }
    g.save(); g.globalCompositeOperation='lighter'; for(let i=0;i<4;i++){ const x=W*((i/3+t*.012)%1.2-.1); glowAt(g,x,H-6,90*s+30,'150,80,220',.07); } g.restore(); }
  if(k==='kristall'){ g.save(); g.globalCompositeOperation='lighter'; for(let i=0;i<3;i++){ const ph=(t*.08+i/3)%1, x=W*(.15+.7*((i*.37+t*.01)%1)); g.strokeStyle=`rgba(200,240,255,${.06*Math.sin(ph*Math.PI)})`; g.lineWidth=2; g.beginPath(); g.ellipse(x,H*(.5+.3*Math.sin(i*2)),ph*W*.25,ph*H*.08,0,0,7); g.stroke(); } g.restore(); }
  if(k==='wolken') guest(g,P,'gull',t,dt,[25,45],W,H,o=>{ if(!o.y) o.y=rnd(H*.08,H*.3); o.x+=o.d*70*dt; const fl=Math.sin(o.t*8)*5; g.strokeStyle='rgba(30,25,20,.55)'; g.lineWidth=1.6; g.beginPath(); g.moveTo(o.x-10,o.y-fl); g.quadraticCurveTo(o.x-4,o.y-4,o.x,o.y); g.quadraticCurveTo(o.x+4,o.y-4,o.x+10,o.y-fl); g.stroke(); });
  if(k==='werkstatt'){ if(!P.st) P.st=t+rnd(5,10); if(t>P.st){ P.st=t+rnd(8,15); P.puff=t; } if(P.puff&&t-P.puff<2.5){ const [x,y]=tp(.9,.15,20), q=(t-P.puff)/2.5; glowAt(g,x+q*20,y-q*30,20+q*40,'225,220,210',.18*(1-q)); } }
  if(k==='mechkrieg'){ [[.08,.44],[.91,.42],[.94,.12]].forEach(([u,v],i)=>steamAt(g,...tp(u,v,14),t+i*1.3,s*.8,2));
    if(!P.bt) P.bt=t+rnd(10,18);
    if(t>P.bt){ P.bt=t+rnd(15,25); P.bat={t:0,y:rnd(.04,.12),d:Math.random()<.5?1:-1}; fxSound('mg'); }
    const Bt=P.bat; if(Bt){ Bt.t+=dt; for(let i=0;i<6;i++){ const q=(Bt.t*1.6-i*.12); if(q<0||q>1) continue; const x=Bt.d>0?W*q:W*(1-q), y=H*Bt.y+i*3; g.strokeStyle='rgba(255,220,120,.8)'; g.lineWidth=1.5; g.beginPath(); g.moveTo(x,y); g.lineTo(x-Bt.d*30,y+2); g.stroke(); }
      if(Bt.t>1.1&&!Bt.hit){ Bt.hit=1; Bt.hx=rnd(.15,.85)*W; fxSound('boom'); { document.body.classList.remove('tremble'); void document.body.offsetWidth; document.body.classList.add('tremble'); } }
      if(Bt.hit){ const q=(Bt.t-1.1)/1.2; if(q<1){ g.save(); g.globalCompositeOperation='lighter'; glowAt(g,Bt.hx,6,150*s+40,'255,170,60',.5*(1-q)); g.restore(); } else P.bat=null; } } }
  if(k==='saloon'){ if(!P.ct) P.ct=t+rnd(30,55); if(!P.coin&&t>P.ct){ P.coin={x:-10,t:0}; } const C=P.coin; if(C){ C.t+=dt; C.x+=95*dt; const y=H-10, w=Math.abs(Math.cos(C.t*9))*6+1; g.fillStyle='rgba(230,190,90,.9)'; g.beginPath(); g.ellipse(C.x,y,w,6,0,0,7); g.fill(); if(C.x>W*.35){ P.coin=null; P.ct=t+rnd(40,70); fxSound('coin'); } } }
  if(k==='fuehrerstand'){ steamAt(g,...tp(.73,.33,16),t,s,2); steamAt(g,...tp(.8,.07,14),t+1.1,s*.9,2);
    /* Die Lok stampft: der ganze Tisch wiegt sich leicht im Takt. Ab und zu fliegt beim Pfiff Dampf über das Bild. */
    if(!P.wt) P.wt=t+rnd(40,70); if(t>P.wt){ P.wt=t+rnd(45,80); P.whist=t; fxSound('pfiff'); }
    if(P.whist&&t-P.whist<3){ const q=(t-P.whist)/3; g.save(); g.globalCompositeOperation='lighter'; for(let i=0;i<5;i++) glowAt(g,W*(1.05-q*1.3)+i*60*s,H*(.08+i*.03),(90+i*20)*s,'235,235,240',.12*Math.sin(q*Math.PI)); g.restore(); } }
  if(k==='teehaus'){ steamAt(g,...tp(.05,.4,16),t,s); steamAt(g,...tp(.95,.6,16),t+.7,s,2); if(!P.lt) P.lt=t+rnd(30,50); if(t>P.lt){ P.lion=t+2; P.lt=t+rnd(35,60); } if(P.lion&&t<P.lion){ const f=Math.sin((P.lion-t)/2*Math.PI), [x,y]=tp(.89,.08,16); g.save(); g.globalCompositeOperation='lighter'; glowAt(g,x-5,y,8,'255,180,60',.8*f); glowAt(g,x+5,y,8,'255,180,60',.8*f); g.restore(); } }
  if(k==='bruecke'){ const [hx,hy]=tp(.11,.08,30), r=26*s+8; g.save(); g.globalCompositeOperation='lighter'; g.strokeStyle='rgba(110,210,255,.35)'; g.lineWidth=1; for(let i=0;i<4;i++){ const ph=t*.8+i*Math.PI/4; g.beginPath(); g.ellipse(hx,hy,Math.abs(Math.cos(ph))*r,r,0,0,7); g.stroke(); } g.beginPath(); g.ellipse(hx,hy,r*1.5,r*.35,.2,0,7); g.stroke(); g.restore();
    steamAt(g,...tp(.9,.14,20),t,s,2);
    guest(g,P,'shoot',t,dt,[20,30],W,H,o=>{ if(!o.y) o.y=rnd(4,Math.max(8,tp(0,.05)[1])); o.x+=o.d*520*dt; const gr=g.createLinearGradient(o.x,o.y,o.x-o.d*80,o.y+12); gr.addColorStop(0,'rgba(255,255,255,.9)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.strokeStyle=gr; g.lineWidth=2; g.beginPath(); g.moveTo(o.x,o.y); g.lineTo(o.x-o.d*80,o.y+12); g.stroke(); }); }
  if(k==='winternacht'){
    [[.089,.05],[.963,.43]].forEach(([u,v],i)=>{ const [x,y]=tp(u,v,14), f=.55+.25*Math.sin(t*9+i*3)+.15*Math.sin(t*23+i); glowAt(g,x,y,70*s+10,'255,200,110',.22*f); glowAt(g,x,y,14,'255,235,170',.5*f); });
    const [cx,cy]=tp(.852,.6,20); g.save(); g.lineCap='round'; for(let i=0;i<3;i++){ const ph=(t*.35+i/3)%1, y=cy-ph*70*s-6, x=cx+(i-1)*8+Math.sin(t*1.7+i*2+ph*5)*7*(ph+.3); g.strokeStyle=`rgba(235,235,240,${.16*Math.sin(ph*Math.PI)})`; g.lineWidth=6+ph*10; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+Math.sin(t*2+i)*10,y-14,x+Math.sin(t+i)*6,y-26); g.stroke(); } g.restore();
  }
  if(k==='neonnacht'){
    if(!P.nf||t>P.nf){ P.nf=t+rnd(.05,P.off?.25:2.5); P.off=!P.off&&Math.random()<.55; }
    const [nx,ny]=tp(.68,.04,10), on=P.off?.08:1; g.save(); g.globalCompositeOperation='lighter'; glowAt(g,nx,ny,120*s+20,'255,60,200',.22*on); g.fillStyle=`rgba(255,170,240,${.5*on})`; g.fillRect(nx-60*s,ny-2,120*s,4);
    [[.083,.667,'0,220,255'],[.963,.53,'0,220,255'],[.35,.92,'255,60,200']].forEach(([u,v,c],i)=>glowAt(g,...tp(u,v,10),60*s+10,c,.12+.06*Math.sin(t*3+i*2)));
    const [hx,hy]=tp(.083,.62,30), hf=Math.random()<.04?.2:1; glowAt(g,hx,hy,50*s+10,'80,230,255',.18*hf); g.strokeStyle=`rgba(120,240,255,${.25*hf})`; g.lineWidth=1; for(let i=0;i<6;i++){ const yy=hy-30*s+((i*10+t*30)%(60*s)); g.beginPath(); g.moveTo(hx-22*s,yy); g.lineTo(hx+22*s,yy); g.stroke(); }
    const path=[[0,H*.96],[W*.32,H*.96],[W*.36,H*.99],[W,H*.99]]; for(let j=0;j<3;j++){ const f=(t*.22+j/3)%1, seg=f*3, i=Math.floor(seg), q=seg-i, a=path[i], b=path[i+1]||path[i]; const x=a[0]+(b[0]-a[0])*q, y=a[1]+(b[1]-a[1])*q-6; glowAt(g,x,y,10,j%2?'255,80,210':'60,230,255',.8); }
    for(let j=0;j<2;j++){ const f=(t*.3+j/2)%1, y=H*(.15+.7*f); glowAt(g,W-6,y,9,'60,230,255',.7); glowAt(g,6,H-y,9,'255,80,210',.6); }
    g.restore();
  }
  if(k==='leuchtwald'){
    g.save(); g.globalCompositeOperation='lighter';
    [[.87,.08,'140,255,90',2.2],[.44,.04,'210,120,255',1.6],[.59,.92,'210,120,255',1.4],[.13,.08,'255,170,90',1.1],[.07,.25,'90,240,255',1.8],[.83,.83,'255,200,90',2.6],[.94,.62,'210,120,255',1.3]].forEach(([u,v,c,sp],i)=>glowAt(g,...tp(u,v,12),55*s+12,c,.16+.12*Math.sin(t*sp+i*1.7)));
    if(!P.jt) P.jt=t+rnd(8,14); if(!P.jel&&t>P.jt){ P.jel={x:Math.random()<.5?-30:W+30,y:rnd(H*.25,H*.75),t:0}; P.jel.vx=P.jel.x<0?rnd(18,28):-rnd(18,28); }
    const J=P.jel; if(J){ J.t+=dt; J.x+=J.vx*dt; const bob=Math.sin(J.t*2.2)*10, y=J.y+bob, pul=1+.12*Math.sin(J.t*4.4), r=14*pul; glowAt(g,J.x,y,r*3,'120,240,255',.18); g.fillStyle='rgba(150,240,255,.28)'; g.beginPath(); g.ellipse(J.x,y,r,r*.75,0,Math.PI,0); g.fill(); g.strokeStyle='rgba(150,240,255,.35)'; g.lineWidth=1.2; for(let i=0;i<4;i++){ const x0=J.x-r*.6+i*r*.4; g.beginPath(); g.moveTo(x0,y); g.quadraticCurveTo(x0+Math.sin(J.t*3+i)*5,y+14,x0+Math.sin(J.t*2+i)*7,y+26); g.stroke(); } if(J.x<-60||J.x>W+60){ P.jel=null; P.jt=t+rnd(14,24); } }
    g.restore();
  }
  if(k==='hafenkeller'){
    const [lx,ly]=tp(.139,.11,16), f=.7+.2*Math.sin(t*7)+.1*Math.sin(t*19)+(Math.random()<.03?-.4:0); glowAt(g,lx,ly,110*s+20,'255,190,90',.2*f); glowAt(g,lx,ly,22,'255,230,160',.45*f);
    if(!P.dt) P.dt=t+rnd(1,3); if(t>P.dt){ P.dt=t+rnd(2,5); (P.rip=P.rip||[]).push({x:rnd(W*.55,W*.95),y:rnd(H*.82,H*.97),t:0}); }
    (P.rip||[]).forEach(r=>{ r.t+=dt; for(let i=0;i<2;i++){ const q=r.t-i*.25; if(q<0) continue; g.strokeStyle=`rgba(200,210,220,${Math.max(0,.35-q*.3)})`; g.lineWidth=1; g.beginPath(); g.ellipse(r.x,r.y,q*26,q*9,0,0,7); g.stroke(); } }); if(P.rip) P.rip=P.rip.filter(r=>r.t<1.4);
    if(!P.rt) P.rt=t+rnd(25,45); if(!P.rat&&t>P.rt){ const [rx,ry]=tp(.78,.055,22); P.rat={x:rx,y:ry,t:0,dir:Math.random()<.5?-1:1}; }
    const Rt=P.rat; if(Rt){ Rt.t+=dt; const sp=Rt.t<.4?0:110; Rt.x+=Rt.dir*sp*dt; const hop=Math.abs(Math.sin(Rt.t*16))*2; g.save(); g.translate(Rt.x,Rt.y-hop); g.scale(Rt.dir,1); g.fillStyle='rgba(20,16,14,.85)'; g.beginPath(); g.ellipse(0,0,10,5,0,0,7); g.fill(); g.beginPath(); g.ellipse(9,-1,5,3.5,.2,0,7); g.fill(); g.beginPath(); g.arc(9,-5,2,0,7); g.fill(); g.strokeStyle='rgba(30,22,18,.85)'; g.lineWidth=1.3; g.beginPath(); g.moveTo(-9,1); g.quadraticCurveTo(-18,4+Math.sin(Rt.t*10)*3,-24,0); g.stroke(); g.fillStyle='rgba(255,200,120,.8)'; g.fillRect(11,-2,1.2,1.2); g.restore(); if(Rt.x<-40||Rt.x>W+40){ P.rat=null; P.rt=t+rnd(40,70); } }
  }
  if(k==='zwischenwelt'){
    const [rx,ry]=tp(.85,.11,44), M=P.mom; let open=0;
    if(!P.mt) P.mt=t+rnd(8,14);
    if(!M&&t>P.mt){ P.mom={t:0,sc:Math.floor(Math.random()*3)}; zwSound(1); }
    if(M){ M.t+=dt; const T=M.t; open=T<.5?T/.5:T<3.2?1:T<3.8?1-(T-3.2)/.6:0; if(T>3.2&&!M.cl){ M.cl=1; zwSound(2); } if(T>3.9){ P.mom=null; P.mt=t+rnd(20,30); } }
    const br=1+.08*Math.sin(t*1.3), R0=(46*s+16)*br*(1+open*.8);
    g.save(); g.globalCompositeOperation='lighter';
    glowAt(g,rx,ry,R0*2.2,'170,60,255',.18+.25*open); glowAt(g,rx,ry,R0*1.2,'255,90,200',.12+.2*open);
    g.save(); g.translate(rx,ry); g.rotate(t*.25); for(let i=0;i<5;i++){ g.rotate(Math.PI*2/5); glowAt(g,R0*.45,0,R0*.7,i%2?'120,80,255':'255,80,190',.08+.1*open); } g.restore();
    if(Math.random()<.12+open*.5){ g.strokeStyle=`rgba(${Math.random()<.5?'230,180,255':'255,160,230'},${.5+open*.4})`; g.lineWidth=1+open; const a=rnd(0,Math.PI*2); jag(g,rx,ry,rx+Math.cos(a)*R0*rnd(.8,1.6),ry+Math.sin(a)*R0*rnd(.5,1.1),6,6+open*8); }
    g.restore();
    if(open>0){ const M2=P.mom, rw=R0*.78, rh=R0*.52; g.save(); g.beginPath(); g.ellipse(rx,ry,rw*open,rh*open,-.3,0,7); g.clip();
      const sc=M2?M2.sc:0;
      if(sc===0){ const gr=g.createLinearGradient(0,ry-rh,0,ry+rh); gr.addColorStop(0,'#cfe6f5'); gr.addColorStop(1,'#f4f8fb'); g.fillStyle=gr; g.fillRect(rx-rw,ry-rh,rw*2,rh*2); g.fillStyle='#4a3424'; [[-.35,1],[.25,.8]].forEach(([o,z])=>{ const x=rx+rw*o+(M2?M2.t*6:0), y=ry+rh*.35, m=rh*.5*z; g.beginPath(); g.ellipse(x,y-m*.6,m*.9,m*.6,0,0,7); g.fill(); g.beginPath(); g.arc(x+m*.8,y-m*.75,m*.35,0,7); g.fill(); g.fillRect(x-m*.6,y-m*.3,m*.18,m*.7); g.fillRect(x+m*.3,y-m*.3,m*.18,m*.7); g.strokeStyle='#efe6d0'; g.lineWidth=m*.08; g.beginPath(); g.moveTo(x+m*1.05,y-m*.6); g.quadraticCurveTo(x+m*1.4,y-m*.2,x+m*1.25,y-m*.05); g.stroke(); }); g.fillStyle='#fff'; g.fillRect(rx-rw,ry+rh*.35,rw*2,rh); }
      else if(sc===1){ const gr=g.createLinearGradient(0,ry-rh,0,ry+rh); gr.addColorStop(0,'#f6b46a'); gr.addColorStop(1,'#a8566a'); g.fillStyle=gr; g.fillRect(rx-rw,ry-rh,rw*2,rh*2); const x=rx-rw*.25+(M2?M2.t*rw*.12:0), y=ry-rh*.18, m=rh*.22; g.fillStyle='rgba(255,240,200,.5)'; g.beginPath(); g.arc(rx+rw*.45,ry+rh*.3,rh*.25,0,7); g.fill(); const bg=g.createLinearGradient(0,y-m*.6,0,y+m*.6); bg.addColorStop(0,'#8a5a3a'); bg.addColorStop(1,'#3a2218'); g.fillStyle=bg; g.beginPath(); g.ellipse(x,y,m*1.9,m*.62,0,0,7); g.fill(); g.strokeStyle='rgba(30,16,10,.7)'; g.lineWidth=.8; for(let i=-1;i<=1;i++){ g.beginPath(); g.ellipse(x,y,m*1.9,m*.62*Math.abs(i*.6+.01),0,0,7); g.stroke(); } g.beginPath(); g.moveTo(x-m*1.9,y); g.lineTo(x-m*2.4,y-m*.45); g.lineTo(x-m*2.4,y+m*.45); g.closePath(); g.fillStyle='#3a2218'; g.fill(); g.strokeStyle='#2a1810'; g.beginPath(); g.moveTo(x-m*.6,y+m*.55); g.lineTo(x-m*.35,y+m*1.05); g.moveTo(x+m*.6,y+m*.55); g.lineTo(x+m*.35,y+m*1.05); g.stroke(); g.fillStyle='#2a1810'; g.fillRect(x-m*.45,y+m*1.0,m*.9,m*.3); g.fillStyle='rgba(60,30,40,.55)'; g.beginPath(); g.moveTo(rx-rw,ry+rh); for(let i=0;i<=8;i++) g.lineTo(rx-rw+i*rw/4,ry+rh*.5-((i*37)%5)*rh*.06); g.lineTo(rx+rw,ry+rh); g.fill(); }
      else { g.fillStyle='#05060c'; g.fillRect(rx-rw,ry-rh,rw*2,rh*2); for(let i=0;i<30;i++){ g.fillStyle='rgba(255,255,255,.8)'; g.fillRect(rx-rw+((i*73)%100)/100*rw*2,ry-rh+((i*37)%100)/100*rh*2,1,1); } const ex=rx+rw*.15, ey=ry-rh*.05, er=rh*.42, gr=g.createRadialGradient(ex-er*.3,ey-er*.3,er*.1,ex,ey,er); gr.addColorStop(0,'#7ec4ff'); gr.addColorStop(.6,'#2a6ad0'); gr.addColorStop(1,'#0a1a40'); g.fillStyle=gr; g.beginPath(); g.arc(ex,ey,er,0,7); g.fill(); g.fillStyle='rgba(90,170,90,.8)'; g.beginPath(); g.ellipse(ex-er*.2,ey-er*.1,er*.3,er*.2,.6,0,7); g.fill(); g.fillStyle='#9a9a9e'; g.beginPath(); g.ellipse(rx,ry+rh*1.1,rw*1.4,rh*.75,0,0,7); g.fill(); }
      g.restore(); g.save(); g.globalCompositeOperation='lighter'; g.strokeStyle=`rgba(255,200,255,${.7*open})`; g.lineWidth=2; g.beginPath(); g.ellipse(rx,ry,rw*open,rh*open,-.3,0,7); g.stroke(); g.restore();
      if(M&&M.t<.25){ g.fillStyle=`rgba(255,230,255,${.35*(1-M.t/.25)})`; g.fillRect(0,0,W,H); }
      const [hx,hy]=tp(.89,.78,30); glowAt(g,hx,hy,40*s+10,'255,200,255',.35*open);
    }
    const [wx,wy]=tp(.083,.14,24), wr=14*s+4; g.save(); g.strokeStyle='rgba(60,40,20,.9)'; g.lineCap='round'; const ha=-t*.9, ma=-t*5.5; g.lineWidth=2; g.beginPath(); g.moveTo(wx,wy); g.lineTo(wx+Math.cos(ha)*wr*.55,wy+Math.sin(ha)*wr*.55); g.stroke(); g.lineWidth=1.2; g.beginPath(); g.moveTo(wx,wy); g.lineTo(wx+Math.cos(ma)*wr*.85,wy+Math.sin(ma)*wr*.85); g.stroke(); g.restore();
    const [mx,my]=tp(.45,.55); g.save(); g.globalCompositeOperation='lighter'; for(let i=1;i<=3;i++){ g.strokeStyle=`rgba(230,190,120,${.04+.04*Math.max(0,Math.sin(t*.8-i*1.3))+.08*open})`; g.lineWidth=1; g.beginPath(); g.arc(mx,my,i*90*s,0,7); g.stroke(); } g.restore();
  }
}
function burstAt(el,str){
  if(!fxOn()||!el||skip) return; const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2, k=FXC.kind, n=Math.round((k==='totenwald'||k==='werkstatt'?9:16)*(str||1));
  for(let i=0;i<n;i++){ const a=rnd(0,Math.PI*2), sp=rnd(60,220)*(str||1), p={x,y,t:0,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,rot:rnd(0,6),vr:rnd(-8,8)};
    if(k==='schmiede') Object.assign(p,{l:rnd(.35,.8),r:rnd(1,2),c:'255,190,80',g:520,line:1});
    else if(k==='tiefsee') Object.assign(p,{l:rnd(.6,1.1),r:rnd(2,6),c:'170,240,250',g:-160,ring:1,vx:p.vx*.5,vy:p.vy*.5});
    else if(k==='totenwald') Object.assign(p,{l:rnd(.7,1.2),r:rnd(8,18),c:'170,110,240',g:-40,smoke:1,vx:p.vx*.3,vy:p.vy*.3});
    else if(k==='kristall') Object.assign(p,{l:rnd(.5,.9),r:rnd(3,6),c:Math.random()<.5?'235,250,255':'150,225,245',g:420,shard:1});
    else if(k==='wolken') Object.assign(p,{l:rnd(.3,.6),r:rnd(14,34),c:'255,255,255',g:0,streak:1,vx:rnd(250,420)*(Math.random()<.5?-1:1),vy:rnd(-20,20)});
    else if(k==='werkstatt') Object.assign(p,{l:rnd(.6,1),r:rnd(3,6),c:Math.random()<.6?'205,160,80':'150,140,130',g:600,gear:Math.random()<.5});
    else if(k==='winternacht') Object.assign(p,{l:rnd(.6,1.1),r:rnd(1.2,3),c:'245,250,255',g:60,vx:p.vx*.5,vy:p.vy*.5});
    else if(k==='neonnacht') Object.assign(p,{l:rnd(.3,.6),r:rnd(1,1.8),c:Math.random()<.5?'255,80,210':'60,230,255',g:300,line:1});
    else if(k==='leuchtwald') Object.assign(p,{l:rnd(.7,1.3),r:rnd(1.5,3.5),c:['140,255,120','120,240,255','220,140,255'][i%3],g:-60,vx:p.vx*.4,vy:p.vy*.4});
    else if(k==='hafenkeller') Object.assign(p,{l:rnd(.5,.9),r:rnd(2,4),c:'150,110,70',g:520,shard:1});
    else if(k==='mechkrieg') Object.assign(p,{l:rnd(.35,.7),r:rnd(1,2),c:Math.random()<.5?'255,170,60':'200,200,210',g:500,line:1});
    else if(k==='saloon') Object.assign(p,{l:rnd(.6,1.1),r:rnd(8,16),c:'200,170,120',g:-20,smoke:1,vx:p.vx*.3,vy:p.vy*.3});
    else if(k==='teehaus') Object.assign(p,{l:rnd(.8,1.4),r:rnd(2.5,4),c:'255,180,210',g:60,shard:1,vx:p.vx*.5,vy:p.vy*.5});
    else if(k==='bruecke') Object.assign(p,{l:rnd(.3,.6),r:rnd(1,1.8),c:Math.random()<.5?'90,210,255':'255,170,80',g:0,line:1});
    else if(k==='fuehrerstand') Object.assign(p,{l:Math.random()<.5?rnd(.35,.7):rnd(.7,1.1),r:rnd(1,2.2),c:Math.random()<.5?'255,170,60':'60,50,45',g:420,line:1});
    else if(k==='zwischenwelt') Object.assign(p,{l:rnd(.5,1),r:rnd(2.5,5),c:Math.random()<.5?'220,150,255':'255,140,210',g:0,shard:1,vx:p.vx*.7,vy:p.vy*.7});
    else Object.assign(p,{l:rnd(.4,.8),r:rnd(1.5,3),c:'235,215,170',g:120,vx:p.vx*.6,vy:p.vy*.6});
    FXC.bursts.push(p); }
}
function gearPath(g,x,y,R,teeth,rot){ g.beginPath(); for(let i=0;i<teeth*2;i++){ const a=rot+i*Math.PI/teeth, r=i%2?R*.78:R; g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r); g.lineTo(x+Math.cos(a+Math.PI/teeth)*r,y+Math.sin(a+Math.PI/teeth)*r); } g.closePath(); }
function fxLoop(now){
  if(!fxOn()){ FXC.run=false; FXC.g.clearRect(0,0,FXC.w,FXC.h); return; }
  const dt=Math.min(.05,(now-FXC.last)/1000); FXC.last=now; FXC.t+=dt; requestAnimationFrame(fxLoop);
  if(document.hidden) return;
  const g=FXC.g, k=FXC.kind, W=FXC.w, H=FXC.h, inB=!$('#battle').hidden, want=Math.round(AMB_N[k]*(inB?1:.55));
  g.clearRect(0,0,W,H); g.globalAlpha=inB?1:.55;
  while(FXC.parts.length<want) FXC.parts.push(spawnAmb(k,FXC.parts.length<want-2&&FXC.t<1));
  if(FXC.parts.length>want) FXC.parts.length=want;
  if(k==='tiefsee'){ for(let i=0;i<3;i++){ const x=W*(.2+.3*i)+Math.sin(FXC.t*.2+i*2)*W*.08, gr=g.createLinearGradient(x,0,x+W*.12,H*.75); gr.addColorStop(0,'rgba(140,230,240,.10)'); gr.addColorStop(1,'rgba(140,230,240,0)'); g.fillStyle=gr; g.beginPath(); g.moveTo(x-W*.04,0); g.lineTo(x+W*.06,0); g.lineTo(x+W*.22,H*.75); g.lineTo(x+W*.02,H*.75); g.fill(); } }
  fxSpecial(g,k,dt,W,H);
  if(k==='werkstatt'){ FXC.gears+=dt*.35; g.save(); g.globalAlpha=.22; g.fillStyle='#b8893f'; [[-10,H*.3,58,12,1],[-6,H*.3+92,38,9,-1.55],[W+10,H*.62,64,13,-1],[W+4,H*.62-100,34,8,1.9]].forEach(([x,y,R,t,dir])=>{ gearPath(g,x,y,R,t,FXC.gears*dir); g.fill(); }); g.globalAlpha=.5; g.fillStyle='#2a1810'; [[-10,H*.3,16],[-6,H*.3+92,10],[W+10,H*.62,18],[W+4,H*.62-100,9]].forEach(([x,y,r])=>{ g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }); g.restore(); }
  FXC.parts.forEach((p,i)=>{
    p.t+=dt; if(p.t>p.l||p.y<-200||p.x>W+260||p.y>H+40||p.x<-260){ FXC.parts[i]=spawnAmb(k,false); return; }
    p.x+=(p.vx+(p.sway?Math.sin(FXC.t*1.5+p.sway)*12:0))*dt; p.y+=p.vy*dt; if(p.grow) p.r+=dt*8;
    const life=p.t/p.l, fade=Math.min(1,p.t*1.5)*Math.min(1,(1-life)*3), a=p.a*fade*(p.star?(.5+.5*Math.sin(FXC.t*6+p.sway*3+i)):1);
    if(a<=.003) return;
    if(p.fog){ const gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r); gr.addColorStop(0,`rgba(${p.c},${a})`); gr.addColorStop(1,`rgba(${p.c},0)`); g.fillStyle=gr; g.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2); }
    else if(p.ring){ g.strokeStyle=`rgba(${p.c},${a})`; g.lineWidth=1; g.beginPath(); g.arc(p.x,p.y,p.r,0,7); g.stroke(); g.fillStyle=`rgba(255,255,255,${a*.6})`; g.fillRect(p.x-p.r*.4,p.y-p.r*.5,1.2,1.2); }
    else if(p.rain){ const L=p.r/Math.hypot(p.vx,p.vy); g.strokeStyle=`rgba(${p.c},${a})`; g.lineWidth=1; g.beginPath(); g.moveTo(p.x,p.y); g.lineTo(p.x-p.vx*L,p.y-p.vy*L); g.stroke(); }
    else if(p.petal){ p.rot+=p.vr*dt; g.save(); g.translate(p.x,p.y); g.rotate(p.rot); g.fillStyle=`rgba(${p.c},${a})`; g.beginPath(); g.ellipse(0,0,p.r,p.r*.55,0,0,7); g.fill(); g.restore(); }
    else if(p.shardA){ p.rot+=p.vr*dt; g.save(); g.translate(p.x,p.y); g.rotate(p.rot); g.globalCompositeOperation='lighter'; g.fillStyle=`rgba(${p.c},${a})`; g.beginPath(); g.moveTo(0,-p.r*1.8); g.lineTo(p.r*.6,0); g.lineTo(0,p.r*1.8); g.lineTo(-p.r*.6,0); g.fill(); g.restore(); }
    else if(p.star){ g.strokeStyle=`rgba(${p.c},${a})`; g.lineWidth=1; const r=p.r*2.2; g.beginPath(); g.moveTo(p.x-r,p.y); g.lineTo(p.x+r,p.y); g.moveTo(p.x,p.y-r); g.lineTo(p.x,p.y+r); g.stroke(); g.fillStyle=`rgba(${p.c},${a})`; g.beginPath(); g.arc(p.x,p.y,p.r*.6,0,7); g.fill(); }
    else { if(p.glow||k==='schmiede'){ g.fillStyle=`rgba(${p.c},${a*.25})`; g.beginPath(); g.arc(p.x,p.y,p.r*3.5,0,7); g.fill(); } g.fillStyle=`rgba(${p.c},${a})`; g.beginPath(); g.arc(p.x,p.y,p.r,0,7); g.fill(); }
  });
  FXC.bursts=FXC.bursts.filter(p=>{
    p.t+=dt; if(p.t>p.l) return false; p.vy+=(p.g||0)*dt; p.vx*=1-dt*2; p.vy*=1-dt*1.2; p.x+=p.vx*dt; p.y+=p.vy*dt; p.rot+=p.vr*dt;
    const a=1-p.t/p.l;
    if(p.line){ g.strokeStyle=`rgba(${p.c},${a})`; g.lineWidth=p.r; g.beginPath(); g.moveTo(p.x,p.y); g.lineTo(p.x-p.vx*.04,p.y-p.vy*.04); g.stroke(); }
    else if(p.ring){ g.strokeStyle=`rgba(${p.c},${a*.9})`; g.lineWidth=1.2; g.beginPath(); g.arc(p.x,p.y,p.r,0,7); g.stroke(); }
    else if(p.smoke){ const r=p.r*(1+p.t*2), gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r); gr.addColorStop(0,`rgba(${p.c},${a*.45})`); gr.addColorStop(1,`rgba(${p.c},0)`); g.fillStyle=gr; g.fillRect(p.x-r,p.y-r,r*2,r*2); }
    else if(p.shard){ g.save(); g.translate(p.x,p.y); g.rotate(p.rot); g.fillStyle=`rgba(${p.c},${a})`; g.beginPath(); g.moveTo(0,-p.r*1.6); g.lineTo(p.r*.6,0); g.lineTo(0,p.r*1.6); g.lineTo(-p.r*.6,0); g.fill(); g.restore(); }
    else if(p.streak){ const gr=g.createLinearGradient(p.x-p.r,p.y,p.x+p.r,p.y); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(.5,`rgba(${p.c},${a*.7})`); gr.addColorStop(1,'rgba(255,255,255,0)'); g.strokeStyle=gr; g.lineWidth=1.5; g.beginPath(); g.moveTo(p.x-p.r,p.y); g.lineTo(p.x+p.r,p.y); g.stroke(); }
    else if(p.gear){ g.fillStyle=`rgba(${p.c},${a})`; gearPath(g,p.x,p.y,p.r,7,p.rot); g.fill(); }
    else { g.fillStyle=`rgba(${p.c},${a})`; g.beginPath(); g.arc(p.x,p.y,p.r,0,7); g.fill(); }
    return true;
  });
}
/* Umgebungsgeräusche, alle im Spiel erzeugt. Laufen über den Regler „Umgebung“. */
const AMB={kind:'',nodes:[],next:{},timer:0,noise:null,brown:null};
function ambBufs(){
  if(AMB.noise) return; const n=AC.sampleRate*2;
  AMB.noise=AC.createBuffer(1,n,AC.sampleRate); const d=AMB.noise.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
  AMB.brown=AC.createBuffer(1,n,AC.sampleRate); const b=AMB.brown.getChannelData(0); let l=0; for(let i=0;i<n;i++){ l=(l+.02*(Math.random()*2-1))/1.02; b[i]=l*3.5; }
}
function ambLoop(buf,type,freq,q,gain){ const s=AC.createBufferSource(); s.buffer=buf; s.loop=true; s.loopStart=Math.random(); const f=AC.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q||.7; const g=AC.createGain(); g.gain.value=gain; s.connect(f); f.connect(g); g.connect(aOut); s.start(); AMB.nodes.push(s); return {s,f,g}; }
function ambBurst(type,freq,q,gain,dur,when){ const t=AC.currentTime+(when||0), s=AC.createBufferSource(); s.buffer=AMB.noise; const f=AC.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q; const g=AC.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(gain,t+Math.min(.01,dur/4)); g.gain.exponentialRampToValueAtTime(.0001,t+dur); s.connect(f); f.connect(g); g.connect(aOut); s.start(t,Math.random()); s.stop(t+dur+.05); }
function ambTone(f0,f1,type,gain,dur,when,dest){ const t=AC.currentTime+(when||0), o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); if(f1) o.frequency.exponentialRampToValueAtTime(f1,t+dur*.6); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(gain,t+.005); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g); g.connect(dest||aOut); o.start(t); o.stop(t+dur+.05); }
function creak(gain){ const t=AC.currentTime, o=AC.createOscillator(), f=AC.createBiquadFilter(), g=AC.createGain(), d=rnd(.5,1.1); o.type='sawtooth'; o.frequency.setValueAtTime(rnd(55,80),t); o.frequency.linearRampToValueAtTime(rnd(90,130),t+d); f.type='bandpass'; f.frequency.value=rnd(600,900); f.Q.value=6; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(gain,t+.08); g.gain.linearRampToValueAtTime(gain*.6,t+d*.7); g.gain.linearRampToValueAtTime(0,t+d); o.connect(f); f.connect(g); g.connect(aOut); o.start(t); o.stop(t+d+.05); }
function ambOsc(type,freq,gain,lp){ const o=AC.createOscillator(), f=AC.createBiquadFilter(), g=AC.createGain(); o.type=type; o.frequency.value=freq; f.type='lowpass'; f.frequency.value=lp||800; g.gain.value=gain; o.connect(f); f.connect(g); g.connect(aOut); o.start(); AMB.nodes.push(o); return {o,f,g}; }
function bells(){ const base=rnd(2200,2800); for(let i=0;i<5;i++){ const w=i*rnd(.06,.11); ambTone(base*rnd(.97,1.03),0,'sine',.025,.5,w); ambTone(base*2.7,0,'sine',.01,.25,w); ambBurst('highpass',6000,.7,.02,.04,w); } }
/* Der große Moment am Riss: 1 = Aufreißen (Blitz und Grollen), 2 = Schließen (Zischen). */
/* Geräusche, die an einen sichtbaren Moment gekoppelt sind. */
function fxSound(n){ if(!AC||AC.state!=='running'||S.muted||S.vol.a<=0||!AMB.noise) return;
  if(n==='anvil'){ anvil(); if(Math.random()<.6) setTimeout(()=>AC&&anvil(),rnd(450,650)); }
  if(n==='whisper'){ for(let i=0;i<4;i++) ambBurst('bandpass',rnd(1500,3500),3,.05,rnd(.3,.6),i*rnd(.2,.4)); }
  if(n==='mg'){ for(let i=0;i<8;i++) ambBurst('bandpass',rnd(700,1200),1.2,.07,.05,.2+i*.08); }
  if(n==='boom'){ ambBurst('lowpass',90,.8,.6,2); ambTone(60,30,'sine',.15,1.5); }
  if(n==='coin'){ ambTone(2600,0,'sine',.04,.25); ambTone(3400,0,'sine',.025,.2,.06); }
  if(n==='pfiff') pfiff(); }
/* Dampfpfeife: zwei lange, tiefe Töne mit Zischen, wie die Lok in Folge 3. */
function pfiff(){ [0,1.5].forEach(d=>{ [349,415,523].forEach(f=>ambTone(f,f*.985,'sawtooth',.012,1.1,d)); ambBurst('bandpass',2600,1.2,.06,1.1,d); }); }
function zwSound(n){ if(!AC||AC.state!=='running'||S.muted||S.vol.a<=0||!AMB.noise) return;
  if(n===1){ ambBurst('lowpass',120,.8,.5,2.6); ambTone(70,35,'sawtooth',.12,2.4,0); ambBurst('highpass',3000,.8,.18,.25); for(let i=0;i<6;i++) ambBurst('bandpass',rnd(1500,4000),2,rnd(.08,.18),.03,rnd(0,1.5)); }
  else { ambBurst('highpass',2500,.6,.12,.9); ambTone(400,90,'sine',.06,.6); } }
function anvil(){ [1,2.76,5.4,8.93].forEach((m,i)=>ambTone(510*m,0,'sine',.09/(i+1),1.6/(1+i*.4))); ambBurst('highpass',3000,.7,.12,.05); }
const AMB_EV={
  schmiede:{crack:[.06,.3,()=>ambBurst('bandpass',rnd(2000,5000),1.5,rnd(.05,.2),rnd(.01,.025))],anvil:[6,13,()=>{ if(fxOn()) return; anvil(); if(Math.random()<.6) setTimeout(()=>AC&&anvil(),rnd(450,650)); }]},
  tiefsee:{bub:[.3,2.2,()=>{ const n=Math.random()<.3?4:1; for(let i=0;i<n;i++) ambTone(rnd(250,450),rnd(900,1500),'sine',.05,.09,i*rnd(.05,.12)); }]},
  totenwald:{wind:[1.5,3,()=>{ const w=AMB.wind; if(w){ const t=AC.currentTime; w.f.frequency.setTargetAtTime(rnd(250,800),t,1.2); w.g.gain.setTargetAtTime(rnd(.05,.16),t,1.5); } }],creak:[5,11,()=>creak(.05)]},
  kristall:{drop:[.25,1.1,()=>ambBurst('highpass',rnd(1200,2500),.8,rnd(.02,.05),rnd(.04,.09))],chime:[2.5,6,()=>{ const f=[1318,1568,1760,2093,2637][Math.floor(Math.random()*5)]; ambTone(f,0,'sine',.035,2.6); ambTone(f*2.01,0,'sine',.012,1.4); }]},
  wolken:{wind:[1.2,2.5,()=>{ const w=AMB.wind; if(w){ const t=AC.currentTime; w.f.frequency.setTargetAtTime(rnd(300,1000),t,1); w.g.gain.setTargetAtTime(rnd(.08,.22),t,1.2); } }],creak:[4,9,()=>creak(.045)],prop:[14,24,()=>{ const t=AC.currentTime, o=AC.createOscillator(), f=AC.createBiquadFilter(), g=AC.createGain(); o.type='sawtooth'; o.frequency.value=rnd(20,26); f.type='lowpass'; f.frequency.value=220; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.14,t+3); g.gain.linearRampToValueAtTime(0,t+6.5); o.connect(f); f.connect(g); g.connect(aOut); o.start(t); o.stop(t+6.6); }]},
  basis:{crack:[.08,.45,()=>ambBurst('bandpass',rnd(1800,4500),1.5,rnd(.04,.2),rnd(.01,.03))],pop:[3,9,()=>{ for(let i=0;i<3;i++) ambBurst('bandpass',rnd(1500,3000),2,rnd(.1,.25),.02,i*rnd(.03,.08)); }],paper:[14,28,()=>ambBurst('highpass',rnd(2500,4500),.6,.04,rnd(.25,.45))]},
  mechkrieg:{rumble:[6,14,()=>ambBurst('lowpass',rnd(70,110),.7,rnd(.15,.3),rnd(1.5,2.5))],shell:[7,15,()=>{ const f=rnd(3000,4200); for(let i=0;i<3;i++) ambTone(f*(1-i*.04),0,'sine',.03/(i+1),.12,i*rnd(.08,.15)); }]},
  saloon:{piano:[.7,2.2,()=>{ const sc=[262,294,330,392,440,523,587,659], n=sc[Math.floor(Math.random()*sc.length)]*(1+rnd(-.008,.008)); ambTone(n,0,'triangle',.018,.9); if(Math.random()<.4) ambTone(n*1.5,0,'triangle',.01,.7,.02); }],chips:[5,11,()=>{ for(let i=0;i<4;i++) ambBurst('bandpass',rnd(2500,3500),4,.06,.02,i*rnd(.05,.09)); }],glass:[12,24,()=>{ ambTone(rnd(2200,2800),0,'sine',.03,.8); }],door:[30,55,()=>creak(.04)]},
  teehaus:{chime:[3,8,()=>{ const sc=[1568,1760,2093,2349,2637]; for(let i=0;i<1+Math.floor(Math.random()*3);i++) ambTone(sc[Math.floor(Math.random()*5)],0,'sine',.02,2.2,i*rnd(.15,.4)); }],drop:[1,3,()=>{ const f=rnd(900,1300); ambTone(f,f*.5,'sine',.03,.1); }],bowl:[25,45,()=>{ ambTone(220,0,'sine',.05,6); ambTone(220*2.76,0,'sine',.015,4); }]},
  bruecke:{beep:[2,5,()=>{ ambTone(rnd(1200,2000),0,'sine',.02,.08); if(Math.random()<.4) ambTone(rnd(1500,2400),0,'sine',.015,.08,.12); }],radio:[25,45,()=>{ ambBurst('bandpass',1800,1,.05,rnd(1,1.8)); }]},
  winternacht:{bells:[9,18,bells],crack:[.15,.7,()=>ambBurst('bandpass',rnd(1800,4000),1.5,rnd(.02,.08),rnd(.01,.03))]},
  neonnacht:{drip:[.4,1.6,()=>ambBurst('bandpass',rnd(2500,5000),3,rnd(.03,.07),.02)],zap:[5,12,()=>{ for(let i=0;i<3;i++) ambBurst('bandpass',rnd(800,1600),4,.06,.04,i*rnd(.05,.12)); }]},
  leuchtwald:{chirp:[1.5,4.5,()=>{ const f=rnd(1800,3200), n=1+Math.floor(Math.random()*3); for(let i=0;i<n;i++) ambTone(f,f*rnd(1.3,1.8),'sine',.03,.12,i*.14); }],coo:[6,12,()=>{ ambTone(rnd(300,420),rnd(180,240),'sine',.05,.7); ambTone(rnd(600,800),0,'triangle',.015,.5,.1); }]},
  hafenkeller:{drip:[1.5,4,()=>{ const f=rnd(900,1400); ambTone(f,f*.35,'sine',.06,.12); }],creak:[6,12,()=>creak(.045)],horn:[22,40,()=>{ const t=AC.currentTime, o=AC.createOscillator(), f=AC.createBiquadFilter(), g=AC.createGain(); o.type='sawtooth'; o.frequency.value=rnd(68,78); f.type='lowpass'; f.frequency.value=300; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.09,t+.8); g.gain.setValueAtTime(.09,t+2.6); g.gain.linearRampToValueAtTime(0,t+4); o.connect(f); f.connect(g); g.connect(aOut); o.start(t); o.stop(t+4.1); }]},
  zwischenwelt:{tick:[.5,.5,()=>{ AMB.tk=!AMB.tk; ambTone(AMB.tk?1700:2300,0,'square',.015,.015); }],crack:[.3,1.2,()=>ambBurst('bandpass',rnd(2000,5000),2,rnd(.02,.06),.02)],swell:[7,13,()=>{ const h=AMB.hum; if(h){ const t=AC.currentTime; h.g.gain.setTargetAtTime(rnd(.03,.07),t,1.5); } }]},
  fuehrerstand:{chuff:[.42,.42,()=>{ AMB.ch=(AMB.ch||0)+1; ambBurst('lowpass',rnd(260,380),.8,AMB.ch%2?.05:.08,.16); if(AMB.ch%4===0) ambTone(rnd(55,62),0,'sine',.03,.12); }],whistle:[50,90,()=>{ if(!fxOn()) pfiff(); }],coal:[5,11,()=>{ for(let i=0;i<6;i++) ambBurst('bandpass',rnd(1500,3200),2,rnd(.04,.1),.03,i*rnd(.03,.07)); }],clack:[2.2,2.2,()=>{ ambBurst('bandpass',rnd(900,1200),3,.06,.03); ambBurst('bandpass',rnd(900,1200),3,.05,.03,.14); }]},
  werkstatt:{tick:[.5,.5,()=>{ AMB.tk=!AMB.tk; ambTone(AMB.tk?2600:1900,0,'square',.025,.018); }],hiss:[5,10,()=>ambBurst('highpass',rnd(2500,4500),.7,rnd(.05,.1),rnd(.8,1.6))],clank:[8,16,()=>{ ambTone(rnd(700,1100),0,'triangle',.05,.25); ambTone(rnd(1500,2200),0,'sine',.03,.4,.04); }]}
};
function ambSound(){
  if(!AC||!aOut) return; const k=fxKind(); if(k===AMB.kind) return; AMB.kind=k; ambBufs();
  AMB.nodes.forEach(n=>{ try{ n.stop(); }catch(e){} }); AMB.nodes=[]; AMB.wind=null; AMB.hum=null; AMB.next={};
  if(k==='basis') ambLoop(AMB.brown,'lowpass',300,.7,.06);
  if(k==='schmiede') ambLoop(AMB.brown,'lowpass',200,.7,.1);
  if(k==='tiefsee') ambLoop(AMB.brown,'lowpass',130,.7,.35);
  if(k==='totenwald') AMB.wind=ambLoop(AMB.noise,'bandpass',500,1.2,.1);
  if(k==='kristall') ambLoop(AMB.noise,'bandpass',900,.6,.012);
  if(k==='wolken') AMB.wind=ambLoop(AMB.noise,'bandpass',600,1,.14);
  if(k==='werkstatt') ambLoop(AMB.brown,'lowpass',160,.7,.06);
  if(k==='winternacht'){ ambLoop(AMB.noise,'bandpass',400,.8,.03); ambLoop(AMB.brown,'lowpass',250,.7,.04); }
  if(k==='neonnacht'){ ambLoop(AMB.noise,'highpass',1800,.6,.05); ambLoop(AMB.noise,'bandpass',700,.5,.03); ambOsc('sawtooth',100,.012,400); }
  if(k==='leuchtwald'){ ambLoop(AMB.brown,'lowpass',180,.7,.05); ambOsc('sine',73,.02,300); }
  if(k==='hafenkeller'){ ambLoop(AMB.brown,'lowpass',220,.7,.12); }
  if(k==='mechkrieg'){ ambLoop(AMB.brown,'lowpass',120,.7,.08); ambLoop(AMB.noise,'bandpass',400,.6,.012); }
  if(k==='saloon'){ ambLoop(AMB.brown,'lowpass',300,.7,.05); }
  if(k==='teehaus'){ ambLoop(AMB.noise,'bandpass',2500,.5,.008); ambLoop(AMB.brown,'lowpass',200,.7,.03); }
  if(k==='bruecke'){ ambOsc('sawtooth',48,.03,200); ambOsc('sine',96,.015,300); ambLoop(AMB.noise,'lowpass',300,.6,.02); }
  if(k==='fuehrerstand'){ ambLoop(AMB.brown,'lowpass',160,.7,.1); ambLoop(AMB.noise,'bandpass',700,.6,.01); }
  if(k==='zwischenwelt'){ AMB.hum=ambOsc('sawtooth',55,.04,240); ambOsc('sine',82.5,.02,400); ambLoop(AMB.noise,'bandpass',1200,.8,.012); }
  if(!AMB.timer) AMB.timer=setInterval(ambTick,90);
}
function ambTick(){
  if(!AC||AC.state!=='running'||S.muted||S.vol.a<=0) return; const ev=AMB_EV[AMB.kind]; if(!ev) return; const now=AC.currentTime;
  for(const n in ev){ const [lo,hi,fn]=ev[n]; if(AMB.next[n]==null) AMB.next[n]=now+rnd(lo,hi); if(now>=AMB.next[n]){ AMB.next[n]=now+rnd(lo,hi); try{ fn(); }catch(e){} } }
}
function ambStart(){ AMB.kind=''; ambSound(); }


let SQ=null;
function playSeq(key,then){
  const q=SEQ[key]; if(!q||SQ) return; SQ={key,q,i:-1,then,lay:0,t:0}; closeSheet();
  const el=$('#seq'); el.hidden=false;
  el.innerHTML=`<div class="sq-img"></div><div class="sq-img"></div><div class="sq-txt"><p class="eyebrow">${q.t}</p><p class="sq-t"></p><span class="sq-dots">${q.slides.map(()=>'<i></i>').join('')}</span></div><button class="sq-skip" data-act="seqSkip">Überspringen</button>`;
  if(q.music) music(q.music,true);
  seqNext();
}
/* ====== Sprache in den Zwischensequenzen: ein Clip pro Folie im Ordner ton/, die Musik wird darunter leiser ====== */
const VX={buf:{},src:null,tok:0,guard:0};
/* Clipname für Folie n (ab 1). Wer Kartenbinderin gewählt hat, bekommt die passende Fassung, falls es eine gibt. */
function voxName(key,n){ const b=key+'-'+n; return S.sex==='w'&&VOX.has(b+'-w')?b+'-w':VOX.has(b)?b:null; }
function voxLoad(n){
  return VX.buf[n]||(VX.buf[n]=fetch('ton/'+n+'.mp3').then(r=>{ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no))).catch(e=>{ delete VX.buf[n]; throw e; }));
}
function voxDuck(on){ if(!mDuck) return; const t=AC.currentTime; mDuck.gain.cancelScheduledValues(t); mDuck.gain.setTargetAtTime(on?.3:1,t,on?.15:.6); }
function voxStop(){ VX.tok++; clearTimeout(VX.guard); const s=VX.src; VX.src=null; if(s){ try{ s.onended=null; s.stop(); }catch(e){} } }
/* Spielt einen Clip. done(true) wenn er zu Ende ist, done(false) wenn es keinen Ton gibt (aus, stumm, fehlt, lädt zu lange). */
function voxPlay(n,delay,done){
  voxStop(); const tok=VX.tok;
  if(!n||!AC||S.muted||!(S.vol.v>0)) return done(false);
  if(AC.state==='suspended') AC.resume();
  let late=false; const fb=setTimeout(()=>{ late=true; if(tok===VX.tok) done(false); },2500);
  voxLoad(n).then(buf=>{
    if(late||tok!==VX.tok) return; clearTimeout(fb);
    const src=AC.createBufferSource(); src.buffer=buf; src.connect(vOut); VX.src=src; voxDuck(true);
    const fin=()=>{ if(tok!==VX.tok) return; clearTimeout(VX.guard); VX.src=null; done(true); };
    src.onended=fin; src.start(AC.currentTime+delay);
    VX.guard=setTimeout(fin,(buf.duration+delay)*1000+4000);
  }).catch(()=>{ if(late||tok!==VX.tok) return; clearTimeout(fb); done(false); });
}
function seqNext(){
  if(!SQ) return; clearTimeout(SQ.t); SQ.i++;
  if(SQ.i>=SQ.q.slides.length) return seqEnd();
  const [img,txt]=SQ.q.slides[SQ.i], L=document.querySelectorAll('#seq .sq-img'), a=L[SQ.lay], b=L[1-SQ.lay];
  a.style.backgroundImage=`url(bilder/${img}.jpg)`; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on'); b.classList.remove('on'); SQ.lay=1-SQ.lay;
  const t=$('#seq .sq-t'); t.classList.remove('on'); t.innerHTML=esc(kb(txt)).replace(/\n/g,'<br>'); void t.offsetWidth; t.classList.add('on');
  document.querySelectorAll('#seq .sq-dots i').forEach((d,k)=>d.classList.toggle('on',k<=SQ.i));
  const nx=SQ.q.slides[SQ.i+1]; if(nx){ const pre=new Image(); pre.src=`bilder/${nx[0]}.jpg`; const nv=AC&&voxName(SQ.key,SQ.i+2); if(nv) voxLoad(nv).catch(()=>{}); }
  /* Mit Ton: weiter, sobald der Clip zu Ende ist (mindestens 4 s pro Folie). Ohne Ton: nach Lesezeit. */
  const sq=SQ, t0=Date.now(), read=Math.max(5500,txt.length*85), first=SQ.i===0&&SQ.q.music;
  voxPlay(voxName(SQ.key,SQ.i+1),first?2:.35,ok=>{ if(SQ!==sq) return;
    if(!ok) voxDuck(false);
    SQ.t=setTimeout(seqNext,ok?Math.max(1200,4000-(Date.now()-t0)):Math.max(0,read-(Date.now()-t0))); });
}
function seqEnd(){ const q=SQ; if(!q) return; clearTimeout(q.t); voxStop(); voxDuck(false); SQ=null; const el=$('#seq'); el.hidden=true; el.innerHTML=''; S.seen[q.key]=1; persist(); if(q.q.music) music(tabMusic()); if(q.then) q.then(); }
/* Prüft nach jedem Neuzeichnen der Kampagne, ob eine Sequenz fällig ist. */
function storyCheck(){
  if(menuOn||SQ||B||tab!=='map'||!$('#sheet').hidden) return;
  if(!S.seen.intro) return playSeq('intro',()=>{ render(); if(!S.stars[1]) startStage(1,false); });
  const fa=AREAS.findIndex((A,a)=>A.end&&S.stars[BOSS_ID(a)]&&!S.seen[A.end]); if(fa>=0) return playSeq(AREAS[fa].end,()=>storyReward(AREAS[fa].end));
  const bt=BEATS.find(([id,k])=>S.stars[id]&&!S.seen[k]); if(bt) return playSeq(bt[1],()=>storyReward(bt[1]));
  if(mapArea!=null&&!S.seen['a'+mapArea]) return playSeq('a'+mapArea,()=>render());
}
/* Ganze Geschichte eines Gebiets nacheinander ansehen: Anfang, erreichte Story-Momente, beim ersten Gebiet der Prolog, beim letzten das Finale. */
function areaStory(a){
  const k=(a===0?['intro']:[]).concat('a'+a, BEATS.filter(([id])=>STAGES[id-1].area===a&&S.stars[id]).map(b=>b[1]));
  if(AREAS[a].end&&S.stars[BOSS_ID(a)]) k.push(AREAS[a].end); return k;
}
/* Belohnungen aus der Geschichte: Karte (falls noch nicht da) und festes Sondermotiv. Nur beim ersten Ansehen. */
function storyReward(key){
  const got=[];
  (STORY_REW[key]||[]).forEach(([id,v])=>{ const neu=!S.cards[id];
    if(neu){ S.cards[id]={lvl:1,star:1,dup:0}; if(!S.unlocked.includes(id)) S.unlocked.push(id); }
    if(v&&!ownSkins(id).includes(v)){ S.skins[id]=ownSkins(id).concat(v).sort(); S.skinOn[id]=v; (S.skinNew=S.skinNew||{})[id]=1; }
    else if(!neu) return;
    got.push([id,v]); });
  persist(); render(); if(!got.length) return;
  sfx('rare2');
  openSheet(`<p class="eyebrow">Aus der Geschichte</p><h2>${got.some(g=>g[1])?'Neues Sondermotiv':'Neue Karte'}</h2><div class="grid g3">${got.map(([id,v])=>{ const o=S.cards[id];
    return `<button class="loot-i" data-act="artOpen" data-id="${id}">${cardHTML({id,lvl:o.lvl,star:o.star,skin:v||undefined})}<span class="lt ${v?'sp':'neu'}">${v?'✦ '+(SKINS[id]>1?skinName(id,v):'Sondermotiv'):'Neue Karte'}</span></button>`; }).join('')}</div>
  <div class="row-btns"><button class="btn primary" data-act="close">Weiter</button></div>`);
}
function playChain(keys){ const k=keys.shift(); if(!k){ render(); return; } playSeq(k,()=>playChain(keys)); }

/* ====== Bild groß ansehen: Standard und gefundene Sondermotive, wischen zum Wechseln ====== */
let AV=null;
function artView(id){
  const vs=[0].concat(ownSkins(id)); AV={id,vs,i:Math.max(0,vs.indexOf(skinOn(id)))}; const el=$('#art'); el.hidden=false; artDraw();
}
function artDraw(){
  const {id,vs,i}=AV, d=CARD[id], v=vs[i], el=$('#art');
  el.innerHTML=`<div class="art-img" style="background-image:url(${skinSrc(id,v)})">${ANIM[id]===v&&animOk(id)&&!S.animOff[id]?`<video src="${animSrc(id)}" muted loop playsinline autoplay></video>`:''}</div><div class="art-txt"><p class="eyebrow">${CATS[d.cat]} · Set ${SETS[d.set].n} · ${RAR[d.r]}${vs.length>1?` · ${v?'✦ '+(SKINS[id]>1?skinName(id,v):'Sondermotiv'):'Standard'}`:''}</p><h2>${d.n}</h2><p>„${LORE[id]}“</p></div>
  ${vs.length>1?`<button class="art-nav l" data-act="artPrev" aria-label="Voriges Motiv">‹</button><button class="art-nav r" data-act="artNext" aria-label="Nächstes Motiv">›</button><span class="art-dots">${vs.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</span>`:''}<button class="art-x" data-act="artClose" aria-label="Schließen">✕</button>`;
}
function artStep(n){ if(!AV||AV.vs.length<2) return; AV.i=(AV.i+n+AV.vs.length)%AV.vs.length; artDraw(); }
function artClose(){ AV=null; const el=$('#art'); el.hidden=true; el.innerHTML=''; }
(()=>{ let x0=null; document.addEventListener('pointerdown',e=>{ if(AV&&e.target.closest('#art')) x0=e.clientX; });
  document.addEventListener('pointerup',e=>{ if(!AV||x0==null) return; const dx=e.clientX-x0; x0=null; if(Math.abs(dx)>40){ artStep(dx<0?1:-1); e.preventDefault(); } else if(!e.target.closest('.art-nav,.art-x')) artClose(); }); })();

/* ====== Herausforderungen: jede Woche drei Regeln, je drei Kämpfe ====== */
const RULES=[
 {id:'bronze',n:'Nur Bronze',d:'Nur Bronzekarten sind erlaubt.',ok:c=>c.r===0},
 {id:'elem',n:p=>'Nur '+CATS[p],d:p=>`Nur ${CATS[p]}-Karten sind erlaubt.`,param:'cat',ok:(c,o,p)=>c.cat===p},
 {id:'vier',n:'Kleines Deck',d:'Höchstens 4 Karten im Deck.',max:4},
 {id:'keindia',n:'Ohne Diamant',d:'Diamantkarten sind nicht erlaubt.',ok:c=>c.r<3},
 {id:'zweisets',n:'Zwei Sets',d:'Karten aus höchstens zwei Sets.',sets:2},
 {id:'vorteil',n:'Gegen den Strom',d:'Die Gegner haben Elementvorteil gegen dein Deck.',enemy:'advantage'},
 {id:'ohneheld',n:'Schwacher Held',d:'Dein Held hat nur 30 % seiner Leben.',noHero:1},
 {id:'schild',n:'Schildwall',d:'Alle gegnerischen Karten haben Schild.',eShield:1},
 {id:'zerfall',n:'Zerfall',d:'Zu Beginn jeder Runde verlieren alle Karten 5 % ihres Lebens.',decay:.05},
 {id:'jung',n:'Frische Kräfte',d:'Nur Karten unter Level 10.',ok:(c,o)=>o.lvl<10},
 {id:'freiset',n:p=>'Invasion: '+SETS[p].n,d:p=>`Der Gegner spielt das ganze Set ${SETS[p].n}.`,param:'set',enemy:'freeset'},
 {id:'spiegel',n:'Spiegelkampf',d:'Der Gegner hat genau dein Deck.',enemy:'mirror'}];
const RULE=Object.fromEntries(RULES.map(r=>[r.id,r]));
function weekNo(){ return Math.floor((Date.now()/864e5+3)/7); }
function weekRules(){
  const wk=weekNo(), r=rng(wk*7919+13), pool=shuffle(RULES.slice(),r).slice(0,3), free=Object.keys(SETS).filter(x=>SETS[x].free);
  return pool.map(x=>({rid:x.id,p:x.param==='cat'?Object.keys(CATS)[Math.floor(r()*5)]:x.param==='set'?free[Math.floor(r()*free.length)]:null}));
}
function chState(){ const wk=weekNo(); if(S.ch.wk!==wk) S.ch={wk,prog:{},all:0}; return S.ch; }
function txt(v,p){ return typeof v==='function'?v(p):v; }
function chAllowed(w,id){ const R=RULE[w.rid], c=CARD[id], o=S.cards[id]; return !!o&&(!R.ok||R.ok(c,o,w.p)); }
function chMax(w){ return RULE[w.rid].max||DECK_MAX; }
function chDeck(w){ const k=w.rid+(w.p||''); return (S.chDecks[k]=(S.chDecks[k]||[]).filter(id=>chAllowed(w,id)).slice(0,chMax(w))); }
function chValid(w){ const d=chDeck(w), R=RULE[w.rid]; return d.length>=DECK_MIN&&rarOk(d)&&(!R.sets||new Set(d.map(id=>CARD[id].set)).size<=R.sets); }
function chObjs(w){ return chDeck(w).map(id=>({id,lvl:S.cards[id].lvl,star:S.cards[id].star,skin:skinOn(id),holo:holoOn(id)?1:0,anim:animOn(id)?1:0})); }
/* Gegner: hält sich an dieselbe Regel und richtet sich nach deinem Herausforderungs-Deck (Level, Größe, höchste Seltenheit).
   Kampf 1 ist 4 Level unter dir, Kampf 3 noch 1 darunter. Regeln, die dem Gegner helfen oder dir schaden, machen ihn schwächer.
   Abgestimmt mit tools/heraus-sim.js: etwa 85 % / 60 % / 45 % Siegchance. */
const CH_OFF=[-4,-2,-1], CH_HARD={vorteil:1,schild:3,ohneheld:4,zerfall:2,elem:1,jung:1,vier:1,keindia:1};
function chEnemy(w,k,pd){
  const R=RULE[w.rid], seed=weekNo()*101+RULES.indexOf(R)*17+k, avg=Math.round(pd.reduce((x,c)=>x+c.lvl,0)/pd.length), maxR=Math.max(...pd.map(c=>CARD[c.id].r));
  let lvl=Math.max(1,avg+CH_OFF[k]-(CH_HARD[R.id]||0)); if(R.id==='jung') lvl=Math.min(9,lvl);
  const cap=c=>({id:c.id,lvl:Math.min(c.lvl,lvl+1,R.id==='jung'?9:MAXLVL),star:c.star}), mkL=ids=>ids.map(id=>({id,lvl,star:Math.min(MAXSTAR,Math.ceil(lvl/5))}));
  if(R.enemy==='mirror') return pd.map(d=>Object.assign({},d,{skin:0,holo:0,anim:0}));
  if(R.enemy==='freeset') return mkL(capRar(BASE.filter(c=>c.set===w.p).map(c=>c.id),r=>{ const p=BASE.filter(c=>c.set===w.p&&c.r===r); return p.length?p[0].id:null; }));
  if(R.enemy==='advantage'){ const cnt={}; pd.forEach(d=>{ const c=CARD[d.id].cat; cnt[c]=(cnt[c]||0)+1; }); const main=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0], beat=Object.keys(STRONG).filter(c=>STRONG[c]===main);
    const r=rng(seed), pool=shuffle(BASE.filter(c=>beat.includes(c.cat)&&c.r<=maxR&&!SETS[c.set].foe),r).sort((a,b)=>b.r-a.r), ids=[]; for(const c of pool){ if(ids.length>=pd.length) break; if(rarRoom(ids,c.r)) ids.push(c.id); }
    return mkL(ids); }
  let d=botDeck(seed,1,{n:pd.length,r:maxR,l:lvl});
  if(R.ok&&R.id!=='jung'){ const ok=d.filter(c=>R.ok(CARD[c.id],{lvl:c.lvl},w.p)); if(ok.length>=Math.min(3,pd.length)) d=ok; }
  return d.map(cap);
}
function startChallenge(i){
  const w=weekRules()[i], ch=chState(), k=ch.prog[w.rid]||0; if(k>=3) return; if(!chValid(w)){ sheetChDeck(i); return; }
  const R=RULE[w.rid], pd=chObjs(w);
  startBattle({mode:'heraus',ci:i,w,k,pDeck:pd,eDeck:chEnemy(w,k,pd),rule:R,title:`${txt(R.n,w.p)} · Kampf ${k+1} von 3`,opp:'Herausforderung'});
}
function sheetChDeck(i){
  const w=weekRules()[i], R=RULE[w.rid], d=chDeck(w), ids=Object.keys(S.cards).filter(id=>chAllowed(w,id)).sort((a,b)=>power(b)-power(a));
  openSheet(`<p class="eyebrow">Herausforderung</p><div class="sec-h"><h2>${txt(R.n,w.p)}</h2><span class="count">${d.length}/${chMax(w)} Karten</span></div><p class="muted">${txt(R.d,w.p)} Tippe Karten an, um sie ins Deck zu nehmen. Mindestens ${DECK_MIN}.</p>
  ${ids.length?`<div class="grid g5">${ids.map(id=>`<button class="tile chpick${d.includes(id)?' on':''}" data-act="chPick" data-id="${i}:${id}">${cardHTML({id,lvl:S.cards[id].lvl,star:S.cards[id].star})}${d.includes(id)?'<span class="flag">✓</span>':''}</button>`).join('')}</div>`:'<p class="muted">Du hast noch keine passenden Karten.</p>'}
  <div class="row-btns"><button class="btn" data-act="close">Fertig</button><button class="btn primary" data-act="chGo" data-id="${i}" ${chValid(w)?'':'disabled'}>Kampf beginnen</button></div>`);
}
function viewChallenges(){
  if(!S.stars[BOSS_ID(0)]) return `<section class="panelbox"><h2>Herausforderungen</h2><p class="muted">Besiege den Endgegner des Aschenpfads, dann warten hier jede Woche drei Herausforderungen mit eigenen Deckregeln.</p></section>`;
  const ch=chState(), ws=weekRules(), done=ws.filter(w=>(ch.prog[w.rid]||0)>=3).length, left=7-Math.floor((Date.now()/864e5+3)%7);
  let h=`<section class="panelbox"><p class="eyebrow">Diese Woche · noch ${left} ${left===1?'Tag':'Tage'}</p><h2>Herausforderungen</h2><p class="muted">Jede besteht aus 3 Kämpfen, die immer schwerer werden. Für jede eigene Regeln und ein eigenes Deck. Belohnung: je eine Silbertruhe, für alle drei zusätzlich eine Goldtruhe.</p><div class="prog"><div class="bar"><i style="width:${Math.round(done/3*100)}%"></i></div><span>${done} von 3 geschafft${ch.all?' · Goldtruhe abgeholt':''}</span></div></section>`;
  ws.forEach((w,i)=>{ const R=RULE[w.rid], k=ch.prog[w.rid]||0, d=chDeck(w), ok=chValid(w);
    h+=`<section class="chal${k>=3?' fertig':''}"><div class="sec-h"><h3>${txt(R.n,w.p)}</h3><span class="pips3">${[0,1,2].map(x=>`<i class="${x<k?'on':''}"></i>`).join('')}</span></div><p class="muted">${txt(R.d,w.p)}</p>
    ${k>=3?'<p class="r-line">✓ Geschafft · Silbertruhe erhalten</p>':`<div class="row-btns"><button class="btn" data-act="chDeck" data-id="${i}">Deck (${d.length}/${chMax(w)})</button><button class="btn primary" data-act="chGo" data-id="${i}" ${ok?'':'disabled'}>Kampf ${k+1} von 3</button></div>`}</section>`; });
  return h;
}
let arenaTab='duelle';

/* ====== Bausteine ====== */
function kwLine(k){ return Object.entries(k).map(([x,v])=>KW[x].n+(KWP[x]?' '+v*KWP[x]+' %':'')).join(' · '); }
function kwLong(k){ return Object.entries(k).map(([x,v])=>`<b>${KW[x].n}${KWP[x]?' '+v*KWP[x]+' %':''}:</b> ${KW[x].d(v)}`); }
function skinOn(id){ const v=S.skinOn[id]|0; return ownSkins(id).includes(v)?v:0; }
function cardHTML(c,cls){
  const d=CARD[c.id], lvl=c.lvl||1, star=c.star||1, st=stats(c.id,lvl,star), a=c.a??st.a, h=c.h??st.h, mh=c.mh??st.h, k=c.k||kwOf(c.id,star), kw=kwLine(k), sk=c.skin??skinOn(c.id), src=skinSrc(c.id,sk), ho=c.holo??holoOn(c.id), sb=d.set==='spiegelbruch', an=c.anim??animOn(c.id,sk), inB=c.uid!=null;
  return `<span class="card r${d.r}${sk?' sp':''}${an?' anim':''}${ho?' holo':''}${sb?' sb':''} ${cls||''}" style="--art:url(${src});--ec:${CCOL[d.cat][1]}"><span class="frm"></span><img class="elc" src="bilder/items/${d.cat}-1.png" alt="" title="${CATS[d.cat]}">${an?`<video class="anim" src="${animSrc(c.id)}" poster="${src}" muted loop playsinline ${inB?'preload="metadata"':'autoplay preload="auto"'}></video>`:''}${sk?'<span class="glint"></span>':''}${sb?`<span class="sbx" style="--sbd:${(hash(c.id)%40)/10}s"><i class="sbo"></i><i class="sbc"></i><i class="sbs"></i></span>`:''}${ho?`<span class="holo-l" style="--hd:-${(hash(c.id)%40)/10}s"><i class="hs"></i></span>`:''}${c.lend?'<span class="lendb">Leihkarte</span>':''}<span class="setb" style="--fc:${SCOL(d.set)}" title="Set ${SETS[d.set].n}">${SETS[d.set].l}</span><span class="lvl">${lvl}</span><span class="plate"><span class="stc">${'★'.repeat(star)}</span><b class="nm">${d.n}</b>${kw?`<span class="kw">${kw}</span>`:''}</span><span class="atk${a>st.a?' up':''}">${a}</span><span class="rarl">${RAR[d.r]}</span><span class="hp${h<mh?' hurt':''}">${Math.max(0,h)}</span>${c.wn?`<span class="wutb" title="Wut: +${c.wn*10} % Angriff">Wut ${c.wn}</span>`:''}</span>`;
}
function itemIcon(cat,q,size){ const z=Math.round((size||22)*1.25); return `<img class="itm" src="bilder/items/${cat}-${q}.png" width="${z}" height="${z}" alt="">`; }
function skipIcon(z){ z=Math.round(z*1.25); return `<img class="itm" src="bilder/items/rolle.png" width="${z}" height="${z}" alt="">`; }
function itemsLine(list){ return list.map(x=>`<span class="ichip">${itemIcon(x.cat,x.q,18)}+${x.n} ${itemName(x.cat,x.q)}</span>`).join(''); }
function starsHTML(n,cls){ return `<span class="stars ${cls||''}" role="img" aria-label="${n} von 3 Sternen">${[1,2,3].map(i=>`<i class="st${i<=n?' on':''}"></i>`).join('')}</span>`; }
/* Helden-Porträts: eigener Held (Laden, 30 Glutsteine) und feste Porträts der Rivalen. */
const HEROES={sammler:'Kartenbinder',sammlerin:'Kartenbinderin',kapuze:'Der Namenlose',ormak:'Schlackenfürst Ormak',ysra:'Gezeitenmutter Ysra',urborke:'Urborke',hohlerkoenig:'Der Hohle König',aurel:'Erzseraphin Aurel',feuermagierin:'Feuermagierin',zwerg:'Zwergenkrieger',elfe:'Waldläuferin',soeldner:'Söldner',meerhexe:'Meerhexe',gelehrter:'Gelehrter',vampirgraefin:'Vampirgräfin',ritter:'Junger Ritter',nomadin:'Nomadin',pirat:'Piratenkapitän',erfinderin:'Erfinderin',leuchtturm:'Leuchtturmwärterin',fliegerass:'Fliegerass',zirkusdirektor:'Zirkusdirektor',nekromant:'Nekromant'};
function kb(t){ return String(t).replace(/\{KB\}/g,S.sex==='w'?'Kartenbinderin':'Kartenbinder'); }
const HERO_PRICE=30, HERO_KEYS=Object.keys(HEROES);
function heroImg(k,cls){ return `<img class="pt${cls?' '+cls:''}" src="bilder/helden/${k}.png" alt="" aria-hidden="true">`; }
const FREE_HEROES=['sammler','sammlerin','kapuze'], RIVAL_HEROES=HERO_KEYS.slice(8);
function rivalHero(r){ return RIVAL_HEROES[(r.s>>>0)%RIVAL_HEROES.length]; }
function rivalBySeed(n){ return S.table.rivals.find(x=>x.n===n); }
/* Gesicht des Gegners im Dialog: beim Endgegner sein Porträt, sonst das stärkste Gegnerbild im Deck. */
function foeAv(st){ if(st.boss){ const b=BASE.find(c=>c.set===st.set&&c.r===3); return heroImg(b.id); }
  const d=stageDeck(st), top=d.map(x=>CARD[x.id]).sort((a,b)=>b.r-a.r)[0]; return `<img class="pt foeav" src="bilder/${top.id}.jpg" alt="" aria-hidden="true">`; }
function avHTML(n,hue){ return `<span class="av" style="--h:${hue??hash(n)%360}" aria-hidden="true">${esc(n[0].toUpperCase())}</span>`; }
function deckInfo(d){ return d.length+' Karten · Ø Level '+Math.round(d.reduce((a,c)=>a+(c.lvl||1),0)/d.length); }
function isOpen(st){ return st.id===1||S.stars[st.id-1]>0; }
function areaDone(a){ return !!S.stars[BOSS_ID(a)]; }
function elLine(cat){ return `Stark gegen ${CATS[STRONG[cat]]}, schwach gegen ${CATS[WEAKTO[cat]]}.`; }
function knownSets(){ return Object.keys(SETS).filter(x=>BASE.some(c=>c.set===x&&S.cards[c.id])); }
function setChip(x,on,act){ return `<button class="setchip${on?' on':''}" style="--fc:${SCOL(x)}" ${act?`data-act="${act}" data-id="${x}" aria-pressed="${on}"`:''}><i>${SETS[x].l}</i>${SETS[x].n}</button>`; }
function bonusHTML(ids){
  const cnt=setCounts(ids);
  return `<ul class="gloss">${Object.keys(SETS).filter(x=>cnt[x]).map(x=>{ const n=cnt[x], lv=n>=6?2:n>=3?1:0;
    return `<li><span class="setchip${lv?' on':''}" style="--fc:${SCOL(x)}"><i>${SETS[x].l}</i>${n}/6</span> ${lv?`<b>${SET_BONUS[x][0]}${lv>=2?', '+SET_BONUS[x][1]:''}</b>`:`<span class="muted">ab 3: ${SET_BONUS[x][0]}</span>`}</li>`; }).join('')}</ul>`;
}
/* Karten ohne Kreatur in der Truhe: Gegenstand, Gold, Rolle, Glutsteine. Rahmen nach Wert. */
function lootRar(x){ return x.t==='punkte'?x.tier+1:x.t==='kreatur'?CARD[x.id].r:x.t==='gegenstand'?x.q:x.t==='steine'?3:x.t==='rolle'?2:x.t==='gold'?1:0; }
function lootImg(x){ return x.t==='punkte'?medal(x.tier):x.t==='gegenstand'?`bilder/items/${x.cat}-${x.q}.png`:x.t==='gold'?'bilder/muenze.png':x.t==='rolle'?'bilder/items/rolle.png':'bilder/glutstein.png'; }
function lootTitle(x){ return x.t==='punkte'?EV_TN[x.tier]+'punkte':x.t==='gegenstand'?itemName(x.cat,x.q):x.t==='gold'?'Gold':x.t==='rolle'?'Schnellsieg-Rolle':'Glutsteine'; }
function lootLabel(x){ return x.t==='punkte'?`+${x.n} ${EV_TN[x.tier]}punkte`:x.t==='gegenstand'?`+${x.n} ${itemName(x.cat,x.q)}`:x.t==='gold'?`+${x.n} Gold`:x.t==='rolle'?'+1 Rolle':`+${x.n} Glutsteine`; }
function lootText(x){ return x.t==='punkte'?'Eventpunkte für die nächste, bessere Eventtruhe.':x.t==='gegenstand'?`Zum Leveln von ${CATS[x.cat]}-Karten der Seltenheit ${RAR[x.q]}.`:x.t==='gold'?'Für Truhen, Leveln und Verbessern.':x.t==='rolle'?'Gewinnt ein Gefecht sofort, das du schon mit drei Sternen geschafft hast.':'Ein seltener Fund! Glutsteine gibt es für Aussehen im Laden.'; }
function lootCardHTML(x){ return `<span class="card lootc r${lootRar(x)}"><span class="frm"></span><img class="lootimg" src="${lootImg(x)}" alt=""><span class="plate"><b class="nm">${lootTitle(x)}</b></span><span class="lootn">${x.t==='rolle'?'×1':x.t==='gold'?x.n:'×'+x.n}</span></span>`; }
function kindLabel(x){
  if(x.kind==='neu') return 'Neue Karte'; if(x.kind==='gold') return `+${x.gold} Gold (Karte ausgereizt)`;
  const o=S.cards[x.id], u=STAR_UP[o.star+1]; return u?`Doppelt · ${o.dup} von ${u.d} für ${'★'.repeat(o.star+1)}`:'Doppelt';
}
let toastT=0;
function toast(msg){ if(/mindestens|nicht leer|nicht genug|zu wenig|gesperrt|fehlt/i.test(msg)) sfx('need'); const t=$('#toast'); if(!t) return; t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2800); }
function openSheet(html,modal){ const s=$('#sheet'); s.innerHTML=`<div class="scrim"${modal?'':' data-act="close"'}></div><div class="panel" role="dialog" aria-modal="true">${html}</div>`; s.hidden=false; s.dataset.modal=modal?'1':''; }
function closeSheet(){ const s=$('#sheet'); s.hidden=true; s.innerHTML=''; s.dataset.modal=''; setTimeout(flushAch,50); }

/* ====== Ansichten ====== */
function render(){
  checkSeason();
  $('#gold').textContent=fmt(S.gold); $('#gems').textContent=S.gems;
  const pl=$('#plvl'); if(pl){ pl.innerHTML=`<b>${S.plvl}</b><span class="pbar"><i style="width:${S.plvl>=PMAX?100:Math.round(S.xp/xpNeed(S.plvl)*100)}%"></i></span>`; pl.title=`Kartenbinder-Level ${S.plvl}${S.plvl<PMAX?` · ${S.xp}/${xpNeed(S.plvl)} Erfahrung`:''}`; }
  const sn=$('#snd'); sn.classList.toggle('on',!S.muted);
  sn.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/>${!S.muted?'<path d="M16.5 8.5a5 5 0 0 1 0 7"/>':'<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;
  document.querySelectorAll('#tabs button').forEach(b=>{
    if(b.dataset.tab===tab) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    const dot=(b.dataset.tab==='event'&&evDot())||(b.dataset.tab==='shop'&&(achOpen()||S.chests.length))||(b.dataset.tab==='album'&&albumOpen())||(b.dataset.tab==='deck'&&deckRoom([],[])>0); b.querySelector('.dot')?.remove(); if(dot) b.insertAdjacentHTML('beforeend','<i class="dot" aria-label="neu"></i>');
  });
  if(tab==='turm'&&!turmOpen()) tab='map';
  if(tab!=='deck') deckFor=null;
  $('#view').className=tab==='map'||tab==='event'||tab==='turm'?'mapmode':''; THUMB=tab==='deck'||tab==='album'||tab==='shop'; $('#view').innerHTML=({map:viewMap,event:viewEvent,turm:viewTurm,deck:viewDeck,album:viewAlbum,arena:viewArena,shop:viewShop})[tab]();
  THUMB=false; watchCards();
  setTimeout(storyCheck,0); setTimeout(saveReminder,50);
  if(S.seasonMsg&&$('#sheet').hidden){ const m=S.seasonMsg; S.seasonMsg=null; persist(); openSheet(`<p class="eyebrow">Saison beendet</p><h2>Belohnung für die ${LEAGUES[m.best].n}</h2><p class="r-line"><span class="gem"></span>+${m.gems} Glutsteine</p><p class="r-line"><span class="coin"></span>+${m.gold} Gold</p><p class="muted">Deine Pokale wurden für die neue Saison um 30 % gesenkt.</p><button class="btn primary" data-act="close">Weiter</button>`); }
}
/* Nur Karten, die man gerade sieht, dürfen sich bewegen. Alles außerhalb des Bildschirms friert ein (spart auf dem iPad sehr viel). */
const visIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{ const c=e.target; c.classList.toggle('off',!e.isIntersecting); const v=c.querySelector('video'); if(v){ if(e.isIntersecting) v.play().catch(()=>{}); else v.pause(); } }),{rootMargin:'120px'}):null;
function watchCards(){ if(!visIO) return; visIO.disconnect(); document.querySelectorAll('#view .card').forEach(c=>{ c.classList.add('off'); visIO.observe(c); }); }
function tasksHTML(){
  const d=daily(), done=dailyDone();
  return `<section class="panelbox"><div class="sec-h"><p class="eyebrow">Tagesaufgaben</p><span class="count">${d.claimed?'erledigt':'Belohnung: Silbertruhe'}</span></div>
  <ul class="tasks">${d.tasks.map(t=>`<li class="task${t.p>=t.g?' done':''}"><div class="tl"><b>${t.t}</b><span>${t.p}/${t.g}</span></div><div class="bar"><i style="width:${Math.round(t.p/t.g*100)}%"></i></div></li>`).join('')}</ul>
  ${d.claimed?'<p class="muted">Morgen gibt es neue Aufgaben.</p>':`<button class="btn${done?' primary':''} block" data-act="claim" ${done?'':'disabled'}>${done?'Silbertruhe öffnen':'Erledige alle drei für eine Silbertruhe'}</button>`}</section>`;
}
function stageReward(st){ return ''; }
/* ====== Kampagne als Landkarte ======
   Jedes Gebiet hat eine eigene Karte. Gezeigt wird nur, was schon erkundet ist; Wechsel zwischen Gebieten erst, wenn eines durchgespielt ist. */
/* Wege auf den Landkarten (Prozent der Kartenbreite/-höhe), nachgezeichnet entlang der gemalten Straße. MAP_ST: welche Wegpunkte die 8 Stationen sind. */
const MAP_PATH=[
 [[12,86],[16,83],[21,79],[25,74],[30,71],[37,71],[44,71],[50,70],[54,66],[58,63],[63,62],[68,62],[73,61],[79,57],[84,52],[87,47],[85,42],[80,38],[75,34],[73,29],[78,23],[83,19],[85,13]],
 [[13,86],[19,80],[24,73],[28,68],[36,68],[45,71],[54,71],[62,68],[70,65],[77,61],[78,56],[72,53],[64,54],[56,53],[46,50],[40,49],[34,46],[31,41],[36,39],[44,38],[50,35],[53,29],[58,24],[66,22],[74,20],[82,17],[87,14]],
 [[12,86],[17,84],[23,80],[28,74],[34,71],[42,70],[50,71],[56,68],[59,63],[60,58],[66,56],[73,54],[80,50],[84,46],[78,42],[70,39],[68,34],[75,31],[80,26],[83,20],[85,14]],
 [[12,80],[17,80],[23,75],[30,71],[38,67],[43,62],[41,56],[38,51],[40,46],[46,43],[50,37],[56,31],[64,30],[72,27],[78,21],[84,16],[87,12]],
 [[11,85],[17,82],[22,77],[28,71],[32,65],[31,58],[30,51],[33,45],[39,43],[46,41],[52,37],[58,34],[64,31],[70,27],[76,22],[81,17],[85,12]],
 [[40.5,85.8],[44,85],[52,84],[60,83],[67,81],[73,77],[79,74],[83,70],[84,65],[83,59],[78,56],[72,54],[64,53],[57,52],[49,51],[43,49],[40,45],[41,41],[44,39],[51,37],[60,37],[69,36],[77,35],[82,33],[84,30],[83,27.5],[79,26.5],[75,25],[71.5,23],[69,21],[68.5,19],[71,18.2],[75,17.6],[80,16.5],[86,15],[90,14.2]],
 [[31,83],[35,77],[43,72],[50,67],[54,62],[52,56],[45,52],[35,51],[25,50],[16,48],[13,44],[17,40],[26,38],[36,37],[40,35],[33,32],[31,29],[38,28],[50,29],[62,30],[74,30],[84,28],[86,25],[79,22],[74,20],[77,17],[83,16],[84,12]],
 /* Folge 3: der goldene Gleisweg von Dust Creek bis zum Stellwerk. */
 [[30,86.2],[40,85],[48,84.5],[56,83.5],[63,82],[68,80],[70,77],[69,74],[65,72],[58,70.5],[50,68],[44,65.5],[42.5,62.5],[45,60.5],[52,58.5],[58,56],[61,53],[60,50],[57,48],[50,46],[42,44],[33,42],[25,40],[19.5,37],[19.5,33.5],[23,31.5],[30,31],[40,31],[50,31],[58,32],[66,32],[72,31],[78,29],[81,26.5],[80.5,24],[78,22]]];
const MAP_ST=[[0,3,6,10,14,17,19,23],[0,3,6,9,13,17,22,26],[0,3,6,9,12,15,17,20],[0,2,4,7,9,11,13,16],[0,3,5,7,9,11,13,16],[0,4,8,12,18,24,30,37]];
/* 16 Stationen gleichmäßig entlang des Wegs verteilen (Karte ist 3:2, deshalb x-Abstände breiter gewichtet). */
function walk(P){ const L=[0]; for(let i=1;i<P.length;i++) L.push(L[i-1]+Math.hypot((P[i][0]-P[i-1][0])*1.5,P[i][1]-P[i-1][1])); return L; }
function atLen(P,L,d){ let i=1; while(i<P.length-1&&L[i]<d) i++; const t=Math.max(0,Math.min(1,(d-L[i-1])/(L[i]-L[i-1]||1))); return [+(P[i-1][0]+(P[i][0]-P[i-1][0])*t).toFixed(1),+(P[i-1][1]+(P[i][1]-P[i-1][1])*t).toFixed(1),i]; }
const MAP_PTS=MAP_PATH.map(P=>{ const L=walk(P), T=L[L.length-1]; return Array.from({length:STAGES_PER},(_,k)=>atLen(P,L,T*k/(STAGES_PER-1))); });
/* Eigene Eventkarten: 6 Folgen zu je 4 Karten. Sie hängen hinten an MAP_PATH/MAP_PTS an, Index ab 8. */
const EVK={}, MAP_IMG=i=>i<8?`karte-${i+1}`:MAP_IMG_EV[i];
const MAP_IMG_EV={};
[['weihnacht',[[[14,92],[25.9,86.2],[36.8,81.7],[30.7,72.4],[33.1,64.6],[42.2,61.6],[48.2,58.9],[51.4,51.6],[62.2,56.2],[71.0,50.0],[72.7,42.2],[65,36],[55,34],[44,35],[36.2,33.0],[42.4,29.4],[53.5,28.1],[62.0,22.9],[69.2,21.6],[78,24]],[[16,94],[25.9,89.6],[31.1,82.0],[30.0,74.2],[30.8,65.8],[39.0,60.8],[45.1,58.0],[49.9,52.6],[55.9,45.5],[50.2,40.9],[44.4,38.3],[37.6,35.7],[36.1,31.7],[40.9,29.4],[47.5,28.0],[53.9,23.5],[62.2,22.4],[70.5,20.6],[78,21]],[[18,95],[30.0,86.3],[38.2,81.2],[43.6,74.7],[43.7,68.4],[38.4,61.0],[38.4,57.2],[44.1,52.8],[52.0,49.9],[60.2,48.6],[67.0,44.4],[75.8,40.2],[77.4,37.3],[71.7,33.9],[64.1,30.9],[56.2,25.0],[53.0,23.8],[57.4,22.5],[64.7,19.7],[74,18]],[[15,95],[24.7,91.1],[34.4,88.1],[40.1,81.1],[41.5,72.9],[39.6,67.6],[34.5,63.5],[33.0,54.7],[38.5,51.7],[43.9,47.0],[49.7,41.6],[57.3,36.6],[62.7,38.7],[72.7,34.6],[77.6,39.4],[75.4,35.9],[69.7,32.7],[62.5,31.0],[55.1,26.8],[54.3,24.8],[59.1,22.8],[66.1,21.8],[75,24]]]],['meer',[[[10,96],[18.6,91.7],[27.1,85.4],[35.6,81.0],[44.3,72.6],[53.3,67.7],[43.7,62.4],[40.3,58.2],[44.2,52.7],[54.3,49.4],[64.1,45.2],[72.2,37.9],[70,32],[62.5,28.9],[63.1,26.3],[68.4,23.5],[76.6,16.6],[86,12]],[[32,87],[31,70],[30.2,63.9],[26.1,58.1],[19.7,54.3],[15.7,48.5],[20.5,44.4],[27.9,39.4],[40.0,39.3],[50.0,42.3],[59.8,39.4],[66.1,38.1],[74.3,38.0],[80.4,32.0],[76.8,28.7],[67.7,26.3],[62.2,23.1],[66.0,21.3],[73,16],[80.4,15.0],[85,10]],[[12,94],[23.9,87.9],[37.1,81.9],[48.0,74.2],[56.0,68.0],[56.9,62.5],[50.8,59.0],[40.0,54.7],[27.7,52.3],[19.9,48.1],[21.3,43.9],[27.3,40.9],[38,40],[49,41],[64.5,39.8],[74.9,37.1],[78.3,33.6],[71.9,28.8],[62.6,25.6],[61.4,23.9],[69.0,20.3],[79.3,18.6],[85,14]],[[16,94],[29.0,89.5],[42.9,84.5],[55.9,80.9],[67.0,75.5],[67.6,71.9],[62.5,67.3],[52.4,61.5],[41.4,57.4],[31.4,54.3],[19.5,48.5],[16.8,45.3],[20.2,41.1],[29.0,38.1],[35.9,35.4],[46,37],[56,37],[66.0,36.2],[75.9,33.6],[78.7,31.0],[73.2,27.4],[69.1,24.8],[71.9,22.4],[79.8,20.8],[89,16]]]],['wild',[[[16,96],[29.8,87.3],[44.0,78.0],[55.9,68.5],[62.7,63.8],[61.6,60.7],[54.9,56.8],[44.2,52.5],[35.0,49.8],[27,44],[18.5,40.7],[14.6,42.6],[20.1,38.9],[32,36],[45,33],[55.2,29.5],[61.7,27.9],[57.9,22.3],[61.1,21.4],[69.1,20.1],[79,19]],[[13,93],[33.0,86.3],[51.2,81.9],[56.2,74.5],[51.1,62.1],[40.1,54.7],[26.9,51.9],[14.8,48.0],[17.0,42.8],[27.1,39.5],[42.9,38.8],[56.1,35.1],[69.0,33.3],[75.0,28.6],[68.9,23.2],[75.1,20.3],[83,18]],[[21,98],[22.1,87.6],[27,82],[35.5,77.6],[45.7,67.6],[47.5,64.0],[40.3,56.4],[30.1,52.7],[20.4,50.1],[14.8,46.2],[17.9,42.2],[27.5,38.0],[37.1,41.2],[50.6,38.4],[60.2,36.0],[63.5,28.6],[62.3,24.5],[67.8,20.8],[78.1,21.3],[85,18]],[[47,97],[56.1,85.3],[59.8,73.2],[52.5,66.6],[39.8,56.4],[25.5,49.6],[19.8,41.6],[25.9,38.6],[37.4,33.6],[49.7,36.1],[62.3,34.9],[72.2,35.1],[79.8,31.4],[77.8,25.7],[67.5,25.1],[64.0,23.2],[70,21],[80.2,23.1],[84,25]]]],['stahl',[[[13,96],[27.0,91.8],[40.4,86.8],[43.7,77.8],[51.7,71.7],[54.3,66.2],[49.4,61.5],[43.5,57.2],[32.6,55.0],[23.6,51.2],[19.2,46.2],[21.3,43.4],[28.9,40.5],[38.3,38.3],[48.7,35.5],[60,36],[73.0,35.4],[79.9,31.9],[74.6,25.5],[68.2,25.9],[74.0,23.4],[83,20]],[[20,96],[32.7,93.2],[42.1,89.5],[42.7,80.0],[46.3,73.3],[55.4,66.0],[55.6,61.2],[43.6,55.9],[30.6,52.4],[16.4,46.4],[12.7,43.6],[17.5,40.0],[28.1,36.8],[40,34],[52,32],[62.3,27.8],[73.0,29.8],[77,26],[68.8,21.9],[63.2,23.6],[70.2,20.7],[80,18]],[[8,97],[23.9,93.6],[40.2,87.6],[53,82],[54.5,73.1],[48.5,64.8],[37,60],[26.7,52.1],[16.9,47.7],[15.4,43.7],[23.3,40.3],[36.6,39.7],[47,38],[55.9,36.4],[66.3,35.9],[80.3,30.3],[77.4,26.9],[67.5,22.9],[66.3,21.7],[74.3,15.8],[83,16]],[[16,96],[29.1,89.8],[43.1,84.0],[53.2,76.2],[56.6,67.5],[50.9,61.1],[43.5,55.9],[35.8,52.5],[28,46],[17.5,41.9],[13,41],[20.2,39.9],[32,38],[43,42],[53,40],[63.5,36.7],[72.2,34.6],[77.5,28.2],[73.0,20.2],[64.2,23.0],[65,18],[80,16]]]],['sage',[[[14,96],[32.9,89.9],[49.1,81.9],[51.1,77.4],[43.6,72.3],[40.0,64.3],[44,58],[50.8,55.2],[60,50],[69.8,44.2],[72,40],[64.9,36.3],[61,34],[68.8,26.3],[77.0,29.1],[83.0,22.9],[85.8,21.6],[88,16]],[[25,97],[39.5,90.1],[50.0,84.5],[54,76],[50.3,67.7],[42.8,61.1],[39.5,54.2],[47.8,48.9],[58,50],[68.3,48.7],[73.9,44.7],[77.9,37.4],[79.4,31.2],[74.2,27.7],[65.7,25.4],[64.1,24.2],[72.0,21.5],[82.4,18.8],[85,15]],[[22,98],[40.5,88.6],[46.6,77.7],[53.6,70.2],[63,64],[72,60],[77,54],[80,50],[72.9,48.3],[66.7,43.5],[62.1,40.5],[66,34],[72.0,30.3],[75,27],[67.7,24.6],[63.3,26.2],[70.1,23.5],[80.1,22.4],[90,16]],[[36,97],[49,90],[57,84],[55.2,75.2],[64.6,68.4],[76.7,61.9],[86.6,59.1],[88,52],[85.2,43.6],[89.4,38.9],[81.2,31.4],[72.6,26.0],[80.3,22.0],[85,18]]]],['riss',[[[13,96],[29.7,91.3],[43.9,87.0],[55.3,81.0],[52.4,71.0],[44.4,65.3],[35.9,58.5],[28.3,53.1],[26.3,49.3],[32.5,43.9],[41.3,41.0],[52.1,41.3],[62.1,44.6],[72.1,42.3],[72.6,37.3],[68.7,37.0],[74.2,30.4],[80,28],[84.9,22.0],[90,17]],[[29,96],[41.7,86.8],[51.7,78.3],[50.8,71.8],[42.9,66.2],[36.7,59.3],[40,53],[51.9,51.0],[56.1,43.9],[61.9,40.3],[70.1,37.2],[76.2,30.8],[69.5,28.1],[71.8,24.5],[82.2,22.6],[92,18]],[[13,94],[29.2,83.8],[41.5,76.2],[43.0,71.4],[35.6,65.2],[30.0,63.8],[34.1,60.6],[46.0,56.7],[59.9,54.2],[67.4,50.1],[75.8,43.9],[83.3,40.2],[83.4,37.8],[76.1,33.5],[69.9,30.6],[80.1,27.4],[87.8,24.6],[82,19]],[[14,97],[29.4,90.3],[39.7,83.9],[37,78],[27,70],[24.3,60.8],[27.9,56.4],[40.2,54.0],[51.9,51.0],[56.4,42.2],[58.9,39.5],[62,33],[72.7,29.5],[82,32],[84,29],[76,27],[66.8,26.0],[68.2,24.4],[78,19],[88,17]]]]].forEach(([g,list])=>list.forEach((P,n)=>{ const i=MAP_PATH.length, L=walk(P), T=L[L.length-1]; MAP_PATH.push(P); MAP_PTS.push(Array.from({length:STAGES_PER},(_,k)=>atLen(P,L,T*k/(STAGES_PER-1)))); MAP_IMG_EV[i]=`ev-${g}-${n+1}`; EVK[g+(n+1)]=i; }));
function pathTo(a,k){ const P=MAP_PATH[a], q=MAP_PTS[a][k]; return P.slice(0,q[2]).concat([[q[0],q[1]]]); }
/* Weich geschwungene Linie durch die Wegpunkte (Catmull-Rom als Bézier). */
function smoothPath(P){ if(P.length<2) return ''; let d=`M${P[0][0]},${P[0][1]}`; for(let i=0;i<P.length-1;i++){ const p0=P[i-1]||P[i], p1=P[i], p2=P[i+1], p3=P[i+2]||p2; d+=` C${(p1[0]+(p2[0]-p0[0])/6).toFixed(1)},${(p1[1]+(p2[1]-p0[1])/6).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])/6).toFixed(1)},${(p2[1]-(p3[1]-p1[1])/6).toFixed(1)} ${p2[0]},${p2[1]}`; } return d; }
let mapArea=null, lastCur=null;
function curArea(){ const nx=STAGES.find(s=>!S.stars[s.id]); return nx?nx.area:AREAS.length-1; }
function areaKnown(a){ return a>=0&&a<=curArea(); }
function viewMap(){
  const cur=curArea(); if(mapArea==null||!areaKnown(mapArea)||cur!==lastCur){ mapArea=cur; lastCur=cur; }
  const a=mapArea, A=AREAS[a], list=STAGES.filter(s=>s.area===a), P=MAP_PTS[a], done=areaDone(a), next=list.find(s=>!S.stars[s.id]);
  const total=Object.values(S.stars).reduce((x,y)=>x+y,0), W=MAP_PATH[a];
  const reach=list.filter(isOpen).length;
  let h=`<div class="mapwrap"><div class="mapbox" style="--map:url(bilder/karte-${a+1}.jpg)"><svg class="mpath" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="pl-all" d="${smoothPath(W)}"/>${reach>1?`<path class="pl-done" d="${smoothPath(pathTo(a,reach-1))}"/>`:''}</svg>`;
  list.forEach((st,k)=>{ const got=S.stars[st.id]||0, hg=S.hstars[st.id]||0, open=isOpen(st), cls=got?'done':open?'open':'locked';
    h+=`<button class="mnode ${cls}${st.boss?' boss':''}${hg?' hero':''}" style="left:${P[k][0]}%;top:${P[k][1]}%" data-act="stage" data-id="${st.id}" ${open?'':'disabled'} aria-label="${open?st.n+(hg?', heroisch geschafft':''):'Noch unbekannt'}"><span class="mn"><b>${open?k+1:'?'}</b>${hg?'<i class="crown">♛</i>':''}</span>${got?`<span class="mst">${starsHTML(got,'mini')}${hg?starsHTML(hg,'mini hs'):''}</span>`:''}${cls==='open'?`<span class="mtag">${st.n}</span>`:''}</button>`; });
  h+=`<div class="mtitle"><p class="eyebrow">${A.ep||'Gebiet '+ROM[a+1]}</p><h2>${A.n.split(' · ')[1]}</h2></div>`;
  if(a>0) h+=`<button class="marrow l" data-act="mapGo" data-id="${a-1}" aria-label="Voriges Gebiet">‹ ${AREAS[a-1].n.split(' · ')[1]}</button>`;
  if(done&&a<AREAS.length-1) h+=`<button class="marrow r" data-act="mapGo" data-id="${a+1}" aria-label="Nächstes Gebiet">${AREAS[a+1].n.split(' · ')[1]} ›</button>`;
  h+=`</div><aside class="mside"><section class="panelbox">`;
  h+= next?`<p class="eyebrow">Nächstes Gefecht</p><h3>${next.i+1} · ${next.n}</h3><p class="muted">${next.size} ${SETS[next.set].n}-Karten auf Level ${next.lvl}, Held mit ${next.hp} Leben.</p><button class="btn primary block" data-act="fight" data-id="${next.id}">Kämpfen</button>`
          : `<p class="eyebrow">Gebiet geschafft</p><h3>${A.fin||A.n.split(' · ')[1]}</h3><p class="muted">Hol dir fehlende Sterne oder versuch dich an den heroischen Gefechten.</p>`;
  h+=`<button class="link" data-act="replayStory" data-id="${a}">Geschichte ansehen</button><div class="facts"><div><b>${total}/${STAGES.length*3}</b><span>Sterne</span></div><div><b>${BASE.filter(c=>S.cards[c.id]).length}</b><span>Karten</span></div><div><b>${Object.keys(S.hstars).length}</b><span>heroisch</span></div></div></section>${turmOpen()?`<section class="panelbox turmbox"><img src="bilder/spiegelturm.jpg" alt=""><div><p class="eyebrow">Neu · Spiegelturm</p><h3>${turm().done?'Spitze erobert':`Stockwerk ${turm().fl}/${TURM_N}`}</h3><button class="btn primary block" data-act="turmOpen">Zum Spiegelturm</button></div></section>`:areaKnown(6)?`<section class="panelbox turmbox locked"><img src="bilder/spiegelturm.jpg" alt=""><div><p class="eyebrow">Spiegelturm</p><p class="muted">Öffnet sich, wenn Folge 2 geschafft ist.</p></div></section>`:''}${tasksHTML()}</aside></div>`;
  return h;
}
function tile(id,inRow,fit){
  const o=S.cards[id];
  if(!o) return `<div class="tile"><span class="back" aria-label="Noch nicht gefunden"></span><span class="q" aria-hidden="true">?</span></div>`;
  const flag=S.skinNew&&S.skinNew[id]?'<span class="flag sk">✦ Neues Sondermotiv</span>':canUp(id)?'<span class="flag up">aufwertbar</span>':!inRow&&deck().includes(id)?'<span class="flag">im Deck</span>':'';
  const fl=flag||(fit?'<span class="flag fit">passt</span>':'');
  return `<button class="tile${fit?' fit':''}" data-act="card" data-id="${id}" ${inRow?'data-in="1"':''} aria-label="${CARD[id].n}">${cardHTML({id,lvl:o.lvl,star:o.star})}${fl}</button>`;
}
function itemsPanel(){
  return `<section class="panelbox"><div class="sec-h"><h2>Gegenstände</h2><span class="count">zum Leveln</span></div>
  <p class="muted">Jede Karte levelt mit Gegenständen ihres Elements in ihrer Qualität: Bronze mit Splittern, Silber mit Kristallen, Gold mit Kernen, Diamant mit Herzen.</p>
  <p class="r-line" style="justify-content:flex-start">${skipIcon(22)} ${S.skips} Schnellsieg-Rollen</p><div class="itable"><span></span>${ITEM_Q.map(q=>`<b>${q[0].toUpperCase()+q.slice(1)}</b>`).join('')}${Object.keys(CATS).map(c=>`<b>${CATS[c]}</b>${[0,1,2,3].map(q=>`<span title="${itemName(c,q)}">${itemIcon(c,q,20)}${S.items[c][q]}</span>`).join('')}`).join('')}</div></section>`;
}
function filterHTML(){
  return `<p class="flabel">Kategorie</p><div class="chips"><button class="chip" data-act="fcat" data-id="alle" aria-pressed="${fCat==='alle'}">Alle</button>${Object.keys(CATS).map(c=>`<button class="chip" data-act="fcat" data-id="${c}" aria-pressed="${fCat===c}" style="--fc:${CCOL[c][1]}"><i></i>${CATS[c]}</button>`).join('')}</div>
  <p class="flabel">Set</p><div class="setrow"><button class="chip" data-act="fset" data-id="alle" aria-pressed="${fSet==='alle'}">Alle</button>${knownSets().map(x=>setChip(x,fSet===x,'fset')).join('')}</div>`;
}
/* Stärke zum Sortieren: Angriff + Leben + Wert der freigeschalteten Fähigkeiten. Tanks stehen so genauso weit vorne wie Angreifer. */
const KW_VAL={flug:110,durchbruch:50,einschlag:45,schild:70,heilung:45,segen:60,wut:50,rache:35,anfuehrer:60};
function power(id){ const o=S.cards[id], st=stats(id,o.lvl,o.star), k=kwOf(id,o.star); return st.a+st.h+Object.entries(k).reduce((x,[kk,v])=>x+KW_VAL[kk]*(KW[kk].v?v:1),0)*mult(o.star,o.lvl,CARD[id].r); }
/* Deck für ein bestimmtes Gefecht: aus dem Gefechtsfenster geöffnet. Zeigt Bedingungen, Leihkarten und „Ins Gefecht“. */
let deckFor=null;
function deckForConds(){ const c=deckFor; return c&&c.mode==='kampagne'?stageCond(c.stage,c.hero):[]; }
function condState(c,dk,lend){
  if(c.t==='card') return dk.includes(c.id)?['ok','']:lend.includes(c.id)?['ok','geliehen']:['no',''];
  if(c.t==='cat'||c.t==='set'){ const own=dk.filter(id=>condMatch(c,id)).length, l=lend.filter(id=>condMatch(c,id)).length; return own>=c.n?['ok',`${own}/${c.n}`]:own+l>=c.n?['ok',`${own}/${c.n}, ${l} geliehen`]:['no',`${own}/${c.n}`]; }
  if(c.t==='max') return dk.length+lend.length<=c.n?['ok','']:['no',''];
  if(c.t==='nor') return dk.concat(lend).some(id=>CARD[id].r>=c.r)?['no','']:['ok',''];
  return ['ok',''];
}
function viewDeck(){
  const dk=deck().slice().sort((a,b)=>power(b)-power(a)), cs=deckForConds(), res=deckFor?condCheck(cs,dk):{lend:[],block:[]}, cap=deckFor?deckCap(cs):DECK_MAX, all=dk.concat(res.lend);
  const fitC=cs.filter(c=>c.t==='cat'||c.t==='set'), fits=id=>!dk.includes(id)&&fitC.some(c=>condMatch(c,id));
  let h='';
  if(deckFor) h+=`<section class="deckfor"><p><span class="eyebrow">Deck für</span> <b>${esc(deckFor.title||'')}</b></p>${cs.length?`<ul>${cs.map(c=>{ const [st,tx]=condState(c,dk,res.lend); return `<li class="${st}">${st==='ok'?'✓':'✗'} ${condText(c)}${tx?` <span class="muted">(${tx})</span>`:''}</li>`; }).join('')}</ul>`:'<p class="muted">Keine Bedingungen. Bau dein Deck, wie du willst.</p>'}</section>`;
  h+=`<section><div class="chips">${[0,1,2].map(i=>`<button class="chip" data-act="deckSlot" data-id="${i}" aria-pressed="${S.di===i}">Deck ${i+1}</button>`).join('')}</div>
  <div class="sec-h"><h2>Deck ${S.di+1}</h2><span class="count">${all.length}/${cap} Karten${res.lend.length?`, davon ${res.lend.length} geliehen`:''}</span></div>${(()=>{ const n=rarCounts(all); return `<div class="rarbar">${RAR_CAP.map(([r,m],k)=>`<span class="${n[k]>m?'over':n[k]===m?'full':''}">${['Diamant','Gold &amp; Diamant','ab Silber'][k]} ${n[k]}/${m}</span>`).join('')}${rarOk(dk)?'':'<button class="btn" data-act="autoFitDeck">Anpassen</button>'}</div>`; })()}
  <p class="muted">${DECK_MIN} bis ${DECK_MAX} Karten, jede nur einmal. Drei starten auf dem Feld, der Rest liegt gemischt im Ziehstapel. Tippe eine Karte an, um sie zu leveln. Halte eine Karte kurz fest, um sie ins Deck, heraus oder auf eine Deckkarte zum Tauschen zu ziehen.</p><div class="grid g4" id="deckrow">`;
  for(let i=0;i<Math.max(cap,all.length);i++){
    if(dk[i]) h+=tile(dk[i],true);
    else if(i<all.length){ const o=lendObjs([all[i]])[0]; h+=`<div class="tile lend" title="Wird für dieses Gefecht geliehen">${cardHTML(o)}</div>`; }
    else h+=`<div class="empty-slot">frei</div>`;
  }
  h+=`</div>${dk.length?`<p class="flabel">Setbonus</p>${bonusHTML(dk)}`:''}</section>
  <section id="coll"><div class="sec-h"><h2>Sammlung</h2><span class="count">${BASE.filter(c=>S.cards[c.id]).length}/${BASE.length} Karten · stärkste zuerst</span></div>${filterHTML()}
  <div class="grid g3">${BASE.filter(c=>S.cards[c.id]&&(fCat==='alle'||c.cat===fCat)&&(fSet==='alle'||c.set===fSet)).sort((a,b)=>(fits(b.id)-fits(a.id))||power(b.id)-power(a.id)).map(c=>tile(c.id,false,fits(c.id))).join('')||'<p class="muted">Keine Karten in diesem Filter.</p>'}</div></section>${itemsPanel()}`;
  if(deckFor){ const ok=!res.block.length&&dk.length>=DECK_MIN;
    h+=`<div class="deckgo">${ok?'':`<span class="dg-why">${esc(res.block[0]||`Mindestens ${DECK_MIN} Karten nötig.`)}</span>`}<button class="btn" data-act="deckBack">Zurück</button><button class="btn primary" data-act="deckGo" ${ok?'':'disabled'}>Ins Gefecht</button></div>`; }
  return h;
}
/* ====== Karten ziehen: Finger kurz halten, dann ins Deck, heraus oder auf eine Deckkarte (tauschen) ====== */
let DR=null, drSuppress=0;
function drTarget(x,y){
  const el=document.elementFromPoint(x,y); if(!el) return null;
  const t=el.closest('#deckrow .tile[data-in]'); if(t) return {k:'swap',el:t,id:t.dataset.id};
  if(el.closest('#deckrow')) return {k:'deck',el:$('#deckrow')};
  if(el.closest('#coll')||el.closest('.deckgo')==null&&!el.closest('#deckrow')&&el.closest('#view')) return {k:'out',el:$('#coll')};
  return null;
}
function drMark(t){ document.querySelectorAll('.drop-on').forEach(e=>e.classList.remove('drop-on')); if(t&&t.el) t.el.classList.add('drop-on'); }
function drStart(){
  const src=DR.el, r=src.getBoundingClientRect(), g=src.cloneNode(true);
  g.classList.add('drag-ghost'); g.removeAttribute('data-act'); g.style.width=r.width+'px'; g.style.left=r.left+'px'; g.style.top=r.top+'px';
  document.body.appendChild(g); DR.g=g; DR.dx=DR.x0-r.left; DR.dy=DR.y0-r.top; DR.on=true; src.classList.add('drag-src');
  DR.sc=drScroller(); DR.x=DR.x0; DR.y=DR.y0; requestAnimationFrame(drAuto);
  document.body.classList.add('dragging'); $('#deckrow')&&$('#deckrow').classList.add('drop-zone'); if(navigator.vibrate) navigator.vibrate(12); sfx('place');
}
function drScroller(){ let e=$('#view'); while(e&&e!==document.body){ const o=getComputedStyle(e).overflowY; if((o==='auto'||o==='scroll')&&e.scrollHeight>e.clientHeight) return e; e=e.parentElement; } return document.scrollingElement; }
function drAuto(){ if(!DR||!DR.on) return; const sc=DR.sc, r=sc===document.scrollingElement?{top:0,bottom:innerHeight}:sc.getBoundingClientRect(), y=DR.y, edge=44;
  const v=y<r.top+edge?-(r.top+edge-y)/5:y>r.bottom-edge?(y-(r.bottom-edge))/5:0; if(v){ sc.scrollTop+=v; drMove(DR.x,DR.y,1); } requestAnimationFrame(drAuto); }
function drMove(x,y,auto){ if(!DR||!DR.on) return; DR.x=x; DR.y=y; DR.g.style.left=(x-DR.dx)+'px'; DR.g.style.top=(y-DR.dy)+'px'; const t=drTarget(x,y); DR.t=(t&&((DR.inD&&t.k==='out')||(!DR.inD&&t.k!=='out')))?t:null; drMark(DR.t); }
function drEnd(){
  if(!DR) return; clearTimeout(DR.tm); const d=DR; DR=null;
  document.body.classList.remove('dragging'); drMark(null); const z=$('#deckrow'); z&&z.classList.remove('drop-zone');
  if(!d.on) return;
  drSuppress=Date.now();
  const back=msg=>{ if(msg) toast(msg); d.g.classList.add('shake'); setTimeout(()=>{ d.g.remove(); d.el.classList.remove('drag-src'); },380); };
  const t=d.t, dk=deck(), id=d.id;
  if(!t) return back();
  let nd=null;
  if(d.inD&&t.k==='out'){ if(dk.length<=DECK_MIN) return back(`Ein Deck braucht mindestens ${DECK_MIN} Karten.`); nd=dk.filter(x=>x!==id); }
  else if(!d.inD&&t.k==='swap'){ nd=dk.map(x=>x===t.id?id:x); if(!rarOk(nd)) return back(rarMsg(nd)); }
  else if(!d.inD&&t.k==='deck'){ if(dk.length>=DECK_MAX) return back('Das Deck ist voll. Zieh die Karte auf eine Deckkarte, um zu tauschen.'); nd=dk.concat(id); if(!rarOk(nd)) return back(rarMsg(nd)); }
  if(!nd) return back();
  d.g.remove(); S.decks[S.di]=nd; persist(); sfx('place'); render();
  toast(t.k==='swap'?`${CARD[id].n} ersetzt ${CARD[t.id].n}.`:t.k==='out'?`${CARD[id].n} aus dem Deck genommen.`:`${CARD[id].n} ist jetzt im Deck.`);
}
function rarMsg(ids){ const n=rarCounts(ids); return n[0]>RAR_CAP[0][1]?'Nur 1 Diamant pro Deck.':n[1]>RAR_CAP[1][1]?'Höchstens 3 Gold- und Diamantkarten pro Deck.':'Höchstens 6 Karten ab Silber pro Deck.'; }
document.addEventListener('pointerdown',e=>{
  if(tab!=='deck'||e.button>0) return; const el=e.target.closest('#view .tile[data-id]'); if(!el||el.classList.contains('lend')) return;
  DR={el,id:el.dataset.id,inD:!!el.dataset.in,x0:e.clientX,y0:e.clientY,on:false,mouse:e.pointerType==='mouse'};
  if(!DR.mouse) DR.tm=setTimeout(()=>{ if(DR&&!DR.on) drStart(); },260);
});
document.addEventListener('pointermove',e=>{ if(!DR) return; const dist=Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0);
  if(!DR.on){ if(DR.mouse&&dist>6) drStart(); else if(!DR.mouse&&dist>10){ clearTimeout(DR.tm); DR=null; return; } }
  if(DR&&DR.on) drMove(e.clientX,e.clientY); });
document.addEventListener('pointerup',drEnd); document.addEventListener('pointercancel',e=>{ if(DR&&DR.on) return; if(DR){ clearTimeout(DR.tm); DR=null; } });
/* Während des Ziehens nicht scrollen (iPad). */
document.addEventListener('touchmove',e=>{ if(DR&&DR.on){ e.preventDefault(); const t=e.touches[0]; drMove(t.clientX,t.clientY); } },{passive:false});
document.addEventListener('touchend',()=>{ if(DR&&DR.on) drEnd(); });
/* Nach dem Ziehen nicht noch die Karte öffnen. */
document.addEventListener('click',e=>{ if(Date.now()-drSuppress<400){ e.stopPropagation(); e.preventDefault(); } },true);
document.addEventListener('contextmenu',e=>{ if(tab==='deck'&&e.target.closest('#view .tile')) e.preventDefault(); });
let albumOpenSets=null;
function viewAlbum(){
  if(!albumOpenSets) albumOpenSets=new Set(knownSets().filter(x=>allOf(x)&&!S.album[x]));
  let h=`<section><h2>Sammelbuch</h2><p class="muted">Jedes vollständige Set bringt einmalig ${ALBUM_REWARD.gems} Glutsteine und ${ALBUM_REWARD.gold} Gold. Tippe ein Set an, um es auf- oder zuzuklappen.</p>${Object.keys(S.holo||{}).length?`<p class="muted">🌈 Holokarten: ${Object.keys(S.holo).length} verschiedene gefunden. Jede Karte aus einer Truhe kann mit ${Math.round(HOLO_CHANCE*100)} % Chance als Holo kommen.</p>`:''}</section>`;
  knownSets().forEach(x=>{
    const cards=BASE.filter(c=>c.set===x), have=cards.filter(c=>S.cards[c.id]).length, sk=cards.reduce((n,c)=>n+ownSkins(c.id).length,0), skT=cards.reduce((n,c)=>n+(SKINS[c.id]||0),0), full=have===cards.length, open=albumOpenSets.has(x), claim=full&&!S.album[x];
    h+=`<section class="panelbox${full?' setdone':''}"><button class="album-h fold" data-act="albumFold" data-id="${x}" aria-expanded="${open}"><span class="setchip${full?' on':''}" style="--fc:${SCOL(x)}"><i>${SETS[x].l}</i>${SETS[x].n}</span><span class="count">${setSrc(x)?`<b class="srcic" title="Häufiger in ${SRC_N[setSrc(x)]}-Truhen">${SRC_ICON[setSrc(x)]} ${SRC_N[setSrc(x)]}</b> · `:''}${setCats(x)} · ${have}/${cards.length} Karten · ${sk}/${skT} Sondermotive${cards.some(c=>ANIM[c.id])?` · ✦✦ ${cards.filter(c=>ANIM[c.id]&&animOk(c.id)).length}/${cards.filter(c=>ANIM[c.id]).length} animiert`:''}${cards.some(c=>(S.holo||{})[c.id])?` · 🌈 ${cards.filter(c=>(S.holo||{})[c.id]).length}/${cards.length} Holo`:''}</span>${full?'<span class="done-ck" aria-label="komplett">✓</span>':''}${cards.some(c=>S.skinNew&&S.skinNew[c.id])?'<i class="dot sk" aria-label="Neues Sondermotiv"></i>':''}${claim?'<i class="dot" aria-label="Belohnung"></i>':''}<span class="chev" aria-hidden="true">${open?'▴':'▾'}</span></button>
    <div class="bar"><i style="width:${Math.round(have/cards.length*100)}%;background:${SCOL(x)}"></i></div>
    ${open?`<div class="grid g3">${cards.map(c=>tile(c.id)).join('')}</div>
    <p class="muted"><b>Setbonus</b> ab 3 Karten im Deck: ${SET_BONUS[x][0]}. Mit allen 6: ${SET_BONUS[x][1]}.</p>
    ${full?(S.album[x]?'<p class="muted">Belohnung abgeholt.</p>':`<button class="btn primary block" data-act="albumClaim" data-id="${x}">Belohnung abholen</button>`):''}`:''}</section>`;
  });
  return h;
}
function viewArena(){
  const sub=`<div class="subnav"><button data-act="arenaTab" data-id="duelle" aria-pressed="${arenaTab==='duelle'}">Duelle</button><button data-act="arenaTab" data-id="heraus" aria-pressed="${arenaTab==='heraus'}">Herausforderungen</button></div>`;
  if(arenaTab==='heraus') return sub+viewChallenges();
  return sub+viewDuels();
}
function viewDuels(){
  const lg=S.table.lg, L=LEAGUES[lg], nx=LEAGUES[lg+1], near=byDist(), best=near[0], opps=near.slice(0,3).sort((a,b)=>b.t-a.t);
  const all=S.table.rivals.map(r=>({n:r.n,t:r.t})).concat([{n:S.name,t:S.tr,me:1}]).sort((a,b)=>b.t-a.t||(a.me?-1:1)), rank=all.findIndex(r=>r.me)+1, left=WIN_CHEST_EVERY-S.aw%WIN_CHEST_EVERY, sb=Math.max(S.seasonBest,lg);
  let h=`<section class="panelbox arenahead"><img class="crest" src="bilder/liga-${lg}.png" alt="${L.n}"><p class="eyebrow">${L.n} · Saison endet in ${seasonDaysLeft()} Tagen</p><div class="sec-h"><h1>${esc(S.name)}</h1><button class="link" data-act="rename">Name ändern</button></div>
  <div class="facts"><div><b>${S.tr}</b><span>Pokale</span></div><div><b>${rank}.</b><span>Platz von ${all.length}</span></div><div><b>${S.aw}</b><span>Siege</span></div></div>
  ${nx?`<div class="prog"><div class="bar"><i style="width:${Math.round((S.tr-L.lo)/(nx.lo-L.lo)*100)}%"></i></div><span>Noch ${nx.lo-S.tr} Pokale bis zur ${nx.n}</span></div>`:'<p class="muted">Du spielst in der höchsten Liga.</p>'}
  <div class="prog"><span class="pips3" aria-hidden="true">${Array.from({length:WIN_CHEST_EVERY},(_,i)=>`<i class="${i<S.aw%WIN_CHEST_EVERY?'on':''}"></i>`).join('')}</span><span>Bronzetruhe nach ${left===1?'dem nächsten Sieg':left+' weiteren Siegen'}</span></div>
  <p class="muted">Saisonbelohnung bisher: ${5+5*sb} Glutsteine und ${100*(sb+1)} Gold.</p>
  <button class="btn primary block" data-act="duel" data-id="${best.s}">Duell gegen ${best.n}</button></section>`;
  h+=`<section><div><h2>Gegner wählen</h2><p class="muted">Tippe einen Rivalen an, um sein Deck zu sehen.</p></div><ul class="rivals">${opps.map(r=>`<li><button data-act="rival" data-id="${r.s}">${heroImg(rivalHero(r))}<span class="nn"><b>${r.n}</b><small>Level ${rivalLvl(r)} · ${r.t} Pokale · ${deckInfo(rivalDeck(r))}</small></span><span class="delta"><b>+${trophyDelta(S.tr,r.t,true)}</b>${trophyDelta(S.tr,r.t,false)} bei Niederlage</span></button></li>`).join('')}</ul></section>`;
  h+=`<section><div class="sec-h"><h2>Liga-Tabelle</h2><span class="count">${L.n}</span></div><ol class="table">${all.map((r,i)=>`<li class="${r.me?'me':''}"><span class="rk">${i+1}</span>${r.me?heroImg(S.hero):heroImg(rivalHero(rivalBySeed(r.n)||{s:0}))}<span>${esc(r.n)}</span><span>${r.t}</span></li>`).join('')}</ol></section>`;
  return h;
}
function viewShop(){
  const ao=achOpen(), tabs=[['truhen','Truhen'],['haendler','Händler'],['tische','Tische'],['ruecken','Kartenrücken'],['helden','Helden'],['erfolge','Erfolge'],['steine','Glutsteine']], co=S.chests.length;
  let h=`<div class="subnav">${tabs.map(([k,n])=>`<button data-act="shopTab" data-id="${k}" aria-pressed="${shopTab===k}">${n}${(k==='erfolge'&&ao)||(k==='truhen'&&co)?'<i class="dot" aria-label="neu"></i>':''}</button>`).join('')}</div>`;
  if(shopTab==='truhen') h+=`${S.chests.length?`<section class="panelbox"><div class="sec-h"><p class="eyebrow">Deine Truhen · gratis</p><span class="count">${S.chests.length}</span></div>
  <div class="chests">${S.chests.map((x,i)=>`<div class="ch ${x.type}"><img src="bilder/truhe-${x.type}.png" alt=""><b>${x.src?SRC_N[x.src]+'-':''}${CHESTS[x.type].n}</b><button class="btn primary" data-act="openOwned" data-id="${i}">Gratis öffnen</button></div>`).join('')}</div></section>`:''}
  <section class="panelbox"><p class="eyebrow">Truhen kaufen · nur für Gold</p>
  <div class="chests">${Object.entries(CHESTS).map(([k,c])=>`<div class="ch ${k}"><img src="bilder/truhe-${k}.png" alt=""><b>${c.n}</b><button class="btn${S.gold>=c.price?' primary':''}" data-act="buyChest" data-id="${k}" ${S.gold>=c.price?'':'disabled'}><span class="coin"></span>${fmt(c.price)}</button></div>`).join('')}</div>
  <p class="muted">Bronze 3 Karten, Silber 4, Gold 5. Jede Karte ist eine Kreatur, ein Gegenstand oder Gold, mindestens eine ist immer eine Kreatur. Bessere Truhen bringen bessere Gegenstände und mehr Gold.</p></section>
  <section><h2>Offene Quoten</h2><p class="muted">Seltenheit der Kreaturen auf deinem Kartenbinder-Level ${S.plvl}. Mit jedem Level steigt die Chance auf bessere Karten.</p>
  <table class="odds"><thead><tr><th>Seltenheit</th>${Object.values(CHESTS).map(c=>`<th>${c.n.replace('truhe','')}</th>`).join('')}</tr></thead><tbody>${RAR.map((n,i)=>`<tr><td>${n} <span class="muted">(${RAR_DESC[i]})</span></td>${Object.keys(CHESTS).map(k=>`<td>${chestOdds(k)[i]} %</td>`).join('')}</tr>`).join('')}</tbody></table>
  <ul class="kv"><li><span>Eine Karte ist Kreatur / Gegenstand / Gold</span><b>${SLOT_W.kreatur} / ${SLOT_W.gegenstand} / ${SLOT_W.gold} %</b></li><li><span>Schnellsieg-Rolle (Bronze / Silber / Gold)</span><b>${Object.values(SKIP_CHANCE).map(v=>Math.round(v*100)).join(' / ')} %</b></li><li><span>Glutsteine in der Goldtruhe</span><b>${Math.round(GEM_CHANCE*100)} %</b></li></ul>
  <ul class="kv"><li><span>Sondermotiv zur Karte</span><b>${Math.round(SKIN_CHANCE*100)} %</b></li><li><span>Karte kommt als Holo</span><b>${Math.round(HOLO_CHANCE*100)} %</b></li><li><span>Noch gesperrte Karte</span><b>${Math.round(LOCKED_CHANCE*100)} %</b></li>${[1,2,3,4,5].map(l=>`<li><span>Karte schon mit ${'★'.repeat(l)}</span><b>${Math.round(STAR_WEIGHT[l]*100)} % Ziehchance</b></li>`).join('')}</ul>
  <p class="muted">Freigeschaltet sind deine Startkarten, Karten aus der Kampagne und nach jedem Endgegner das ganze Set seines Gebiets. Karten der freien Sets kommen, sobald ihr Element in der Kampagne erreicht ist: Feuer nach den ersten drei Gefechten, die anderen nach dem Endgegner ihres Gebiets. Je mehr Sterne eine Karte schon hat, desto seltener kommt sie als Doppelte.</p></section>`;
  else if(shopTab==='haendler'){ const hd=haendler();
    if(!hdSay) hdSay=hd.o.every(x=>x.b)?HD_SOLD:HD_HI[Math.floor(Math.random()*HD_HI.length)];
    h+=`<div class="hd-top"><img src="bilder/haendler.jpg" alt="Der Kartenhändler"><p class="hd-say">„${hdSay}“</p><span class="hd-cd" id="hd-cd">Neue Ware in ${hdTime(hdLeft())}</span></div>
    <section><div class="hd">${hd.o.map((x,i)=>{ const c=CARD[x.id], o=S.cards[x.id], p=HD_PRICE[c.r], u=o&&o.star<MAXSTAR?STAR_UP[o.star+1]:null;
      const info=!o?'<b class="hd-new">Neu für dich</b>':u?`Doppelte ${o.dup}/${u.d} für ${'★'.repeat(o.star+1)}`:'Alle Sterne · wird zu Gold';
      return `<div class="hd-c${x.b?' sold':''}"><button class="cardbtn" data-act="card" data-id="${x.id}" aria-label="${esc(c.n)} ansehen">${cardHTML({id:x.id,lvl:o?o.lvl:1,star:o?o.star:1})}</button>
      <span class="hd-i"><b class="hd-n">${esc(c.n)}</b><br>${RAR[c.r]} · ${info}</span>${x.b?'<span class="btn" aria-disabled="true">Verkauft</span>':`<button class="btn${S.gold>=p?' primary':''}" data-act="hdBuy" data-id="${i}" ${S.gold>=p?'':'disabled'}><span class="coin"></span>${fmt(p)}</button>`}</div>`; }).join('')}</div><p class="muted">Alle 3 Stunden drei neue Karten. Eine davon hast du schon, sie zählt als Doppelte für den nächsten Stern. Bezahlt wird nur mit Gold.</p></section>
    <section><h2>Preise</h2><ul class="kv">${RAR.map((n,i)=>`<li><span>${n} <span class="muted">(${HD_RAR[i]} % der Angebote)</span></span><b>${fmt(HD_PRICE[i])} Gold</b></li>`).join('')}</ul></section>`; }
  else if(shopTab==='tische') h+=`<section><div class="sec-h"><h2>Spieltische</h2><span class="count">${S.themes.length}/${Object.keys(THEMES).length} im Besitz</span></div><p class="muted">Spieltische ändern nur Aussehen und Klang. Weitere Farben haben die Effekte des Grundtischs, Thementische eigene Effekte, Treffer und Geräusche.</p><div class="swatches">${Object.entries(THEMES).map(([id,t])=>{ const own=S.themes.includes(id), act=S.theme===id;
    return `<button class="sw${act?' act':''}" data-act="theme" data-id="${id}" style="--c1:${t.c[0]};--c2:${t.c[1]};--c3:${t.c[2]};${t.img?`--pic:url(${t.img})`:''}"><i></i><b>${t.n}</b><small class="tfx">${TFX[t.fx].d}</small><span>${act?'Liegt gerade auf':own?'Auflegen':t.earn?'🏆 '+t.earn:`<span class="gem"></span>${t.p} Glutsteine`}</span></button>`; }).join('')}</div></section>`;
  else if(shopTab==='helden') h+=`<section><div class="sec-h"><h2>Helden</h2><span class="count">${S.heroes.length}/${HERO_KEYS.length} im Besitz</span></div><p class="muted">Dein Held zeigt sich im Kampf, in der Arena und in den Gesprächen. Reines Aussehen.</p><div class="backs">${HERO_KEYS.map(k=>{ const own=S.heroes.includes(k), act=S.hero===k;
    return `<button class="bk hk${act?' act':''}" data-act="heroPick" data-id="${k}">${heroImg(k)}<b>${HEROES[k]}</b><span>${act?'In Benutzung':own?'Benutzen':`<span class="gem"></span>${HERO_PRICE} Glutsteine`}</span></button>`; }).join('')}</div></section>`;
  else if(shopTab==='ruecken') h+=`<section><div class="sec-h"><h2>Kartenrücken</h2><span class="count">${S.backs.length}/${Object.keys(BACKS).length} im Besitz</span></div><p class="muted">Kartenrücken ändern nur das Aussehen: Ziehstapel, Truhen und Sammelbuch.</p><div class="backs">${Object.entries(BACKS).map(([k,b])=>{ const own=S.backs.includes(k), act=S.back===k;
    return `<button class="bk${act?' act':''}${b.earn&&!own?' earn':''}" data-act="back" data-id="${k}"><img src="${backSrc(k)}" alt=""><b>${b.n}</b><span>${act?'In Benutzung':own?'Benutzen':b.earn?'🏆 '+b.earn:`<span class="gem"></span>${b.p} Glutsteine`}</span></button>`; }).join('')}</div></section>`;
  else if(shopTab==='erfolge'){ const done=ACH.filter(a=>S.ach[a.id]).length;
    h+=`<section class="panelbox"><div class="sec-h"><h2>Erfolge</h2><span class="count">${done}/${ACH.length}${ao?` · ${ao} abholbereit`:''}</span></div>
    <ul>${ACH.slice().sort((a,b)=>((S.ach[b.id]===1)-(S.ach[a.id]===1))||((!!S.ach[a.id])-(!!S.ach[b.id]))).map(a=>{ const st=S.ach[a.id];
      return `<li class="ach${st===2?' claimed':''}"><b>${a.t}</b>${st===1?`<button class="btn primary" data-act="achClaim" data-id="${a.id}"><span class="gem"></span>${a.g}</button>`:`<span class="g"><span class="gem"></span>${st===2?'abgeholt':a.g}</span>`}<small>${a.d}</small></li>`; }).join('')}</ul></section>`; }
  else h+=`<section class="panelbox"><p class="eyebrow">Vorschau · im Prototyp ausgeschaltet</p><h2>Glutsteine kaufen</h2><p class="muted">Hier dockt später der Echtgeld-Laden an. Glutsteine kaufen nur Aussehen. Truhen, Karten und Sondermotive gibt es nie für Echtgeld. Die Preise sind Platzhalter.</p>
  <ul class="kv iap">${IAP.map(p=>`<li><span><span class="gem"></span>${p.gems} Glutsteine</span><button class="btn" data-act="iap" data-id="${p.id}">${p.price}</button></li>`).join('')}</ul></section>
  <section><h2>So kommst du an Gold und Glutsteine</h2><ul class="kv"><li><span>Gefecht in der Kampagne</span><b>Gold und Gegenstände</b></li><li><span>Endgegner</span><b>Goldtruhe + ${GEM_BOSS} Glutsteine</b></li><li><span>Sieg in der Arena</span><b>20–40 Gold</b></li><li><span>Jeder ${WIN_CHEST_EVERY}. Arena-Sieg</span><b>Holztruhe</b></li><li><span>Tagesaufgaben</span><b>Silbertruhe</b></li><li><span>Liga-Aufstieg</span><b>Goldtruhe + ${GEM_PROMO} Glutsteine</b></li><li><span>Erfolge, Album, Saisonende</span><b>Glutsteine</b></li></ul></section>`;
  return h;
}
function statsHTML(){
  const strong=Object.keys(S.cards).sort((a,b)=>power(b)-power(a))[0], best=S.stat.best, days=Math.floor((Date.now()-S.lastSave)/864e5);
  return `<section><h3>Statistik</h3><ul class="kv"><li><span>Kartenbinder-Level</span><b>${S.plvl}</b></li><li><span>Kämpfe gespielt</span><b>${S.stat.fights}</b></li><li><span>Siege gesamt</span><b>${S.wins}</b></li><li><span>Arena</span><b>${S.aw} Siege · ${S.al} Niederlagen</b></li><li><span>Besiegte Karten</span><b>${S.stat.kills}</b></li><li><span>Truhen geöffnet</span><b>${S.opened}</b></li><li><span>Karten gesammelt</span><b>${Object.keys(S.cards).length} von ${BASE.length}</b></li><li><span>Sterne in der Kampagne</span><b>${Object.values(S.stars).reduce((x,y)=>x+y,0)} von ${STAGES.length*3}</b></li>${strong?`<li><span>Stärkste Karte</span><b>${CARD[strong].n}</b></li>`:''}${best?`<li><span>Seltenster Fund</span><b>${CARD[best].n} (${RAR[CARD[best].r]})</b></li>`:''}<li><span>Höchste Liga</span><b>${LEAGUES[S.league].n}</b></li><li><span>Zuletzt gesichert</span><b>${days===0?'heute':days===1?'gestern':`vor ${days} Tagen`}</b></li></ul></section>`;
}
/* Erinnerung: alle 3 Tage einmal fragen, ob der Spielstand gesichert werden soll. Safari kann Daten nach längerer Pause löschen. */
function saveReminder(){
  if(B||SQ||!$('#sheet').hidden||tab!=='map'||!S.seen.intro) return; const today=dayKey();
  if(Date.now()-S.lastSave<3*864e5||S.remind===today) return; S.remind=today; persist();
  openSheet(`<h2>Spielstand sichern?</h2><p class="muted">Dein Fortschritt liegt nur auf diesem Gerät. Safari kann gespeicherte Daten löschen, wenn du die App länger nicht öffnest. Mit einem Sicherungscode holst du alles zurück.</p><div class="row-btns"><button class="btn" data-act="close">Später</button><button class="btn primary" data-act="saveNow">Jetzt sichern</button></div>`);
}
function sheetSettings(){
  const el=c=>`<span class="el" style="--fc:${CCOL[c][1]}"><i></i>${CATS[c]}</span>`;
  openSheet(`<div class="sec-h"><h2>Einstellungen</h2><button class="btn" data-act="close">Schließen</button></div>
  <section><h3>Ton</h3>
  <label class="slider" for="volm">Musik<input type="range" id="volm" min="0" max="100" value="${Math.round(S.vol.m*100)}" data-vol="m"><span id="volm-v">${Math.round(S.vol.m*100)}</span></label>
  <label class="slider" for="vols">Effekte<input type="range" id="vols" min="0" max="100" value="${Math.round(S.vol.s*100)}" data-vol="s"><span id="vols-v">${Math.round(S.vol.s*100)}</span></label>
  <label class="slider" for="vola">Umgebung<input type="range" id="vola" min="0" max="100" value="${Math.round(S.vol.a*100)}" data-vol="a"><span id="vola-v">${Math.round(S.vol.a*100)}</span></label>
  <label class="slider" for="volv">Sprache<input type="range" id="volv" min="0" max="100" value="${Math.round(S.vol.v*100)}" data-vol="v"><span id="volv-v">${Math.round(S.vol.v*100)}</span></label></section>
  <section><h3>Tischeffekte</h3><div class="decknum"><span>Bewegte Effekte am Tisch und bei Treffern<br><small class="muted">Für ältere Handys ausschalten.</small></span><button class="btn${S.fxOff?'':' primary'}" data-act="fxToggle">${S.fxOff?'Aus':'An'}</button></div></section>
  <section><h3>Intro</h3><div class="decknum"><span>Intro beim Spielstart zeigen</span><button class="btn${S.introOff?'':' primary'}" data-act="introToggle">${S.introOff?'Aus':'An'}</button></div></section>
  ${statsHTML()}
  <section><h3>So wird gespielt</h3><ol class="steps">
  <li>Jede Seite hat einen Helden, drei Karten auf dem Feld und einen gemischten Ziehstapel. Die nächste Karte ist sichtbar.</li>
  <li>Zu Beginn jeder Runde wirken Fähigkeiten. Dann kämpfen Bahn 1, 2 und 3 nacheinander. Auf einer Bahn schlagen beide Karten gleichzeitig zu.</li>
  <li>Fällt eine Karte, rückt die nächste aus dem Stapel nach. Ist eine Bahn leer, trifft die Karte gegenüber den Helden.</li>
  <li>Gewonnen hat, wer dem Gegner alle Karten oder das ganze Leben nimmt. Jede eigene Karte, die am Ende noch steht, bringt einen Stern.</li>
  <li>Ab Runde ${FATIGUE_FROM} verlieren beide Helden jede Runde Leben.</li></ol>
  <button class="btn" data-act="tutReset">Tutorial im nächsten Kampf erneut zeigen</button></section>
  <section><h3>Elemente</h3><p class="muted">Mit Elementvorteil gibt es ${Math.round((STRONG_MULT-1)*100)} % mehr Schaden gegen die Karte gegenüber, aufgerundet.</p>
  <div class="wheel">${el('wasser')}<span>schlägt</span>${el('feuer')}${el('feuer')}<span>schlägt</span>${el('erde')}${el('erde')}<span>schlägt</span>${el('wasser')}${el('licht')}<span>und</span>${el('schatten')}</div></section>
  
  <section><h3>Leveln und Verbessern</h3><p class="muted">Jedes Level bringt +${LVL_PCT*100} % auf Angriff und Leben und kostet Gegenstände und Gold. Pro Stern sind 5 Level möglich. Am Ende eines Sterns verbesserst du die Karte mit Doppelten: +${STAR_PCT*100} %, und 5 weitere Level werden frei. Höchstens ${MAXSTAR} Sterne und Level ${MAXLVL}.</p><ul class="kv">${[2,3,4,5].map(x=>`<li><span>${'★'.repeat(x)} (bis Level ${x*5})</span><b>${STAR_UP[x].d} Doppelte · ${fmt(STAR_UP[x].g)} Gold</b></li>`).join('')}</ul></section>
  <section><h3>Schlüsselwörter</h3><ul class="gloss">${Object.values(KW).map(k=>`<li><b>${k.n}${k.v?' X':''}:</b> ${k.d('X')}</li>`).join('')}</ul></section>
  <section><h3>Fairness</h3><ol class="steps"><li>Kein Vorteil gegen Geld. Glutsteine kaufen nur Aussehen.</li><li>Keine Energie, keine Wartezeiten.</li><li>Truhen gibt es nie für Echtgeld, alle Quoten stehen offen im Laden.</li><li>Rivalen in der Arena sind computergesteuert.</li></ol></section>
  <section><h3>Spielstand</h3><p class="muted">Dein Spielstand liegt in diesem Browser. Mit dem Code nimmst du ihn auf ein anderes Gerät mit.</p>
  <label class="lbl" for="savecode">Spielstand-Code</label><textarea id="savecode" rows="3" spellcheck="false" autocomplete="off"></textarea>
  <div class="row-btns"><button class="btn" data-act="export">Code erzeugen</button><button class="btn" data-act="import">Code laden</button></div>
  <button class="btn" data-act="menuOpen">Zum Hauptmenü</button><p class="muted">Prototyp 0.7 · Arbeitstitel Glutstein · Gegenstandssymbole sind Platzhalter</p></section>`);
}
function sheetStage(id){
  const st=STAGES.find(s=>s.id===id), open=isOpen(st), got=S.stars[id]||0, hg=S.hstars[id]||0, hero=areaDone(st.area), d=stageDeck(st), uniq={}; d.forEach(c=>uniq[c.id]=(uniq[c.id]||0)+1);
  openSheet(`<p class="eyebrow">${AREAS[st.area].n} · Gefecht ${st.i+1}</p><div class="sec-h"><h2>${st.n}</h2>${starsHTML(got)}</div>
  <ul class="kv"><li><span>Gegner</span><b>${st.size} Karten · Level ${st.lvl} · Held ${st.hp} Leben</b></li>${hero?`<li><span>Heroisch: +8 Level, doppeltes Heldenleben</span><b>${hg?'★'.repeat(hg):'offen'}</b></li>`:''}</ul>
  ${stageCond(st).length?`<h3>Bedingungen</h3><ul class="conds">${stageCond(st).map(x=>`<li>${condText(x)}</li>`).join('')}</ul>${hero?`<p class="muted">Heroisch: ${stageCond(st,true).map(condText).join(' · ')}</p>`:''}<p class="muted">Fehlende Karten werden für den Kampf geliehen.</p>`:''}
  <h3>Belohnung</h3><ul class="rew"><li class="ok">Jeder Sieg: ${st.gold} Gold + 1 ${itemName(st.cat,stageItem(st).q)}</li><li class="${got>=2?'ok':''}">${got>=2?'✓ ':''}Erstmals ★★: +1 ${itemName(st.cat,stageItem(st).q)}</li><li class="${got>=3?'ok':''}">${got>=3?'✓ ':''}Erstmals ★★★: +50 % Gold</li>${hero?`<li class="${hg>=3?'ok':''}">Heroisch: 2 Gegenstände, 1,5-faches Gold${hg>=3?' ✓':''}</li><li class="${S.foeSets.includes(AREAS[st.area].foe)?'ok':''}">Alle 16 Gefechte heroisch mit ★★★: das Set „${SETS[AREAS[st.area].foe].n}“</li>`:''}</ul>
  <h3>Gegnerisches Deck</h3><div class="grid g4">${Object.keys(uniq).map(c=>`<div class="tile">${cardHTML({id:c,lvl:st.lvl,star:st.star})}${uniq[c]>1?`<span class="flag">×${uniq[c]}</span>`:''}</div>`).join('')}</div>
  <div class="row-btns"><button class="btn" data-act="close">Zurück</button><button class="btn primary" data-act="fight" data-id="${id}" ${open?'':'disabled'}>${open?'Kampf beginnen':'Noch gesperrt'}</button>${hero?`<button class="btn" data-act="fightHero" data-id="${id}">Heroisch</button>`:''}</div>
  <div class="row-btns"><button class="btn" data-act="quickWin" data-id="${id}" ${got===3&&S.skips>0?'':'disabled'}>${skipIcon(18)} Schnellsieg (${S.skips})</button>${hero?`<button class="btn" data-act="quickWin" data-id="${id}h" ${hg===3&&S.skips>0?'':'disabled'}>${skipIcon(18)} Heroisch (${S.skips})</button>`:''}</div>`);
}
function sheetRival(seed){
  const r=S.table.rivals.find(x=>x.s===seed); if(!r) return; const dk=rivalDeck(r);
  openSheet(`<p class="eyebrow">${LEAGUES[S.table.lg].n}</p><div class="rivalhead">${heroImg(rivalHero(r),"big")}<h2>${r.n}</h2></div>
  <ul class="kv"><li><span>Pokale</span><b>${r.t}</b></li><li><span>Deck</span><b>${deckInfo(dk)}</b></li><li><span>Bei Sieg</span><b>+${trophyDelta(S.tr,r.t,true)} Pokale · ${20+S.table.lg*5} Gold</b></li><li><span>Bei Niederlage</span><b>${trophyDelta(S.tr,r.t,false)} Pokale · 5 Gold</b></li></ul>
  <h3>Sein Deck</h3><div class="grid g4">${dk.map(c=>`<div class="tile">${cardHTML(c)}</div>`).join('')}</div>
  <div class="row-btns"><button class="btn" data-act="close">Zurück</button><button class="btn primary" data-act="duel" data-id="${r.s}">Duell starten</button></div>`);
}
function sheetCard(id){
  if(S.skinNew&&S.skinNew[id]){ delete S.skinNew[id]; persist(); setTimeout(()=>{ if(tab==='album') render(); },0); }
  const d=CARD[id], o=S.cards[id]; if(!o) return; const kws=kwLong(kwOf(id,o.star)), inD=deck().includes(id), full=deck().length>=DECK_MAX, cap=o.star*5, now=stats(id,o.lvl,o.star), have=S.items[d.cat][d.r], iname=itemName(d.cat,d.r);
  let act='';
  if(o.lvl<cap){ const c=lvlCost(o.lvl), nx=stats(id,o.lvl+1,o.star), mi=Math.max(0,c.n-have), mg=Math.max(0,c.g-S.gold);
    act=`<button class="btn primary block" data-act="levelUp" data-id="${id}" ${canLevel(id)?'':'disabled'}>${canLevel(id)?`Auf Level ${o.lvl+1} · ${c.n} ${iname} · ${fmt(c.g)} Gold`:`Level ${o.lvl+1}: es fehlen ${[mi?mi+' '+iname:'',mg?fmt(mg)+' Gold':''].filter(Boolean).join(' und ')}`}</button><p class="muted center">Danach ${nx.a} Angriff · ${nx.h} Leben</p>`; }
  else if(o.star<MAXSTAR) act=`<p class="capnote">Level ${o.lvl} ist die Grenze für ${'★'.repeat(o.star)}. Verbessere die Kreatur, um weiter zu leveln.</p>`;
  if(o.star<MAXSTAR){ const u=STAR_UP[o.star+1], nx=stats(id,o.lvl,o.star+1), md=Math.max(0,u.d-o.dup), mg=Math.max(0,u.g-S.gold);
    act+=`<button class="btn primary block" data-act="starUp" data-id="${id}" ${canStar(id)?'':'disabled'}>${canStar(id)?`Verbessern auf ${'★'.repeat(o.star+1)} · ${u.d} Doppelte · ${fmt(u.g)} Gold`:`Verbessern: es fehlen ${[md?md+' Doppelte':'',mg?fmt(mg)+' Gold':''].filter(Boolean).join(' und ')}`}</button><p class="muted center">Danach ${nx.a} Angriff · ${nx.h} Leben, Level bis ${cap+5} möglich</p>`; }
  if(o.star>=MAXSTAR&&o.lvl>=cap) act='<p class="muted">Höchststand erreicht. Weitere Doppelte werden zu Gold.</p>';
  const own=ownSkins(id), cur=skinOn(id);
  const skin=own.length?`<div class="skinsel"><span>Motiv${SKINS[id]>1?` <small>${own.length} von ${SKINS[id]} gefunden</small>`:''}</span><div class="row-btns"><button class="btn${cur?'':' primary'}" data-act="skinSel" data-id="${id}:0">Standard</button>${own.map(v=>`<button class="btn${cur===v?' primary':''}" data-act="skinSel" data-id="${id}:${v}">✦ ${SKINS[id]>1?skinName(id,v):'Sondermotiv'}</button>`).join('')}</div></div>`:'';
  const anm=ANIM[id]?(animOk(id)?`<div class="skinsel"><span>✦✦ Animation</span><div class="row-btns"><button class="btn${S.animOff[id]?' primary':''}" data-act="animSel" data-id="${id}:0">Standbild</button><button class="btn${S.animOff[id]?'':' primary'}" data-act="animSel" data-id="${id}:1">✦✦ Bewegt</button></div></div>`:`<p class="muted animhint">✦✦ Animiertes Motiv: ${ownSkins(id).includes(ANIM[id])?'erwacht, sobald die Karte ★★★ hat.':'wartet auf das Sondermotiv, bewegt sich dann ab ★★★.'}</p>`):'';
  const hn=(S.holo||{})[id]||0, holo=hn?`<div class="skinsel"><span>🌈 Holo <small>${hn}× gefunden</small></span><div class="row-btns"><button class="btn${holoOn(id)?'':' primary'}" data-act="holoSel" data-id="${id}:0">Normal</button><button class="btn${holoOn(id)?' primary':''}" data-act="holoSel" data-id="${id}:1">🌈 Holo</button></div></div>`:'';
  openSheet(`<div class="cardhead"><div><button class="artbtn" data-act="artOpen" data-id="${id}" aria-label="Bild groß ansehen">${cardHTML({id,lvl:o.lvl,star:o.star})}<span class="zoom">⤢ Groß ansehen</span></button></div><div><p class="eyebrow">${CATS[d.cat]} · Set ${SETS[d.set].n} · ${RAR[d.r]}</p><h2>${d.n}</h2>
  <p class="lore">„${LORE[id]}“</p><ul class="kv"><li><span>Level</span><b>${o.lvl} von ${cap}</b></li><li><span>Sterne</span><b>${'★'.repeat(o.star)}</b></li><li><span>Angriff / Leben</span><b>${now.a} / ${now.h}</b></li><li><span>Doppelte</span><b>${o.dup}</b></li><li><span>${itemIcon(d.cat,d.r,18)} ${iname}</span><b>${have}</b></li></ul>
  <p class="muted">${elLine(d.cat)}</p>${kws.length?`<ul class="gloss">${kws.map(k=>`<li>${k}</li>`).join('')}</ul>`:'<p class="muted">Keine Fähigkeiten, dafür kräftige Werte.</p>'}<p class="muted setbon"><b>Set ${SETS[d.set].n}:</b> ab 3 Karten ${SET_BONUS[d.set][0]}. Mit allen 6: ${SET_BONUS[d.set][1]}.</p></div></div>
  <div class="decknum"><span>Deck ${S.di+1}</span><button class="btn${inD?'':' primary'}" data-act="deckToggle" data-id="${id}" ${!inD&&full?'disabled':''}>${inD?'Herausnehmen':full?'Deck ist voll':'Ins Deck legen'}</button></div>
  ${skin}${anm}${holo}${act}<button class="btn" data-act="close">Schließen</button>`);
}
/* ====== Truhe aufdecken: Karte für Karte umdrehen ====== */
let LQ=null;
function chestSnd(it){ sfx('chest'); const t=it&&it.res&&it.res.type; if(t==='gold'||(it&&it.res&&it.res.name&&/Event/.test(it.res.name))) setTimeout(()=>sfx('rare1'),380); }
function revealChests(items,onDone){ if(!items.length) return; LQ={items,ci:0,ki:0,flipped:false,onDone}; chestSnd(items[0]); drawReveal(); }
function drawReveal(){
  const it=LQ.items[LQ.ci], res=it.res, C=CHESTS[res.type], head=`<p class="eyebrow">${res.name||C.n}${LQ.items.length>1?` · ${LQ.ci+1} von ${LQ.items.length}`:''}</p>`;
  if(LQ.ki>=res.cards.length){
    const more=LQ.ci<LQ.items.length-1;
    openSheet(`${head}<h2>${it.t||'Das war drin'}</h2><div class="grid g5">${res.cards.map((x,k)=>x.t==='kreatur'?`<button class="loot-i" data-act="artOpen" data-id="${x.id}">${cardHTML({id:x.id,lvl:S.cards[x.id].lvl,star:S.cards[x.id].star,skin:x.skin||undefined})}${x.mult>1?`<span class="mult">×${x.mult}</span>`:''}<span class="lt ${x.holo?'holo':x.skin?'sp':x.kind}">${x.holo?'🌈 Holo':x.skin?'✦ Sondermotiv':x.kind==='neu'?'Neu':x.kind==='dup'?'Doppelt':'+'+x.gold+' Gold'}</span></button>`:`<div class="loot-i">${lootCardHTML(x)}<span class="lt">${lootLabel(x)}</span></div>`).join('')}</div>
    <button class="btn primary block" data-act="${more?'lootNextChest':'lootDone'}">${more?'Nächste Truhe':'Fertig'}</button>`,true); return;
  }
  const x=res.cards[LQ.ki], rar=lootRar(x);
  if(LQ.flipped&&x.holo&&!x.holoFx){ x.holoFx=1; setTimeout(()=>{ sfx('rare3'); document.body.classList.remove('holoflash'); void document.body.offsetWidth; document.body.classList.add('holoflash'); setTimeout(()=>document.body.classList.remove('holoflash'),1300); },420); }
  if(!LQ.flipped){ openSheet(`${head}<h2 class="center">Karte ${LQ.ki+1} von ${res.cards.length}</h2><button class="big-back${rar>=1?' glow g'+rar:''}" data-act="lootFlip" aria-label="Karte umdrehen"><span class="back"></span></button><p class="muted center">Tippe auf die Karte, um sie umzudrehen.</p>`,true); return; }
  if(x.t!=='kreatur'){ openSheet(`${head}<div class="reveal"><div class="big"><div class="flip"><div class="fi"><div class="ff">${lootCardHTML(x)}</div><div class="fb"><span class="back"></span></div></div></div></div>
    <p class="lt neu">${lootLabel(x)}</p><h2>${lootTitle(x)}</h2><p class="muted">${lootText(x)}</p></div><button class="btn primary block" data-act="lootNext">Weiter</button>`,true); return; }
  const d=CARD[x.id], o=S.cards[x.id], kws=kwLong(kwOf(x.id,o.star));
  openSheet(`${head}<div class="reveal r${d.r}"><div class="big"><div class="flip"><div class="fi"><div class="ff${x.skin?' skinrev':''}">${cardHTML({id:x.id,lvl:o.lvl,star:o.star,skin:x.skin||undefined})}${x.mult>1?`<span class="mult big">×${x.mult}</span>`:''}${x.skin?'<span class="skinband">✦ Sondermotiv ✦</span>':''}${x.holo?'<span class="skinband holob">🌈 Holo 🌈</span>':''}</div><div class="fb"><span class="back"></span></div></div></div></div>
  ${x.holo?'<p class="skinnote holon">🌈 Holokarte gefunden! 🌈</p>':''}${x.extra?`<p class="skinnote">Extrakarte aus ${esc(x.extra)}</p>`:''}${x.skin?'<p class="skinnote">✦ Neues Sondermotiv freigeschaltet! ✦</p>':''}<p class="lt ${x.kind}">${kindLabel(x)}</p><h2>${d.n}</h2><p class="meta">${CATS[d.cat]} · Set ${SETS[d.set].n} · ${RAR[d.r]}${!isUnlocked(x.id)?' · noch nicht freigeschaltet':''}</p>
  <p class="lore">„${LORE[d.id]}“</p>${kws.length?`<ul class="gloss">${kws.map(k=>`<li>${k}</li>`).join('')}</ul>`:''}<p class="meta">${elLine(d.cat)}</p></div>
  <button class="btn primary block" data-act="lootNext">Weiter</button>`,true);
}

/* ====== Kampf ====== */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const T=()=>RM?120:650/S.speed;
const aliveB=id=>!!B&&battleId===id;
function describe(c){ const d=CARD[c.id], ks=kwLong(c.k).join(' '); return `<b>${d.n}</b> (${CATS[d.cat]}, Set ${SETS[d.set].n}) · ${c.a} Angriff, ${Math.max(0,c.h)} Leben${ks?' · '+ks:''}`; }
function who(s){ return s==='p'?'Dein':`${ctx.opp}s`; }
function heroName(s){ return s==='p'?'deinen Helden':ctx.opp; }
function narrate(e){
  switch(e.t){
    case 'round': return `Runde ${e.r} beginnt.`;
    case 'enter': return `${e.s==='p'?'Deine':'Gegnerische'} Karte <b>${e.n}</b> kommt auf Bahn ${e.l+1}.`;
    case 'skill': return `<b>${e.n}</b> wirkt ${e.what}.`;
    case 'miss': return `<b>${e.n}</b> greift ins Leere (${e.why}).`;
    case 'clash': return `Bahn ${e.l+1} kämpft.`;
    case 'hit': return `<b>${e.by}</b> trifft <b>${e.n}</b>: ${e.d} Schaden${e.st?` <b>(Elementvorteil +${e.st} %)</b>`:''}.`;
    case 'revive': return `<b>${e.n}</b> kehrt aus dem Totenwald zurück: ${e.h} Leben.`;
    case 'die': return `<b>${e.n}</b> fällt.`;
    case 'hero': return e.why==='leer'?`<b>${e.by}</b> trifft ${heroName(e.s)} über die leere Bahn: ${e.d} Schaden.`:e.why==='flug'?`<b>${e.by}</b> fliegt über die Karte gegenüber und trifft ${heroName(e.s)}: ${e.d} Schaden.`:e.why==='durchbruch'?`Durchbruch: ${e.d} Schaden gehen auf ${heroName(e.s)}.`:e.why==='rache'?`Rache von <b>${e.by}</b>: ${e.d} Schaden an ${heroName(e.s)}.`:`Erschöpfung: ${heroName(e.s)} verliert ${e.d} Leben.`;
    case 'heal': return `<b>${e.n}</b> heilt sich um ${e.d}.`;
    case 'heroheal': return `${e.s==='p'?'Dein Held':ctx.opp} heilt sich um ${e.d}.`;
    case 'buff': return e.why==='wut'?`<b>${e.n}</b> wird wütend: +${e.d} Angriff${e.wn>=WUT_MAX?' (volle Wut)':''}.`:e.why==='wachsen'?`<b>${e.n}</b> schlägt tiefere Wurzeln: +${e.d} Angriff.`:`<b>${e.n}</b> erhält +${e.d} Angriff.`;
  }
  return '';
}
function setInfo(html){ narr=html; if(B&&html&&narrLog[narrLog.length-1]!==html){ narrLog.push(html); if(narrLog.length>400) narrLog.shift(); } if(infoCard) return; const p=$('#b-info'); if(p) p.innerHTML=html; }
function infoText(){ return infoCard?describe(infoCard):(narr||'Der Kampf läuft automatisch. Tippe eine Karte an, um sie zu lesen.'); }
function heroHTML(s){
  const H=B[s], pct=Math.max(0,H.hp/H.maxHp*100);
  const hk=s==='p'?S.hero:ctx.mode==='turm'?S.hero:(ctx.mode==='arena'&&ctx.rival?rivalHero(ctx.rival):'');
  return `<div class="hero${s==='e'&&ctx.mode==='turm'?' mirror':''}" id="hero-${s}">${hk?heroImg(hk,'hb'):''}<b class="h-n">${s==='p'?esc(S.name):ctx.opp}</b><span class="hpbar"><i style="width:${pct}%"></i></span><span class="hpnum">${H.hp}</span></div>`;
}
function pileHTML(s){
  const P=B[s].pile, nx=P[0];
  return `<div class="pile">${nx?`<span class="mini"><span class="pback"${s==='e'&&ctx&&ctx.back?` style="background-image:url(${backSrc(ctx.back)})"`:''}></span></span>`:`<span class="mini"><span class="empty-slot" style="font-size:10px">leer</span></span>`}<span>Ziehstapel<br><b>${P.length}</b> ${P.length===1?'Karte':'Karten'}</span></div>`;
}
function resultHTML(){
  const r=result, arena=ctx.mode==='arena'; let lines='';
  if(arena) lines+=`<p class="r-line">${r.tr>=0?'+':'−'}${Math.abs(r.tr)} Pokale <small>jetzt ${S.tr}</small></p>`;
  if(r.chal) lines+=`<p class="r-line">${r.chal}${r.chalDone?' · <b>Herausforderung geschafft!</b>':''}</p>`;
  if(r.chalAll) lines+=`<p class="r-line">Alle drei Herausforderungen der Woche geschafft: Goldtruhe!</p>`;
  if(r.evPts) lines+=`<p class="r-line"><img src="${medal(r.evPts.tier)}" alt="" width="30" height="30">+${r.evPts.n} ${EV_TN[r.evPts.tier]}punkt${r.evPts.n>1?'e':''}${r.evPts.rep?' (Wiederholung)':''}</p>`;
  if(r.evOld) lines+=`<p class="muted">Das Event ist inzwischen gewechselt.</p>`;
  if(r.gold) lines+=`<p class="r-line"><span class="coin"></span>+${r.gold} Gold${r.bonus?` <small>davon ${r.bonus} für den 3. Stern</small>`:''}</p>`;
  if(r.star2) lines+=`<p class="muted">2. Stern: +${r.star2.n} ${itemName(r.star2.cat,r.star2.q)} extra</p>`;
  if(r.gems) lines+=`<p class="r-line"><span class="gem"></span>+${r.gems} Glutsteine</p>`;
  if(r.items&&r.items.length) lines+=`<div class="ichips">${itemsLine(r.items)}</div>`;
  if(r.promo) lines+=`<p class="r-line">Aufstieg in die ${r.promo}</p>`;
  if(r.foeSet) lines+=`<p class="r-line">👑 Gebiet heroisch bezwungen: das Set „${r.foeSet}“ gehört jetzt dir!</p>`;
  if(r.foeSkin) lines+=`<p class="r-line">✦ Dazu ein Sondermotiv für ${r.foeSkin}.</p>`;
  if(ctx.haz) lines+=`<p class="r-line">⚠️ Gebietsschwierigkeit: ${HAZ[ctx.haz].n}</p>`;
  if(r.turm) lines+=`<p class="r-line">🪞 ${r.turm}</p>`;
  if(r.turmCard) lines+=`<div class="unlock">${cardHTML({id:r.turmCard,lvl:S.cards[r.turmCard].lvl,star:S.cards[r.turmCard].star})}<div><p class="eyebrow">Aus dem Spiegel${r.turmHolo?' · 🌈 Holo':''}</p><h3>${CARD[r.turmCard].n}</h3><p class="muted">Eine Spiegelbruch-Karte gehört jetzt dir.</p></div></div>`;
  if(r.evBack) lines+=`<p class="r-line">🏆 Event geschafft! Kartenrücken „${r.evBack}“ freigeschaltet.</p>`;
  if(r.epTheme) lines+=`<p class="r-line">🏆 Neuer Spieltisch „${r.epTheme}“ im Laden.</p>`;
  if(r.epBack) lines+=`<p class="r-line">🏆 Folge geschafft! Kartenrücken „${r.epBack}“ freigeschaltet.</p>`;
  if(r.turmBack) lines+=`<p class="r-line">🏆 Turmspitze erreicht! Kartenrücken „Spiegelbruch“ freigeschaltet.</p>`;
  if(r.champ) lines+=`<p class="r-line">🏆 Kartenrücken „Champion“ freigeschaltet!</p>`;
  if(r.demo) lines+=`<p class="r-line">Abstieg in die ${r.demo}</p><p class="muted">Du startest in der Mitte der Liga.</p>`;
  if(r.xp) lines+=`<p class="r-line"><span class="xpi">EP</span>+${r.xp} Erfahrung${r.lvup?` <small>Level ${r.lvup} erreicht!</small>`:''}</p>`;
  if(r.chests.length) lines+=`<p class="r-line"><img src="bilder/truhe-${r.chests[r.chests.length-1]}.png" alt="" width="34" height="34">${r.chests.map(t=>CHESTS[t].n).join(' und ')} <small>liegt im Laden</small></p>`;
  if(r.setOpen) lines+=`<p class="muted">Alle Karten des Sets ${SETS[r.setOpen].n} liegen jetzt in Truhen. Heroische Gefechte sind freigeschaltet.</p>`;
  const un=r.unlock?`<div class="unlock">${cardHTML({id:r.unlock,lvl:1,star:1})}<div><p class="eyebrow">Neue Karte freigeschaltet</p><h3>${CARD[r.unlock].n}</h3><p class="muted">Sie liegt jetzt in deiner Sammlung und kann ab sofort in Truhen auftauchen.</p></div></div>`:'';
  const showStars=r.win&&!arena;
  if(r.lose) return loseHTML();
  return `<div class="result" role="dialog" aria-modal="true"><div class="r-box"><p class="eyebrow">${ctx.title}</p>
  <h2 class="r-h ${r.win?'win':'lose'}">${r.win?'Sieg':'Niederlage'}</h2>${arena?`<p class="muted">gegen ${ctx.opp}</p>`:''}${showStars?starsHTML(r.stars,'big'):''}
  ${showStars?`<p class="muted">${r.stars===3?'Alle drei Karten stehen noch.':r.stars===2?'Zwei Karten stehen noch.':'Nur eine Karte steht noch, oder keine.'}</p>`:''}
  <div class="r-lines">${lines}</div>${un}
  ${r.win?'':'<p class="muted">Sieh dir das gegnerische Deck an und achte auf die Elemente. Leveln kannst du unter „Deck“.</p>'}
  <div class="row-btns">${ctx.mode==='heraus'?`<button class="btn" data-act="leave">Zur Arena</button>${(chState().prog[ctx.w.rid]||0)<3?`<button class="btn primary" data-act="chNext">${r.win?'Nächster Kampf':'Nochmal'}</button>`:''}`:arena?'<button class="btn" data-act="leave">Zur Arena</button><button class="btn primary" data-act="nextduel">Nächstes Duell</button>':ctx.mode==='turm'?`<button class="btn" data-act="leave">Zum Turm</button>${r.win&&ctx.fl<TURM_N&&turm().fl>=ctx.fl?`<button class="btn primary" data-act="turmNext">Nächstes Stockwerk</button>`:`<button class="btn primary" data-act="again">Nochmal</button>`}`:`<button class="btn" data-act="again">Nochmal</button><button class="btn primary" data-act="leave">${ctx.mode==='event'?'Zum Event':'Zur Kampagne'}</button>`}</div></div></div>`;
}
/* Gefecht 8 in Folge 3: Niederlage ohne „Nochmal“. Es geht mit der Zwischensequenz weiter. */
function loseHTML(){
  return `<div class="result" role="dialog" aria-modal="true"><div class="r-box"><p class="eyebrow">${ctx.title}</p>
  <h2 class="r-h lose">Niederlage</h2><p class="muted">Es sind zu viele. Aus allen Türen kommen Schaffner, und die Lichter gehen aus.</p>
  <div class="row-btns"><button class="btn" disabled aria-disabled="true">Nochmal</button><button class="btn primary" data-act="loseGo">Weiter …</button></div></div></div>`;
}
function battleShell(){
  $('#b-root').innerHTML=`<div class="b-top"><button data-act="giveup" id="b-giveup">Aufgeben</button><b>${ctx.title}</b><button data-act="speed" id="b-speed" aria-label="Tempo ändern">Tempo ${S.speed}×</button></div>
  <div id="b-dyn"></div><div id="b-tip"></div><div id="b-result"></div>`;
}
function renderBattle(){
  const adv=(s,l)=>{ const c=B[s].lanes[l], o=B[other(s)].lanes[l]; if(!c||!o||(c.k.flug&&!o.k.flug)||!strongVs(c,o)) return ''; return `<span class="adv" title="Elementvorteil">×${strongMult(c)}</span>`; };
  /* Im Gefecht, das man verlieren muss, sieht man die Werte der Gegner nicht. */
  const q=(s,h)=>s==='e'&&B.lose?h.replace(/<span class="atk([^"]*)">[^<]*<\/span>/,'<span class="atk$1">???</span>').replace(/<span class="hp([^"]*)">[^<]*<\/span>/,'<span class="hp$1">???</span>'):h;
  const slot=(s,l)=>{ const c=B[s].lanes[l]; return `<span class="slot" data-s="${s}" data-l="${l}" data-info="${s}:${l}">${c?q(s,cardHTML(c)):''}${adv(s,l)}</span>`; };
  $('#b-dyn').innerHTML=`<div class="pilebar">${heroHTML('e')}${pileHTML('e')}</div>
  <div class="board"><div class="row">${[0,1,2].map(l=>slot('e',l)).join('')}</div><div class="midline">Runde ${Math.max(1,B.round)}</div><div class="row">${[0,1,2].map(l=>slot('p',l)).join('')}</div></div>
  <div class="pilebar">${heroHTML('p')}${pileHTML('p')}</div>
  <p class="info" id="b-info" aria-live="polite">${infoText()}</p><button class="b-log" data-act="battleLog" title="Kampfprotokoll" aria-label="Kampfprotokoll öffnen">☰</button>`;
  $('#b-result').innerHTML=result?resultHTML():'';
}
function cardEl(s,l){ return document.querySelector(`#b-root .slot[data-s="${s}"][data-l="${l}"] .card`); }
function slotEl(s,l){ return document.querySelector(`#b-root .slot[data-s="${s}"][data-l="${l}"]`); }
function ghosts(){ const g={}; if(skip) return g; document.querySelectorAll('#b-root .slot .card').forEach(el=>{ const p=el.parentElement; g[p.dataset.s+p.dataset.l]=el.outerHTML; }); return g; }
function floatAt(el,txt,cls){
  if(!el) return; const r=el.getBoundingClientRect(), f=document.createElement('span');
  f.className='float '+cls; f.textContent=txt; f.style.left=(r.left+r.width/2)+'px'; f.style.top=(r.top+r.height/2)+'px';
  $('#fx').appendChild(f); setTimeout(()=>f.remove(),900);
}
async function tip(key){
  if(!S.tut||skip||S.tipSeen[key]||!TIPS[key]) return;
  S.tipSeen[key]=1; if(Object.keys(TIPS).every(k=>S.tipSeen[k])) S.tut=false; persist();
  $('#b-tip').innerHTML=`<div class="tip" role="dialog" aria-live="polite"><b>Kurz erklärt</b><span>${TIPS[key]}</span><button class="btn" data-act="tipOk">Verstanden</button></div>`;
  await new Promise(r=>tipDone=r); $('#b-tip').innerHTML='';
}
function count(ev){
  ev.forEach(e=>{
    if(e.t==='enter'&&e.s==='p') track('field:'+CARD[B.p.lanes[e.l]?.id||'funkenwicht'].set);
    else if(e.t==='die'&&e.s==='e') track('kill');
    else if(e.t==='hit'&&e.st&&e.s==='e') track('strong');
  });
}
/* Zeigt die Ereignisse eines Schritts. Gefallene Karten werden als „Geist“ kurz zurückgelegt, damit man den Treffer sieht. */
async function anim(ev,g){
  count(ev);
  if(skip) return;
  const died=new Set(ev.filter(e=>e.t==='die').map(e=>e.s+e.l)), entered=new Set();
  const ghostIn=(s,l)=>{ const k=s+l; let el=cardEl(s,l); if((!el||entered.has(k))&&died.has(k)&&g&&g[k]){ const sl=slotEl(s,l); sl.innerHTML=g[k]; el=sl.querySelector('.card'); } return el; };
  for(const e of ev){
    if(skip) return;
    const txt=narrate(e); if(txt) setInfo(txt);
    if(e.t==='round'){ const m=document.querySelector('#b-root .midline'); if(m) m.textContent='Runde '+e.r; await wait(T()*.5); }
    else if(e.t==='enter'){ entered.add(e.s+e.l); if(died.has(e.s+e.l)) continue; renderBattle(); const el=cardEl(e.s,e.l); el&&el.classList.add('pop'); sfx('place'); await wait(T()*.7); }
    else if(e.t==='miss'){ const el=cardEl(e.s,e.l); el&&floatAt(el,'daneben'); await wait(T()*.35); }
    else if(e.t==='skill'){ const el=cardEl(e.s,e.l); el&&el.classList.add('buff'); sfx('skill'); await wait(T()*.5); }
    else if(e.t==='clash'){ const a=cardEl('p',e.l), b=cardEl('e',e.l); a&&a.classList.add(e.fly.p?'swoop-up':'lunge-up'); { const v=a&&a.querySelector('video.anim'); if(v){ try{ v.play().catch(()=>{}); clearTimeout(v._t); v._t=setTimeout(()=>v.pause(),2500); }catch(x){} } } b&&b.classList.add(e.fly.e?'swoop-dn':'lunge-dn'); await wait(T()*(e.fly.p||e.fly.e?.75:.45)); }
    else if(e.t==='hit'){ const el=ghostIn(e.s,e.l); if(el){ el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); const hp=el.querySelector('.hp'); if(hp){ hp.textContent=B.lose&&e.s==='e'?'???':e.h!=null?e.h:Math.max(0,+hp.textContent-e.d); hp.classList.add('hurt'); } } sfx(e.st?'crit':'hit'); burstAt(el||slotEl(e.s,e.l),e.st?1.6:1); floatAt(el||slotEl(e.s,e.l),(e.d>0?'−'+e.d:'0')+(e.st?'!':''),e.st?'crit':'dmg'); await wait(T()*.7); if(e.st&&e.s==='e') await tip('strong'); }
    else if(e.t==='die'){ const el=ghostIn(e.s,e.l); if(el){ el.classList.add('dying'); } sfx('die'); await wait(T()*.6); }
    else if(e.t==='hero'){ const h=$('#hero-'+e.s); if(h){ h.classList.add('flash'); const n=h.querySelector('.hpnum'); n.textContent=B[e.s].hp; h.querySelector('.hpbar i').style.width=Math.max(0,B[e.s].hp/B[e.s].maxHp*100)+'%'; floatAt(n,'−'+e.d,'dmg'); } sfx('hero'); await wait(T()*.7); if(e.why==='leer') await tip('hero'); }
    else if(e.t==='heal'){ const el=cardEl(e.s,e.l); if(el){ floatAt(el,'+'+e.d,'heal'); const hp=el.querySelector('.hp'); if(hp) hp.textContent=B.lose&&e.s==='e'?'???':e.h!=null?e.h:+hp.textContent+e.d; } sfx('heal'); await wait(T()*.45); }
    else if(e.t==='revive'){ const el=ghostIn(e.s,e.l); if(el){ el.classList.remove('dying'); floatAt(el,'+'+e.h,'heal'); const hp=el.querySelector('.hp'); if(hp){ hp.textContent=B.lose&&e.s==='e'?'???':e.h; } } sfx('heal'); await wait(T()*.6); }
    else if(e.t==='heroheal'){ const h=$('#hero-'+e.s); h&&floatAt(h.querySelector('.hpnum'),'+'+e.d,'heal'); sfx('heal'); await wait(T()*.45); }
    else if(e.t==='buff'){ const el=cardEl(e.s,e.l); if(el){ el.classList.add('buff'); floatAt(el,'+'+e.d,'buffn'); if(e.wn){ const cd=el; let wb=cd&&cd.querySelector('.wutb'); if(cd&&!wb){ wb=document.createElement('span'); wb.className='wutb'; cd.appendChild(wb); } if(wb){ wb.textContent='Wut '+e.wn; wb.title='Wut: +'+e.wn*10+' % Angriff'; wb.classList.toggle('max',e.wn>=WUT_MAX); } } const at=el.querySelector('.atk'); if(at){ at.textContent=B.lose&&e.s==='e'?'???':+at.textContent+e.d; at.classList.add('up'); } } await wait(T()*.45); }
  }
  renderBattle(); await wait(T()*.35);
}
async function runBattle(id){
  setInfo('Beide Seiten legen drei Karten aufs Feld.'); renderBattle(); await wait(T()*.8);
  await tip('start');
  let guard=0;
  while(aliveB(id)&&!B.over&&guard++<80){
    await anim(roundStart(B),ghosts()); if(!aliveB(id)||B.over) break;
    for(let l=0;l<LANES;l++){ const g=ghosts(), ev=fightLane(B,l); if(ev.length){ await anim(ev,g); if(B&&B.round===1&&l===0) await tip('clash'); } if(!aliveB(id)||B.over) break; }
  }
  if(aliveB(id)&&!B.over){ B.over='e'; }
  if(aliveB(id)) finish();
}

/* ====== Seltenheitsregel & Bedingungen ====== */
function condText(c){ return c.t==='card'?`${CARD[c.id].n} muss mitkämpfen`:c.t==='cat'?`Mindestens ${c.n} ${CATS[c.c]}karten`:c.t==='set'?`Mindestens ${c.n} Karten aus ${SETS[c.s].n}`:c.t==='max'?`Höchstens ${c.n} Karten im Deck`:c.r>=3?'Kein Diamant':c.r===2?'Nur Bronze und Silber':'Nur Bronze'; }
function condMatch(c,id){ const d=CARD[id]; return c.t==='cat'?d.cat===c.c:c.t==='set'?d.set===c.s:false; }
function cardVal(id){ return CARD[id].r*1000+(S.cards[id]?S.cards[id].lvl*10+S.cards[id].star:0); }
/* Prüft ein Deck gegen Bedingungen. Ergebnis: geliehene Karten und Hinweise, die erst behoben werden müssen. */
function condCheck(cs,ids){
  const lend=[], block=[], d=ids.slice();
  cs.forEach(c=>{
    if(c.t==='card'){ if(d.includes(c.id)) return; if(S.cards[c.id]) block.push(`Lege ${CARD[c.id].n} ins Deck.`); else if(!lend.includes(c.id)) lend.push(c.id); }
    else if(c.t==='cat'||c.t==='set'){ const have=d.concat(lend).filter(id=>condMatch(c,id)).length; if(have>=c.n) return;
      const own=Object.keys(S.cards).filter(id=>CARD[id]&&!d.includes(id)&&condMatch(c,id));
      if(own.length) { block.push(`Lege noch ${Math.min(own.length,c.n-have)} ${c.t==='cat'?CATS[c.c]+'karte(n)':'Karte(n) aus '+SETS[c.s].n} ins Deck.`); return; }
      const pool=BASE.filter(x=>condMatch(c,x.id)&&!d.includes(x.id)&&!lend.includes(x.id)&&!SETS[x.set].foe).sort((a,b)=>a.r-b.r);
      for(let k=have;k<c.n&&pool.length;k++) lend.push(pool.shift().id); }
  });
  const all=d.concat(lend), mx=Math.min(DECK_MAX,...cs.filter(c=>c.t==='max').map(c=>c.n));
  if(all.length>mx) block.push(lend.length?`Mach Platz: ${lend.length} Leihkarte(n) kommen dazu, erlaubt sind ${mx} Karten.`:`Höchstens ${mx} Karten erlaubt.`);
  cs.filter(c=>c.t==='nor').forEach(c=>{ if(all.some(id=>CARD[id].r>=c.r)) block.push(condText(c)+'.'); });
  if(!rarOk(all)) block.push('Zu viele seltene Karten: höchstens 1 Diamant, 3 Gold oder Diamant, 6 ab Silber.');
  return {lend,block};
}
/* Baut das aktuelle Deck so um, dass Regel und Bedingungen passen. */
function autoFit(cs){
  let d=deck().slice(); const must=new Set();
  cs.forEach(c=>{ if(c.t==='card'&&S.cards[c.id]){ if(!d.includes(c.id)) d.unshift(c.id); must.add(c.id); }
    if(c.t==='cat'||c.t==='set'){ d.filter(id=>condMatch(c,id)).sort((a,b)=>cardVal(b)-cardVal(a)).slice(0,c.n).forEach(id=>must.add(id));
      const own=Object.keys(S.cards).filter(id=>CARD[id]&&!d.includes(id)&&condMatch(c,id)).sort((a,b)=>cardVal(b)-cardVal(a));
      while(d.filter(id=>condMatch(c,id)).length<c.n&&own.length){ const id=own.shift(); d.push(id); must.add(id); } }
    if(c.t==='nor') d=d.filter(id=>CARD[id].r<c.r||must.has(id)); });
  const weakest=list=>list.filter(id=>!must.has(id)).sort((a,b)=>cardVal(a)-cardVal(b))[0];
  for(let g=0;g<40;g++){ const {lend}=condCheck(cs,d), all=d.concat(lend), mx=Math.min(DECK_MAX,...cs.filter(c=>c.t==='max').map(c=>c.n));
    let drop=null; const n=rarCounts(all);
    for(let k=0;k<RAR_CAP.length&&!drop;k++) if(n[k]>RAR_CAP[k][1]) drop=weakest(d.filter(id=>CARD[id].r>=RAR_CAP[k][0]));
    if(!drop&&all.length>mx) drop=weakest(d);
    if(!drop) break; d=d.filter(id=>id!==drop); }
  /* Auffüllen mit den besten Karten, die noch passen. */
  const mx=Math.min(DECK_MAX,...cs.filter(c=>c.t==='max').map(c=>c.n));
  Object.keys(S.cards).filter(id=>CARD[id]&&!d.includes(id)).sort((a,b)=>cardVal(b)-cardVal(a)).forEach(id=>{ const {lend}=condCheck(cs,d.concat(id)); const all=d.concat(id,lend);
    if(all.length<=mx&&rarOk(all)&&!cs.some(c=>c.t==='nor'&&CARD[id].r>=c.r)) d.push(id); });
  S.decks[S.di]=d.slice(0,DECK_MAX); persist();
}
function lendObjs(ids){ const l=deckLim().l; return ids.map(id=>{ const lvl=l, star=Math.min(MAXSTAR,Math.ceil(lvl/5)); return {id,lvl,star,lend:1}; }); }
let pendingFight=null;
function deckCap(cs){ return Math.min(DECK_MAX,...(cs||[]).filter(c=>c.t==='max').map(c=>c.n)); }
/* Wie viele eigene Karten passen noch ins Deck (Platz, Seltenheitsregel, Bedingungen)? */
function deckRoom(cs,lend){ const d=deck(), all=d.concat(lend||[]), free=deckCap(cs)-all.length; if(free<=0) return 0;
  return Math.min(free,Object.keys(S.cards).filter(id=>CARD[id]&&!d.includes(id)&&rarRoom(all,CARD[id].r)&&!(cs||[]).some(c=>c.t==='nor'&&CARD[id].r>=c.r)).length); }
function sheetBlock(c,cs,res){ pendingFight=c;
  openSheet(`<p class="eyebrow">${c.mode==='kampagne'?'Bedingungen für dieses Gefecht':'Deck passt nicht'}</p><h2>Dein Deck passt noch nicht</h2>
  ${cs.length?`<ul class="conds">${cs.map(x=>`<li>${condText(x)}</li>`).join('')}</ul>`:''}
  <ul class="rew">${res.block.map(t=>`<li>${t}</li>`).join('')}</ul>${res.lend.length?`<p class="muted">Geliehen für diesen Kampf: ${res.lend.map(id=>CARD[id].n).join(', ')}</p>`:''}
  <div class="row-btns"><button class="btn" data-act="toDeck">Zum Deck</button><button class="btn primary" data-act="autoFit">Automatisch anpassen</button></div>`); }
const HAZ_CHANCE=.2, CAT_N={feuer:'Feuer',wasser:'Wasser',erde:'Erde',schatten:'Schatten',licht:'Licht'};
function hazBanner(id){ const h=HAZ[id], mine=B.p.pile.concat(B.p.lanes).filter(c=>c&&!c.hf).length, tot=B.p.pile.concat(B.p.lanes).filter(Boolean).length;
  const el=document.createElement('div'); el.className='hazban'; el.innerHTML=`<b>⚠️ Gebietsschwierigkeit: ${h.n}</b><span>${h.d}</span><small>${h.imm.length?`Verschont: ${h.imm.map(x=>CAT_N[x]).join(', ')} · deine verschonten Karten: ${mine} von ${tot}`:'Trifft alle Elemente unterschiedlich.'}${CAT_N[STRONG[h.e]]&&!h.imm.includes(STRONG[h.e])?` · ${CAT_N[STRONG[h.e]]} trifft es härter`:''}</small>`;
  el.onclick=()=>el.remove(); $('#battle').appendChild(el); sfx('skill'); setTimeout(()=>el.classList.add('out'),3800); setTimeout(()=>el.remove(),4400); }
function startBattle(c){
  if(c.mode!=='heraus'&&deck().length<DECK_MIN){ toast(`Dein Deck braucht mindestens ${DECK_MIN} Karten.`); tab='deck'; render(); return; }
  let lendD=[];
  if(c.mode!=='heraus'){ const cs=c.mode==='kampagne'?stageCond(c.stage,c.hero):[], res=condCheck(cs,deck());
    if(res.block.length){ sheetBlock(c,cs,res); return; } lendD=lendObjs(res.lend);
    if(!c.okSmall&&deckRoom(cs,res.lend)>0){ pendingFight=c; const n=deck().length+res.lend.length, mx=deckCap(cs);
      openSheet(`<h2>Dein Deck ist nicht voll</h2><p class="muted">Im Deck sind ${n} von ${mx} möglichen Karten${res.lend.length?` (davon ${res.lend.length} geliehen)`:''}. Du hast noch passende Karten, die mitkämpfen könnten.</p>
      <div class="row-btns"><button class="btn" data-act="fightSmall">Trotzdem kämpfen</button><button class="btn" data-act="toDeck">Zum Deck</button><button class="btn primary" data-act="fillDeck">Auffüllen</button></div>`); return; } }
  closeSheet(); c.back=foeBack(c); ctx=c; result=null; infoCard=null; narr=''; narrLog=[]; skip=false; forfeit=false;
  c.lose=c.mode==='kampagne'&&!c.hero&&c.stage.id===LOSE_STAGE&&!S.stars[LOSE_STAGE];
  B= c.mode==='arena' ? newBattle(deckObjs(),rivalDeck(c.rival)) : c.mode==='heraus' ? newBattle(c.pDeck,c.eDeck) : c.mode==='event' ? newBattle(deckObjs(),evDeck(c.stage),c.stage.hp) : c.mode==='turm' ? newBattle(deckObjs(),turmDeck(c.fl)) : newBattle(deckObjs().concat(lendD),stageDeck(c.stage,c.hero).map(x=>c.lose?Object.assign(x,{boost:4}):x),stageHp(c.stage,c.hero)*(c.lose?3:1));
  if(c.lose) B.lose=1;
  /* Gebietsschwierigkeit: in jedem fünften normalen Kampagnenkampf, nie beim Endgegner oder in Story-Kämpfen mit Bedingung. */
  c.haz=null;
  if(c.mode==='kampagne'&&!c.stage.boss&&c.stage.id!==LOSE_STAGE&&!(STAGE_COND[c.stage.id]||[]).length&&AREA_HAZ[c.stage.area]&&Math.random()<HAZ_CHANCE){ const L=AREA_HAZ[c.stage.area]; c.haz=L[Math.floor(Math.random()*L.length)]; applyHaz(B,c.haz); }
  if(c.mode==='heraus'){ const R=c.rule; if(R.noHero){ B.p.hp=B.p.maxHp=Math.round(B.p.maxHp*.3); } if(R.eShield) B.e.pile.concat(B.e.lanes).forEach(x=>{ if(x) x.k.schild=(x.k.schild||0)+1; }); if(R.decay) B.decay=R.decay; }
  $('#battle').hidden=false; $('#battle').dataset.haz=c.haz?HAZ[c.haz].e:''; if(FXC.cv) fxSize(); battleShell(); renderBattle(); if(c.haz) hazBanner(c.haz);
  { const mc=c.mode==='event'&&S.ev&&S.ev.set==='weihnacht'?'xmaskampf':((c.mode==='kampagne'||c.mode==='event')&&c.stage.boss)||(c.mode==='turm'&&c.fl===TURM_N)?'endgegner':'kampf'; music(mc,curCat!==mc); }
  { const id=++battleId; if(c.haz) setTimeout(()=>{ if(battleId===id) runBattle(id); },2200); else runBattle(id); }
}

/* ====== Bossauftritt vor Endgegner-Kämpfen ====== */
let BI=null;
function bossIntro(st,hero,then){
  const b=BASE.find(c=>c.set===st.set&&c.r===3), A=AREAS[st.area], line=((DLG[st.id]||[]).find(l=>l[0]==='g')||[])[1]||'';
  const el=$('#bossin'); el.hidden=false;
  el.innerHTML=`<div class="bi-bg" style="background-image:url(bilder/${A.img}.jpg)"></div><div class="bi-in"><p class="eyebrow">${A.n}${hero?' · Heroisch':''}</p>${heroImg(b.id,'bi-pt')}<h1>${CARD[b.id].n}</h1>${line?`<p class="bi-line">„${esc(kb(line))}“</p>`:''}</div><button class="sq-skip" data-act="bossSkip">Weiter</button>`;
  music('endgegner',true); setTimeout(()=>sfx('hero'),650);
  setTimeout(()=>{ document.body.classList.remove('quake'); void document.body.offsetWidth; document.body.classList.add('quake'); setTimeout(()=>document.body.classList.remove('quake'),600); },650);
  let fin=false; BI={done(){ if(fin) return; fin=true; clearTimeout(BI.t); el.classList.add('out'); setTimeout(()=>{ el.hidden=true; el.classList.remove('out'); el.innerHTML=''; BI=null; then(); },350); }};
  BI.t=setTimeout(()=>BI&&BI.done(),Math.max(3800,line.length*70));
}
function startDuel(seed){ const r=S.table.rivals.find(x=>x.s===seed)||byDist()[0]; startBattle({mode:'arena',rival:r,title:'Arena · '+LEAGUES[S.table.lg].n,opp:r.n}); }
function stageDialog(st,hero){
  const lines=DLG[st.id]||[];
  openSheet(`<p class="eyebrow">${AREAS[st.area].n} · Gefecht ${st.i+1}${hero?' · Heroisch':''}</p><h2>${st.n}</h2><div class="dlg">${lines.map(([w,t])=>w==='g'?`<div class="line">${foeAv(st)}<div class="bubble"><b>${st.n}</b>${kb(t)}</div></div>`:`<div class="line p"><div class="bubble"><b>${esc(S.name)}</b>${kb(t)}</div>${heroImg(S.hero)}</div>`).join('')}</div>
  <div class="row-btns"><button class="btn" data-act="close">Zurück</button><button class="btn" data-act="deckForStage" data-id="${st.id}${hero?'h':''}">Deck anpassen</button><button class="btn primary" data-act="fightGo" data-id="${st.id}${hero?'h':''}">Kampf beginnen</button></div>`);
}
function startStage(id,hero){ const st=STAGES.find(s=>s.id===id); if(!st||!isOpen(st)) return; if(deck().length<DECK_MIN){ startBattle({}); return; } stageDialog(st,hero); }
function finish(){
  const win=B.over==='p', r={win,gold:0,chests:[],items:[]};
  if(!forfeit){ S.stat.fights++; S.stat.kills+=B.e.lost||0; }
  const xpBefore=S.plvl;
  if(win){ r.stars=stars(B); track('win'); S.wins++; if(new Set(deckObjs().map(c=>CARD[c.id].cat)).size===1) track('mono'); if(ctx.mode==='kampagne'&&r.stars===3){ track('three'); S.flags.three=1; } const lv=setLevels(deckObjs()); if(Object.values(lv).some(v=>v>=1)) S.flags.set3=1; if(Object.values(lv).some(v=>v>=2)) S.flags.set6=1; }
  if(ctx.mode==='kampagne'){
    const st=ctx.stage;
    if(win){
      /* Grundbelohnung: Gold + 1 Gegenstand (immer). Erstmals 2 Sterne: +1 Gegenstand. Erstmals 3 Sterne: +Gold. */
      const H=!!ctx.hero, store=H?S.hstars:S.stars, prev=store[st.id]||0, it=stageItem(st,H), g=Math.round(st.gold*(H?HERO_GOLD:1));
      r.gold=g; r.items=[Object.assign({},it)];
      if(r.stars>=2&&prev<2){ r.items.push(Object.assign({},it)); r.star2=it; }
      if(r.stars>=3&&prev<3){ r.bonus=Math.round(g*.5); r.gold+=r.bonus; }
      r.xp=XP.win+XP.star*Math.max(0,r.stars-prev); if(H) track('heroWin');
      if(r.stars>prev) store[st.id]=r.stars;
      /* Alle 16 Gefechte eines Gebiets heroisch mit 3 Sternen: das Gegner-Set gehört dir. */
      if(H){ const A=AREAS[st.area], all=STAGES.filter(x=>x.area===st.area).every(x=>S.hstars[x.id]===3);
        if(all&&!S.foeSets.includes(A.foe)){ S.foeSets.push(A.foe); BASE.filter(c=>c.set===A.foe).forEach(c=>{ if(!S.cards[c.id]) S.cards[c.id]={lvl:1,star:1,dup:0}; }); r.foeSet=SETS[A.foe].n;
          (A.heroSkin||[]).forEach(([id,v])=>{ if(!ownSkins(id).includes(v)){ S.skins[id]=ownSkins(id).concat(v).sort(); S.skinOn[id]=v; (S.skinNew=S.skinNew||{})[id]=1; r.foeSkin=CARD[id].n; } }); } }
      if(!H&&!prev){
        if(st.unlock){ if(!S.unlocked.includes(st.unlock)) S.unlocked.push(st.unlock); if(!S.cards[st.unlock]) S.cards[st.unlock]={lvl:1,star:1,dup:0}; r.unlock=st.unlock; }
        if(st.boss){ if(!S.setsOpen.includes(st.set)) S.setsOpen.push(st.set); r.setOpen=st.set; r.chests.push('gold'); r.src='kampagne'; S.gems+=GEM_BOSS; r.gems=GEM_BOSS; if(giveBack(EP_BACK[st.area])) r.epBack=BACKS[EP_BACK[st.area]].n; const th=EP_THEME[st.area]; if(th&&!S.themes.includes(th)){ S.themes.push(th); r.epTheme=THEMES[th].n; } }
      }
      const m={}; r.items.forEach(x=>{ const k=x.cat+x.q; if(m[k]) m[k].n+=x.n; else m[k]=Object.assign({},x); }); r.items=Object.values(m);
    }else{ r.gold=forfeit?0:5; r.xp=forfeit?0:XP.lose; if(ctx.lose) r.lose=1; }
  }else if(ctx.mode==='event'){
    const E=ev(), st=ctx.stage;
    if(win&&E.day===ctx.day){ const prev=E.st[st.k]||0, n=Math.max(0,r.stars-prev); track('evWin'); if(r.stars===3) track('evThree');
      if(!S.evPlayed.includes(E.set)) S.evPlayed.push(E.set);
      if(st.k===4*EV_PER-1&&!S.evDone.includes(E.set)){ S.evDone.push(E.set); if(giveBack(evBackKey(E.set))) r.evBack=BACKS[evBackKey(E.set)].n; }
      if(n){ E.pts[st.tier]+=n; E.st[st.k]=r.stars; r.evPts={tier:st.tier,n}; }
      else{ /* Wiederholung: 1 Bronze, Bosse dreimal am Tag 1 Silber. */ E.rep=E.rep||{}; const k=st.k, used=E.rep[k]||0, t=st.boss&&used<3?1:0; if(st.boss) E.rep[k]=used+1; E.pts[t]++; r.evPts={tier:t,n:1,rep:1}; }
      r.xp=XP.win+XP.star*n; }
    else{ r.xp=forfeit?0:XP.lose; if(win) r.evOld=1; }
  }else if(ctx.mode==='turm'){
    const T=turm(), f=ctx.fl;
    if(win){ r.xp=XP.win+XP.star*r.stars; r.gold=40+f*10;
      if(f===T.fl+1){ T.fl=f; const rw=turmRew(f);
        if(rw){ const pool=BASE.filter(c=>c.set==='spiegelbruch'&&c.r===rw.r), fresh=pool.filter(c=>!S.cards[c.id]), id=(fresh.length?fresh:pool)[Math.floor(Math.random()*(fresh.length||pool.length))].id;
          const g=grant(id,false); r.turmCard=id; r.turmHolo=g.holo; if(!S.stat.best||CARD[id].r>CARD[S.stat.best].r) S.stat.best=id; }
        if(f===TURM_N){ T.done=true; if(giveBack('spiegelbruch')) r.turmBack=1; r.gems=(r.gems||0)+GEM_BOSS; S.gems+=GEM_BOSS; } }
      r.turm=`Stockwerk ${T.fl} von ${TURM_N} geschafft`; }
    else{ r.gold=forfeit?0:5; r.xp=forfeit?0:XP.lose; }
  }else if(ctx.mode==='heraus'){
    const ch=chState(), w=ctx.w; r.chal=`${txt(ctx.rule.n,w.p)} · Kampf ${ctx.k+1} von 3`;
    if(win&&(ch.prog[w.rid]||0)===ctx.k){ ch.prog[w.rid]=ctx.k+1; r.gold=20+10*ctx.k; r.xp=XP.win;
      if(ctx.k+1===3){ r.chests.push('silber'); r.src='heraus'; r.chalDone=1; if(!ch.all&&weekRules().every(x=>(ch.prog[x.rid]||0)>=3)){ ch.all=1; r.chests.push('gold'); r.chalAll=1; } } }
    else{ r.gold=forfeit?0:5; r.xp=forfeit?0:XP.lose; }
  }else{
    const rv=ctx.rival, lg=S.table.lg, d=trophyDelta(S.tr,rv.t,win), before=S.tr;
    S.tr=Math.max(0,S.tr+d); r.tr=S.tr-before;
    /* Abstieg: Wer unter die Liga fällt, startet in der Mitte der Liga darunter. */
    if(!win&&lg>0&&S.tr<LEAGUES[lg].lo){ const L=LEAGUES[lg-1]; S.tr=Math.round(L.lo+(LEAGUES[lg].lo-L.lo)*.5); r.tr=S.tr-before; r.demo=L.n; S.table=mkTable(lg-1); }
    r.xp=win?XP.arena:forfeit?0:XP.lose; if(!forfeit) track('arenaFight');
    if(win){ track('arenaWin'); S.aw++; r.gold=20+lg*5; rv.t=Math.max(LEAGUES[lg].lo,rv.t-Math.round(d/2)); if(S.aw%WIN_CHEST_EVERY===0) r.chests.push('holz'); r.src='arena'; }
    else{ S.al++; r.gold=forfeit?0:5; rv.t+=Math.round(-d/2); }
    drift(rv);
    const now=leagueOf(S.tr);
    if(now>lg){ S.table=mkTable(now); r.promo=LEAGUES[now].n; S.seasonBest=Math.max(S.seasonBest,now); if(now>S.league){ S.league=now; S.gems+=GEM_PROMO; r.gems=GEM_PROMO; r.chests.push('gold'); if(now>=4&&!S.backs.includes('champion')){ champCheck(); r.champ=1; } } }
  }
  addXp(r.xp||0); if(S.plvl>xpBefore) r.lvup=S.plvl;
  if(ctx.mode==='arena') r.src='arena'; giveItems(r.items); r.chests.forEach(t=>S.chests.push(r.src?{type:t,src:r.src}:{type:t}));
  addGold(r.gold); persist(); result=r; skip=false; renderBattle();
  stopMusic(); jingle(r.promo?'aufstieg':win?'sieg':'niederlage',true);
}
function leaveBattle(){ setTimeout(flushAch,300); setTimeout(()=>{ if(evPend.length){ toast(evPend.join(' · ')); evPend=[]; } },900); setTimeout(showLvUp,400); B=null; battleId++; result=null; skip=false; $('#b-tip').innerHTML=''; $('#battle').hidden=true; $('#fx').innerHTML=''; if(FXC.cv) fxSize(); render(); music(tabMusic()); }

/* ====== Bedienung ====== */
const ACT={
  tab(id,el){ tab=el.dataset.tab; sfx('tap'); render(); $('#view').scrollTop=0; music(tabMusic()); },
  mute(){ S.muted=!S.muted; persist(); applyVol(); render(); },
  settings(){ sfx('tap'); sheetSettings(); },
  stage(id){ sfx('tap'); sheetStage(+id); },
  fight(id){ startStage(+id,false); },
  mapGo(id){ const a=+id; if(!areaKnown(a)) return; if(a>mapArea&&!areaDone(mapArea)) return; mapArea=a; sfx('flip'); render(); },
  seqNext(){ seqNext(); }, seqSkip(){ seqEnd(); },
  replaySeq(id){ playSeq(id); }, replayStory(id){ const a=+id; if(SQ||!areaKnown(a)) return; playChain(areaStory(a)); },
  fightHero(id){ startStage(+id,true); },
  fightGo(id,el,small){ const hero=String(id).endsWith('h'), st=STAGES.find(s=>s.id===parseInt(id)); const go=()=>startBattle({mode:'kampagne',stage:st,hero,title:`${st.n}${hero?' · Heroisch':''}`,opp:st.n,okSmall:small?1:0}); if(st.boss&&deck().length>=DECK_MIN){ closeSheet(); bossIntro(st,hero,go); } else go(); },
  bossSkip(){ if(BI) BI.done(); },
  rival(id){ sfx('tap'); sheetRival(+id); },
  duel(id){ startDuel(+id); },
  nextduel(){ startDuel(byDist()[0].s); },
  card(id){ sfx('tap'); sheetCard(id); },
  fcat(id){ fCat=id; render(); },
  fset(id){ fSet=id; render(); },
  shopTab(id){ if(id==='haendler'&&shopTab!=='haendler') hdSay=''; shopTab=id; render(); },
  hdBuy(i){ const hd=haendler(), x=hd.o[+i]; if(!x||x.b) return; const c=CARD[x.id], p=HD_PRICE[c.r]; if(S.gold<p){ sfx('need'); return; }
    S.gold-=p; x.b=1; hdSay=hd.o.every(y=>y.b)?HD_SOLD:HD_BUY[Math.floor(Math.random()*HD_BUY.length)]; const r=grant(x.id,false); track('hdBuy'); persist(); render(); sfx('up');
    toast(r.kind==='neu'?`${c.n} gehört jetzt dir.`:r.kind==='dup'?`${c.n}: eine Doppelte mehr.`:`${c.n} hat schon alle Sterne: +${r.gold} Gold zurück.`); },
  close(){ closeSheet(); },
  battleLog(){ openSheet(`<div class="sec-h"><h2>Kampfprotokoll</h2><button class="btn" data-act="close">Schließen</button></div><ol class="blog">${narrLog.length?narrLog.map(t=>`<li>${t}</li>`).join(''):'<li class="muted">Noch nichts passiert.</li>'}</ol>`); const l=document.querySelector('.blog'); if(l) l.scrollTop=l.scrollHeight; },
  tipOk(){ if(tipDone){ const f=tipDone; tipDone=null; f(); } },
  tutReset(){ S.tut=true; S.tipSeen={}; persist(); toast('Das Tutorial erscheint im nächsten Kampf.'); },
  claim(){ const d=daily(); if(d.claimed||!dailyDone()) return; d.claimed=true; S.chests.push({type:'silber'}); addXp(XP.daily); persist(); render(); toast(`Die Silbertruhe liegt jetzt im Laden. +${XP.daily} Erfahrung.`); setTimeout(showLvUp,300); },
  openOwned(id){ const i=+id, x=S.chests[i]; if(!x) return; S.chests.splice(i,1); const res=openChest(x.type,0,{src:x.src}); if(x.src) res.name=SRC_N[x.src]+'-'+CHESTS[x.type].n; persist(); render(); revealChests([{t:'',res}],()=>render()); },
  achClaim(id){ const a=ACH.find(x=>x.id===id); if(!a||S.ach[id]!==1) return; S.ach[id]=2; S.gems+=a.g; persist(); render(); sfx('coin'); },
  albumFold(id){ if(albumOpenSets.has(id)) albumOpenSets.delete(id); else albumOpenSets.add(id); render(); },
  quickWin(id){
    const H=String(id).endsWith('h'), st=STAGES.find(x=>x.id===parseInt(id)); if(!st) return; const store=H?S.hstars:S.stars;
    if(store[st.id]!==3||S.skips<1) return;
    S.skips--; const it=stageItem(st,H), g=Math.round(st.gold*(H?HERO_GOLD:1)); giveItems([it]); addGold(g); track('win'); track('three'); S.wins++; persist(); render(); sfx('coin');
    openSheet(`<p class="eyebrow">Schnellsieg${H?' · Heroisch':''}</p><h2>${st.n}</h2><p class="r-line center"><span class="coin"></span>+${g} Gold</p><div class="ichips">${itemsLine([it])}</div><p class="muted center">Noch ${S.skips} Schnellsieg-Rolle${S.skips===1?"":"n"}.</p><div class="row-btns"><button class="btn" data-act="close">Fertig</button><button class="btn primary" data-act="quickWin" data-id="${id}" ${S.skips>0?'':'disabled'}>Noch einmal</button></div>`);
  },
  albumClaim(id){ if(!allOf(id)||S.album[id]) return; S.album[id]=1; S.gems+=ALBUM_REWARD.gems; addGold(ALBUM_REWARD.gold); persist(); render(); sfx('coin'); toast(`Set ${SETS[id].n} vollständig: +${ALBUM_REWARD.gems} Glutsteine, +${ALBUM_REWARD.gold} Gold`); },
  rename(){ openSheet(`<h2>Dein Name</h2><label class="lbl" for="nameinput">Bis zu 16 Zeichen</label><input type="text" id="nameinput" maxlength="16" value="${esc(S.name)}" autocomplete="off"><div class="row-btns"><button class="btn" data-act="close">Abbrechen</button><button class="btn primary" data-act="renameYes">Speichern</button></div>`); },
  renameYes(){ const v=$('#nameinput').value.trim().slice(0,16); if(!v){ toast('Der Name darf nicht leer sein.'); return; } S.name=v; persist(); closeSheet(); render(); },
  deckSlot(id){ S.di=+id; persist(); render(); },
  deckToggle(id){ const d=deck(), i=d.indexOf(id); if(i>=0){ if(d.length<=DECK_MIN){ toast(`Ein Deck braucht mindestens ${DECK_MIN} Karten.`); return; } d.splice(i,1); } else{ if(!S.cards[id]||d.length>=DECK_MAX) return; if(!rarRoom(d,CARD[id].r)){ toast(`Kein Platz mehr für ${RAR[CARD[id].r]}karten: höchstens 1 Diamant, 3 Gold oder Diamant, 6 ab Silber.`); return; } d.push(id); } persist(); render(); sheetCard(id); sfx('place'); },
  autoFit(){ const c=pendingFight, cs=c&&c.mode==='kampagne'?stageCond(c.stage,c.hero):[]; autoFit(cs); render(); const res=condCheck(cs,deck()); if(c&&!res.block.length){ pendingFight=null; startBattle(c); } else if(c) sheetBlock(c,cs,res); },
  fightSmall(){ const c=pendingFight; if(!c) return; pendingFight=null; c.okSmall=1; startBattle(c); },
  fillDeck(){ const c=pendingFight, cs=c&&c.mode==='kampagne'?stageCond(c.stage,c.hero):[]; autoFit(cs); render(); if(c){ pendingFight=null; c.okSmall=1; startBattle(c); } },
  autoFitDeck(){ autoFit([]); render(); sfx('place'); },
  toDeck(){ deckFor=pendingFight||null; pendingFight=null; closeSheet(); tab='deck'; render(); window.scrollTo(0,0); },
  deckForStage(id){ const hero=String(id).endsWith('h'), st=STAGES.find(s=>s.id===parseInt(id)); deckFor={mode:'kampagne',stage:st,hero,title:`${st.n}${hero?' · Heroisch':''}`,opp:st.n}; closeSheet(); tab='deck'; render(); },
  deckBack(){ const c=deckFor; deckFor=null; tab=c&&c.mode==='event'?'event':c&&c.mode==='turm'?'turm':'map'; render(); if(c&&c.mode==='kampagne') stageDialog(c.stage,c.hero); },
  deckGo(){ const c=deckFor; if(!c) return; deckFor=null; c.okSmall=1; if(c.mode==='kampagne'){ tab='map'; render(); ACT.fightGo(c.stage.id+(c.hero?'h':''),null,1); } else { tab=c.mode==='event'?'event':c.mode==='turm'?'turm':'arena'; render(); startBattle(c); } },
  animSel(x){ const [id,v]=x.split(':'); if(!animOk(id)) return; if(+v){ delete S.animOff[id]; S.skinOn[id]=ANIM[id]; } else S.animOff[id]=1; persist(); render(); sheetCard(id); },
  holoSel(x){ const [id,v]=x.split(':'); if(!(S.holo||{})[id]) return; if(+v) delete S.holoOff[id]; else S.holoOff[id]=1; persist(); render(); sheetCard(id); },
  skinSel(x){ const [id,v]=x.split(':'), n=+v; if(n&&!ownSkins(id).includes(n)) return; S.skinOn[id]=n; persist(); render(); sheetCard(id); },
  saveNow(){ sheetSettings(); setTimeout(()=>{ const el=$('#savecode'); if(el) el.scrollIntoView({block:'center'}); ACT.export(); },60); },
  introToggle(){ S.introOff=!S.introOff; persist(); sfx('tap'); sheetSettings(); }, introLos(){ introLos(); }, introSkip(){ introEnde(false); },
  fxToggle(){ S.fxOff=!S.fxOff; persist(); ambApply(); sheetSettings(); },
  levelUp(id){ if(!canLevel(id)) return; const o=S.cards[id], d=CARD[id], c=lvlCost(o.lvl); S.items[d.cat][d.r]-=c.n; S.gold-=c.g; o.lvl++; track('lvl:'+d.cat); persist(); render(); sheetCard(id); sfx('up'); },
  starUp(id){ if(!canStar(id)) return; const o=S.cards[id], u=STAR_UP[o.star+1]; o.dup-=u.d; S.gold-=u.g; o.star++; track('star'); persist(); render(); sheetCard(id); sfx('up'); toast(`${CARD[id].n} hat jetzt ${'★'.repeat(o.star)}.`); if(ANIM[id]&&animOk(id)&&!S.animSeen[id]) setTimeout(()=>animCheck(false),700); },
  buyChest(id){ const C=CHESTS[id]; if(!C) return; if(S.gold<C.price){ toast(`Dir fehlen ${C.price-S.gold} Gold.`); return; } S.gold-=C.price; const res=openChest(id); persist(); render(); revealChests([{t:'',res}],()=>render()); },
  lootFlip(){ LQ.flipped=true; const x=LQ.items[LQ.ci].res.cards[LQ.ki], r=lootRar(x); sfx(r>=2||x.kind==='neu'||x.skin?'coin':'flip'); if(x.skin) sfx('rare3'); else if(r>=1&&x.t==='kreatur') sfx('rare'+r); if(r===3&&x.t==='kreatur'&&!RM){ document.body.classList.remove('quake'); void document.body.offsetWidth; document.body.classList.add('quake'); } drawReveal(); },
  lootNext(){ LQ.ki++; LQ.flipped=false; drawReveal(); },
  lootNextChest(){ LQ.ci++; LQ.ki=0; LQ.flipped=false; chestSnd(LQ.items[LQ.ci]); drawReveal(); },
  lootDone(){ const f=LQ&&LQ.onDone; LQ=null; closeSheet(); f&&f(); setTimeout(showLvUp,200); setTimeout(()=>animCheck(false),400); },
  theme(id){
    const t=THEMES[id]; if(!t) return;
    if(S.themes.includes(id)){ S.theme=id; persist(); applyTheme(); render(); return; }
    if(t.earn){ toast(t.earn+', dann gehört dir dieser Tisch.'); return; }
    if(S.gems<t.p){ toast(`Dir fehlen ${t.p-S.gems} Glutsteine.`); return; }
    openSheet(`<h2>${t.n} kaufen?</h2><p class="muted">Kostet ${t.p} Glutsteine. Du hast ${S.gems}.</p><div class="row-btns"><button class="btn" data-act="close">Abbrechen</button><button class="btn primary" data-act="themeYes" data-id="${id}">Kaufen und auflegen</button></div>`);
  },
  heroPick(k){ if(!HEROES[k]) return; if(S.heroes.includes(k)){ S.hero=k; if(k==='sammler') S.sex='m'; if(k==='sammlerin') S.sex='w'; persist(); render(); return; }
    if(S.gems<HERO_PRICE){ toast(`Dir fehlen ${HERO_PRICE-S.gems} Glutsteine.`); return; }
    openSheet(`<h2>${HEROES[k]} als Held?</h2><div class="center">${heroImg(k,'big')}</div><p class="muted">Kostet ${HERO_PRICE} Glutsteine. Du hast ${S.gems}.</p><div class="row-btns"><button class="btn" data-act="close">Abbrechen</button><button class="btn primary" data-act="heroYes" data-id="${k}">Kaufen und benutzen</button></div>`); },
  heroYes(k){ if(!HEROES[k]||S.heroes.includes(k)||S.gems<HERO_PRICE) return; S.gems-=HERO_PRICE; S.heroes.push(k); S.hero=k; persist(); closeSheet(); render(); sfx('coin'); },
  back(id){ const b=BACKS[id]; if(!b) return; if(S.backs.includes(id)){ S.back=id; persist(); applyTheme(); render(); return; }
    if(b.earn){ toast(b.earn+', dann gehört dir dieser Rücken.'); return; }
    if(S.gems<b.p){ toast(`Dir fehlen ${b.p-S.gems} Glutsteine.`); return; }
    openSheet(`<h2>Kartenrücken ${b.n} kaufen?</h2><img class="bkprev" src="${backSrc(id)}" alt=""><p class="muted">Kostet ${b.p} Glutsteine. Du hast ${S.gems}.</p><div class="row-btns"><button class="btn" data-act="close">Abbrechen</button><button class="btn primary" data-act="backYes" data-id="${id}">Kaufen und benutzen</button></div>`); },
  backYes(id){ const b=BACKS[id]; if(!b||S.backs.includes(id)||S.gems<b.p) return; S.gems-=b.p; S.backs.push(id); S.back=id; persist(); applyTheme(); closeSheet(); render(); sfx('coin'); },
  artOpen(id){ artView(id); }, artPrev(){ artStep(-1); }, artNext(){ artStep(1); }, artClose(){ artClose(); },
  themeYes(id){ const t=THEMES[id]; if(!t||t.earn||S.themes.includes(id)||S.gems<t.p) return; S.gems-=t.p; S.themes.push(id); S.theme=id; persist(); applyTheme(); closeSheet(); render(); sfx('coin'); },
  iap(id){ buyIAP(id); },
  export(){
    S.lastSave=Date.now(); persist(); const code='GS6.'+btoa(unescape(encodeURIComponent(JSON.stringify(S)))), ta=$('#savecode'); ta.value=code; ta.select();
    try{ navigator.clipboard.writeText(code).then(()=>toast('Code kopiert.'),()=>toast('Code steht im Feld. Markiere und kopiere ihn.')); }catch(e){ toast('Code steht im Feld. Markiere und kopiere ihn.'); }
  },
  import(){
    const raw=$('#savecode').value.trim();
    try{ if(!raw.startsWith('GS6.')) throw 0; const j=JSON.parse(decodeURIComponent(escape(atob(raw.slice(4))))); if(!j||j.v!==6) throw 0; S=sane(j); persist(); applyTheme(); applyVol(); closeSheet(); render(); renderMenu(); toast('Spielstand geladen.'); }
    catch(e){ toast('Das ist kein gültiger Code. Er beginnt mit GS6.'); }
  },
  reset(){ openSheet(`<h2>Wirklich neu anfangen?</h2><p class="muted">Karten, Pokale, Sterne, Gold und Glutsteine gehen verloren.</p><div class="row-btns"><button class="btn" data-act="close">Abbrechen</button><button class="btn danger" data-act="resetYes">Alles löschen</button></div>`); },
  resetYes(){ S=Object.assign(fresh(),{vol:S.vol,muted:S.muted}); persist(); applyTheme(); closeSheet(); tab='map'; render(); toast('Neues Spiel gestartet.'); },
  speed(id,el){ S.speed=S.speed===1?2:S.speed===2?4:1; persist(); el.textContent=`Tempo ${S.speed}×`; },
  giveup(id,el){
    if(!B||B.over) return;
    if(el.dataset.sure){ forfeit=true; skip=true; B.over='e'; if(tipDone){ const f=tipDone; tipDone=null; f(); } return; }
    el.dataset.sure='1'; el.textContent='Wirklich aufgeben?'; setTimeout(()=>{ if(el.isConnected){ delete el.dataset.sure; el.textContent='Aufgeben'; } },3000);
  },
  again(){ if(ctx.mode==='turm'){ startTurm(ctx.fl); return; } if(ctx.mode==='event'){ startEv(ctx.stage.k); return; } startStage(ctx.stage.id,ctx.hero); },
  chNext(){ const i=ctx.ci; leaveBattle(); startChallenge(i); },
  arenaTab(id){ arenaTab=id; sfx('tap'); render(); },
  chDeck(id){ sheetChDeck(+id); }, chGo(id){ startChallenge(+id); },
  chPick(x){ const [i,id]=x.split(':'), w=weekRules()[+i], R=RULE[w.rid], d=chDeck(w), k=w.rid+(w.p||'');
    if(d.includes(id)) S.chDecks[k]=d.filter(y=>y!==id);
    else{ if(d.length>=chMax(w)){ toast(`Höchstens ${chMax(w)} Karten.`); return; } if(R.sets&&new Set(d.concat(id).map(y=>CARD[y].set)).size>R.sets){ toast(`Nur Karten aus ${R.sets} Sets erlaubt.`); return; } if(!rarRoom(d,CARD[id].r)){ toast(`Kein Platz mehr für ${RAR[CARD[id].r]}karten: höchstens 1 Diamant, 3 Gold oder Diamant, 6 ab Silber.`); return; } S.chDecks[k]=d.concat(id); }
    persist(); sheetChDeck(+i); },
  leave(){ leaveBattle(); },
  loseGo(){ if(!S.stars[LOSE_STAGE]) S.stars[LOSE_STAGE]=3; persist(); leaveBattle(); },
  turmOpen(){ if(!turmOpen()) return; sfx('flip'); tab='turm'; render(); music(tabMusic()); },
  turmBack(){ sfx('tap'); tab='map'; render(); },
  turmFl(f){ sfx('tap'); sheetTurm(+f); },
  turmGo(f){ closeSheet(); startTurm(+f); },
  turmNext(){ const f=turm().fl+1; leaveBattle(); if(f<=TURM_N) sheetTurm(f); }
};

/* ====== Tages-Event ======
   Jeden Tag ein anderes Event-Set. 4 Abschnitte mit je 16 Gefechten: 12 normale (Bronzepunkte), 3 Elite (Silberpunkte), 1 Boss (Goldpunkte).
   Punkte gibt es pro neuem Stern. Eventtruhen kosten Punkte und enthalten immer eine Eventkarte. Um Mitternacht beginnt alles neu. */
/* In der Rotation: alle Event-Sets außer Folgen-Sets, Weihnachten (fest am 24.12.) und dem Spiegelturm. */
const EV_SETS=Object.keys(SETS).filter(x=>SETS[x].ev&&!SETS[x].story&&!SETS[x].fest&&!SETS[x].turm), EV_PER=16, EV_ELITE=[4,9,13], EV_TN=['Bronze','Silber','Gold'];
const EV_MAPS={riff:[1,2,0,4],maerchen:[2,3,0,1],amazonen:[2,1,4,0],gladiatoren:[0,3,2,4],walgesang:[1,2,3,4],stationnull:[3,0,4,1],abteilung:[6,1,3,4],roteschlucht:[0,4,2,3],frostmark:[4,1,2,3],sternenkurs:[4,1,3,0],neonstadt:[3,0,1,4],savanne:[2,0,4,1],kirschbluete:[2,4,1,3],hafengosse:[1,3,0,4],mechkrieg:[0,4,3,2],fremdwelt:[2,3,1,4],welten:[6,0,4,3],weihnacht:[4,2,1,3]};
/* Eigene Eventkarten je Folge (Meer, Wilde Lande, Sterne & Stahl, Sagenwelt, Risse, Weihnachten). */
EV_MAPS.weihnacht=[EVK.weihnacht1,EVK.weihnacht2,EVK.weihnacht3,EVK.weihnacht4];EV_MAPS.hafengosse=[EVK.meer1,EVK.meer2,EVK.meer3,EVK.meer4];EV_MAPS.walgesang=[EVK.meer1,EVK.meer2,EVK.meer3,EVK.meer4];EV_MAPS.riff=[EVK.meer2,EVK.meer1,EVK.meer3,EVK.meer4];EV_MAPS.roteschlucht=[EVK.wild2,EVK.wild3,EVK.wild4,EVK.wild1];EV_MAPS.savanne=[EVK.wild1,EVK.wild3,EVK.wild4,EVK.wild2];EV_MAPS.amazonen=[EVK.wild2,EVK.wild1,EVK.wild4,EVK.wild3];EV_MAPS.gladiatoren=[EVK.wild1,EVK.wild2,EVK.wild3,EVK.wild4];EV_MAPS.neonstadt=[EVK.stahl2,EVK.stahl3,EVK.stahl4,EVK.stahl1];EV_MAPS.sternenkurs=[EVK.stahl3,EVK.stahl1,EVK.stahl4,EVK.stahl2];EV_MAPS.mechkrieg=[EVK.stahl1,EVK.stahl2,EVK.stahl4,EVK.stahl3];EV_MAPS.fremdwelt=[EVK.stahl3,EVK.stahl1,EVK.stahl2,EVK.stahl4];EV_MAPS.maerchen=[EVK.sage2,EVK.sage3,EVK.sage4,EVK.sage1];EV_MAPS.kirschbluete=[EVK.sage3,EVK.sage4,EVK.sage1,EVK.sage2];EV_MAPS.frostmark=[EVK.sage1,EVK.sage2,EVK.sage4,EVK.sage3];EV_MAPS.welten=[EVK.riss1,EVK.riss2,EVK.riss3,EVK.riss4];
const EV_AREAS={
 walgesang:['Die Brandung','Das offene Meer','Das Riff im Mondlicht','Die lichtlose Tiefe'],
 stationnull:['Die Andockschleuse','Die Kälteschlafkammer','Die Labore','Der Reaktorkern'],
 abteilung:['Das Teehaus','Das Casino','Die Docks','Der Feuerberg'],
 roteschlucht:['Die Goldgräberstadt','Der Postkutschenweg','Die Felsschlucht','Die Höllenbrücke'],
 frostmark:['Die Schneefelder','Die Mammutsteppe','Das Polarlichttal','Der Gletscherberg'],
 sternenkurs:['Der Raumhafen','Der Gasnebel','Die Ozeanwelt','Der Sternenstrom'],
 neonstadt:['Die Hinterhöfe','Der Nachtmarkt','Die Hochhausdächer','Der Konzernturm'],
 savanne:['Der Termitenhügel','Das hohe Gras','Die Wasserstelle','Der Affenbrotbaum'],
 riff:['Die Lagune','Der Seegraswald','Das Korallenriff','Die Riffkante'],
 maerchen:['Der Waldrand','Das Lebkuchenhaus','Die Dornenhecke','Das Spiegelschloss'],
 amazonen:['Der Dschungelpfad','Die Wasserfälle','Das Kriegerlager','Der Thron der Königin'],
 gladiatoren:['Die Kasernen','Der Übungsplatz','Die Tierkäfige','Die große Arena'],
 kirschbluete:['Der Bambuswald','Das Teehaus','Die Tempelstufen','Der Fuchsschrein'],
 hafengosse:['Der Fischmarkt','Die Kanäle','Der Hehlerkeller','Die Zisterne'],
 mechkrieg:['Der Schrottplatz','Der Hangar','Die Frontlinie','Das Reaktorwerk'],
 fremdwelt:['Die Absturzstelle','Der Leuchtwald','Die Sporenhöhlen','Das Nest'],
 welten:['Der erste Riss','Die Gestrandeten','Die Zwischenwelt','Das Auge der Risse'],
 weihnacht:['Das Lebkuchendorf','Der Winterwald','Die Wichtelwerkstatt','Der Nordpol']};
EV_AREAS.hafengosse=["Der Fischmarkt", "Die Schmugglerinseln", "Das Riff der Taucher", "Die versunkene Tiefe"];EV_AREAS.walgesang=["Der Hafen", "Das offene Meer", "Das Riff im Mondlicht", "Die lichtlose Tiefe"];EV_AREAS.riff=["Die Lagune", "Der Hafen", "Das Korallenriff", "Die Riffkante"];EV_AREAS.roteschlucht=["Die Steppe", "Der Dschungelpfad", "Die Goldene Stadt", "Die Höllenbrücke"];EV_AREAS.savanne=["Die Schlucht", "Der Dschungel", "Die alte Stadt", "Der Affenbrotbaum"];EV_AREAS.amazonen=["Die Savanne", "Die Schlucht", "Die alte Stadt", "Der Thron der Königin"];EV_AREAS.gladiatoren=["Die Wüste", "Die Savanne", "Der Dschungel", "Die große Arena"];EV_AREAS.neonstadt=["Der Raumhafen", "Das Schlachtfeld", "Die fremde Welt", "Der Konzernturm"];EV_AREAS.sternenkurs=["Das Schlachtfeld", "Die Neonstadt", "Die fremde Welt", "Der Sternenhafen"];EV_AREAS.mechkrieg=["Die Neonstadt", "Der Raumhafen", "Die fremde Welt", "Das Reaktorwerk"];EV_AREAS.fremdwelt=["Das Schlachtfeld", "Die Neonstadt", "Der Raumhafen", "Das Nest"];EV_AREAS.maerchen=["Das Kirschblütental", "Die Gletscher", "Das Bergschloss", "Das Spiegelschloss"];EV_AREAS.kirschbluete=["Die Gletscher", "Das Bergschloss", "Der Märchenwald", "Der Fuchsschrein"];EV_AREAS.frostmark=["Der Märchenwald", "Das Kirschblütental", "Das Bergschloss", "Der Gletscherberg"];
const EV_CHEST=[
 {t:'holz',cost:10,n:'Event-Bronzetruhe',ev:[[0,75],[1,25]],bonus:[1,[1,2]]},
 {t:'silber',cost:6,n:'Event-Silbertruhe',ev:[[1,80],[2,20]],bonus:[2,[1,1]]},
 {t:'gold',cost:4,n:'Event-Goldtruhe',ev:[[2,85],[3,15]],bonus:null}];
const EV_TASKS=[
 {k:'evWin',g:5,t:'Gewinne 5 Event-Kämpfe'},
 {k:'evThree',g:3,t:'Gewinne 3 Event-Kämpfe mit 3 Sternen',h:1},
 {k:'lvl',g:3,t:'Levele 3-mal eine {E}-Karte auf'},
 {k:'star',g:1,t:'Verbessere eine Karte um einen Stern',h:1},
 {k:'chest',g:2,t:'Öffne 2 Truhen'},
 {k:'arenaFight',g:3,t:'Bestreite 3 Duelle in der Arena'},
 {k:'heroWin',g:1,t:'Gewinne ein heroisches Gefecht',h:1,need:()=>areaDone(0)},
 {k:'kill',g:15,t:'Besiege 15 gegnerische Karten'},
 {k:'mono',g:1,t:'Gewinne einen Kampf nur mit Karten eines Elements',h:1},
 {k:'strong',g:8,t:'Triff 8-mal mit Elementvorteil'}];
/* Schwierigkeit (abgestimmt mit tools/event-sim.js): Level-Versatz und Anstieg je Abschnitt, Heldenleben-Faktor,
   Seltenheiten der Gegner (Bronze, Silber, Gold, Diamant) passend zur Deckstärke. */
const EV_OFF=[-3,-1,0,1], EV_GR=[2,3,3,4], EV_HPF=[1,1.4,1.8,2.3], EV_ROWS=[[5,1,0,0],[3,2,1,0],[1,3,2,0],[1,2,2,0],[0,2,3,1]], EV_TOPR=[1,2,2,3,3];
function evRow(anc,a){ return Math.max(0,Math.min(4,a+(anc<=4?-1:anc>=14?1:0))); }
let evArea=null, evPend=[];
function medal(t){ const c=[['#e3a272','#7a3f16'],['#eef0f4','#7c7f8c'],['#ffe08a','#a8761e']][t]||['#ccc','#666'];
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="${c[1]}"/><circle cx="32" cy="32" r="24" fill="${c[0]}"/><path d="M32 15l5 10.2 11.2 1.6-8.1 7.9 1.9 11.2L32 40.6l-10 5.3 1.9-11.2-8.1-7.9 11.2-1.6z" fill="${c[1]}"/></svg>`); }
function evDayIdx(d){ d=d||new Date(); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5); }
function evOrder(b){ const r=rng(hash('evb'+b)), a=EV_SETS.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
/* Alle Event-Sets kommen reihum in zufälliger Reihenfolge dran, nie zweimal hintereinander. */
function evSetFor(day){ const n=EV_SETS.length, b=Math.floor(day/n), o=evOrder(b), p=evOrder(b-1); if(o[0]===p[n-1]) [o[0],o[1]]=[o[1],o[0]]; return o[day-b*n]; }
function evTasks(day){
  const r=rng(hash('evt'+day+':'+S.uid)), pool=EV_TASKS.filter(t=>!t.need||t.need()), out=[];
  while(out.length<3&&pool.length){ const t=pool.splice(Math.floor(r()*pool.length),1)[0]; let k=t.k, txt=t.t;
    if(k==='lvl'){ const c=Object.keys(CATS)[Math.floor(r()*5)]; k='lvl:'+c; txt=txt.replace('{E}',CATS[c]); } out.push({k,g:t.g,t:txt,p:0,h:t.h?1:0}); }
  let hi=out.findIndex(t=>t.h); if(hi<0) hi=out.length-1; out.forEach((t,i)=>t.h=i===hi?1:0);
  return out;
}
/* Stärke des Events richtet sich nach dem Durchschnittslevel deines Decks beim Start des Tages. */
function evAnchor(){ try{ return deck().length?Math.max(1,deckLim().l):1; }catch(e){ return 1; } }
function isXmas(d){ d=d||new Date(); return d.getMonth()===11&&d.getDate()===24; }
/* Extra-Sets für Eventtruhen: Folgen-Sets nach der Folge, Weihnachten nach dem ersten Weihnachtsevent, Spiegelbruch nach dem Turm. */
function evBonusSets(){ return Object.keys(SETS).filter(k=>{ const x=SETS[k]; if(!x.ev) return false;
  if(x.story) return areaDone(x.story); if(x.fest) return S.evPlayed.includes(k); if(x.turm) return !!(S.turm&&S.turm.done); return false; }); }
const EV_BONUS=.2;
function ev(){
  const k=dayKey(); if(S.ev&&S.ev.day===k) return S.ev;
  S.ev={day:k,set:isXmas()?'weihnacht':evSetFor(evDayIdx()),anc:evAnchor(),st:{},pts:[0,0,0],tasks:evTasks(k)}; evArea=null; return S.ev;
}
function evTrack(k,n){ const E=S.ev; if(!E||E.day!==dayKey()) return;
  E.tasks.forEach(t=>{ if(t.k!==k||t.p>=t.g) return; t.p=Math.min(t.g,t.p+(n||1)); if(t.p>=t.g){ E.pts[0]+=3; if(t.h) E.pts[1]+=2; const m=`Event-Aufgabe geschafft: +3 Bronze${t.h?', +2 Silber':''}`; if(B) evPend.push(m); else setTimeout(()=>toast(m),50); } }); }
let EVS=null;
function evStages(E){
  const key=E.day+E.set+E.anc; if(EVS&&EVS.key===key) return EVS.list;
  const top=r=>BASE.find(c=>c.set===E.set&&c.r===r), list=[];
  for(let a=0;a<4;a++) for(let i=0;i<EV_PER;i++){
    const k=a*EV_PER+i, boss=i===EV_PER-1, elite=EV_ELITE.includes(i), lvl=Math.max(1,Math.min(MAXLVL,E.anc+EV_OFF[a]+Math.floor(i*EV_GR[a]/15)+(elite?2:0)+(boss?2:0))), star=Math.min(MAXSTAR,Math.ceil(lvl/5));
    list.push({k,a,i,boss,elite,tier:boss?2:elite?1:0,lvl,star,size:Math.min(8,[3,4,5,6][a]+Math.floor(i/6)+(boss?1:0)),
      hp:Math.round((800+i*30+a*150+(boss?400:0))*EV_HPF[a]*mult(star,lvl)/10)*10, n:boss?top(EV_TOPR[evRow(E.anc,a)]).n:elite?`Elitegefecht ${i+1}`:`Gefecht ${i+1}`});
  }
  EVS={key,list}; return list;
}
function evDeck(st){
  const E=ev(), r=rng(hash('ev'+E.day+':'+st.k)), set=BASE.filter(c=>c.set===E.set), of=x=>set.filter(c=>c.r===x), pk=a=>a[Math.floor(r()*a.length)].id, ids=[];
  const R=evRow(E.anc,st.a), w=EV_ROWS[R], sum=w.reduce((x,y)=>x+y,0);
  if(st.boss) ids.push(of(EV_TOPR[R])[0].id);
  if(st.elite&&!ids.length) ids.push(pk(of(EV_TOPR[R])));
  /* Gold- und Diamantkarten höchstens einmal pro Gegnerdeck, sonst stehen mehrere Lichterköniginnen auf dem Feld. */
  while(ids.length<st.size){ let v=r()*sum, x=0; while(v>=w[x]&&x<3){ v-=w[x]; x++; } let id=pk(of(x)); while(x>=2&&ids.includes(id)){ x--; id=pk(of(x)); } ids.push(id); }
  /* In Abschnitt 1 und 2 kommen Gold und Diamant mit einem Stern weniger. */
  return capRar(ids,x=>pk(of(x))).map(id=>({id,lvl:st.lvl,star:st.a<2&&CARD[id].r>=2?Math.max(1,st.star-1):st.star}));
}
function evOpen(E,k){ return k===0||(E.st[k-1]||0)>0; }
function evDot(){ const E=S.ev&&S.ev.day===dayKey()?S.ev:null; return !!E&&EV_CHEST.some((C,t)=>E.pts[t]>=C.cost); }
function evLeft(){ const n=new Date(), m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1), d=Math.max(0,m-n), h=Math.floor(d/36e5), mi=Math.floor(d%36e5/6e4); return h?`${h} Std. ${mi} Min.`:`${mi} Min.`; }
/* ====== Spiegelturm: nach Folge 2. Zwölf Stockwerke, der Gegner ist dein eigenes Deck aus dem Spiegel. ====== */
const TURM_N=12, TURM_PTS=[[52,92],[44,85],[58,77],[43,70],[57,62],[45,55],[56,48],[46,41],[55,34],[47,27],[54,21],[51,12]];
const TURM_SB=['aschefunke','spiegelmerle','spiegeljuna','spiegellaura','spiegelseda'];
const TURM_NAMES=['Die Spiegeltür','Die erste Treppe','Das Echo','Die Glashalle','Der Riss im Spiegel','Die verkehrte Bibliothek','Das Aschefenster','Der Saal der Doppelgänger','Die rote Galerie','Der Sturz','Die letzte Stufe','Der Thron des Steins'];
function turmOpen(){ return areaDone(6); }
function turm(){ if(!S.turm) S.turm={fl:0,done:false}; return S.turm; }
/* Belohnung je Stockwerk: jedes dritte bringt eine Spiegelbruch-Karte, oben der Gefallene Kartenbinder und der Rücken. */
function turmRew(f){ return f===3?{r:0,n:'Spiegelbruch-Karte (Bronze)'}:f===6?{r:1,n:'Spiegelbruch-Karte (Silber)'}:f===9?{r:2,n:'Spiegel-Seda'}:f===12?{r:3,n:'Der Gefallene Kartenbinder + Kartenrücken'}:null; }
function turmDeck(f){
  const add=Math.floor(-3+f*.2), d=deckObjs().map(c=>{ const lvl=Math.max(1,Math.min(MAXLVL,c.lvl+add)); return {id:c.id,lvl,star:Math.min(MAXSTAR,Math.max(c.star,Math.ceil(lvl/5)))}; });
  const nsb=f>=12?4:f>=10?3:f>=7?2:f>=4?1:0, order=d.map((c,i)=>i).sort((a,b)=>CARD[d[a].id].r-CARD[d[b].id].r);
  for(let j=0;j<nsb&&j<order.length;j++){ const i=order[j]; d[i]=Object.assign({},d[i],{id:TURM_SB[j%TURM_SB.length]}); }
  if(f>=12){ let i=d.findIndex(c=>CARD[c.id].r===3); if(i<0) i=order[order.length-1]; d[i]=Object.assign({},d[i],{id:'gefallenerkartenbinder'}); }
  return d.map(c=>Object.assign(c,{skin:0,holo:0,anim:0}));
}
function viewTurm(){
  const T=turm(), next=Math.min(TURM_N,T.fl+1);
  let h=`<div class="mapwrap"><div class="mapbox turmmap" style="--map:url(bilder/spiegelturm.jpg)">`;
  TURM_PTS.forEach(([x,y],i)=>{ const f=i+1, done=f<=T.fl, cls=done?'done':f===next?'open':'locked', rw=turmRew(f);
    h+=`<button class="mnode ${cls}${f===TURM_N?' boss':rw?' elite':''}" style="left:${x}%;top:${y}%" data-act="turmFl" data-id="${f}" ${done||f===next?'':'disabled'} aria-label="${f<=next?TURM_NAMES[i]:'Noch gesperrt'}"><span class="mn"><b>${f<=next?f:'?'}</b></span>${cls==='open'?`<span class="mtag">${TURM_NAMES[i]}</span>`:''}</button>`; });
  h+=`<div class="mtitle"><p class="eyebrow">Spiegelturm</p><h2>${T.done?'Die Spitze ist erobert':`Stockwerk ${next} von ${TURM_N}`}</h2></div><button class="marrow l" data-act="turmBack">‹ Kampagne</button></div>
  <aside class="mside"><section class="panelbox"><p class="eyebrow">Spiegelturm · ${T.fl}/${TURM_N}</p><h3 style="color:#d86ab8">${TURM_NAMES[next-1]}</h3>
  <p class="muted">Hinter jedem Spiegel wartet dein eigenes Deck, nur verdreht. Weiter oben mischen sich Spiegelbruch-Karten dazu. Ganz oben sitzt der Gefallene Kartenbinder.</p>
  <button class="btn primary block" data-act="turmFl" data-id="${next}">${T.done?'Nochmal zur Spitze':'Zum Stockwerk '+next}</button></section>
  <section class="panelbox"><h3>Belohnungen</h3><ul class="kv">${[3,6,9,12].map(f=>`<li class="${T.fl>=f?'ok':''}"><span>${T.fl>=f?'✓ ':''}Stockwerk ${f}</span><b>${turmRew(f).n}</b></li>`).join('')}</ul><p class="muted">Danach tauchen Spiegelbruch-Karten auch in Eventtruhen auf.</p></section>
  <section class="panelbox"><div class="sec-h"><h3>Spiegelbruch</h3><span class="count">${BASE.filter(c=>c.set==='spiegelbruch'&&S.cards[c.id]).length}/6</span></div><div class="evset">${BASE.filter(c=>c.set==='spiegelbruch').map(c=>`<img class="${S.cards[c.id]?'got':''}" src="${ART[c.id]}" alt="${c.n}" title="${c.n} · ${RAR[c.r]}">`).join('')}</div></section></aside></div>`;
  return h;
}
function sheetTurm(f){
  const T=turm(); if(f>T.fl+1||f<1||f>TURM_N) return; const e=turmDeck(f), rw=turmRew(f);
  openSheet(`<p class="eyebrow">Spiegelturm · Stockwerk ${f}</p><h2>${TURM_NAMES[f-1]}</h2><p class="muted">Dein Deck aus dem Spiegel${e.some(c=>CARD[c.id].set==='spiegelbruch')?', dazu Spiegelbruch-Karten':''}. Gegnerlevel um ${e.reduce((a,c)=>a+c.lvl,0)/e.length|0}.</p>
  <div class="grid g5 mini">${e.map(c=>cardHTML(c)).join('')}</div>${rw&&T.fl<f?`<p class="r-line">🏆 ${rw.n}</p>`:''}
  <div class="row-btns"><button class="btn" data-act="close">Zurück</button><button class="btn primary" data-act="turmGo" data-id="${f}">Kämpfen</button></div>`);
}
function startTurm(f){ startBattle({mode:'turm',fl:f,title:`Spiegelturm · ${TURM_NAMES[f-1]}`,opp:'Dein Spiegelbild'}); }
function viewEvent(){
  const E=ev(), L=evStages(E), Sx=SETS[E.set], cur=Math.min(3,Math.floor((L.find(s=>!E.st[s.k])||L[L.length-1]).k/EV_PER));
  if(evArea==null||evArea>cur) evArea=cur;
  const a=evArea, mi=EV_MAPS[E.set][a], W=MAP_PATH[mi], P=MAP_PTS[mi], list=L.filter(s=>s.a===a), reach=list.filter(s=>evOpen(E,s.k)).length, next=list.find(s=>!E.st[s.k]&&evOpen(E,s.k));
  const cards=BASE.filter(c=>c.set===E.set), have=cards.filter(c=>S.cards[c.id]).length;
  let h=`<div class="mapwrap"><div class="mapbox evmap" style="--map:url(bilder/${MAP_IMG(mi)}.jpg);--evc:${Sx.col}">${mi<8?'<i class="evtint"></i>':''}<svg class="mpath" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="pl-all" d="${smoothPath(W)}"/>${reach>1?`<path class="pl-done" d="${smoothPath(MAP_PATH[mi].slice(0,P[reach-1][2]).concat([[P[reach-1][0],P[reach-1][1]]]))}"/>`:''}</svg>`;
  list.forEach((st,k)=>{ const got=E.st[st.k]||0, open=evOpen(E,st.k), cls=got?'done':open?'open':'locked';
    h+=`<button class="mnode ${cls}${st.boss?' boss':''}${st.elite?' elite':''}" style="left:${P[k][0]}%;top:${P[k][1]}%" data-act="evStage" data-id="${st.k}" ${open?'':'disabled'} aria-label="${open?st.n:'Noch gesperrt'}"><span class="mn"><b>${open?k+1:'?'}</b></span>${got?`<span class="mst">${starsHTML(got,'mini')}</span>`:''}${cls==='open'?`<span class="mtag">${st.n}</span>`:''}</button>`; });
  h+=`<div class="mtitle"><p class="eyebrow">Event · Abschnitt ${ROM[a+1]}</p><h2>${EV_AREAS[E.set][a]}</h2></div>`;
  if(a>0) h+=`<button class="marrow l" data-act="evGo" data-id="${a-1}">‹ ${EV_AREAS[E.set][a-1]}</button>`;
  if(a<cur) h+=`<button class="marrow r" data-act="evGo" data-id="${a+1}">${EV_AREAS[E.set][a+1]} ›</button>`;
  h+=`</div><aside class="mside"><section class="panelbox"><p class="eyebrow">${E.set==='weihnacht'?'🎄 Weihnachts-Event':'Tages-Event'} · endet in ${evLeft()}</p><h3 style="color:${Sx.col}">${Sx.n}</h3>
  <div class="evpts">${E.pts.map((n,t)=>`<span><img src="${medal(t)}" alt="${EV_TN[t]}punkte">${n}</span>`).join('')}</div>
  ${next?`<button class="btn primary block" data-act="evStage" data-id="${next.k}">${next.n}</button>`:'<p class="muted">Abschnitt geschafft!</p>'}
  <p class="muted">Pro neuem Stern: Bronze bei normalen Gefechten, Silber bei Elite, Gold beim Boss. Um Mitternacht beginnt ein neues Event.</p></section>
  <section class="panelbox"><h3>Eventtruhen</h3><div class="evchests">${EV_CHEST.map((C,t)=>`<button class="btn${E.pts[t]>=C.cost?' primary':''}" data-act="evChest" data-id="${t}" ${E.pts[t]>=C.cost?'':'disabled'}><img src="bilder/truhe-${C.t}.png" alt="" width="34" height="34"><span>${C.n.replace('Event-','')}<small><img src="${medal(t)}" alt="" width="14" height="14">${C.cost}</small></span></button>`).join('')}</div><p class="muted">Jede Truhe enthält garantiert eine ${Sx.n}-Karte.${evBonusSets().filter(k=>k!==E.set).length?` Mit ${Math.round(EV_BONUS*100)} % Chance kommt eine Extrakarte aus ${evBonusSets().filter(k=>k!==E.set).map(k=>SETS[k].n).join(', ')} dazu.`:''}</p></section>
  ${(()=>{ const bk=evBackKey(E.set); return bk?`<section class="panelbox evback"><img src="${backSrc(bk)}" alt=""><div><h3>Kartenrücken</h3><p class="muted">${S.backs.includes(bk)?`„${BACKS[bk].n}“ gehört dir schon.`:`Besiege den Endgegner im vierten Abschnitt und der Rücken „${BACKS[bk].n}“ gehört dir.`}</p></div></section>`:''; })()}
  <section class="panelbox"><h3>Event-Aufgaben</h3><ul class="evtasks">${E.tasks.map(t=>`<li class="${t.p>=t.g?'ok':''}"><span>${t.p>=t.g?'✓ ':''}${t.t}</span><small>${t.p}/${t.g} · +3 B${t.h?', +2 S':''}</small></li>`).join('')}</ul></section>
  <section class="panelbox"><div class="sec-h"><h3>Set</h3><span class="count">${have}/6</span></div><div class="evset">${cards.map(c=>`<img class="${S.cards[c.id]?'got':''}" src="${ART[c.id]}" alt="${c.n}" title="${c.n} · ${RAR[c.r]}">`).join('')}</div></section></aside></div>`;
  return h;
}
function sheetEvStage(k){
  const E=ev(), st=evStages(E)[k]; if(!st) return; const got=E.st[k]||0, open=evOpen(E,k), d=evDeck(st), uniq={}; d.forEach(c=>uniq[c.id]=(uniq[c.id]||0)+1);
  openSheet(`<p class="eyebrow">${SETS[E.set].n} · ${EV_AREAS[E.set][st.a]}</p><div class="sec-h"><h2>${st.n}</h2>${starsHTML(got)}</div>
  <ul class="kv"><li><span>Gegner</span><b>${st.size} Karten · Level ${st.lvl} · Held ${st.hp} Leben</b></li><li><span>Belohnung pro neuem Stern</span><b><img src="${medal(st.tier)}" alt="" width="16" height="16"> 1 ${EV_TN[st.tier]}punkt</b></li></ul>
  <h3>Gegnerisches Deck</h3><div class="grid g4">${Object.keys(uniq).map(c=>`<div class="tile">${cardHTML({id:c,lvl:st.lvl,star:st.star})}${uniq[c]>1?`<span class="flag">×${uniq[c]}</span>`:''}</div>`).join('')}</div>
  <div class="row-btns"><button class="btn" data-act="close">Zurück</button><button class="btn primary" data-act="evFight" data-id="${k}" ${open?'':'disabled'}>${open?'Kampf beginnen':'Noch gesperrt'}</button></div>`);
}
function startEv(k){ const E=ev(), st=evStages(E)[k]; if(!st||!evOpen(E,k)) return; startBattle({mode:'event',stage:st,day:E.day,title:`${SETS[E.set].n} · ${st.n}`,opp:st.n}); }
function evChest(t){
  const E=ev(), C=EV_CHEST[t]; if(!C||E.pts[t]<C.cost) return; E.pts[t]-=C.cost;
  const res=openChest(C.t,0,{ev:1}), r=pick(C.ev), pool=BASE.filter(c=>c.set===E.set&&c.r===r), id=weighted(pool).id;
  if(!S.stat.best||CARD[id].r>CARD[S.stat.best].r) S.stat.best=id;
  res.cards.unshift(Object.assign({t:'kreatur',mult:1},grant(id,!!SKINS[id]&&Math.random()<.06)));
  { const bs=evBonusSets().filter(k=>k!==E.set); if(bs.length&&Math.random()<EV_BONUS){ const set=bs[Math.floor(Math.random()*bs.length)], p2=BASE.filter(c=>c.set===set&&c.r===r);
    if(p2.length){ const id2=weighted(p2).id; res.cards.splice(1,0,Object.assign({t:'kreatur',mult:1,extra:SETS[set].n},grant(id2,!!SKINS[id2]&&Math.random()<.06))); } } }
  if(C.bonus){ const n=rnd2(...C.bonus[1]); E.pts[C.bonus[0]]+=n; res.cards.push({t:'punkte',tier:C.bonus[0],n}); }
  res.name=C.n; persist(); render(); revealChests([{t:'',res}],()=>render());
}
Object.assign(ACT,{
  evStage(k){ sfx('tap'); sheetEvStage(+k); },
  evFight(k){ startEv(+k); },
  evGo(a){ evArea=+a; sfx('flip'); render(); },
  evChest(t){ evChest(+t); }
});

/* ====== Hauptmenü, neues Spiel mit Name und Kartenbinder(in) ====== */
let menuOn=false, menuStep='main', NG={name:'',sex:''};
function hasProgress(){ return !!(S.seen.intro||S.stat.fights||Object.keys(S.stars).length); }
function menuSparks(){ let h=''; for(let i=0;i<14;i++){ const r=hash('sp'+i); h+=`<i class="m-spark" style="left:${(r%1000)/10}%;--dx:${(r>>10)%60-30}px;animation-duration:${6+(r>>4)%6}s;animation-delay:${((r>>8)%70)/10}s"></i>`; } return h; }
function renderMenu(){
  const m=$('#menu'); if(!menuOn){ m.hidden=true; m.innerHTML=''; return; }
  m.hidden=false; let h='', mcard='';
  if(menuStep==='main'){
    const go=hasProgress();
    const mc=menuCard(); if(mc) mcard=`<img class="m-card" src="${skinSrc(mc,skinOn(mc))}" alt="${CARD[mc].n}">`; h=`<img class="m-logo" src="bilder/logo.webp" alt="Glutstein"><div class="m-btns">${go?`<button class="btn primary" data-act="menuGo">Weiterspielen</button>`:''}<button class="btn${go?'':' primary'}" data-act="menuNew">Neues Spiel</button><button class="btn" data-act="menuSave">Spielstand</button><button class="btn" data-act="settings">Einstellungen</button></div>`;
  } else if(menuStep==='name'){
    h=`<h2>Wie heißt du?</h2><p class="muted">Bis zu 16 Zeichen. Du kannst ihn später in der Arena ändern.</p><input type="text" id="ngname" maxlength="16" value="${esc(NG.name)}" autocomplete="off" placeholder="Dein Name" enterkeyhint="next"><div class="m-row"><button class="btn" data-act="menuBack">Zurück</button><button class="btn primary" data-act="menuName">Weiter</button></div>`;
  } else {
    h=`<h2>Wer bist du?</h2><div class="m-pick">${[['m','sammler','Kartenbinder'],['w','sammlerin','Kartenbinderin']].map(([x,k,n])=>`<button class="${NG.sex===x?'act':''}" data-act="menuSex" data-id="${x}">${heroImg(k)}${n}</button>`).join('')}</div><div class="m-row"><button class="btn" data-act="menuBack">Zurück</button><button class="btn primary" data-act="menuStart" ${NG.sex?'':'disabled'}>Los geht's</button></div>`;
  }
  m.innerHTML=menuSparks()+mcard+`<div class="m-in">${h}</div>`;
  if(menuStep==='name') setTimeout(()=>{ const i=$('#ngname'); if(i){ i.focus(); i.onkeydown=e=>{ if(e.key==='Enter') ACT.menuName(); }; } },50);
}
function menuCard(){ const own=Object.keys(S.cards).filter(id=>CARD[id]); if(!own.length) return null; const top=Math.max(...own.map(id=>CARD[id].r)), pool=own.filter(id=>CARD[id].r>=Math.min(top,2)); return pool[Math.floor(Math.random()*pool.length)]; }
function openMenu(){ closeSheet(); menuOn=true; menuStep='main'; renderMenu(); music('menue'); }
function hideMenu(){ menuOn=false; renderMenu(); render(); music(tabMusic()); }
function sheetSave(){
  openSheet(`<div class="sec-h"><h2>Spielstand</h2><button class="btn" data-act="close">Schließen</button></div><p class="muted">Dein Spielstand liegt in diesem Browser. Mit dem Code sicherst du ihn oder nimmst ihn auf ein anderes Gerät mit.</p>
  <label class="lbl" for="savecode">Spielstand-Code</label><textarea id="savecode" rows="3" spellcheck="false" autocomplete="off"></textarea>
  <div class="row-btns"><button class="btn" data-act="export">Code erzeugen</button><button class="btn" data-act="import">Code laden</button></div>`);
}
Object.assign(ACT,{
  menuGo(){ hideMenu(); },
  menuNew(){ NG={name:'',sex:''};
    if(!hasProgress()){ menuStep='name'; renderMenu(); return; }
    openSheet(`<h2>Neues Spiel starten?</h2><p class="muted">Dein bisheriger Spielstand mit Karten, Sternen, Gold und Glutsteinen wird überschrieben. Sichere ihn vorher, wenn du ihn behalten willst.</p><div class="row-btns"><button class="btn" data-act="close">Abbrechen</button><button class="btn" data-act="menuSave">Erst sichern</button><button class="btn danger" data-act="menuNewYes">Neu anfangen</button></div>`); },
  menuNewYes(){ closeSheet(); menuStep='name'; renderMenu(); },
  menuSave(){ sheetSave(); },
  menuBack(){ if(menuStep==='held'){ menuStep='name'; } else menuStep='main'; renderMenu(); },
  menuName(){ const i=$('#ngname'), v=i?i.value.trim().slice(0,16):''; if(!v){ toast('Bitte gib einen Namen ein.'); return; } NG.name=v; menuStep='held'; renderMenu(); sfx('tap'); },
  menuSex(x){ NG.sex=x==='w'?'w':'m'; renderMenu(); sfx('tap'); },
  menuStart(){ if(!NG.sex||!NG.name) return; S=Object.assign(fresh(),{vol:S.vol,muted:S.muted,speed:S.speed,introOff:S.introOff,name:NG.name,sex:NG.sex,hero:NG.sex==='w'?'sammlerin':'sammler'}); persist(); applyTheme(); tab='map'; mapArea=null; hideMenu(); },
  menuOpen(){ openMenu(); }
});
document.addEventListener('click',e=>{ const el=e.target.closest('[data-act]'); if(!el||el.disabled) return; const f=ACT[el.dataset.act]; f&&f(el.dataset.id,el); });
document.addEventListener('input',e=>{ const k=e.target.dataset&&e.target.dataset.vol; if(!k) return; S.vol[k]=e.target.value/100; const v=$('#vol'+k+'-v'); if(v) v.textContent=e.target.value; applyVol(); persist(); });
document.addEventListener('pointerdown',e=>{
  if(!B) return; const el=e.target.closest('[data-info]'); if(!el) return;
  const [s,i]=el.dataset.info.split(':'), c=i==='pile'?B[s].pile[0]:B[s].lanes[+i];
  if(c){ infoCard=c; const p=$('#b-info'); if(p) p.innerHTML=infoText(); clearTimeout(infoT); infoT=setTimeout(()=>{ infoCard=null; const q=$('#b-info'); if(q) q.innerHTML=infoText(); },3000); }
});
/* Tastatur am PC: Leertaste/Enter = Weiter, Esc = Schließen oder Überspringen, F11 = Vollbild. */
function keyTarget(){
  if(IN) return IN.los?null:document.querySelector('.in-los');
  const vis=sel=>{ const el=document.querySelector(sel); return el&&el.offsetParent!==null&&!el.disabled?el:null; };
  if(!$('#seq').hidden) return $('#seq');
  if(!$('#bossin').hidden) return $('#bossin');
  return vis('#b-tip [data-act=tipOk]')||vis('#sheet [data-act=lootFlip]')||vis('#sheet [data-act=lootNext]')||vis('#sheet [data-act=lootNextChest]')||vis('#sheet [data-act=lootDone]')
    ||vis('#sheet .panel .btn.primary')||vis('#b-result .btn.primary')||(menuOn?vis('#menu .btn.primary'):null);
}
document.addEventListener('keydown',e=>{
  const typing=/^(INPUT|TEXTAREA)$/.test((e.target&&e.target.tagName)||'');
  if(e.key==='F11'){ e.preventDefault(); try{ document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(); }catch(x){} return; }
  if(e.key==='Escape'){
    if(IN){ introEnde(false); return; }
    if(!$('#seq').hidden){ ACT.seqSkip(); return; }
    if(!$('#bossin').hidden){ ACT.bossSkip(); return; }
    if(!$('#sheet').hidden&&!$('#sheet').dataset.modal) closeSheet();
    return;
  }
  if(typing||e.repeat) return;
  if(e.key===' '||e.key==='Enter'){ const t=keyTarget(); if(t){ e.preventDefault(); t.click(); } }
});

/* Holo-Schleier folgt dem Neigen des Handys oder der Maus, der Schimmerstreifen läuft per CSS von selbst. */
{ let raf=0, hx=50, hy=50, last=0; const setH=()=>{ raf=0; const st=document.documentElement.style; st.setProperty('--hx',hx.toFixed(1)+'%'); st.setProperty('--hy',hy.toFixed(1)+'%'); };
  const q=()=>{ if(!raf) raf=requestAnimationFrame(setH); };
  addEventListener('mousemove',e=>{ last=performance.now(); hx=e.clientX/innerWidth*100; hy=e.clientY/innerHeight*100; q(); },{passive:true});
  addEventListener('deviceorientation',e=>{ if(e.gamma==null) return; last=performance.now(); hx=50+Math.max(-45,Math.min(45,e.gamma))*1.1; hy=50+Math.max(-45,Math.min(45,(e.beta||0)-40))*1.1; q(); },{passive:true}); }
/* ====== Intro beim Spielstart (Bilder und Ablauf: intro.js) ======
   Erst „Tippen zum Starten“, weil Handys ohne Antippen keinen Ton abspielen. Die Zeit kommt von der Tonspur, damit Bild und Musik zusammenbleiben. */
const INTRO_MUSIK=5.45; /* ab hier läuft in musik/intro.mp3 das Menüstück „menue-2“ von vorn */
let IN=null;
function introZeigen(then){
  const el=$('#intro'); el.className=''; el.hidden=false; $('#menu').inert=true; $('#app').inert=true;
  el.innerHTML='<canvas></canvas><button class="in-los" data-act="introLos"><img src="bilder/icon-512.png" alt=""><b>Tippen zum Starten</b></button>';
  IN={then,los:false,cv:el.querySelector('canvas'),fein:S.fxOff?1000:1700,t:0};
  IN.da=Promise.all([GI.load(f=>'bilder/'+f).then(b=>{ GI.warm(); return b; }),fetch('musik/intro.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).catch(()=>null)]);
  IN.da.catch(()=>{});
  addEventListener('resize',introGroesse); introGroesse();
}
function introGroesse(){ if(!IN) return; const c=IN.cv, d=Math.min(devicePixelRatio||1,IN.fein/Math.max(1,c.clientWidth)); c.width=Math.max(2,Math.round(c.clientWidth*d)); c.height=Math.max(2,Math.round(c.clientHeight*d)); }
async function introLos(){
  const me=IN; if(!me||me.los) return; me.los=true;
  const b=$('.in-los b'), lt=setTimeout(()=>{ b.textContent='Lädt …'; },250), frist=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(no,ms))]);
  audioInit();
  /* Bilder nicht rechtzeitig da (langsames Netz): ohne Intro weiter ins Menü. */
  try{ const [bilder,roh]=await frist(me.da,8000); me.I=bilder;
    if(AC&&roh) try{ await frist(AC.resume(),800); me.buf=await frist(new Promise((ok,no)=>AC.decodeAudioData(roh,ok,no)),4000); }catch(e){}
  }catch(e){ clearTimeout(lt); if(IN===me) introEnde(false); return; }
  clearTimeout(lt); if(IN!==me) return;
  $('.in-los').remove(); const s=document.createElement('button'); s.className='in-skip'; s.dataset.act='introSkip'; s.textContent='Überspringen'; $('#intro').appendChild(s);
  if(me.buf&&AC.state==='running'){ me.g=AC.createGain(); me.g.connect(mOut); me.q=AC.createBufferSource(); me.q.buffer=me.buf; me.q.connect(me.g); me.t0=AC.currentTime+.06; me.q.start(me.t0); }
  me.start=me.last=performance.now(); me.n=0; me.raf=requestAnimationFrame(introBild);
}
function introBild(now){
  const me=IN; if(!me) return; me.raf=requestAnimationFrame(introBild);
  const dt=now-me.last; me.last=now;
  if(me.q) me.t=Math.max(me.t,AC.currentTime-me.t0-(AC.outputLatency||0)); else me.t+=Math.min(.1,Math.max(0,dt/1000));
  /* Das Menüstück läuft ab hier stumm mit, am Ende wird nur noch übergeblendet. */
  if(me.q&&!me.mit&&me.t>=INTRO_MUSIK){ me.mit=AU['menue-2']; try{ me.mit.a.currentTime=0; }catch(e){} me.mit.a.play().catch(()=>{}); }
  /* Ruckelt es auf älteren Geräten, einmal gröber zeichnen. */
  if(!me.grob&&dt<400){ me.n++; me.sum=(me.sum||0)+dt; if(me.n===45){ if(me.sum/45>38){ me.grob=true; me.fein*=.6; introGroesse(); } me.n=me.sum=0; } }
  if(me.t>GI.LOGO+1.5&&!me.ziel){ const l=$('.m-logo'), r=l&&l.getBoundingClientRect(), k=me.cv.width/me.cv.clientWidth; me.ziel=r&&r.width?{x:(r.left+r.width/2)*k,y:(r.top+r.height/2)*k,w:Math.min(r.width,r.height*720/395)*k}:null; }
  GI.draw(me.cv.getContext('2d'),me.cv.width,me.cv.height,me.t,me.I,me.ziel);
  if(me.t>GI.LOGO+.6){ const s=$('.in-skip'); if(s) s.remove(); }
  if(me.t>=GI.LOGO+2.8) introEnde(true);
}
/* Ins Hauptmenü überblenden. Nach dem ganzen Intro läuft das Menüstück an derselben Stelle weiter. */
function introEnde(ganz){
  const me=IN; if(!me) return; IN=null; removeEventListener('resize',introGroesse);
  const el=$('#intro'); el.classList.add('weg'); setTimeout(()=>{ cancelAnimationFrame(me.raf); el.hidden=true; el.innerHTML=''; },650);
  $('#menu').inert=false; $('#app').inert=false;
  const cat=tabMusic();
  if(AC){
    if(ganz&&me.mit&&!me.mit.a.paused&&cat==='menue'){ menuFirst=false; curCat=wantLoop='menue'; curLoop=me.mit.a._n='menue-2'; fade(me.mit.g,1,.9); }
    else{ if(me.mit) me.mit.a.pause(); music(cat); }
    if(me.q){ fade(me.g,0,ganz?1:.5); me.q.stop(AC.currentTime+1.1); }
  }
  me.then&&me.then();
}
function start(data){
  S=data&&data.save?sane(data.save):load(); tab=(data&&data.tab)||'map'; menuOn=!(data&&data.tab); wantLoop=tabMusic();
  applyTheme(); render(); persist(); renderMenu();
  if(menuOn&&!(data&&data.save)&&!S.introOff&&!RM) introZeigen(()=>animCheck(true)); else animCheck(true);
}
/* Web-App: Offline-Speicher anmelden (nur auf der eigenen Seite, nicht eingebettet). Neue Version: Hinweis zum Neuladen, damit kein Kampf abbricht. */
if('serviceWorker' in navigator&&window.top===window&&/^https?:$/.test(location.protocol)&&!/claude/.test(location.hostname)){
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(!had||document.querySelector('.newver')) return; const b=document.createElement('button'); b.className='newver'; b.textContent='Neue Version vorhanden · Tippen zum Laden'; b.onclick=()=>location.reload(); document.body.appendChild(b); });
}
window.claude?.hot?.snapshot?.(()=>({save:S,tab}));
if(window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data??{});
