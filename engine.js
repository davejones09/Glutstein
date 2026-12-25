/*ENGINE-START*/
/* ====== Spielregeln und Daten. Dieser Block kennt kein DOM und lässt sich einzeln testen. ====== */
const P_HP=3200, MAXLVL=25, MAXSTAR=5, DECK_MIN=3, DECK_MAX=8, LANES=3, FATIGUE_FROM=25, FATIGUE_DMG=150;
const STAR_PCT=.25, LVL_PCT=.04;
/* Grundbudget je Seltenheit, Wachstum pro Level je Seltenheit, Sterne ab denen Fähigkeiten wirken. */
/* Eine Seltenheit ist etwa 1,75 Sterne wert. Leben doppelt, Angriff auf 60 %, damit Karten mehrere Treffer aushalten. */
const RAR_BASE=[600,860,1125,1390], ATK_F=.6, HP_F=2, LVL_PCT_R=[.03,.04,.05,.06], KW_STAR=[5,3,1,1];
function hashS(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
/* Kategorien (Elemente): Wasser schlägt Feuer, Feuer schlägt Erde, Erde schlägt Wasser, Licht und Schatten schlagen sich gegenseitig. */
const CATS={feuer:'Feuer',wasser:'Wasser',erde:'Erde',schatten:'Schatten',licht:'Licht'};
const STRONG={wasser:'feuer',feuer:'erde',erde:'wasser',licht:'schatten',schatten:'licht'};
const WEAKTO={feuer:'wasser',erde:'feuer',wasser:'erde',schatten:'licht',licht:'schatten'};
const STRONG_MULT=1.5;
/* Sets: benannte Kartengruppen innerhalb einer Kategorie. Neue Sets = Erweiterungen. */
const SETS={
  glut:{n:'Glut',l:'G',cat:'feuer'},
  flut:{n:'Flut',l:'F',cat:'wasser'},
  hain:{n:'Hain',l:'H',cat:'erde'},
  nacht:{n:'Nacht',l:'N',cat:'schatten'},
  sonne:{n:'Sonne',l:'S',cat:'licht'},
  /* Freie Sets: gehören zu keinem Gebiet, kommen nur aus Truhen und mischen zwei Kategorien. */
  abyss:{n:'Abyssal',l:'A',cat:'wasser',cats:['wasser','schatten'],col:'#2b7f9e',free:1},
  schmiede:{n:'Sonnenschmiede',l:'Z',cat:'feuer',cats:['feuer','licht'],col:'#c46a22',free:1},
  mangrove:{n:'Mangrovenküste',l:'M',cat:'erde',cats:['erde','wasser'],col:'#4f8a4a',free:1},
  daemmerung:{n:'Dämmerung',l:'D',cat:'schatten',cats:['schatten','licht'],col:'#8a5aa8',free:1},
  totenwald:{n:'Totenwald',l:'T',cat:'schatten',cats:['schatten','erde'],col:'#5d6b3a',free:1},
  kristall:{n:'Kristallsee',l:'K',cat:'licht',cats:['licht','wasser'],col:'#3fa3b8',free:1},
  erwachen:{n:'Das Erwachen',l:'E',cat:'feuer',cats:['feuer','schatten'],col:'#9a3a6a',free:1},
  luft:{n:'Luftpiraten',l:'L',cat:'licht',cats:['licht','feuer'],col:'#b8902a',free:1},
  raeder:{n:'Räderwerk',l:'R',cat:'erde',cats:['erde','feuer'],col:'#8a6a3a',free:1},
  bruecke:{n:'Brückenstadt',l:'B',cat:'erde',cats:['erde','licht'],col:'#9a7a4a',free:1},
  perle:{n:'Perlhafen',l:'P',cat:'wasser',cats:['wasser','licht'],col:'#2f8fa0',free:1},
  variete:{n:'Varieté',l:'V',cat:'schatten',cats:['schatten','licht'],col:'#a03a5a',free:1},
  wueste:{n:'Wüstensand',l:'W',cat:'feuer',cats:['feuer','schatten'],col:'#c8862a',free:1},
  orkan:{n:'Orkanflotte',l:'O',cat:'feuer',cats:['feuer','wasser'],col:'#5a6a7a',free:1},
  /* Gegner-Sets der Kampagne: nie in Truhen, als Belohnung für ein komplett heroisch geschafftes Gebiet. */
  horde:{n:'Ormaks Horde',l:'I',cat:'feuer',col:'#a33a1a',foe:1},
  gefolge:{n:'Ysras Gefolge',l:'II',cat:'wasser',col:'#1f6a8a',foe:1},
  brut:{n:'Urborkes Wurzelbrut',l:'III',cat:'erde',col:'#4f6a2a',foe:1},
  hof:{n:'Der Hohle Hof',l:'IV',cat:'schatten',col:'#5a2a7a',foe:1},
  orden:{n:'Der Lichtorden',l:'V',cat:'licht',col:'#c8a040',foe:1},
  schlaefer:{n:'Die Schläfer',l:'VI',cat:'schatten',col:'#4a2a6a',foe:1},
  teehof:{n:'Bergamotts Hof',l:'VII',cat:'feuer',col:'#8a3a2a',foe:1},
  schaffner:{n:'Die Schaffner',l:'VIII',cat:'schatten',col:'#5a2a6a',foe:1},
  /* Event-Sets: nie in normalen Truhen, nur aus Eventtruhen des Tages-Events. */
  walgesang:{n:'Walgesang',l:'WG',cat:'wasser',cats:['wasser','schatten'],col:'#1f5f9a',ev:1},
  stationnull:{n:'Station Null',l:'SN',cat:'schatten',cats:['schatten','licht'],col:'#6a3a8a',ev:1,story:5},
  roteschlucht:{n:'Rote Schlucht',l:'RS',cat:'feuer',cats:['feuer','erde'],col:'#b8482a',ev:1},
  frostmark:{n:'Frostmark',l:'FM',cat:'wasser',cats:['wasser','erde'],col:'#5aa0c8',ev:1},
  sternenkurs:{n:'Sternenkurs',l:'SK',cat:'licht',cats:['licht','wasser'],col:'#3a6ab8',ev:1},
  neonstadt:{n:'Neonstadt',l:'NS',cat:'schatten',cats:['schatten','feuer'],col:'#c83a9a',ev:1},
  savanne:{n:'Savannenglut',l:'SG',cat:'erde',cats:['erde','licht'],col:'#d8902a',ev:1},
  kirschbluete:{n:'Kirschblütental',l:'KT',cat:'licht',cats:['licht','erde'],col:'#d86a8a',ev:1},
  riff:{n:'Im Riff',l:'IR',cat:'licht',cats:['licht','erde'],col:'#2ab0c0',ev:1},
  maerchen:{n:'Dornenmärchen',l:'DM',cat:'schatten',cats:['erde','schatten'],col:'#7a3a7a',ev:1},
  amazonen:{n:'Amazonenreich',l:'AR',cat:'erde',cats:['erde','feuer'],col:'#5a8a2a',ev:1},
  gladiatoren:{n:'Arena der Gladiatoren',l:'AG',cat:'feuer',cats:['feuer','licht'],col:'#b8442a',ev:1},
  abteilung:{n:'Die Abteilung',l:'DA',cat:'licht',cats:['licht','wasser'],col:'#3a6a5a',ev:1,story:6},
  zug:{n:'Die Zugbesatzung',l:'ZB',cat:'feuer',cats:['feuer','erde'],col:'#8a4a2a',ev:1,story:7},
  hafengosse:{n:'Hafengosse',l:'HG',cat:'schatten',cats:['schatten','wasser'],col:'#4a5a5a',ev:1},
  mechkrieg:{n:'Mechkrieg',l:'MK',cat:'feuer',cats:['feuer','licht'],col:'#8a5a2a',ev:1},
  fremdwelt:{n:'Fremdwelt',l:'FW',cat:'erde',cats:['erde','schatten'],col:'#3a8a6a',ev:1},
  welten:{n:'Zwischen den Welten',l:'ZW',cat:'licht',cats:['licht','schatten'],col:'#6a5ab8',ev:1},
  /* Weihnachtszauber: jedes Jahr am 24. Dezember, nicht in der normalen Rotation. */
  weihnacht:{n:'Weihnachtszauber',l:'WZ',cat:'licht',cats:['licht','wasser'],col:'#b83a3a',ev:1,fest:1},
  /* Spiegelbruch: Premium-Set, nur aus dem Spiegelturm. */
  spiegelbruch:{n:'Spiegelbruch',l:'SB',cat:'feuer',cats:['feuer','schatten'],col:'#8a2a6a',ev:1,turm:1}
};
Object.values(SETS).forEach(x=>{ if(!x.cats) x.cats=[x.cat]; });
/* Setbonus ab 3 verschiedenen Karten eines Sets im Deck, großer Bonus ab 6. */
const SET_BONUS={
  glut:['Glut-Karten +5 % Angriff','zusätzlich Einschlag +50 %'],
  flut:['Held +20 % Leben','Flut-Karten Schild +15 %'],
  hain:['Hain-Karten +10 % Angriff und Leben','zusätzlich Heilung +8 %'],
  nacht:['Nacht-Karten Rache +40 %, +10 % Angriff und Leben','zusätzlich +10 % Angriff und Leben'],
  sonne:['Sonne-Karten Heilung +8 %, +10 % Angriff und Leben','Held heilt 5 % pro Runde, Sonne-Karten +10 % Angriff'],
  abyss:['Abyssal-Karten +10 % Angriff und Leben','zusätzlich heilen sie sich um 5 % pro Runde'],
  schmiede:['Schmiede-Karten erleiden 5 % weniger Schaden','zusätzlich +25 % Angriff in der ersten Runde'],
  mangrove:['Mangroven-Karten +10 % Angriff und Leben','zusätzlich +5 % Angriff in jeder weiteren Runde auf dem Feld'],
  daemmerung:['Dämmerungs-Karten +10 % Angriff und Leben','ihr Elementvorteil steigt auf +75 %'],
  totenwald:['Gegnerische Karten verlieren pro Runde 4 % Leben','die erste eigene Karte, die fällt, kehrt einmal mit 40 % Leben zurück'],
  kristall:['Kristallsee-Karten +10 % Angriff und Leben, in der ersten Runde 20 % weniger Schaden','am Rundenbeginn heilt die schwächste eigene Karte um 15 %'],
  erwachen:['Gegnerische Karten machen in der ersten Runde 15 % weniger Schaden','fällt eine Erwachen-Karte, nimmt die Karte gegenüber 20 % ihrer Lebenspunkte Schaden'],
  luft:['Luftpiraten +10 % Angriff und Leben, Flug trifft Helden mit 50 % mehr Schaden','zusätzlich +10 % Angriff und 20 % weniger Schaden in der ersten Runde'],
  raeder:['Räderwerk-Karten +10 % Angriff und Leben','zusätzlich reparieren sie sich um 4 % pro Runde'],
  bruecke:['Brückenstadt-Karten +10 % Leben','zusätzlich +10 % Angriff und Leben (Zusammenhalt)'],
  perle:['Held +15 % Leben, Perlhafen-Karten +10 % Angriff und Leben','zusätzlich heilt jede besiegte gegnerische Karte deinen Helden um 5 %'],
  variete:['Varieté-Karten +5 % Angriff','gegnerische Karten verlieren pro Runde 3 % Leben'],
  wueste:['Wüstensand-Karten +15 % Angriff und +10 % Leben','zusätzlich +10 % Leben und +6 % Angriff in jeder weiteren Runde auf dem Feld'],
  orkan:['Orkanflotten-Karten +5 % Angriff','zusätzlich +15 % Angriff in der ersten Runde'],
  horde:['Horden-Karten +10 % Angriff','zusätzlich Einschlag +50 %'],
  gefolge:['Held +15 % Leben','Gefolge-Karten Schild +15 %'],
  brut:['Wurzelbrut-Karten +10 % Leben','zusätzlich Heilung +8 %'],
  hof:['Hof-Karten Rache +40 %','zusätzlich +10 % Angriff und Leben'],
  orden:['Ordens-Karten +10 % Leben','Held heilt 5 % pro Runde']
};
/* Setboni als Daten. Stufe 1 ab 3 Karten, Stufe 2 ab 6 (zusätzlich). Kartenwerte gelten für Karten des Sets, Seitenwerte für die ganze Seite. */
const SET_FX={
  glut:[{atk:.15,hp:.1},{kw:{einschlag:1},atk:.1}], flut:[{heroHp:.2},{kw:{schild:1}}], hain:[{hp:.1,atk:.1},{kw:{heilung:1}}],
  nacht:[{kw:{rache:1},atk:.15,hp:.15},{atk:.1,hp:.1}],
  walgesang:[{heroHp:.15,hp:.1},{atk:.15}], stationnull:[{atk:.1,hp:.05},{dr1:.15}], roteschlucht:[{atk1:.2,atk:.05},{atk:.15}],
  frostmark:[{kw:{schild:1/3},hp:.1},{hp:.15,atk:.05}], sternenkurs:[{atk:.15,hp:.15},{heroRegen:.04,atk:.1,hp:.1}], neonstadt:[{atk:.1,hp:.05},{atk:.1}],
  savanne:[{grow:.015,atk:.05},{atk:.1,hp:.1}], kirschbluete:[{atk:.2,hp:.15},{kw:{heilung:1},atk:.1}],
  riff:[{hp:.15,atk:.1},{heroRegen:.04,hp:.1}], maerchen:[{curse:.015,atk:.1},{atk:.15,hp:.1}], amazonen:[{atk:.15,hp:.05},{atk1:.2,atk:.05}], gladiatoren:[{atk:.1,hp:.05},{atk:.05,hp:.05}], sonne:[{kw:{heilung:1},atk:.1},{heroRegen:.05,atk:.1}],
  abyss:[{hp:.1,atk:.1},{kw:{heilung:5/8}}], schmiede:[{kw:{schild:1/3},atk:.05},{atk1:.25,atk:.05}], mangrove:[{atk:.1,hp:.1},{grow:.015}],
  daemmerung:[{atk:.2,hp:.2},{elem:1.75}], totenwald:[{curse:.03,atk:.1},{revive:.5}], kristall:[{dr1:.2,hp:.1,atk:.1},{mend:.06}],
  erwachen:[{fear:.15,atk:.1},{scare:.2}], luft:[{flyHero:.3,hp:.15,atk:.1},{hp:.1}], raeder:[{hp:.1,atk:.1},{kw:{heilung:.5}}],
  bruecke:[{hp:.1},{atk:.1,hp:.1}], horde:[{atk:.1},{kw:{einschlag:1}}], gefolge:[{heroHp:.15},{kw:{schild:1}}], brut:[{hp:.1,atk:.1},{kw:{heilung:1}}], hof:[{kw:{rache:1}},{atk:.1,hp:.1}], orden:[{hp:.15,atk:.2},{heroRegen:.03,atk:.1,hp:.1}], schlaefer:[{hp:.15,atk:.1},{kw:{rache:1}}], teehof:[{hp:.1,atk:.1},{curse:.015}], schaffner:[{hp:.15,atk:.15},{kw:{rache:1},atk:.1,hp:.1}], zug:[{atk:.1,hp:.15},{atk1:.15,heroRegen:.03}], abteilung:[{atk:.15,hp:.1},{atk1:.2,dr1:.1}], perle:[{heroHp:.15,atk:.1,hp:.1},{nets:.05}], variete:[{atk:.05},{curse:.015}], wueste:[{hp:.1,atk:.15},{grow:.025,hp:.1}], orkan:[{atk:.1,hp:.05},{atk1:.15}],
  weihnacht:[{atk:.15,hp:.1},{kw:{heilung:1},atk:.25,hp:.15}], hafengosse:[{curse:.01,atk:.05},{atk:.1,hp:.05}], mechkrieg:[{kw:{schild:1/3},atk:.1},{atk1:.2,hp:.1}],
  fremdwelt:[{grow:.015,hp:.1},{curse:.015,atk:.1}], welten:[{atk:.15,hp:.15},{atk:.1,hp:.05}], spiegelbruch:[{atk:.1,hp:.1},{revive:.12,atk:.05}]
};
/* Setbonus-Texte werden aus den Werten erzeugt, damit Text und Wirkung immer übereinstimmen. */
const KW_LABEL={schild:'Schild',einschlag:'Einschlag',heilung:'Heilung',segen:'Segen',rache:'Rache'};
function fxText(f){
  const P=v=>Math.round(v*100)+' %', out=[];
  if(f.atk&&f.hp&&f.atk===f.hp) out.push('+'+P(f.atk)+' Angriff und Leben'); else { if(f.atk) out.push('+'+P(f.atk)+' Angriff'); if(f.hp) out.push('+'+P(f.hp)+' Leben'); }
  if(f.kw) for(const k in f.kw) out.push(KW_LABEL[k]+' +'+Math.round(f.kw[k]*KWP[k])+' %');
  if(f.atk1) out.push('+'+P(f.atk1)+' Angriff in der ersten Runde');
  if(f.dr1) out.push(P(f.dr1)+' weniger Schaden in der ersten Runde');
  if(f.grow) out.push('+'+P(f.grow)+' Angriff in jeder weiteren Runde auf dem Feld');
  if(f.elem) out.push('Elementvorteil steigt auf +'+P(f.elem-1));
  if(f.flyHero) out.push('Flug trifft Helden mit '+P(f.flyHero)+' mehr Schaden');
  if(f.heroHp) out.push('Held +'+P(f.heroHp)+' Leben');
  if(f.heroRegen) out.push('Held heilt '+P(f.heroRegen)+' pro Runde');
  if(f.curse) out.push('gegnerische Karten verlieren pro Runde '+P(f.curse)+' Leben');
  if(f.mend) out.push('am Rundenbeginn heilt die schwächste eigene Karte um '+P(f.mend));
  if(f.fear) out.push('gegnerische Karten machen in der ersten Runde '+P(f.fear)+' weniger Schaden');
  if(f.scare) out.push('fällt eine Karte des Sets, nimmt die Karte gegenüber '+P(f.scare)+' ihrer Lebenspunkte Schaden');
  if(f.revive) out.push('die erste eigene Karte, die fällt, kehrt einmal mit '+P(f.revive)+' Leben zurück');
  if(f.nets) out.push('jede besiegte gegnerische Karte heilt deinen Helden um '+P(f.nets));
  return out.join(', ');
}
const SIDE_FX=['heroHp','heroRegen','curse','revive','mend','fear','nets'];
const RAR=['Bronze','Silber','Gold','Diamant'], RAR_DESC=['gewöhnlich','ungewöhnlich','selten','sehr selten'];
/* Schlüsselwörter in Punkten. Ein Punkt entspricht: Schild 15 % weniger Schaden, Einschlag 50 % des Angriffs, Heilung 8 % der Lebenspunkte,
   Segen 6 % für alle eigenen Karten, Rache 40 % des Angriffs auf den Helden. */
const KWP={schild:15,einschlag:50,heilung:4,segen:3,rache:40};
const WUT_MAX=5;
for(const k in SET_FX){ const [a,b]=SET_FX[k]; SET_BONUS[k]=['Set-Karten '+fxText(a),'zusätzlich '+fxText(b)].map(t=>t.replace('Set-Karten Held','Held').replace('Set-Karten gegnerische','Gegnerische')); }
const KW={
  schild:{n:'Schild',v:1,d:v=>`Erleidet pro Treffer ${Math.round(v*15)} % weniger Schaden.`},
  durchbruch:{n:'Durchbruch',d:()=>'Überschüssiger Schaden trifft den gegnerischen Helden.'},
  flug:{n:'Flug',d:()=>'Fliegt über die Karte gegenüber und trifft den Helden mit 50 % ihres Angriffs, solange gegenüber kein Flieger steht.'},
  heilung:{n:'Heilung',v:1,d:v=>`Heilt sich zu Rundenbeginn um ${Math.round(v*8)} % ihrer Lebenspunkte.`},
  segen:{n:'Segen',v:1,d:v=>`Heilt zu Rundenbeginn alle eigenen Karten um ${v*6} % ihrer Lebenspunkte.`},
  wut:{n:'Wut',d:()=>'Erhält +10 % Angriff, wenn sie einen Treffer überlebt. Höchstens 5-mal (+50 %).'},
  rache:{n:'Rache',v:1,d:v=>`Fügt beim Tod dem gegnerischen Helden ${v*40} % ihres Angriffs zu.`},
  einschlag:{n:'Einschlag',v:1,d:v=>`Einmalig in der ersten Runde: ${v*50} % ihres Angriffs als Schaden an der Karte gegenüber.`},
  anfuehrer:{n:'Anführer',d:()=>'Einmalig in der ersten Runde: Nachbarkarten erhalten +15 % Angriff.'}
};
function kwVal(k,v){ return KWP[k]?Math.round(v*KWP[k])+' %':''; }
/* id, Name, Set, Seltenheit 0–3 (Bronze, Silber, Gold, Diamant), Angriff, Leben, Schlüsselwörter. Je Set: 2 Bronze, 2 Silber, 1 Gold, 1 Diamant. */
const BASE=[
 ['funkenwicht','Funkenwicht','glut',0,3,3,{}],
 ['glutwolf','Glutwolf','glut',0,3,3,{durchbruch:1}],
 ['brandbogner','Brandbogner','glut',1,3,4,{einschlag:2}],
 ['flammenhexe','Flammenhexe','glut',1,4,4,{einschlag:2}],
 ['schlackenriese','Schlackenriese','glut',2,4,8,{wut:1}],
 ['aschendrache','Aschendrache','glut',3,5,7,{flug:1,einschlag:2}],
 ['tuempelgeist','Tümpelgeist','flut',0,2,4,{heilung:1}],
 ['gezeitenwache','Gezeitenwache','flut',0,2,4,{schild:1}],
 ['perlentaucherin','Perlentaucherin','flut',1,4,5,{}],
 ['nebelheilerin','Nebelheilerin','flut',1,3,5,{segen:1}],
 ['sturmrufer','Sturmrufer','flut',2,5,6,{einschlag:2}],
 ['leviathan','Leviathan','flut',3,6,9,{schild:1}],
 ['moosling','Moosling','hain',0,2,5,{}],
 ['dornenhirsch','Dornenhirsch','hain',0,3,3,{wut:1}],
 ['wurzelhueter','Wurzelhüter','hain',1,2,7,{schild:1}],
 ['rudelfuehrerin','Rudelführerin','hain',1,4,4,{anfuehrer:1}],
 ['alteiche','Alteiche','hain',2,4,9,{heilung:2}],
 ['waldkoenigin','Waldkönigin','hain',3,5,8,{anfuehrer:1,segen:1}],
 ['nachtfalter','Nachtfalter','nacht',0,1,3,{flug:1}],
 ['grabkriecher','Grabkriecher','nacht',0,3,3,{rache:1}],
 ['schattendolch','Schattendolch','nacht',1,5,3,{}],
 ['kraehenschwarm','Krähenschwarm','nacht',1,2,5,{flug:1}],
 ['seelenhaendlerin','Seelenhändlerin','nacht',2,5,7,{rache:2}],
 ['mitternachtsfuerstin','Mitternachtsfürstin','nacht',3,4,8,{flug:1,rache:2}],
 ['irrlicht','Irrlicht','sonne',0,1,4,{flug:1}],
 ['sonneneinhorn','Sonneneinhorn','sonne',0,2,4,{heilung:1}],
 ['lichtritter','Lichtritter','sonne',1,3,5,{schild:1}],
 ['sonnenloewe','Sonnenlöwe','sonne',1,5,5,{durchbruch:1}],
 ['lichtmagier','Lichtmagier','sonne',2,5,7,{einschlag:3}],
 ['seraphin','Seraphin','sonne',3,4,9,{flug:1,segen:2}],
 ['laternenfisch','Laternenfisch','abyss',0,3,3,{einschlag:1},'wasser'],
 ['geisterqualle','Geisterqualle','abyss',0,2,4,{heilung:1},'wasser'],
 ['muraenenwaechter','Muränenwächter','abyss',1,5,4,{durchbruch:1},'wasser'],
 ['matrose','Ertrunkener Matrose','abyss',1,3,5,{rache:1},'schatten'],
 ['tiefenkrake','Tiefenkrake','abyss',2,5,8,{einschlag:2},'wasser'],
 ['abgrundkoenigin','Abgrundkönigin','abyss',3,5,8,{segen:1,rache:1},'schatten'],
 ['essenlehrling','Essenlehrling','schmiede',0,3,3,{wut:1},'feuer'],
 ['schlackengolem','Schlackengolem','schmiede',0,2,5,{schild:1},'feuer'],
 ['lavaschuerfer','Lavaschürfer','schmiede',1,4,4,{durchbruch:1},'feuer'],
 ['runenschmiedin','Runenschmiedin','schmiede',1,3,5,{anfuehrer:1},'licht'],
 ['magmagolem','Magmagolem','schmiede',2,4,9,{schild:1},'feuer'],
 ['sonnenschmied','Der Sonnenschmied','schmiede',3,5,8,{einschlag:2,anfuehrer:1},'licht'],
 ['wurzelkrabbe','Wurzelkrabbe','mangrove',0,2,5,{schild:1},'erde'],
 ['einbaumfischer','Einbaumfischer','mangrove',0,3,3,{einschlag:1},'wasser'],
 ['schlammkrokodil','Schlammkrokodil','mangrove',1,5,4,{durchbruch:1},'erde'],
 ['panzerschildkroete','Panzerschildkröte','mangrove',1,2,7,{schild:1,heilung:1},'erde'],
 ['gezeitenschamanin','Gezeitenschamanin','mangrove',2,4,6,{segen:1},'wasser'],
 ['mangrovenriese','Mangrovenriese','mangrove',3,5,9,{wut:1,heilung:1},'erde'],
 ['daemmerkatze','Dämmerkatze','daemmerung',0,3,3,{rache:1},'schatten'],
 ['morgenfalke','Morgenfalke','daemmerung',0,2,3,{flug:1},'licht'],
 ['mondpriesterin','Mondpriesterin','daemmerung',1,3,5,{segen:1},'schatten'],
 ['vampirjaegerin','Vampirjägerin','daemmerung',1,5,4,{durchbruch:1},'licht'],
 ['gefallenerengel','Gefallener Engel','daemmerung',2,5,6,{flug:1},'schatten'],
 ['eklipsenwaechter','Eklipsenwächter','daemmerung',3,5,8,{einschlag:2,schild:1},'licht'],
 ['ghul','Ghul','totenwald',0,3,3,{wut:1},'schatten'],
 ['giftpilzling','Giftpilzling','totenwald',0,2,4,{rache:1},'erde'],
 ['nekromant','Nekromant','totenwald',1,3,5,{segen:1},'schatten'],
 ['wuergewurzel','Würgewurzel','totenwald',1,3,6,{schild:1},'erde'],
 ['knochenhirsch','Knochenhirsch','totenwald',2,5,6,{durchbruch:1},'schatten'],
 ['totenherrin','Herrin des Totenwalds','totenwald',3,5,8,{rache:2,segen:1},'schatten'],
 ['lichtlibelle','Lichtlibelle','kristall',0,2,3,{flug:1},'licht'],
 ['kristallkarpfen','Kristallkarpfen','kristall',0,2,5,{schild:1},'wasser'],
 ['schwanenritter','Schwanenritter','kristall',1,3,6,{schild:1},'licht'],
 ['lichtelfe','Lichtelfe','kristall',1,4,4,{flug:1},'licht'],
 ['seenixe','Seenixe','kristall',2,4,7,{heilung:2},'wasser'],
 ['seeherrin','Die Herrin vom See','kristall',3,5,8,{einschlag:2,segen:1},'licht'],
 ['flammenkultistin','Flammenkultistin','erwachen',0,3,3,{einschlag:1},'feuer'],
 ['tentakelbrut','Tentakelbrut','erwachen',0,3,4,{wut:1},'schatten'],
 ['gesichtsloser','Der Gesichtslose','erwachen',1,4,4,{anfuehrer:1},'feuer'],
 ['glutaugen','Glutaugen','erwachen',1,4,3,{flug:1},'feuer'],
 ['brunnending','Das Ding im Brunnen','erwachen',2,4,8,{rache:2},'schatten'],
 ['erwachter','Der Erwachte','erwachen',3,6,8,{einschlag:2,durchbruch:1},'feuer'],
 ['flugschuelerin','Flugschülerin','luft',0,2,3,{flug:1},'licht'],
 ['raketenkobold','Raketenkobold','luft',0,4,2,{flug:1},'feuer'],
 ['wolkenkurier','Wolkenkurier','luft',1,3,5,{segen:1},'licht'],
 ['fliegerass','Fliegerass','luft',1,4,4,{flug:1},'licht'],
 ['glutfalke','Glutfalke','luft',2,5,6,{flug:1},'feuer'],
 ['himmelsschiff','Das Himmelsschiff','luft',3,5,9,{flug:1,schild:1},'licht'],
 ['zahnradkaefer','Zahnradkäfer','raeder',0,2,5,{schild:1},'erde'],
 ['kesselflicker','Kesselflicker','raeder',0,3,3,{wut:1},'feuer'],
 ['uhrwerkhund','Uhrwerkhund','raeder',1,4,4,{wut:1},'erde'],
 ['erfinderin','Erfinderin','raeder',1,3,5,{segen:1},'erde'],
 ['dampfritter','Dampfritter','raeder',2,5,7,{schild:1},'feuer'],
 ['messingkoloss','Der Messingkoloss','raeder',3,5,10,{schild:2},'erde'],
 ['baeuerin','Bäuerin','bruecke',0,3,5,{heilung:1},'erde'],
 ['holzfaeller','Holzfäller','bruecke',0,5,3,{wut:1},'erde'],
 ['jaegerin','Jägerin','bruecke',1,5,3,{einschlag:1},'erde'],
 ['apotheker','Apotheker','bruecke',1,2,5,{segen:1},'licht'],
 ['steinmetz','Steinmetz','bruecke',2,3,6,{schild:1},'erde'],
 ['baumeisterin','Die Baumeisterin','bruecke',3,4,6,{anfuehrer:1,schild:1},'licht'],
 ['fischerin','Fischerin','perle',0,5,4,{wut:1},'wasser'],
 ['netzflickerin','Netzflickerin','perle',0,3,6,{schild:1},'wasser'],
 ['lotse','Lotse','perle',1,4,4,{durchbruch:1},'wasser'],
 ['schiffsbaumeisterin','Schiffsbaumeisterin','perle',1,3,5,{schild:1},'licht'],
 ['hafenmeister','Hafenmeister','perle',2,4,5,{anfuehrer:1},'wasser'],
 ['leuchtturmwaerterin','Leuchtturmwärterin','perle',3,4,6,{segen:1,heilung:1},'licht'],
 ['messerwerferin','Messerwerferin','variete',0,5,3,{einschlag:1},'schatten'],
 ['seiltaenzerin','Seiltänzerin','variete',0,3,3,{flug:1},'licht'],
 ['wahrsagerin','Wahrsagerin','variete',1,2,5,{rache:1},'schatten'],
 ['puppenspieler','Puppenspieler','variete',1,3,5,{anfuehrer:1},'schatten'],
 ['feuerschlucker','Der Feuerschlucker','variete',2,5,4,{einschlag:2},'licht'],
 ['zirkusdirektor','Der Zirkusdirektor','variete',3,5,7,{segen:1,rache:1},'schatten'],
 ['glutskorpion','Glutskorpion','wueste',0,4,4,{durchbruch:1},'feuer'],
 ['karawanenfuehrerin','Karawanenführerin','wueste',0,4,5,{wut:1},'feuer'],
 ['grabraeuber','Grabräuber','wueste',1,5,3,{wut:1},'schatten'],
 ['nomadenkriegerin','Nomadenkriegerin','wueste',1,5,4,{durchbruch:1},'feuer'],
 ['dschinn','Der Dschinn','wueste',2,4,5,{flug:1},'schatten'],
 ['sphinx','Die Sphinx','wueste',3,5,7,{schild:1,einschlag:2},'feuer'],
 ['schiffsmaedchen','Schiffsmädchen','orkan',0,3,4,{flug:1},'wasser'],
 ['pulveraffe','Pulveraffe','orkan',0,4,2,{einschlag:1},'feuer'],
 ['kanonierin','Kanonierin','orkan',1,5,3,{einschlag:1},'feuer'],
 ['enterkapitaen','Enterkapitän','orkan',1,4,5,{durchbruch:1},'feuer'],
 ['seeungeheuer','Seeungeheuer an der Kette','orkan',2,4,7,{wut:1},'wasser'],
 ['geisterschiff','Das brennende Geisterschiff','orkan',3,6,6,{einschlag:2,rache:1},'feuer'],
 ['aschekobold','Aschekobold','horde',0,4,3,{einschlag:1}],
 ['lavahund','Lavahund','horde',0,4,4,{wut:1}],
 ['glutsoldat','Glutsoldat','horde',1,4,5,{schild:1}],
 ['feuerspeierin','Feuerspeierin','horde',1,5,3,{einschlag:1}],
 ['schlackenhauptmann','Schlackenhauptmann','horde',2,4,6,{anfuehrer:1}],
 ['ormak','Schlackenfürst Ormak','horde',3,4,8,{einschlag:2,schild:1}],
 ['gischtgeist','Gischtgeist','gefolge',0,3,3,{flug:1}],
 ['krabbenrotte','Krabbenrotte','gefolge',0,3,5,{schild:1}],
 ['ertrunkenerwaechter','Ertrunkener Wächter','gefolge',1,4,5,{durchbruch:1}],
 ['sirene','Sirene','gefolge',1,3,4,{segen:1}],
 ['tiefseeschlange','Tiefseeschlange','gefolge',2,5,5,{wut:1}],
 ['ysra','Gezeitenmutter Ysra','gefolge',3,4,7,{heilung:2,segen:1}],
 ['dornling','Dornling','brut',0,4,3,{rache:1}],
 ['moosgeist','Moosgeist','brut',0,2,5,{heilung:1}],
 ['rankenwuerger','Rankenwürger','brut',1,5,4,{durchbruch:1}],
 ['pilzhueterin','Pilzhüterin','brut',1,2,6,{segen:1}],
 ['borkenbaer','Borkenbär','brut',2,4,7,{wut:1}],
 ['urborke','Urborke, die Alteiche','brut',3,3,9,{heilung:2,schild:1}],
 ['hohlkraehe','Hohlkrähe','hof',0,3,3,{flug:1}],
 ['schattenknecht','Schattenknecht','hof',0,4,4,{rache:1}],
 ['seelenfaenger','Seelenfänger','hof',1,3,5,{heilung:1}],
 ['mondhexe','Mondhexe','hof',1,5,3,{einschlag:1}],
 ['hohlegarde','Die hohle Garde','hof',2,4,6,{schild:1}],
 ['hohlerkoenig','Der Hohle König','hof',3,5,7,{rache:2,segen:1}],
 ['novize','Ordensnovize','orden',0,3,4,{segen:1}],
 ['lichtfalke','Lichtfalke','orden',0,4,2,{flug:1}],
 ['sonnenwaechter','Sonnenwächter','orden',1,3,6,{schild:1}],
 ['inquisitorin','Inquisitorin','orden',1,5,4,{durchbruch:1}],
 ['strahlende','Der Strahlende','orden',2,5,5,{flug:1}],
 ['aurel','Erzseraphin Aurel','orden',3,5,7,{flug:1,einschlag:1,segen:1}],
 /* Folge 1: die Gegner von Station Null */
 ['sporenschwarm','Sporenschwarm','schlaefer',0,3,3,{flug:1}],
 ['vereistertechniker','Vereister Techniker','schlaefer',0,4,4,{schild:1}],
 ['uebernommenedrohne','Übernommene Drohne','schlaefer',1,5,4,{durchbruch:1}],
 ['doktorlind','Doktor Lind','schlaefer',1,3,5,{heilung:1}],
 ['kommandantmarek','Kommandant Marek','schlaefer',2,4,6,{anfuehrer:1}],
 ['reaktorchor','Der Reaktorchor','schlaefer',3,5,8,{heilung:2,rache:1}],
 ['fliegendefische','Fliegende Fische','walgesang',0,3,3,{flug:1}],
 ['schattenrochen','Schattenrochen','walgesang',0,3,5,{schild:1},'schatten'],
 ['grindwalschule','Grindwalschule','walgesang',1,3,6,{segen:1}],
 ['hammerhai','Hammerhai','walgesang',1,5,4,{wut:1},'schatten'],
 ['orcamatriarchin','Orca-Matriarchin','walgesang',2,5,5,{anfuehrer:1}],
 ['pottwal','Der Mächtige Pottwal','walgesang',3,4,9,{schild:1,heilung:1}],
 ['wartungsdrohne','Wartungsdrohne','stationnull',0,2,4,{flug:1},'licht'],
 ['sporenbrut','Sporenbrut','stationnull',0,4,3,{rache:1}],
 ['kryoschlaeferin','Kryo-Schläferin','stationnull',2,5,4,{einschlag:1},'licht'],
 ['infizierter','Der Infizierte','stationnull',1,4,5,{wut:1}],
 ['androidin','Androidin K-7','stationnull',1,4,6,{schild:1},'licht'],
 ['reaktording','Das Ding im Reaktor','stationnull',3,5,8,{heilung:1,rache:1}],
 ['goldgraeber','Goldgräber','roteschlucht',0,3,5,{schild:1},'erde'],
 ['kutschenraeuberin','Postkutschenräuberin','roteschlucht',0,4,3,{durchbruch:1}],
 ['sheriff','Sheriff','roteschlucht',1,4,5,{anfuehrer:1},'erde'],
 ['kopfgeldjaegerin','Kopfgeldjägerin','roteschlucht',1,5,3,{einschlag:1}],
 ['pistolero','Der Pistolero','roteschlucht',2,6,4,{einschlag:1}],
 ['hoellenexpress','Der Höllenexpress','roteschlucht',3,6,7,{durchbruch:1,schild:1},'erde'],
 ['schneefuchs','Schneefuchs','frostmark',0,4,3,{wut:1}],
 ['mammutkalb','Mammutkalb','frostmark',0,2,6,{schild:1},'erde'],
 ['runenjaegerin','Runenjägerin','frostmark',1,5,3,{flug:1}],
 ['frostbaer','Frostbär','frostmark',1,4,6,{schild:1},'erde'],
 ['nordlichtschamane','Nordlicht-Schamane','frostmark',2,3,6,{segen:1,heilung:1}],
 ['eisriese','Der Eisriese','frostmark',3,5,9,{schild:2},'erde'],
 ['navigationsdroide','Navigationsdroide','sternenkurs',0,2,5,{segen:1}],
 ['nebelquallen','Nebelquallen','sternenkurs',0,3,4,{flug:1},'wasser'],
 ['sternenschmugglerin','Sternenschmugglerin','sternenkurs',1,5,4,{durchbruch:1}],
 ['ozeanweltbewohner','Ozeanwelt-Bewohner','sternenkurs',1,4,5,{heilung:1},'wasser'],
 ['raumschiffkapitaen','Raumschiff-Kapitän','sternenkurs',2,4,6,{anfuehrer:1}],
 ['sternenwal','Der Sternenwal','sternenkurs',3,4,9,{flug:1,segen:1},'wasser'],
 ['strassenhackerin','Straßenhackerin','neonstadt',0,3,4,{einschlag:1}],
 ['neonkatze','Neonkatze','neonstadt',0,4,3,{flug:1},'feuer'],
 ['cyberarmsoeldner','Söldner mit Cyberarm','neonstadt',1,6,4,{durchbruch:1},'feuer'],
 ['schattenagentin','Schattenagentin','neonstadt',1,5,3,{flug:1}],
 ['strassenboss','Straßenboss','neonstadt',2,5,5,{anfuehrer:1},'feuer'],
 ['konzernki','Die Konzern-KI','neonstadt',3,5,8,{einschlag:1,schild:1}],
 ['erdmaennchen','Erdmännchen','savanne',0,3,4,{segen:1}],
 ['webervoegel','Webervögel','savanne',0,3,3,{flug:1},'licht'],
 ['gepard','Gepard','savanne',1,6,3,{durchbruch:1},'licht'],
 ['nashorn','Nashorn','savanne',1,4,6,{schild:1}],
 ['loewin','Löwin','savanne',2,5,5,{anfuehrer:1},'licht'],
 ['elefantenpatriarch','Der Elefantenpatriarch','savanne',3,4,10,{schild:1,segen:1}],
 ['gluehwuermchengeist','Glühwürmchengeist','kirschbluete',0,4,3,{heilung:1}],
 ['tanuki','Tanuki','kirschbluete',0,3,5,{wut:1},'erde'],
 ['tempelwaechterin','Tempelwächterin','kirschbluete',1,5,4,{segen:1}],
 ['steinloewe','Steinlöwe','kirschbluete',1,4,6,{schild:1},'erde'],
 ['samurai','Wandernder Samurai','kirschbluete',2,6,4,{durchbruch:1},'erde'],
 ['kitsune','Die Neunschwänzige Füchsin','kirschbluete',3,5,8,{flug:1,heilung:1}],
 ['clownfische','Clownfische','riff',0,3,4,{segen:1}],
 ['seepferdchen','Seepferdchen','riff',0,3,4,{schild:1},'erde'],
 ['meeresschildkroete','Meeresschildkröte','riff',1,3,7,{schild:1},'erde'],
 ['mantarochen','Mantarochen','riff',1,5,4,{flug:1}],
 ['mimikoktopus','Mimik-Oktopus','riff',2,5,5,{rache:1},'erde'],
 ['walhai','Der Sanfte Riese','riff',3,4,10,{segen:1,heilung:1}],
 ['brotkrumenkinder','Brotkrumenkinder','maerchen',0,3,4,{segen:1},'erde'],
 ['lebkuchenhexe','Lebkuchenhexe','maerchen',0,4,3,{rache:1}],
 ['rotkaeppchen','Rotkäppchen','maerchen',1,4,5,{schild:1},'erde'],
 ['boeserwolf','Der Böse Wolf','maerchen',1,6,4,{wut:1}],
 ['dornenritter','Dornröschens Ritter','maerchen',2,5,6,{durchbruch:1},'erde'],
 ['spiegelkoenigin','Die Spiegelkönigin','maerchen',3,5,8,{einschlag:1,rache:1}],
 ['speerwerferin','Speerwerferin','amazonen',0,4,3,{einschlag:1}],
 ['falknerin','Falknerin','amazonen',0,3,3,{flug:1},'feuer'],
 ['schildmaid','Schildmaid','amazonen',1,3,7,{schild:1}],
 ['pantherreiterin','Pantherreiterin','amazonen',1,6,4,{durchbruch:1},'feuer'],
 ['kriegspriesterin','Kriegspriesterin','amazonen',2,4,6,{segen:1,heilung:1}],
 ['amazonenkoenigin','Die Amazonenkönigin','amazonen',3,6,7,{anfuehrer:1,einschlag:1},'feuer'],
 ['netzkaempfer','Netzkämpfer','gladiatoren',0,3,4,{schild:1},'licht'],
 ['wagenlenker','Wagenlenker','gladiatoren',0,4,3,{durchbruch:1}],
 ['loewenbaendiger','Löwenbändiger','gladiatoren',1,4,4,{wut:1}],
 ['schildbrecher','Schildbrecher','gladiatoren',1,5,5,{durchbruch:1},'licht'],
 ['lanista','Der Lanista','gladiatoren',2,3,6,{anfuehrer:1,segen:1},'licht'],
 ['champion','Der Champion','gladiatoren',3,5,8,{wut:1}],
 /* Folge 2: Bergamotts Hof (Gegner) und die Abteilung (Verbündete, kommen aus der Geschichte und dem Event) */
 ['handlanger','Handlanger mit Melone','teehof',0,4,3,{einschlag:1}],
 ['teedrohne','Teetassen-Drohne','teehof',0,3,3,{flug:1}],
 ['giftmischerin','Die Giftmischerin','teehof',1,3,5,{heilung:1}],
 ['croupier','Der Croupier','teehof',1,5,3,{durchbruch:1}],
 ['stahlkiefer','Der Stahlkiefer','teehof',2,5,6,{schild:1,wut:1}],
 ['bergamott','Lord Bergamott','teehof',3,4,8,{anfuehrer:1,segen:1}],
 ['funkerin','Funkerin Nell','abteilung',0,3,4,{segen:1}],
 ['fahrer','Fahrer Fitch','abteilung',0,4,4,{durchbruch:1},'wasser'],
 ['butler','Butler Pembroke','abteilung',1,3,6,{schild:1},'wasser'],
 ['tueftler','Tüftler Oswin','abteilung',1,5,3,{einschlag:1}],
 ['chefin','Die Chefin','abteilung',2,3,6,{anfuehrer:1,schild:1}],
 ['laura','Agentin Laura','abteilung',3,6,6,{einschlag:1,durchbruch:1}],
 /* Folge 3: Die Schaffner (Gegner) und die Zugbesatzung (Verbündete, kommen aus der Geschichte und später aus Eventtruhen) */
 ['knipser','Der Knipser','schaffner',0,4,3,{wut:1}],
 ['bremser','Der Bremser','schaffner',0,3,6,{schild:1}],
 ['kontrolleur','Der Kontrolleur','schaffner',1,4,5,{rache:1}],
 ['weichensteller','Der Weichensteller','schaffner',1,5,4,{durchbruch:1}],
 ['signalgeist','Der Signalgeist','schaffner',2,4,6,{flug:1,einschlag:1}],
 ['fahrdienstleiter','Der Fahrdienstleiter','schaffner',3,5,8,{anfuehrer:1,segen:1}],
 ['streckenlaeufer','Der Streckenläufer','zug',0,4,3,{durchbruch:1},'erde'],
 ['postbeamter','Der Postbeamte','zug',0,3,5,{schild:1},'erde'],
 ['heizerin','Heizerin Greta','zug',1,5,5,{wut:1}],
 ['schlafwagenschaffner','Der Schlafwagenschaffner','zug',1,3,6,{segen:1},'licht'],
 ['reisende','Vera, die Reisende','zug',2,4,6,{einschlag:1},'schatten'],
 ['lokfuehrer','Daniel, der Lokführer','zug',3,5,8,{anfuehrer:1,schild:1}],
 /* Weihnachtszauber */
 ['lebkuchenwicht','Lebkuchenwicht','weihnacht',0,4,3,{wut:1}],
 ['schneemann','Schneemann','weihnacht',0,2,6,{schild:1},'wasser'],
 ['frostrentier','Frostrentier','weihnacht',1,4,5,{flug:1},'wasser'],
 ['werkstattwichtel','Werkstattwichtel','weihnacht',1,3,5,{segen:1}],
 ['lichterkoenigin','Die Lichterkönigin','weihnacht',2,4,6,{segen:1}],
 ['weihnachtsmann','Der Weihnachtsmann','weihnacht',3,5,9,{flug:1,anfuehrer:1},'wasser'],
 /* Hafengosse */
 ['taschendiebin','Taschendiebin','hafengosse',0,4,3,{durchbruch:1}],
 ['rattenfaenger','Rattenfänger','hafengosse',0,3,4,{rache:1}],
 ['schmugglerin','Schmugglerin','hafengosse',1,4,5,{schild:1},'wasser'],
 ['gossentaucher','Gossentaucher','hafengosse',1,5,4,{einschlag:1},'wasser'],
 ['hehlerin','Die Hehlerin','hafengosse',2,4,6,{segen:1,rache:1}],
 ['gossenkoenig','Der Gossenkönig','hafengosse',3,6,7,{anfuehrer:1,durchbruch:1},'wasser'],
 /* Mechkrieg */
 ['mechanikerin','Mechanikerin','mechkrieg',0,3,5,{heilung:1}],
 ['drohnenschwarm','Drohnenschwarm','mechkrieg',0,3,3,{flug:1},'licht'],
 ['spaehermech','Späher-Mech','mechkrieg',1,5,4,{einschlag:1},'licht'],
 ['veteranenpilot','Veteranenpilot','mechkrieg',1,4,6,{wut:1}],
 ['kommandantin','Die Kommandantin','mechkrieg',2,4,6,{anfuehrer:1},'licht'],
 ['kolossmech','Der Koloss','mechkrieg',3,6,9,{schild:1,einschlag:1}],
 /* Fremdwelt */
 ['xenobiologin','Xenobiologin','fremdwelt',0,3,4,{heilung:1}],
 ['sporenschwaermer','Sporenschwärmer','fremdwelt',0,3,3,{flug:1},'schatten'],
 ['rankenwandler','Rankenwandler','fremdwelt',1,4,6,{schild:1}],
 ['sechsbeiner','Sechsbeiner','fremdwelt',1,6,4,{wut:1},'schatten'],
 ['expeditionsleiter','Der Expeditionsleiter','fremdwelt',2,5,5,{anfuehrer:1}],
 ['schwarmkoenigin','Die Schwarmkönigin','fremdwelt',3,5,9,{rache:1,heilung:1},'schatten'],
 /* Zwischen den Welten */
 ['fliegerin','Fliegerin','welten',0,4,3,{flug:1}],
 ['steinzeitjaeger','Steinzeitjäger','welten',0,4,4,{wut:1},'schatten'],
 ['legionaer','Legionär','welten',1,3,7,{schild:1}],
 ['jazzsaengerin','Jazzsängerin','welten',1,4,5,{segen:1},'schatten'],
 ['astronautin','Die Astronautin','welten',2,5,5,{flug:1,einschlag:1}],
 ['weltenwanderer','Der Weltenwanderer','welten',3,5,8,{segen:1,durchbruch:1},'schatten'],
 /* Spiegelbruch (Spiegelturm) */
 ['aschefunke','Aschefunke','spiegelbruch',0,4,3,{einschlag:1}],
 ['spiegelmerle','Spiegel-Merle','spiegelbruch',0,3,5,{rache:1},'schatten'],
 ['spiegeljuna','Spiegel-Juna','spiegelbruch',1,5,4,{durchbruch:1},'schatten'],
 ['spiegellaura','Spiegel-Laura','spiegelbruch',1,6,4,{wut:1}],
 ['spiegelseda','Spiegel-Seda','spiegelbruch',2,5,6,{einschlag:1,rache:1}],
 ['gefallenerkartenbinder','Der Gefallene Kartenbinder','spiegelbruch',3,6,9,{anfuehrer:1,rache:1,schild:1},'schatten']
].map(([id,n,set,r,a0,h0,k,cat])=>{
  /* Grundwerte je Seltenheit liegen eng beieinander. Jede Karte hat ihr eigenes Verhältnis von Angriff zu Leben (30–70 %). */
  const x=hashS(id), u=(x%1000)/1000, T=Math.round(RAR_BASE[r]*(1+((x>>10)%7-3)/100)/10)*10;
  const share=Math.min(.7,Math.max(.3,.45*a0/(a0+h0)+.55*(.3+.4*u))), a=Math.round(T*share*ATK_F/10)*10, h=Math.round(T*(1-share)*HP_F/10)*10;
  return {id,n,set,cat:cat||SETS[set].cat,r,a,h,k};
});
/* Fähigkeiten wachsen mit: Bronze erst mit 5 Sternen, Silber ab 3 Sternen, Gold und Diamant von Anfang an. Vorher stehen sie nicht auf der Karte. */
function kwOf(id,star){ const c=CARD[id]; return (star||1)>=KW_STAR[c.r]?c.k:{}; }
const CARD={}; BASE.forEach(c=>CARD[c.id]=c);
const STARTER=['funkenwicht','tuempelgeist','moosling','irrlicht','nachtfalter'];

/* ====== Kampagne: 5 Gebiete, je eines pro Kategorie, je 8 Gefechte. Gegner nur aus dem Set des Gebiets. ====== */
const AREAS=[
 {set:'glut',foe:'horde',n:'I · Der Aschenpfad',s:'Funken, Wölfe und der Schlackenfürst.',img:'kapitel-1',unl:['glutwolf','brandbogner','flammenhexe']},
 {set:'flut',foe:'gefolge',n:'II · Die versunkene Küste',s:'Nebel, Gischt und die Gezeitenmutter.',img:'kapitel-2',unl:['gezeitenwache','perlentaucherin','nebelheilerin']},
 {set:'hain',foe:'brut',n:'III · Der Wurzelwald',s:'Moos, Dornen und die älteste Eiche.',img:'kapitel-4',unl:['dornenhirsch','wurzelhueter','rudelfuehrerin']},
 {set:'nacht',foe:'hof',n:'IV · Das Hohle Reich',s:'Krähen, Gräber und der Hohle König.',img:'kapitel-3',unl:['grabkriecher','schattendolch','kraehenschwarm']},
 {set:'sonne',foe:'orden',n:'V · Die Sonnenwacht',s:'Der Orden des Lichts und seine Erzseraphin.',img:'kapitel-5',unl:['sonneneinhorn','lichtritter','sonnenloewe'],fin:'Die Erzseraphin ist gefallen',end:'ende'},
 /* Folge 1 der Kampagne nach dem Prolog. Gegner sind „Die Schläfer“. Wer alles heroisch schafft, bekommt das Set und Linds Sondermotiv (heroSkin).
    Karten gibt es hier nicht über Freischalt-Gefechte, sondern zusammen mit den Sondermotiven aus der Geschichte (STORY_REW). */
 {set:'stationnull',foe:'schlaefer',ep:'Folge 1',heroSkin:[['doktorlind',1]],n:'Folge 1 · Station Null',s:'Kälte, Sporen und das Ding im Reaktor.',img:'kapitel-6',unl:[],fin:'Das Ding ist gebunden',end:'f1ende'},
 /* Folge 2: Nebelhafen. Die Karten der Abteilung kommen aus der Geschichte (STORY_REW). */
 {set:'abteilung',foe:'teehof',ep:'Folge 2',n:'Folge 2 · Um Punkt Fünf',s:'Regen, Tee und ein Lord, der nie verliert.',img:'kapitel-7',unl:[],fin:'Bergamott ist verhaftet',end:'f2ende'},
 /* Folge 3: Der letzte Zug. Die Karten der Zugbesatzung kommen aus der Geschichte (STORY_REW). Gefecht 8 kann man nicht gewinnen (LOSE_STAGE). */
 {set:'zug',foe:'schaffner',ep:'Folge 3',n:'Folge 3 · Der letzte Zug',s:'Ein Zug durch die Risse. Bezahlt wird mit Erinnerungen.',img:'kapitel-8',boost:1.1,unl:[],fin:'Der Fahrdienstleiter ist aufgehalten',end:'f3ende'}
];
/* Kampagne: 16 Gefechte je Gebiet. Die alten 8 Gefechte liegen auf den geraden Plätzen, dazwischen je ein leichteres neues. */
const STAGES_PER=16;
const STAGE_NAMES_OLD=[
 'Funkenplage','Glimmende Hecke','Wolfsrudel','Brandwache am Pass','Rauchende Felder','Schmiede der Asche','Der Glutturm','Schlackenfürst Ormak',
 'Tümpelgeister','Nebelbucht','Die Gezeitenwache','Perlengrund','Das Wrack','Sturmküste','Der Leuchtturm','Gezeitenmutter Ysra',
 'Moosige Senke','Dornendickicht','Die Wurzelbrücke','Hirschpfad','Rudelfelsen','Der Steinkreis','Herz des Waldes','Urborke, die Alteiche',
 'Krähenfeld','Grabhügel','Seelenmarkt','Nachtfalterwald','Schattengasse','Die Knochenbrücke','Die hohle Garde','Der Hohle König',
 'Irrlichtschwarm','Der Sonnenweg','Orden des Lichts','Löwenfelsen','Die Spiegelhalle','Das Himmelstor','Die letzte Wacht','Erzseraphin Aurel'
];
const STAGE_NAMES_NEW=[
 'Der Ascheweg','Kohlenbrücke','Funkenschlucht','Die Glutmine','Rußdorf','Lavarinne','Die Brennöfen','Schlackenstufen',
 'Strandgut','Salzklippen','Muschelbank','Flutgräben','Gischtpfad','Seetangwald','Ertrunkene Kapelle','Am Strudelrand',
 'Waldrand','Pilzlichtung','Farnschlucht','Baumhausdorf','Wurzeltunnel','Moorsteg','Die Kristallquelle','Uralte Pforte',
 'Totenacker','Die Vogelscheuchen','Gruft am Hügel','Galgenweg','Nebelsumpf','Ruinenkapelle','Mondschatten','Das Burgtor',
 'Mühlenweg','Der Bergpass','Der Wachturm','Brücke der Banner','Die weiße Kuppel','Brunnen des Lichts','Der Säulengang','Die Tempelstufen'
];
const STAGE_NAMES=[]; for(let a=0;a<5;a++) for(let k=0;k<8;k++){ STAGE_NAMES.push(STAGE_NAMES_NEW[a*8+k],STAGE_NAMES_OLD[a*8+k]); }
/* Folge 1: Station Null, je vier Gefechte in Andockschleuse, Kälteschlafkammer, Laboren und Reaktorkern. */
STAGE_NAMES.push('Die Schleuse','Ring A','Die Namenswand','Schicht sieben','Der Kapselsaal','Kapsel zwölf','Kältenebel','Die Treppenschächte',
 'Die Sammlung','Das Türprotokoll','Die Brutschränke','Der dritte Ring','Die warme Treppe','Laufsteg der Schläfer','Notkühlung','Der Reaktorchor');
/* Folge 2: Um Punkt Fünf, je vier Gefechte in Teehaus, Casino, Verfolgung und Vulkan. */
STAGE_NAMES.push('Die Teestube','Der Samowar','Gas im Salon','Der Hinterhof','Am Fluss bei Nacht','Die Garderobe','Der grüne Tisch','Der hohe Einsatz',
 'Über die Dächer','Die Gasse','Die Docks','Gleis neun','Die Teeterrassen','Das Gewächshaus','Die Lavabrücke','Lord Bergamott');
/* Folge 3: Der letzte Zug, je vier Gefechte in Dust Creek, der Lichterstadt, dem Weißen Nichts und in Nirgendwo. */
STAGE_NAMES.push('Der Wasserkran','Die Knipser','Der Postwagen','Abfahrt Dust Creek','Der Speisewagen','Fahrgäste ohne Gesicht','Die Notbremse','Zu viele',
 'Die Schneewehe','Die Bremser','Der Schlafwagen','Der Signalgeist','Die Stadt, die es nie gab','Über die Dächer','Alle Signale auf Halt','Der Fahrdienstleiter');
/* Das eine Gefecht, das man verlieren muss: beim ersten Mal viel zu stark, „Nochmal“ gesperrt, danach geht es mit der Zwischensequenz weiter. */
const LOSE_STAGE=120;
const UNLOCK_SLOTS=[3,8,13]; /* Gefecht 4, 9 und 14 eines Gebiets schalten je eine Karte frei. */
/* Werte der alten 8 Gefechte; die neuen Zwischengefechte übernehmen die Werte des vorigen alten Gefechts (leichter). */
const RMAX8=[[0,0,0,0,0,0,0,0],[0,0,0,1,1,1,1,1],[0,0,1,1,1,2,2,1],[0,0,0,1,1,1,1,1],[0,0,1,1,1,2,2,1],[0,0,1,1,1,1,1,1],[0,1,1,1,1,2,2,1],[1,1,2,2,2,2,2,2]];
const AREA_LVL8=[[1,2,2,3,3,3,3,1],[5,5,5,5,4,4,4,4],[9,9,9,7,7,7,6,6],[11,10,9,10,10,9,9,10],[14,14,14,13,13,13,12,11],[18,18,18,18,16,15,16,16],[23,23,23,23,21,22,22,21],[25,25,25,25,25,25,25,25]];
const AREA_SIZE8=[[3,3,4,4,4,5,5,5],[3,4,4,5,5,5,5,6],[5,6,6,7,7,7,7,6],[6,6,7,6,7,8,7,6],[4,5,5,6,6,6,6,7],[5,5,6,6,6,6,6,7],[5,6,6,6,7,7,7,7],[6,7,7,7,8,8,8,8]];
const x16=(T,first)=>T.map((r,a)=>r.flatMap((v,k)=>[k?Math.min(r[k-1],v):first(v,a),v]));
const RMAX=x16(RMAX8,v=>v), AREA_LVL=x16(AREA_LVL8,(v,a)=>a?AREA_LVL8[a-1][7]-1:v), AREA_SIZE=x16(AREA_SIZE8,v=>Math.max(3,v-1));
const STAGES=STAGE_NAMES.map((n,k)=>{
  const a=Math.floor(k/STAGES_PER), i=k%STAGES_PER, boss=i===STAGES_PER-1, A=AREAS[a], u=UNLOCK_SLOTS.indexOf(i), lvl=AREA_LVL[a][i];
  return {id:k+1,area:a,i,n,boss,set:A.foe,ex:A.ex||[],cat:SETS[A.foe].cat,unlock:u>=0&&A.unl[u]||'',weak:k<2,
    size:AREA_SIZE[a][i], rmax:RMAX[a][i], top:boss?3:-1,
    lvl, star:Math.min(MAXSTAR,Math.ceil(lvl/5)), hp:Math.round((800+i*30+(boss?400:0))*(boss&&!A.ep?.8:1)*mult(Math.min(MAXSTAR,Math.ceil(lvl/5)),lvl)/10)*10,
    gold:boss?150+a*75:40+a*20+Math.round(i*2.5)};
});
/* Bedingungen für einzelne Gefechte. card = Pflichtkarte, cat/set = mindestens n Karten, max = höchstens n Karten, nor = keine Karte ab Seltenheit r.
   Fehlende Karten werden für den Kampf geliehen. Heroisch wird jede Bedingung strenger (condHard). */
const STAGE_COND={
  12:[{t:'cat',c:'feuer',n:2}],
  28:[{t:'cat',c:'wasser',n:2}], 30:[{t:'card',id:'leuchtturmwaerterin'}], 32:[{t:'cat',c:'wasser',n:3}],
  44:[{t:'cat',c:'erde',n:2}], 48:[{t:'nor',r:3}],
  60:[{t:'cat',c:'schatten',n:2}], 64:[{t:'nor',r:3}],
  72:[{t:'cat',c:'licht',n:3}], 76:[{t:'set',s:'sonne',n:2}], 80:[{t:'card',id:'funkenwicht'}],
  84:[{t:'card',id:'wartungsdrohne'}], 88:[{t:'card',id:'androidin'},{t:'cat',c:'licht',n:3}], 92:[{t:'set',s:'stationnull',n:3}], 96:[{t:'card',id:'kryoschlaeferin'},{t:'card',id:'androidin'}],
  100:[{t:'card',id:'tueftler'}], 104:[{t:'card',id:'laura'}], 108:[{t:'set',s:'abteilung',n:3}], 112:[{t:'card',id:'laura'},{t:'card',id:'kryoschlaeferin'}],
  116:[{t:'card',id:'heizerin'}], 124:[{t:'set',s:'zug',n:3}], 128:[{t:'card',id:'lokfuehrer'},{t:'card',id:'kryoschlaeferin'}]
};
function condHard(cs){ const out=cs.map(c=>c.t==='cat'||c.t==='set'?Object.assign({},c,{n:c.n+1}):c.t==='max'?Object.assign({},c,{n:c.n-1}):c.t==='nor'?Object.assign({},c,{r:Math.max(2,c.r-1)}):c);
  if(!cs.some(c=>c.t==='max'||c.t==='nor')) out.push({t:'max',n:7}); return out; }
function stageCond(st,hero){ const cs=STAGE_COND[st.id]||[]; return hero&&cs.length?condHard(cs):cs; }
const BOSS_ID=a=>(a+1)*STAGES_PER, LAST_ID=AREAS.length*STAGES_PER;
/* Seltenheitsregel für jedes Deck (Spieler und Gegner): höchstens 1 Diamant, Diamant+Gold höchstens 3,
   Diamant+Gold+Silber höchstens 6. Damit sind immer mindestens 2 Bronzekarten dabei. */
const RAR_CAP=[[3,1],[2,3],[1,6]];
function rarCounts(ids){ return RAR_CAP.map(([r])=>ids.filter(id=>CARD[id].r>=r).length); }
function rarOk(ids){ const n=rarCounts(ids); return RAR_CAP.every(([,m],k)=>n[k]<=m); }
function rarRoom(ids,r){ const n=rarCounts(ids); return RAR_CAP.every(([rr,m],k)=>r<rr||n[k]<m); }
/* Gegnerdecks: Karten, die die Regel sprengen würden, werden durch die nächstniedrigere Stufe ersetzt. alt(r) liefert eine Ersatzkarte. */
function capRar(ids,alt){ const out=[]; ids.forEach(id=>{ let x=id, r=CARD[id].r; while(r>0&&!rarRoom(out,r)){ r--; x=alt(r)||x; } if(rarRoom(out,CARD[x].r)) out.push(x); else out.push(alt(0)||x); }); return out; }
function rng(seed){ return ()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
/* Gegnerdeck eines Gefechts: nur Karten aus dem Set des Gebiets, Doppelte erlaubt (PvE). Heroisch: +8 Level. */
/* Gegnerdeck als Mix: Gefechte 1–3 nur Bronze, 4–8 Bronze und Silber mit gelegentlichem Gold,
   ab 9 in jedem Kampf mindestens ein Silber und ein Gold, Gefecht 16 der Endgegner mit Gefolge aus allen Stufen. */
function stageDeck(st,hero){
  const r=rng(hash('g'+st.id)), set=BASE.filter(c=>c.set===st.set&&!(st.ex||[]).includes(c.id)), pick=a=>a[Math.floor(r()*a.length)].id, ids=[];
  /* Fehlt eine Stufe (weil Karten ausgenommen sind), springt die nächstniedrigere ein. */
  const of=x=>{ for(let y=x;y>=0;y--){ const a=set.filter(c=>c.r===y); if(a.length) return a; } return set; };
  let w;
  if(st.boss){ ids.push(of(3)[0].id); ids.push(pick(of(2))); ids.push(pick(of(1))); w=[2,2,1]; }
  else if(st.i<3) w=[1,0,0];
  else if(st.i<8){ ids.push(pick(of(1))); w=[3,2,st.i>=5&&r()<.4?1:0]; if(w[2]) { ids.push(of(2)[0].id); w[2]=0; } }
  else { ids.push(pick(of(1))); ids.push(of(2)[0].id); w=[2,2,st.i>=12?1:0]; }
  const sum=w[0]+w[1]+w[2];
  /* Höchstens eine Goldkarte in normalen Gefechten, zwei im Bosskampf – sonst häufen sich starke Flieger. */
  const gcap=st.boss?2:1; let gold=ids.filter(id=>CARD[id].r===2).length;
  while(ids.length<st.size){ let v=r()*sum, k=0; while(v>=w[k]&&k<2){ v-=w[k]; k++; } if(k===2&&gold>=gcap) k=1; if(k===2) gold++; ids.push(pick(of(k))); }
  const lvl=Math.min(MAXLVL,st.lvl+(hero?8:0)), star=Math.min(MAXSTAR,Math.ceil(lvl/5));
  /* Ab Folge 3 sind alle auf Höchstlevel, dort zieht die Stärke der Risse an (boost im Gebiet). */
  const boost=AREAS[st.area].boost||0;
  return capRar(ids,x=>pick(of(x))).map(id=>({id,lvl,star,weak:st.weak&&!hero,boost}));
}
function stageHp(st,hero){ return hero?Math.round(st.hp*2/10)*10:st.hp; }

const LEAGUES=[{n:'Aschenliga',lo:0},{n:'Kupferliga',lo:150},{n:'Silberliga',lo:400},{n:'Goldliga',lo:750},{n:'Glutliga',lo:1200}];
function leagueOf(t){ let i=0; LEAGUES.forEach((L,k)=>{ if(t>=L.lo) i=k; }); return i; }
/* Stärke: +25 % pro Stern über dem ersten, +4 % pro Level über dem ersten. */
function mult(star,lvl,r){ return 1+STAR_PCT*((star||1)-1)+(r==null?LVL_PCT:LVL_PCT_R[r])*((lvl||1)-1); }
function stats(id,lvl,star){ const c=CARD[id], m=mult(star,lvl,c.r); return {a:Math.round(c.a*m),h:Math.round(c.h*m)}; }
function strongVs(att,def){ return !!att&&!!def&&STRONG[att.cat]===def.cat; }
function strongMult(att){ return (att&&att.fx&&att.fx.elem)||STRONG_MULT; }
function boosted(att,def,d){ return strongVs(att,def)?Math.ceil(d*strongMult(att)):d; }
function stPct(att,def){ return strongVs(att,def)?Math.round(strongMult(att)*100-100):0; }
function setLevels(deck){ const seen={}; deck.forEach(c=>{ const s=CARD[c.id].set; (seen[s]=seen[s]||new Set()).add(c.id); }); const out={}; for(const s in seen){ const n=seen[s].size; out[s]=n>=6?2:n>=3?1:0; } return out; }
function setCounts(ids){ const seen={}; ids.forEach(id=>{ const s=CARD[id].set; (seen[s]=seen[s]||new Set()).add(id); }); const out={}; for(const s in seen) out[s]=seen[s].size; return out; }
let UID=1;
function fxOf(set,lv){ const out={}; (SET_FX[set]||[]).slice(0,lv).forEach(f=>{ for(const x in f){ if(x==='kw'){ out.kw=out.kw||{}; for(const y in f.kw) out.kw[y]=(out.kw[y]||0)+f.kw[y]; } else out[x]=(out[x]||0)+f[x]; } }); return out; }
function inst(d,bon){
  const c=CARD[d.id], s=stats(d.id,d.lvl||1,d.star||1), k=Object.assign({},kwOf(d.id,d.star)), f=fxOf(c.set,bon[c.set]||0), fx={};
  let a=s.a, h=s.h;
  if(d.weak){ a=Math.round(a*.7); h=Math.round(h*.7); }
  if(d.boost){ a=Math.round(a*d.boost); h=Math.round(h*d.boost); }
  if(f.atk) a=Math.round(a*(1+f.atk)); if(f.hp) h=Math.round(h*(1+f.hp));
  if(f.kw) for(const y in f.kw) k[y]=(k[y]||0)+f.kw[y];
  ['atk1','elem','flyHero','dr1','grow','scare'].forEach(x=>{ if(f[x]) fx[x]=f[x]; });
  return {uid:UID++,id:d.id,set:c.set,cat:c.cat,lvl:d.lvl||1,star:d.star||1,a,a0:a,h,mh:h,k,fx,fresh:true,skin:d.skin||0,holo:d.holo?1:0,lend:d.lend?1:0};
}
function shuffle(a,rnd){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const other=s=>s==='p'?'e':'p';
function mkSide(hp,deck,rnd){
  const bon=setLevels(deck), sf={}; for(const x in bon){ const f=fxOf(x,bon[x]); SIDE_FX.forEach(y=>{ if(f[y]) sf[y]=Math.max(sf[y]||0,f[y]); }); }
  const hpx=Math.round(hp*(1+(sf.heroHp||0)));
  return {hp:hpx,maxHp:hpx,regen:Math.round(hpx*(sf.heroRegen||0)),curse:sf.curse||0,nets:sf.nets||0,revive:sf.revive||0,revUsed:false,mend:sf.mend||0,fear:sf.fear||0,bon,pile:shuffle(deck.map(d=>inst(d,bon)),rnd),lanes:[null,null,null],lost:0};
}
/* Schaden einer angreifenden Karte in Runde 1: eigener Schmiede-Bonus, gegnerisches Grauen. */
function outMult(B,s,c){ if(B.round!==1) return 1; return (1+((c.fx&&c.fx.atk1)||0))*(1-(B[other(s)].fear||0)); }
function heroHp(deck){ const n=deck.length||1, st=deck.reduce((x,d)=>x+(d.star||1),0)/n, lv=deck.reduce((x,d)=>x+(d.lvl||1),0)/n; return Math.round(P_HP*mult(st,lv)/10)*10; }
function newBattle(pDeck,oppDeck,oppHp,rnd){
  rnd=rnd||Math.random;
  /* Das Heldenleben wächst mit dem Deck (Durchschnitt aus Sternen und Level), sonst würden Flug und Rache auf hohem Level alles entscheiden. Ohne Angabe gilt das auch für den Gegner. */
  const B={round:0,over:null,rnd,p:mkSide(heroHp(pDeck),pDeck,rnd),e:mkSide(oppHp||heroHp(oppDeck),oppDeck,rnd)};
  for(let l=0;l<LANES;l++){ refill(B,'p',l,[]); refill(B,'e',l,[]); }
  return B;
}
function refill(B,s,l,ev){ const S=B[s]; if(S.lanes[l]||!S.pile.length) return; const c=S.pile.shift(); c.fresh=true; S.lanes[l]=c; ev.push({t:'enter',s,l,n:CARD[c.id].n});
  if(B.haz&&B.haz.enter&&c.hf&&B.round>0){ const d=Math.max(1,Math.round(c.mh*B.haz.enter*c.hf)); c.h=Math.max(1,c.h-d); ev.push({t:'hit',s,l,d,h:c.h,st:0,n:CARD[c.id].n,by:B.haz.n}); } }
function alive(S){ return S.lanes.some(Boolean)||S.pile.length>0; }
function checkOver(B,ev){
  if(B.over) return; const pd=B.p.hp<=0||!alive(B.p), ed=B.e.hp<=0||!alive(B.e);
  if(pd||ed){ B.over=ed&&!pd?'p':'e'; ev.push({t:'over',w:B.over}); }
}
function hurtHero(B,s,d,ev,why,by,l){ d=Math.round(d); if(d<=0||B.over) return; const S=B[s]; S.hp=Math.max(0,S.hp-d); ev.push({t:'hero',s,d,why,by,l}); }
function dmgCard(B,s,l,d,ev,st,by){
  const c=B[s].lanes[l]; if(!c) return {over:0,dead:false};
  if(B.round===1&&c.fx&&c.fx.dr1) d*=1-c.fx.dr1;
  const dmg=Math.max(0,Math.round(d*(1-Math.min(.75,(c.k.schild||0)*KWP.schild/100)))), over=Math.max(0,dmg-Math.max(0,c.h));
  c.h-=dmg; ev.push({t:'hit',s,l,d:dmg,h:Math.max(0,c.h),st:st||0,n:CARD[c.id].n,by});
  return {over,dead:c.h<=0};
}
function killDead(B,ev){
  for(let pass=0;pass<4;pass++){ let any=false;
  ['p','e'].forEach(s=>{ const S=B[s]; for(let l=0;l<LANES;l++){ const c=S.lanes[l]; if(c&&c.h<=0){
    if(S.revive&&!S.revUsed){ S.revUsed=true; c.h=Math.max(1,Math.round(c.mh*S.revive)); ev.push({t:'revive',s,l,n:CARD[c.id].n,h:c.h}); continue; }
    any=true; S.lanes[l]=null; S.lost++; ev.push({t:'die',s,l,n:CARD[c.id].n});
    { const O=B[other(s)]; if(O.nets&&O.hp>0&&O.hp<O.maxHp){ const hb=O.hp; O.hp=Math.min(O.maxHp,O.hp+Math.round(O.maxHp*O.nets)); ev.push({t:'heroheal',s:other(s),d:O.hp-hb}); } } if(c.k.rache) hurtHero(B,other(s),c.a0*c.k.rache*KWP.rache/100,ev,'rache',CARD[c.id].n);
    const o=B[other(s)].lanes[l]; if(c.fx&&c.fx.scare&&o&&o.h>0){ const d=Math.round(o.mh*c.fx.scare); o.h-=d; ev.push({t:'hit',s:other(s),l,d,h:Math.max(0,o.h),st:0,n:CARD[o.id].n,by:'Letzter Schrecken'}); }
  } } });
  if(!any) break; }
  ['p','e'].forEach(s=>{ for(let l=0;l<LANES;l++) refill(B,s,l,ev); });
}
/* Rundenbeginn: Erschöpfung, Heldenheilung, einmalige Fähigkeiten neuer Karten, Heilung und Segen. */
function roundStart(B){
  const ev=[]; if(B.over) return ev; B.round++; ev.push({t:'round',r:B.round});
  if(B.round>=FATIGUE_FROM){ const d=(B.round-FATIGUE_FROM+1)*FATIGUE_DMG; hurtHero(B,'p',d,ev,'fatigue'); hurtHero(B,'e',d,ev,'fatigue'); checkOver(B,ev); if(B.over) return ev; }
  if(B.decay) ['p','e'].forEach(s=>B[s].lanes.forEach((c,l)=>{ if(c&&c.h>0){ const d=Math.max(1,Math.round(c.mh*B.decay)); c.h-=d; ev.push({t:'hit',s,l,d,h:Math.max(0,c.h),st:0,n:CARD[c.id].n,by:'Der Zerfall'}); } }));
  if(B.haz&&B.haz.dot) ['p','e'].forEach(s=>B[s].lanes.forEach((c,l)=>{ if(c&&c.h>0&&c.hf){ const d=Math.max(1,Math.round(c.mh*B.haz.dot*c.hf)); c.h-=d; ev.push({t:'hit',s,l,d,h:Math.max(0,c.h),st:0,n:CARD[c.id].n,by:B.haz.n}); } }));
  ['p','e'].forEach(s=>{ const S=B[s]; if(S.regen&&S.hp<S.maxHp){ const b=S.hp; S.hp=Math.min(S.maxHp,S.hp+S.regen); ev.push({t:'heroheal',s,d:S.hp-b}); } });
  ['p','e'].forEach(s=>{
    const S=B[s], O=B[other(s)];
    for(let l=0;l<LANES;l++){ const c=S.lanes[l]; if(!c||!c.fresh) continue; c.fresh=false;
      if(c.k.einschlag&&O.lanes[l]){ ev.push({t:'skill',s,l,n:CARD[c.id].n,what:'Einschlag'}); dmgCard(B,other(s),l,boosted(c,O.lanes[l],c.a*c.k.einschlag*KWP.einschlag/100*outMult(B,s,c)),ev,stPct(c,O.lanes[l]),CARD[c.id].n); }
      if(c.k.anfuehrer) [l-1,l+1].forEach(j=>{ const n=S.lanes[j]; if(n){ const add=Math.round(n.a0*.15); n.a+=add; ev.push({t:'buff',s,l:j,n:CARD[n.id].n,d:add}); } });
    }
  });
  ['p','e'].forEach(s=>{ const S=B[s], O=B[other(s)];
    if(S.curse) O.lanes.forEach((o,l)=>{ if(o&&o.h>0){ const d=Math.max(1,Math.round(o.mh*S.curse)); o.h-=d; ev.push({t:'hit',s:other(s),l,d,h:Math.max(0,o.h),st:0,n:CARD[o.id].n,by:'Der Fluch des Totenwalds'}); } });
    if(B.round>1) S.lanes.forEach((c,l)=>{ if(c&&c.h>0&&c.fx&&c.fx.grow){ const add=Math.max(1,Math.round(c.a0*c.fx.grow)); c.a+=add; ev.push({t:'buff',s,l,n:CARD[c.id].n,d:add,why:'wachsen'}); } });
    if(S.mend){ let w=-1, best=1; S.lanes.forEach((c,l)=>{ if(c&&c.h>0&&c.h/c.mh<best){ best=c.h/c.mh; w=l; } }); if(w>=0){ const c=S.lanes[w], b=c.h; c.h=Math.min(c.mh,c.h+Math.round(c.mh*S.mend*hazHeal(B,c))); ev.push({t:'heal',s,l:w,d:c.h-b,h:c.h,n:CARD[c.id].n}); } }
  });
  ['p','e'].forEach(s=>{
    const S=B[s];
    S.lanes.forEach((c,l)=>{ if(!c||c.h<=0) return;
      if(c.k.heilung&&c.h<c.mh){ const b=c.h; c.h=Math.min(c.mh,c.h+Math.round(c.mh*c.k.heilung*KWP.heilung/100*hazHeal(B,c))); ev.push({t:'heal',s,l,d:c.h-b,h:c.h,n:CARD[c.id].n}); }
      if(c.k.segen) S.lanes.forEach((o,j)=>{ if(o&&o.h>0&&o.h<o.mh){ const b=o.h; o.h=Math.min(o.mh,o.h+Math.round(o.mh*c.k.segen*KWP.segen/100*hazHeal(B,o))); ev.push({t:'heal',s,l:j,d:o.h-b,h:o.h,n:CARD[o.id].n}); } });
    });
  });
  killDead(B,ev); checkOver(B,ev);
  return ev;
}
/* Eine Bahn kämpft: beide Karten schlagen gleichzeitig zu. Leere Bahn oder Flug trifft den Helden. */
function fightLane(B,l){
  const ev=[]; if(B.over) return ev; const A=B.p.lanes[l], E=B.e.lanes[l]; if(!A&&!E) return ev;
  const plan=[], fly={};
  [['p',A,E],['e',E,A]].forEach(([s,c,o])=>{ if(!c||c.a<=0) return; if(!o||(c.k.flug&&!o.k.flug)){ plan.push({s,c,hero:true,why:o?'flug':'leer'}); if(o) fly[s]=1; } else plan.push({s,c,o}); });
  ev.push({t:'clash',l,fly});
  const wut=[];
  plan.forEach(p=>{
    const n=CARD[p.c.id].n;
    const m=outMult(B,p.s,p.c);
    if(B.haz&&B.haz.miss&&p.c.hf&&B.rnd()<B.haz.miss*p.c.hf){ ev.push({t:'miss',s:p.s,l,n,why:B.haz.n}); return; }
    if(B.haz&&B.haz.thorns&&p.c.hf&&!p.hero){ const d=Math.max(1,Math.round(p.c.mh*B.haz.thorns*p.c.hf)); p.c.h-=d; ev.push({t:'hit',s:p.s,l,d,h:Math.max(0,p.c.h),st:0,n,by:B.haz.n}); }
    if(p.hero) hurtHero(B,other(p.s),(p.why==='flug'?p.c.a*.5*(1+((p.c.fx&&p.c.fx.flyHero)||0)):p.c.a)*m,ev,p.why,n,l);
    else{ const r=dmgCard(B,other(p.s),l,boosted(p.c,p.o,p.c.a*m),ev,stPct(p.c,p.o),n); if(r.over>0&&p.c.k.durchbruch) hurtHero(B,other(p.s),r.over,ev,'durchbruch',n,l); if(!r.dead&&p.o.k.wut) wut.push([other(p.s),p.o]); }
  });
  /* Wut: +10 % vom Grundangriff je überlebtem Treffer, höchstens 5-mal (+50 %). */
  wut.forEach(([s,c])=>{ if(c.h>0&&(c.wn||0)<WUT_MAX){ c.wn=(c.wn||0)+1; const add=Math.round(c.a0*.1); c.a+=add; ev.push({t:'buff',s,l,n:CARD[c.id].n,why:'wut',d:add,wn:c.wn}); } });
  killDead(B,ev); checkOver(B,ev);
  return ev;
}
function stars(B){ return Math.max(1,B.p.lanes.filter(Boolean).length); }
/* Deck eines Arena-Rivalen. p = Stärke 0–1 aus seinen Pokalen. lim = Grenzen aus dem Spielerdeck (erste Liga). */
function botDeck(seed,p,lim){
  const r=rng(seed), q=Math.min(1,p), sets=Object.keys(SETS);
  let size=Math.min(DECK_MAX,5+Math.floor(q*3.6)), maxR=q<.1?0:q<.3?1:q<.55?2:3, lvl=Math.max(1,Math.min(MAXLVL,1+Math.round(q*22)));
  if(lim){ size=Math.min(size,lim.n); maxR=Math.min(maxR,lim.r); lvl=Math.min(lvl,lim.l); }
  const s1=sets[Math.floor(r()*sets.length)], s2=sets[Math.floor(r()*sets.length)];
  let pool=BASE.filter(c=>c.r<=maxR&&(c.set===s1||c.set===s2)); if(pool.length<size) pool=BASE.filter(c=>c.r<=maxR);
  pool=shuffle(pool.slice(),r).sort((a,b)=>b.r-a.r);
  const pickd=[]; for(const c of pool){ if(pickd.length>=size) break; if(rarRoom(pickd.map(x=>x.id),c.r)) pickd.push(c); }
  return pickd.map(c=>{ const l=Math.max(1,Math.min(MAXLVL,lvl+Math.round((r()-.5)*4))); return {id:c.id,lvl:l,star:Math.min(MAXSTAR,Math.ceil(l/5))}; });
}
function trophyDelta(my,opp,win){ const d=Math.max(-10,Math.min(15,Math.round((opp-my)/5))); return win?26+d:-(14-Math.round(d/2)); }
/* Gebietsschwierigkeiten: zufällige Wetterlage in einzelnen Kampagnenkämpfen. Trifft beide Seiten.
   e = Element des Wetters, imm = verschonte Elemente. Das Element, gegen das e stark ist, trifft es um die Hälfte härter.
   dot = Leben pro Runde, atk = Angriff, miss = Fehlschlag-Chance, heal = Heilung schwächer, enter = Schaden beim Betreten,
   thorns = Rückschaden beim Angreifen, nofly = Flug geht verloren, cat = feste Änderung je Element. */
const HAZ={
  feuersturm:{n:'Feuersturm',e:'feuer',imm:['feuer'],dot:.03,d:'Alle Karten verlieren jede Runde 3 % Leben.'},
  ascheregen:{n:'Ascheregen',e:'feuer',imm:['feuer','erde'],atk:-.1,d:'Asche legt sich auf alles: Angriff −10 %.'},
  glutboden:{n:'Glutboden',e:'feuer',imm:['feuer'],enter:.1,d:'Wer neu aufs Feld kommt, verliert 10 % Leben.'},
  starkregen:{n:'Starkregen',e:'wasser',imm:['wasser'],atk:-.1,d:'Der Regen drückt alles nieder: Angriff −10 %.'},
  nebel:{n:'Dichter Nebel',e:'wasser',imm:['wasser','schatten'],miss:.12,d:'Ab und zu geht ein Angriff ins Leere (12 %).'},
  sturmflut:{n:'Sturmflut',e:'wasser',imm:['wasser'],dot:.025,d:'Die Flut reißt an allen: jede Runde 2,5 % Leben.'},
  dornen:{n:'Dornengestrüpp',e:'erde',imm:['erde'],thorns:.025,d:'Wer angreift, sticht sich: 2,5 % Leben pro Angriff.'},
  sporen:{n:'Sporenregen',e:'erde',imm:['erde'],heal:.5,d:'Sporen in der Luft: Heilung wirkt nur halb.'},
  wildwuchs:{n:'Wildwuchs',e:'erde',imm:[],cat:{erde:{hp:.1}},hpAll:-.05,d:'Der Wald wuchert: Erdkarten +10 % Leben, alle anderen −5 %.'},
  nacht:{n:'Ewige Nacht',e:'schatten',imm:['schatten'],atk:-.1,d:'Kein Licht mehr: Angriff −10 %.'},
  grabeskaelte:{n:'Grabeskälte',e:'schatten',imm:['schatten'],dot:.03,d:'Kälte aus den Gräbern: jede Runde 3 % Leben.'},
  kraehen:{n:'Krähenschwärme',e:'schatten',imm:['schatten'],nofly:1,d:'Der Himmel ist voller Krähen: niemand kann fliegen.'},
  gleissen:{n:'Gleißendes Licht',e:'licht',imm:['licht'],miss:.12,d:'Geblendet: ab und zu geht ein Angriff daneben (12 %).'},
  mittagshitze:{n:'Mittagshitze',e:'licht',imm:['licht','feuer'],dot:.03,d:'Die Sonne brennt: jede Runde 3 % Leben.'},
  kaelte:{n:'Kälteeinbruch',e:'schatten',imm:['schatten'],atk:-.08,d:'Klamme Finger: Angriff −8 %.'},
  sporenausbruch:{n:'Sporenausbruch',e:'erde',imm:['erde'],heal:.5,d:'Sporen überall: Heilung wirkt nur halb.'},
  stromausfall:{n:'Stromausfall',e:'schatten',imm:[],cat:{licht:{atk:-.12},schatten:{atk:.05}},d:'Alles dunkel: Licht −12 % Angriff, Schatten +5 %.'},
  londonnebel:{n:'Nebel über der Stadt',e:'wasser',imm:['wasser','schatten'],miss:.12,d:'Man sieht die Hand vor Augen nicht: ab und zu geht ein Angriff daneben (12 %).'},
  dauerregen:{n:'Dauerregen',e:'wasser',imm:['wasser'],atk:-.1,d:'Es hört nicht auf: Angriff −10 %.'},
  staubsturm:{n:'Staubsturm',e:'erde',imm:['erde'],miss:.12,d:'Sand in den Augen: ab und zu geht ein Angriff daneben (12 %).'},
  kohlenrauch:{n:'Kohlenrauch',e:'feuer',imm:['feuer'],atk:-.08,d:'Der Rauch aus der Lok beißt in den Augen: Angriff −8 %.'},
  schneesturm:{n:'Schneesturm',e:'wasser',imm:['wasser'],dot:.025,d:'Eisiger Wind fegt durch die Wagen: jede Runde 2,5 % Leben.'}
};
const AREA_HAZ=[['feuersturm','ascheregen','glutboden'],['starkregen','nebel','sturmflut'],['dornen','sporen','wildwuchs'],['nacht','grabeskaelte','kraehen'],['gleissen','mittagshitze'],['kaelte','sporenausbruch','stromausfall'],['londonnebel','dauerregen'],['staubsturm','kohlenrauch','schneesturm']];
function hazF(h,cat){ return h.imm.includes(cat)?0:STRONG[h.e]===cat?1.5:1; }
function applyHaz(B,id){ const h=HAZ[id]; if(!h) return; B.haz=Object.assign({id},h);
  ['p','e'].forEach(s=>{ const S=B[s]; S.pile.concat(S.lanes).forEach(c=>{ if(!c) return; const f=hazF(h,c.cat); c.hf=f;
    let am=1+(h.atk||0)*f, hm=1+(h.hpAll&&!(h.cat&&h.cat[c.cat])?h.hpAll*f:0); const k=h.cat&&h.cat[c.cat]; if(k){ am*=1+(k.atk||0); hm*=1+(k.hp||0); }
    if(am!==1){ c.a=Math.max(1,Math.round(c.a*am)); c.a0=Math.max(1,Math.round(c.a0*am)); } if(hm!==1){ c.mh=Math.max(1,Math.round(c.mh*hm)); c.h=Math.min(c.mh,Math.max(1,Math.round(c.h*hm))); }
    if(h.nofly&&f>0&&c.k.flug) delete c.k.flug; }); }); }
function hazHeal(B,c){ return B.haz&&B.haz.heal&&c.hf?Math.max(0,1-B.haz.heal*c.hf):1; }
function simulate(B){ let g=0; while(!B.over&&g++<80){ roundStart(B); for(let l=0;l<LANES&&!B.over;l++) fightLane(B,l); } return B; }
/*ENGINE-END*/
