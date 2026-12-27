/* ====== Intro beim Spielstart ======
   Alles hängt nur an der Zeit t (Sekunden), Bild und Ton laufen dadurch immer gleich.
   Takt: Menümusik mit 75 Schlägen pro Minute, der Stein zerbricht bei 6,4 s, danach alle 0,8 s ein Schlag. */
const GI=(()=>{
  const BOOM=6.4, BT=.8, T=k=>BOOM+BT*k, LOGO=T(16), DUR=22.6;
  const PICS={stein:'icon-512.png',tempel:'seq/intro-1.jpg',bruch:'seq/intro-2.jpg',hand:'seq/intro-5.jpg',menue:'menue.jpg',logo:'logo.webp',rahmen:'rahmen-3.png',
    o0:'kapitel-1.jpg',o1:'kapitel-2.jpg',o2:'kapitel-4.jpg',o3:'kapitel-3.jpg',o4:'seq/a5-1.jpg',
    w0:'seq/a1-3.jpg',w1:'seq/a2-3.jpg',w2:'seq/a3-3.jpg',w3:'seq/a4-3.jpg',w4:'seq/a5-3.jpg',
    k0:'aschendrache.jpg',k1:'leviathan.jpg',k2:'waldkoenigin.jpg',k3:'mitternachtsfuerstin.jpg',k4:'seraphin.jpg'};
  const COL=['255,110,30','70,190,255','130,220,70','170,90,255','255,225,140'];
  /* Splitter im Bild des Wächters (Anteil am Bild) */
  const SH=[[.587,.36],[.815,.155],[.668,.5],[.588,.355],[.893,.845]];
  const DIR=[1,-1,1,-1,1], OBEN=[0,0,.03,.01,.275]; /* oberer Bildrand, damit die Gesichter im Bild bleiben */
  const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,p)=>a+(b-a)*p, ss=(a,b,x)=>{ x=clamp((x-a)/(b-a)); return x*x*(3-2*x); };
  const out3=p=>1-Math.pow(1-clamp(p),3), out5=p=>1-Math.pow(1-clamp(p),5), in3=p=>Math.pow(clamp(p),3);
  const R=n=>{ const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };
  const mk=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; };
  const dots={};
  function dot(col){ if(dots[col]) return dots[col]; const c=mk(64,64), g=c.getContext('2d'), r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,`rgba(255,250,235,1)`); r.addColorStop(.16,`rgba(${col},.85)`); r.addColorStop(.45,`rgba(${col},.22)`); r.addColorStop(1,`rgba(${col},0)`); g.fillStyle=r; g.fillRect(0,0,64,64); return dots[col]=c; }
  const softs={};
  function soft(col){ if(softs[col]) return softs[col]; const c=mk(128,128), g=c.getContext('2d'), r=g.createRadialGradient(64,64,0,64,64,64);
    for(let i=0;i<=8;i++){ const p=i/8; r.addColorStop(p,`rgba(${col},${(Math.pow(1-p,2)).toFixed(3)})`); } g.fillStyle=r; g.fillRect(0,0,128,128); return softs[col]=c; }
  function spr(g,s,x,y,r,a){ if(a<=.004||r<=0) return; g.globalAlpha=Math.min(1,a); g.drawImage(s,x-r,y-r,r*2,r*2); }

  /* Bild füllend zeichnen: Punkt (fx,fy) des Bildes liegt möglichst bei (sx,sy) des Schirms. Gibt eine Umrechnung Bild → Schirm zurück. */
  function place(im,W,H,fx,fy,sx,sy,z){ const s=Math.max(W/im.width,H/im.height)*z, w=im.width*s, h=im.height*s, x=clamp(sx*W-fx*w,W-w,0), y=clamp(sy*H-fy*h,H-h,0); return {x,y,w,h,at:(u,v)=>[x+u*w,y+v*h]}; }
  const put=(g,im,p)=>g.drawImage(im,p.x,p.y,p.w,p.h);

  /* Einbrennen: das neue Bild frisst sich vom Punkt (ox,oy) aus mit glühendem Rand durch das alte. */
  const BW=360, BH=168; let nz=null, bm=null, be=null, off=null;
  function noise(){ nz=new Float32Array(BW*BH); const N=(x,y,s)=>{ const X=Math.floor(x),Y=Math.floor(y),a=x-X,b=y-Y,u=a*a*(3-2*a),v=b*b*(3-2*b),h=(i,j)=>R(i*17.3+j*91.7+s); return lerp(lerp(h(X,Y),h(X+1,Y),u),lerp(h(X,Y+1),h(X+1,Y+1),u),v); };
    for(let y=0;y<BH;y++) for(let x=0;x<BW;x++) nz[y*BW+x]=N(x/46,y/46,1)*.5+N(x/17,y/17,2)*.27+N(x/7,y/7,3)*.15+N(x/3,y/3,4)*.08;
    bm=mk(BW,BH); be=mk(BW,BH); }
  function burn(g,W,H,p,ox,oy,col,paint){
    if(p<=0) return; if(p>=1){ paint(g); return; }
    if(!nz) noise(); if(!off||off.width!==W||off.height!==H) off=mk(W,H);
    const a=bm.getContext('2d'), b=be.getContext('2d'), A=a.createImageData(BW,BH), B=b.createImageData(BW,BH), as=W/H, X=ox/W, Y=oy/H, far=Math.hypot(Math.max(X,1-X)*as,Math.max(Y,1-Y)), q=p*(far+.75)-.35, c=col.split(',').map(Number);
    for(let y=0,i=0;y<BH;y++) for(let x=0;x<BW;x++,i++){ const d=q-Math.hypot((x/BW-X)*as,y/BH-Y)-(nz[i]-.5)*.7, j=i*4;
      A.data[j+3]=clamp(d*40)*255;
      const e=d>-.075&&d<.05?(d<0?1+d/.075:1-d/.05):0; if(e>0){ const h=e*e*e*.9; B.data[j]=lerp(c[0],255,h); B.data[j+1]=lerp(c[1],245,h); B.data[j+2]=lerp(c[2],210,h); B.data[j+3]=e*e*255; } }
    a.putImageData(A,0,0); b.putImageData(B,0,0);
    const o=off.getContext('2d'); o.globalCompositeOperation='source-over'; o.globalAlpha=1; paint(o); o.globalCompositeOperation='destination-in'; o.globalAlpha=1; o.drawImage(bm,0,0,W,H);
    g.globalAlpha=1; g.drawImage(off,0,0); g.save(); g.globalCompositeOperation='lighter'; g.drawImage(be,0,0,W,H); g.restore();
  }

  /* Teilchen je Element: Asche, Gischt, Blätter, Schattenfetzen, Lichtstaub */
  function motes(g,W,H,t,kind,a,n){
    if(a<=0) return; g.save(); if(kind!==2) g.globalCompositeOperation='lighter';
    for(let i=0;i<n;i++){ const r=R(i+kind*50), q=R(i*3.3+7), z=.35+R(i*7.7)*.9; let x,y,s=H*.006*z;
      if(kind===0){ y=1.1-((q+t*(.12+.2*z))%1.25); x=(r+Math.sin(t*1.7+i)*.02+t*.03*z)%1.05; spr(g,dot(COL[0]),x*W,y*H,s*2.2,a*(.5+.5*Math.sin(t*9+i*2))); }
      else if(kind===1){ x=((r-t*(.35+.5*z))%1.2+1.2)%1.2-.1; y=((q+t*(.5+.7*z))%1.2)-.1; g.globalAlpha=a*.35*z; g.strokeStyle='#cfeaff'; g.lineWidth=Math.max(1,H*.0022*z); g.beginPath(); g.moveTo(x*W,y*H); g.lineTo(x*W+H*.018*z,y*H-H*.03*z); g.stroke(); }
      else if(kind===2){ if(i>n*.45){ y=1-((q+t*.05*z)%1); x=r+Math.sin(t*.8+i)*.02; spr(g,dot(COL[2]),x*W,y*H,s*1.6,a*(.4+.4*Math.sin(t*4+i))); continue; }
        y=((q+t*(.12+.12*z))%1.2)-.1; x=(r+Math.sin(t*1.3+i*2)*.05+t*.07)%1.1; g.save(); g.translate(x*W,y*H); g.rotate(t*1.6*(r-.5)*4+i); g.scale(1,Math.cos(t*3+i)); g.globalAlpha=a*.9; g.fillStyle=['#8fae3a','#c9a13a','#5d8a2c'][i%3]; g.beginPath(); g.ellipse(0,0,H*.014*z,H*.006*z,0,0,7); g.fill(); g.restore(); }
      else if(kind===3){ y=1.1-((q+t*(.05+.1*z))%1.25); x=r+Math.sin(t*.9+i)*.05; spr(g,dot(COL[3]),x*W,y*H,s*2,a*(.35+.45*Math.sin(t*3+i*2))); }
      else { y=((q+t*(.03+.05*z))%1.1)-.05; x=(r+t*.03*z)%1.05; spr(g,dot(COL[4]),x*W,y*H,s*2,a*(.5+.5*Math.sin(t*5+i*3))); }
    } g.restore(); g.globalAlpha=1;
  }
  let vig=null;
  function vignette(g,W,H,a){ if(!vig||vig.width!==256){ vig=mk(256,128); const v=vig.getContext('2d'); v.scale(2,1); const r=v.createRadialGradient(64,64,30,64,64,92); r.addColorStop(0,'rgba(0,0,0,0)'); r.addColorStop(1,'rgba(0,0,0,.9)'); v.fillStyle=r; v.fillRect(0,0,128,128); } g.globalAlpha=a; g.drawImage(vig,0,0,W,H); g.globalAlpha=1; }
  function flash(g,W,H,a,c){ if(a<=0) return; g.globalAlpha=Math.min(1,a); g.fillStyle=c||'#fff3dc'; g.fillRect(0,0,W,H); g.globalAlpha=1; }
  function ring(g,x,y,r,w,a,col){ if(a<=0||r<2) return; const b=w*5, R1=r+b, gr=g.createRadialGradient(x,y,Math.max(0,r-b),x,y,R1); gr.addColorStop(0,`rgba(${col},0)`); gr.addColorStop(.55,`rgba(${col},.35)`); gr.addColorStop(.72,`rgba(255,240,210,.75)`); gr.addColorStop(.8,`rgba(${col},.3)`); gr.addColorStop(1,`rgba(${col},0)`); g.save(); g.globalCompositeOperation='lighter'; g.globalAlpha=a*a*.8; g.fillStyle=gr; g.beginPath(); g.arc(x,y,R1,0,7); g.fill(); g.restore(); }
  function rays(g,x,y,len,t,a,n){ if(a<=0) return; g.save(); g.globalCompositeOperation='lighter'; g.translate(x,y); const gr=g.createRadialGradient(0,0,0,0,0,len); gr.addColorStop(0,'rgba(255,225,160,.9)'); gr.addColorStop(.35,'rgba(255,140,40,.35)'); gr.addColorStop(1,'rgba(255,90,20,0)'); g.fillStyle=gr;
    for(let i=0;i<n;i++){ const an=R(i+3)*6.283+t*(R(i+9)-.5)*.5, w=.02+R(i+20)*.06, l=len*1.02; g.globalAlpha=a*(.5+.5*R(i+31))*(.45+.55*Math.sin(t*(5+R(i)*8)+i)); g.beginPath(); g.moveTo(0,0); g.lineTo(Math.cos(an-w)*l,Math.sin(an-w)*l); g.lineTo(Math.cos(an+w)*l,Math.sin(an+w)*l); g.fill(); } g.restore(); g.globalAlpha=1; }

  /* Splitter aus Kristall, als kleines Vieleck mit hellen Kanten */
  function shard(g,x,y,r,rot,flat,seed,a){ g.save(); g.translate(x,y); g.rotate(rot); g.scale(1,flat); g.globalAlpha=a; const p=[[0,-1],[.42,-.25],[.3,.55],[-.05,1],[-.38,.4],[-.34,-.35]].map(([u,v],i)=>[u*r*(.8+R(seed+i)*.5),v*r*(.8+R(seed+i+9)*.4)]);
    const c=['#7d1206','#c22a08','#f0600f','#ff9a2a','#e0400a','#9a1a06']; for(let i=0;i<6;i++){ const q=p[(i+1)%6]; g.fillStyle=c[(i+Math.floor(seed))%6]; g.beginPath(); g.moveTo(r*.05,-r*.1); g.lineTo(p[i][0],p[i][1]); g.lineTo(q[0],q[1]); g.fill(); }
    g.strokeStyle='#ffd27a'; g.lineWidth=Math.max(1,r*.05); g.lineJoin='round'; g.beginPath(); p.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v)); g.closePath(); g.stroke(); g.restore(); g.globalAlpha=1; }

  /* Kamera der einzelnen Bilder */
  function gate(I,W,H,i,t){ const p=clamp((t-T(2+2*i))/(BT*2)), d=DIR[i]; return place(I['o'+i],W,H,.5+d*(p-.5)*.14,.45,.5,.5,1.22-.1*p); }
  function guard(I,W,H,i,t){ const p=(t-T(3+2*i))/BT, [u,v]=SH[i]; const z=1.02+.13*out3(p*.8); return place(I['w'+i],W,H,lerp(.5,u,.4),OBEN[i],.5,-.02*out3(p*.8),z); }
  function handP(I,W,H,t){ const p=(t-T(12))/(BT*2.6); return place(I.hand,W,H,.55,.42,.53,.47,1.05+.2*ss(0,1,p)); }
  /* Wo der wandernde Splitter gerade ist */
  function comet(I,W,H,t){
    if(t<T(2)-.35||t>T(13)+.1) return null;
    const k=Math.max(0,Math.floor((t-T(2))/(BT*2))), i=Math.min(k,5), t0=T(2+2*i);
    const from=i===0?[W*.5,H*.4]:guard(I,W,H,i-1,t0).at(...SH[i-1]);
    const to=i<5?guard(I,W,H,i,T(3+2*i)).at(...SH[i]):handP(I,W,H,T(13)).at(.576,.43);
    if(t>t0+BT) return {x:0,y:0,on:0};
    if(t<t0) return {x:from[0],y:from[1],on:ss(T(2)-.35,T(2),t),r:1.8};
    const p=(t-t0)/BT, e=lerp(p,p*p*(3-2*p),.6), d=i<5?DIR[i]:-1, cx=(from[0]+to[0])/2-d*W*.42, cy=H*(i%2?1.02:-.12), m=1-e;
    return {x:m*m*from[0]+2*m*e*cx+e*e*to[0],y:m*m*from[1]+2*m*e*cy+e*e*to[1],on:1,r:1+Math.sin(p*3.14)*.9,i};
  }
  function drawComet(g,I,W,H,t){
    const c=comet(I,W,H,t); if(!c||!c.on) return; g.save(); g.globalCompositeOperation='lighter';
    for(let j=44;j>0;j--){ const q=comet(I,W,H,t-j*.0085); if(!q||!q.on||(c.i!=null&&q.i!==c.i)) continue; const f=1-j/45; spr(g,dot(COL[0]),q.x,q.y,H*.055*f*q.r,f*.55);
      if(j%2){ const s=Math.floor((t-j*.0085)*117), an=R(s)*6.28, l=H*.09*(1-f)*R(s+4); spr(g,dot('255,190,90'),q.x+Math.cos(an)*l,q.y+Math.sin(an)*l+H*.03*(1-f),H*.011*f+1,f); } }
    spr(g,soft('255,120,30'),c.x,c.y,H*.3*c.r,.75*c.on); g.restore();
    shard(g,c.x,c.y,H*.036*c.r,t*7,.75+.25*Math.sin(t*9),3,c.on); g.save(); g.globalCompositeOperation='lighter'; spr(g,dot('255,200,110'),c.x,c.y,H*.045*c.r,.8*c.on); g.restore(); g.globalAlpha=1;
  }

  function card(g,I,i,x,y,h,rot,flip,a){ const w=h*5/7, k=I['k'+i], c=Math.cos(flip); g.save(); g.translate(x,y); g.rotate(rot); g.save(); g.globalCompositeOperation='lighter'; g.globalAlpha=a*.55; g.drawImage(soft(COL[i]),-h*.85,-h*.85,h*1.7,h*1.7); g.restore(); g.scale(Math.max(.03,Math.abs(c)),1); g.globalAlpha=a;
    if(c>0){ g.drawImage(k,0,0,k.width,k.width*1.4,-w*.475,-h*.48,w*.95,h*.96); g.drawImage(I.rahmen,-w/2,-h/2,w,h); const l=1-Math.abs(c); if(l>.05){ g.globalAlpha=a*l*.7; g.fillStyle='#fff'; g.fillRect(-w*.47,-h*.48,w*.94,h*.96); } }
    else { g.fillStyle='#1a0a05'; g.fillRect(-w*.47,-h*.48,w*.94,h*.96); g.drawImage(I.stein,-w*.42,-w*.42,w*.84,w*.84); g.drawImage(I.rahmen,-w/2,-h/2,w,h); }
    g.restore(); g.globalAlpha=1; }

  let steinM=null;
  function steinSoft(I){ if(steinM) return steinM; steinM=mk(512,512); const g=steinM.getContext('2d'); g.drawImage(I.stein,0,0,512,512); g.globalCompositeOperation='destination-in'; const r=g.createRadialGradient(256,256,150,256,256,256); r.addColorStop(0,'#000'); r.addColorStop(.55,'rgba(0,0,0,.85)'); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=r; g.fillRect(0,0,512,512); return steinM; }
  function beat(t){ let b=0; for(const h of [.9,1.12,2.0,2.2,2.95,3.12,3.75,3.9,4.4,4.54,4.95,5.07,5.4,5.5,5.75,5.84,6.02,6.1]){ const d=t-h; if(d>0&&d<.5) b=Math.max(b,Math.exp(-d*9)); } return b; }

  function logoRect(W,H){ const w=Math.min(W*.6,H*.68*720/395); return {x:W/2,y:H*.47,w}; }

  function draw(g,W,H,t,I,ziel){
    W=Math.round(W); H=Math.round(H); g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.globalCompositeOperation='source-over'; g.fillStyle='#050302'; g.fillRect(0,0,W,H);
    /* Wackeln */
    let sh=0; sh+=ss(5.1,6.35,t)*(t<BOOM?.006:0); if(t>=BOOM) sh+=.022*Math.exp(-(t-BOOM)*3.2); if(t>=LOGO) sh+=.014*Math.exp(-(t-LOGO)*5); for(let i=0;i<5;i++){ const d=t-T(3+2*i); if(d>0&&d<1) sh+=.006*Math.exp(-d*9); }
    g.save(); if(sh>.0004){ g.translate(W/2,H/2); g.scale(1+sh*2.4,1+sh*2.4); g.translate(-W/2+Math.sin(t*61)*sh*H,-H/2+Math.sin(t*73+1)*sh*H); }

    /* 1 · Der Stein in der Dunkelheit, die fünf Elemente fließen hinein */
    const b=beat(t);
    if(t<BOOM){
      const zt=2.7-1.62*ss(3.1,6.3,t), P=place(I.tempel,W,H,.516,.235,.5,lerp(.5,.33,ss(3.1,6.3,t)),zt), [cx,cy]=t<3.1?[W/2,H/2]:P.at(.516,.235), ta=ss(3,3.9,t);
      if(ta>0){ g.globalAlpha=ta; put(g,I.tempel,P); g.globalAlpha=1; flash(g,W,H,.4*ss(5.2,6.3,t),'#000'); }
      const sa=(ss(.5,2.6,t)*(.55+.12*Math.sin(t*2))+b*.38)*(1-ss(3.2,4.1,t)), sr=lerp(H*.4,P.h*.135,ss(3,4.1,t))*(1+b*.03);
      g.save(); g.globalCompositeOperation='lighter'; spr(g,soft('255,90,20'),cx,cy,H*(.5+.25*b),(ss(.4,2.4,t)*.35+b*.4)*(1-.5*ta)); g.globalAlpha=clamp(sa); g.drawImage(steinSoft(I),cx-sr,cy-sr,sr*2,sr*2);
      const sf=ss(1.2,2,t)*(1-ss(3.3,4,t)); if(sf>0) for(let s=0;s<5;s++) for(let j=0;j<46;j++){ const p=((t*.42+j/46+s*.13)%1), rr=Math.pow(1-p,1.25)*W*.62+H*.1, an=s*1.2566+.5+p*2.3+Math.sin(j*1.7)*.05, w=.4+R(j+s*60); spr(g,dot(COL[s]),cx+Math.cos(an)*rr+(R(j*5+s)-.5)*H*.05*(1-p),cy+Math.sin(an)*rr*.62,H*.017*w*(1.3-p*.5),sf*ss(0,.25,p)*(1-ss(.9,1,p))*.75); }
      g.restore(); g.globalAlpha=1;
      motes(g,W,H,t,0,.7*ss(.3,1.5,t),34);
      const cr=ss(4.9,6.35,t); if(cr>0){ rays(g,cx,cy,H*(.35+1.1*cr),t*1.6,cr*.75,18); g.save(); g.globalCompositeOperation='lighter'; spr(g,soft('255,170,80'),cx,cy,H*(.15+.5*cr*cr)*(1+b*.35),cr); spr(g,dot('255,230,170'),cx,cy,H*(.05+.16*cr*cr),cr); g.restore(); }
      vignette(g,W,H,.9); g.restore(); flash(g,W,H,.7*in3((t-6.2)/.2)); flash(g,W,H,1-ss(0,.4,t),'#050302'); return;
    }
    /* 2 · Der Bruch */
    if(t<T(2)+.75){ const p=t-BOOM, P=place(I.bruch,W,H,.5,.34,.5,.4,1.03+1.1*Math.exp(-p*3.4)+.03*p); put(g,I.bruch,P);
      const c=P.at(.5,.34); rays(g,c[0],c[1],H*1.5,t,.7*Math.exp(-p*1.1),16); ring(g,c[0],c[1],H*2*out3(p/1.1),H*.03,1-ss(.3,1.1,p),'255,190,110'); ring(g,c[0],c[1],H*1.5*out3((p-.12)/1.3),H*.012,p>.12?1-ss(.4,1.3,p):0,'255,120,40');
      for(let i=0;i<46;i++){ const an=R(i+70)*6.283, sp=.25+R(i+80)*.9, z=1/(Math.max(.06,1-p*(.3+R(i+90)*.55))), d=(.06+sp*out3(p/1.9))*H*z, r=H*(.010+.022*R(i+100))*z; if(d>W||z>15) continue; shard(g,c[0]+Math.cos(an)*d,c[1]+Math.sin(an)*d*.8,r,p*(R(i)-.5)*9+i,.35+.65*Math.abs(Math.cos(p*4+i)),i,1); }
      motes(g,W,H,t,0,.9,50); vignette(g,W,H,.55); }
    /* 3 · Der Splitter fliegt durch die fünf Reiche zu den Wächtern */
    for(let i=0;i<5;i++){ const a=T(2+2*i), m=a+BT, e=a+2*BT; if(t<a||t>e+.75) continue;
      const c0=i===0?[W*.5,H*.4]:guard(I,W,H,i-1,a).at(...SH[i-1]);
      if(t<m+.5) burn(g,W,H,(t-a)/.6,c0[0],c0[1],COL[i],q=>{ put(q,I['o'+i],gate(I,W,H,i,t)); motes(q,W,H,t,i,.9,44); });
      if(t>=m){ const G0=guard(I,W,H,i,m).at(...SH[i]), G=guard(I,W,H,i,t), s=G.at(...SH[i]), d=t-m;
        burn(g,W,H,d/.42,G0[0],G0[1],COL[i],q=>{ put(q,I['w'+i],G); motes(q,W,H,t,i,.9,44); });
        g.save(); g.globalCompositeOperation='lighter'; spr(g,soft(COL[i]),s[0],s[1],H*(.35+.4*Math.exp(-d*5)),.9*Math.exp(-d*3.5)); spr(g,soft('255,140,50'),s[0],s[1],H*.22,.45+.25*Math.sin(t*14)); g.restore(); ring(g,s[0],s[1],H*.9*out3(d/.5),H*.02,(1-ss(.05,.5,d))*.7,COL[i]); }
      vignette(g,W,H,.5); }
    /* 4 · Der Kartenbinder fängt ihn, die Karten steigen auf */
    if(t>=T(12)&&t<LOGO){ const c0=guard(I,W,H,4,T(12)).at(...SH[4]), dk=ss(T(14)-.1,T(14)+.35,t), cv=in3((t-T(15)-.12)/(BT-.12));
      burn(g,W,H,(t-T(12))/.6,c0[0],c0[1],COL[0],q=>{ const P=handP(I,W,H,t); put(q,I.hand,P); motes(q,W,H,t,0,.8,40); });
      const P=handP(I,W,H,t), l=t-T(13); if(l>0){ g.save(); g.globalCompositeOperation='lighter'; [[.383,.54],[.478,.46],[.576,.43],[.674,.47],[.767,.54]].forEach(([u,v],i)=>{ const q=P.at(u,v), w=l-Math.abs(i-2)*.09; if(w>0) spr(g,soft(COL[i]),q[0],q[1],H*(.2+.1*Math.exp(-w*4)),(.35+.65*Math.exp(-w*4))*(1-dk)); }); g.restore(); const q=P.at(.576,.43); ring(g,q[0],q[1],H*1.2*out3(l/.7),H*.014,1-ss(.15,.7,l),COL[0]); }
      flash(g,W,H,.74*dk+.26*cv,'#070302');
      if(t>T(14)-.02){ const q=P.at(.576,.43), hh=Math.min(H*.62,W*.255), n=[0,4,1,3,2];
        n.forEach(i=>{ const s=t-T(14)-Math.abs(i-2)*.07; if(s<=0) return; const e=out5(s/.62), k=i-2, x=lerp(lerp(q[0],W*.5+k*hh*.735,e),W*.5,cv), y=lerp(lerp(q[1],H*.5+Math.abs(k)*Math.abs(k)*H*.022-Math.sin(t*2.2+i)*H*.008,e),H*.47,cv), sc=lerp(.12,1,e)*(1-.96*cv);
          card(g,I,i,x,y,hh*sc,k*.055*e*(1-cv)+cv*(k||.6)*2.2,(1-e)*Math.PI*1.5,1); });
        motes(g,W,H,t,0,.8*(1-cv),40);
        if(cv>0){ g.save(); g.globalCompositeOperation='lighter'; for(let i=0;i<90;i++){ const p=clamp(cv*1.5-R(i+5)*.5), an=R(i)*6.28+p*2.4, r=(1-p)*W*.6*(.4+R(i+2)); spr(g,dot(COL[i%5]),W/2+Math.cos(an)*r,H*.47+Math.sin(an)*r*.6,H*.014,ss(0,.1,cv)*(p<1?1:0)); } spr(g,soft('255,170,80'),W/2,H*.47,H*.5*cv,cv); spr(g,dot('255,235,190'),W/2,H*.47,H*.2*cv,cv); g.restore(); } }
      vignette(g,W,H,.55); }
    /* 5 · Logo, dahinter schon der Tisch aus dem Hauptmenü */
    if(t>=LOGO){ const p=t-LOGO, L=logoRect(W,H), z=ziel?ss(1.7,2.7,p):0, x=ziel?lerp(L.x,ziel.x,z):L.x, y=ziel?lerp(L.y,ziel.y,z):L.y, w0=ziel?lerp(L.w,ziel.w,z):L.w, w=w0*(1+.75*Math.exp(-p*11)-.03*Math.exp(-p*3)), h=w*395/720;
      const mz=1.1-.1*out3(p/2.6); g.globalAlpha=ss(0,1.5,p); put(g,I.menue,place(I.menue,W,H,.5,.5,.5,.5,mz)); g.globalAlpha=1; flash(g,W,H,.5,'#080403'); vignette(g,W,H,.8);
      rays(g,x,y-h*.2,H*1.25,t,.55*Math.exp(-p*.9)+.06,16); g.save(); g.globalCompositeOperation='lighter'; spr(g,soft('255,110,30'),x,y,w*.75,.45+.35*Math.exp(-p*2.5)+.05*Math.sin(t*2.4)); g.restore();
      ring(g,x,y,H*1.7*out3(p/.9),H*.025,1-ss(.2,.9,p),'255,170,80');
      g.globalAlpha=1; g.drawImage(I.logo,x-w/2,y-h/2,w,h);
      /* Aufglühen und Glanzstreifen nur auf dem Logo */
      const lw=Math.max(2,Math.ceil(w)), lh=Math.max(2,Math.ceil(h)); if(p<1.75){ const o=draw.o||(draw.o=mk(720,395)), c=o.getContext('2d'); c.globalCompositeOperation='source-over'; c.globalAlpha=1; c.clearRect(0,0,720,395); c.drawImage(I.logo,0,0); c.globalCompositeOperation='source-in'; const sx=lerp(-250,1100,(p-.45)/1.1), gr=c.createLinearGradient(sx,0,sx+190,110); const hot=Math.exp(-p*5); gr.addColorStop(0,`rgba(255,200,120,${hot})`); gr.addColorStop(.5,`rgba(255,245,215,${Math.max(hot,.8)})`); gr.addColorStop(1,`rgba(255,200,120,${hot})`); c.fillStyle=gr; c.fillRect(0,0,720,395); g.save(); g.globalCompositeOperation='lighter'; g.drawImage(o,x-w/2,y-h/2,lw,lh); g.restore(); }
      for(let i=0;i<30;i++){ const an=R(i+170)*6.283, d=(.1+(.3+R(i+180))*out3(p/1.3))*H*1.1, a=1-ss(.5,1.3,p); if(a>0) shard(g,x+Math.cos(an)*d*1.5,y+Math.sin(an)*d*.8+p*p*H*.16,H*(.01+.022*R(i+200)),p*(R(i)-.5)*10+i,.4+.6*Math.abs(Math.cos(p*5+i)),i,a); }
      motes(g,W,H,t,0,.9,46); }
    drawComet(g,I,W,H,t);
    g.restore();
    /* Blitze über alles */
    g.globalCompositeOperation='lighter'; flash(g,W,H,1.1*Math.exp(-(t-BOOM)*7)-.02,'#fff0d8'); flash(g,W,H,.5*Math.exp(-(t-BOOM)*3)-.02,'#a03c10'); if(t>=LOGO){ flash(g,W,H,Math.exp(-(t-LOGO)*8)-.02,'#fff0d8'); flash(g,W,H,.4*Math.exp(-(t-LOGO)*3)-.02,'#a03c10'); }
    for(let i=0;i<5;i++){ const d=t-T(3+2*i); if(d>=0&&d<.5) flash(g,W,H,.28*Math.exp(-d*12)-.01,`rgb(${COL[i]})`); } { const d=t-T(13); if(d>=0&&d<.6) flash(g,W,H,.4*Math.exp(-d*9)-.01,'#ffb060'); } g.globalCompositeOperation='source-over';
  }
  function load(src){ return Promise.all(Object.entries(PICS).map(([k,f])=>new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>{ const f=()=>ok([k,i]); i.decode?i.decode().then(f,f):f(); }; i.onerror=()=>no(new Error(f)); i.src=src(f,k); }))).then(Object.fromEntries); }
  return {DUR,LOGO,load,draw,warm(){ if(!nz) noise(); }};
})();
