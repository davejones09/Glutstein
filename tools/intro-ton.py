"""Mischt die Tonspur fürs Intro (musik/intro.mp3) aus der Spielmusik und erzeugten Geräuschen.
Braucht numpy, scipy und ffmpeg: python3 tools/intro-ton.py
Die Zeiten passen zu intro.js: Bruch bei 6,4 s, danach alle 0,8 s ein Schlag, Logo bei 19,2 s."""
import os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; N=int(SR*46); rng=np.random.default_rng(7); G=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
mix=np.zeros((N,2)); fx=np.zeros((N,2))
def load(f):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',G+f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').reshape(-1,2); return a.astype(float)
def tt(d): return np.arange(int(SR*d))/SR
def flt(x,kind,f): return sosfilt(butter(2,f,kind,fs=SR,output='sos'),x,axis=0)
def add(b,x,t,g=1,pan=0):
    if x.ndim==1: x=np.stack([x*np.sqrt((1-pan)/2)*1.41,x*np.sqrt((1+pan)/2)*1.41],1)
    i=int(t*SR); n=min(len(x),N-i); b[i:i+n]+=x[:n]*g
def env(t,a,d): return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d)
def rausch(d): return rng.standard_normal(int(SR*d))
def zug(d,f0,f1,q=.5):   # Rauschen, dessen Filter wandert
    t=tt(d); x=rausch(d); f=f0*(f1/f0)**(t/d); lo=hi=0.; y=np.empty_like(x); k=2*np.sin(np.pi*f/SR)
    for i in range(len(x)):
        lo+=k[i]*hi; h=x[i]-lo-q*hi; hi+=k[i]*h; y[i]=hi
    return y
def bumm(f0,f1,d,ab=.09): t=tt(d*4); f=f1+(f0-f1)*np.exp(-t/ab); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(t,.003,d)
def glas(n,d,lo=1800,hi=7500,streu=.5):
    y=np.zeros(int(SR*(d+streu+.5)))
    for _ in range(n):
        s=rng.random()**2*streu; f=rng.uniform(lo,hi); t=tt(d); g=np.sin(2*np.pi*f*t)*np.exp(-t/(d*rng.uniform(.08,.3)))*rng.uniform(.2,1); i=int(s*SR); y[i:i+len(g)]+=g
    return y/np.sqrt(n)
def glocke(f,d): t=tt(d*4); return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t/(d*q)) for m,a,q in [(1,1,1),(2,.5,.7),(2.76,.35,.45),(5.4,.2,.25)])*np.minimum(t/.004,1)
BOOM=6.4; T=lambda k:BOOM+.8*k; LOGO=T(16)
# Musik
P=load('musik/prolog.mp3'); M=load('musik/menue-2.mp3')
p=P[:int(8*SR)].copy(); t=tt(8); p*=(1.1*np.minimum(t/1.5,1)*np.interp(t,[0,6.28,6.34,6.42,7.6],[1,1,.12,.6,0]))[:,None]; add(mix,p,0)
off=BOOM-.95; m=M[int(.86*SR):int((46-off)*SR)].copy(); f=np.minimum(np.arange(len(m))/(SR*.05),1); m*=f[:,None]; add(mix,m,off+.86)
# Herzschlag
for k,h in enumerate([.9,1.12,2.0,2.2,2.95,3.12,3.75,3.9,4.4,4.54,4.95,5.07,5.4,5.5,5.75,5.84,6.02,6.1]): add(fx,bumm(95,48,.11,.03),h,(.42 if k%2==0 else .3))
# Elemente strömen ein, dann Anlauf
for i in range(5): add(fx,flt(rausch(2.4),'bandpass',[500+i*350,900+i*500])*np.sin(np.pi*tt(2.4)/2.4)**2,1.2+i*.12,.10,[-.8,.8,-.4,.5,0][i])
for i,fq in enumerate([392,466,587,698,784]): add(fx,glocke(fq*2,.35),1.4+i*.32,.035,[-.6,.6,-.3,.4,0][i])
t=tt(2.1); add(fx,zug(2.1,250,5200,.35)*(t/2.1)**3,4.2,.20); add(fx,np.sin(2*np.pi*np.cumsum(60*4**(t/2.1))/SR)*(t/2.1)**2.5,4.2,.16)
# Der Bruch
add(fx,bumm(150,34,.75,.10),BOOM,.85); add(fx,flt(rausch(1.6),'lowpass',900)*env(tt(1.6),.002,.28),BOOM,.55); add(fx,flt(rausch(.5),'highpass',2500)*env(tt(.5),.001,.07),BOOM,.30)
add(fx,glas(90,1.1),BOOM+.01,.75,-.25); add(fx,glas(90,1.3),BOOM+.03,.75,.25)
# Reiche: Flug, dann Einschlag beim Wächter mit eigener Farbe
for i in range(5):
    a=T(2+2*i); d=[1,-1,1,-1,1][i]; w=zug(.8,500,2600,.4); t=tt(.8); e=np.sin(np.pi*np.minimum(t/.8,1))**1.5; q=(t/.8*2-1)*d*.8
    add(fx,np.stack([w*e*np.sqrt((1-q)/2),w*e*np.sqrt((1+q)/2)],1),a-.06,.17)
    h=a+.8; add(fx,bumm(120,46,.30,.05),h,.62); add(fx,flt(rausch(.5),'lowpass',1500)*env(tt(.5),.002,.09),h,.28)
    t=tt(1.1)
    if i==0: x=flt(rausch(1.1),'bandpass',[200,900])*env(t,.05,.35)*(1+.6*np.sin(t*70)); g=.30
    if i==1: x=flt(rausch(1.1),'bandpass',[900,5000])*env(t,.12,.33); g=.17
    if i==2: x=np.sin(2*np.pi*np.cumsum(90+25*np.sin(t*21)+rng.standard_normal(len(t))*30)/SR)*env(t,.03,.3)*np.sign(np.sin(t*260)); x=flt(x,'lowpass',900); g=.16
    if i==3: x=(np.sin(2*np.pi*73*t)+np.sin(2*np.pi*77.5*t)+.6*np.sin(2*np.pi*110*t))*env(t,.08,.45); g=.17
    if i==4: x=glocke(784,.4)+glocke(1175,.4)*.8+glocke(1568,.4)*.5; g=.09
    add(fx,x,h,g); add(fx,glas(14,.5,2500,8000,.15),h,.22)
add(fx,zug(.8,500,2600,.4)*np.sin(np.pi*tt(.8)/.8)**1.5,T(12)-.06,.17)
# Karten
add(fx,load('sfx/funkeln.mp3'),T(13),.55); add(fx,bumm(110,50,.25,.05),T(13),.5)
c=load('sfx/karte.mp3')
for n,i in enumerate([2,1,3,0,4]): add(fx,c,T(14)+abs(i-2)*.07+(.02 if i>2 else 0),.8)
t=tt(.8); add(fx,zug(.8,300,6500,.35)*(t/.8)**2.5,T(15),.26)
# Logo
add(fx,bumm(140,36,.8,.09),LOGO,1.0); add(fx,flt(rausch(1.4),'lowpass',1100)*env(tt(1.4),.002,.22),LOGO,.5); add(fx,glas(60,1.2),LOGO+.01,.6)
for k,fq in enumerate([196,294,392,587]): add(fx,glocke(fq,.9),LOGO,.07)
add(fx,load('sfx/funkeln.mp3'),LOGO+.55,.45)
# Raum
L=tt(1.8); ir=np.stack([rng.standard_normal(len(L))*np.exp(-L/.42) for _ in 'ab'],1); ir=flt(ir,'lowpass',5000); ir/=np.sqrt((ir**2).sum(0))
wet=np.stack([fftconvolve(fx[:,k],ir[:,k])[:N] for k in (0,1)],1)
# Musik weicht den großen Schlägen kurz aus; ab 21,5 s ist nur noch die Menümusik in Originalstärke da
du=np.ones(N); tn=np.arange(N)/SR
for h,a in [(BOOM,.45),(LOGO,.45)]: du-=a*np.where(tn>=h,np.exp(-(tn-h)/.35),0)
dr=np.interp(tn,[0,21.2,22.4],[1,1,0])[:,None]
y=mix*du[:,None]+(fx*.62+wet*.16)*dr
print('Spitze',abs(y).max()); y=np.where(abs(y)>.7,np.sign(y)*(.7+.2*np.tanh((abs(y)-.7)/.2)),y)
def aus(name,n,fo,br):
    z=y[:int(n*SR)].copy(); k=int(fo*SR); z[-k:]*=np.linspace(1,0,k)[:,None]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a',br,name],input=z.astype('f4').tobytes(),check=True)
aus(G+'musik/intro.mp3',26,1,'128k')
