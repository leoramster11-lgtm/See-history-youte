# Музыка + SFX для шортса RS (Rich Dad: работа бесплатно → комиксы)
import numpy as np, soundfile as sf, sys, json
from scipy.signal import lfilter
SR=48000; D=73.6; N=int(SR*D); outdir=sys.argv[1]; cuts=json.load(open(sys.argv[2]))
rs=np.random.RandomState(5); t=np.arange(N)/SR
def env(n,a=0.005,r=1.0):
    x=np.arange(n)/SR; return np.minimum(1,x/max(a,1e-4))*np.exp(-x/r)
def put(b,s,st,g=1.0):
    i=int(st*SR)
    if i>=len(b) or i+len(s)<0: return
    j=max(0,-i); i=max(0,i); e=min(len(b),i+len(s)-j); b[i:e]+=s[j:j+e-i]*g
lp=lambda x,a: lfilter([a],[1,-(1-a)],x)
# ---------- музыка ----------
mus=np.zeros(N)
def pad(f,dur,vel):
    n=int(dur*SR); x=np.arange(n)/SR
    s=sum(np.sin(2*np.pi*f*m*x+np.sin(2*np.pi*0.3*x)*0.3)/m for m in (1,2,3))
    return s*np.minimum(1,x/0.6)*np.minimum(1,(dur-x)/0.6)*vel
def ep(f,dur,vel):
    n=int(dur*SR); x=np.arange(n)/SR
    return (np.sin(2*np.pi*f*x)+0.35*np.sin(2*np.pi*2*f*x)*np.exp(-x*3))*env(n,0.01,1.4)*vel
def kick(a): n=int(0.35*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*(48+80*np.exp(-x*28))*x)*env(n,0.002,0.14)*a
def hat(a): n=int(0.05*SR); return np.diff(np.r_[0,rs.randn(n)])*env(n,0.001,0.015)*a
def snare(a): n=int(0.22*SR); return rs.randn(n)*env(n,0.002,0.06)*a
# тёмная часть (Am – F – Dm – E), 92 bpm
bpm=92; beat=60/bpm; tense=[[110,130.8,164.8],[87.3,110,130.8],[73.4,87.3,110],[82.4,103.8,123.5]]
def tense_block(a,b):
    st=a;k=0
    while st<b:
        for f in tense[k%4]: put(mus,pad(f*2,min(beat*4,b-st),0.05),st)
        put(mus,pad(tense[k%4][0]/2,min(beat*4,b-st),0.09),st)
        for q in range(8):
            tt=st+q*beat/2
            if tt>=b: break
            put(mus,kick(0.45) if q%4==0 else hat(0.05),tt)
            put(mus,ep(tense[k%4][0]*2,0.2,0.04),tt)
        st+=beat*4;k+=1
tense_block(0.0,35.35); tense_block(36.0,41.85); tense_block(42.3,54.6)
# светлая часть (C – G – Am – F), лоу-фай
bright=[[261.6,329.6,392],[196,246.9,293.7],[220,261.6,329.6],[174.6,220,261.6]]
st=54.6;k=0;bb=60/96
while st<69.4:
    for f in bright[k%4]: put(mus,ep(f,bb*4,0.07),st+rs.rand()*0.02)
    put(mus,ep(bright[k%4][0]/2,bb*4,0.12),st)
    for q in range(4):
        put(mus,kick(0.5) if q in (0,) else (snare(0.15) if q==2 else hat(0.06)),st+q*bb); put(mus,hat(0.05),st+q*bb+bb/2)
    st+=bb*4;k+=1
tense_block(69.4,73.6)
mus=lp(mus,0.3)
mus*=np.clip((D-t)/0.4,0,1)
mus/=np.abs(mus).max()*1.25
# ---------- SFX ----------
sfx=np.zeros(N)
def whoosh(d,a): n=int(d*SR); x=np.arange(n)/SR; return np.convolve(rs.randn(n),np.ones(8)/8,'same')*np.sin(np.pi*x/d)**2*a
def impact(a): n=int(1.5*SR); x=np.arange(n)/SR; return (np.sin(2*np.pi*(40+90*np.exp(-x*18))*x)*env(n,0.001,0.45)+np.convolve(rs.randn(n),np.ones(30)/30,'same')*env(n,0.001,0.07)*0.8)*a
def clink(f,a): n=int(0.5*SR); x=np.arange(n)/SR; return (np.sin(2*np.pi*f*x)+0.6*np.sin(2*np.pi*f*2.76*x)+0.4*np.sin(2*np.pi*f*5.4*x))*env(n,0.001,0.12)*a
def pop(f,a): n=int(0.09*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*f*(1+3*np.exp(-x*60))*x)*env(n,0.001,0.03)*a
def tick(a,f=2400): n=int(0.04*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*f*x)*env(n,0.0005,0.006)*a
def stamp(a): n=int(0.9*SR); x=np.arange(n)/SR; return (np.sin(2*np.pi*(60+120*np.exp(-x*40))*x)*env(n,0.001,0.25)+np.convolve(rs.randn(n),np.ones(4)/4,'same')*env(n,0.001,0.04)*1.2)*a
def riser(d,a): n=int(d*SR); x=np.arange(n)/SR; return (np.sin(2*np.pi*(100*x+260*x*x/d))*(x/d)**2+np.diff(np.r_[0,rs.randn(n)])*(x/d)**3*0.6)*a
def tear(a): n=int(0.35*SR); w=rs.randn(n)*(rs.rand(n)>0.6); x=np.arange(n)/SR; return lp(w,0.5)*np.minimum(1,x/0.02)*np.exp(-x*6)*a
def thud(a): n=int(0.4*SR); x=np.arange(n)/SR; return (np.sin(2*np.pi*(90+40*np.exp(-x*30))*x)+0.5*np.sin(2*np.pi*620*x)*np.exp(-x*25))*env(n,0.001,0.12)*a
def chime(a):
    s=np.zeros(int(1.6*SR))
    for i,f in enumerate([1046.5,1318.5,1568,2093]): put(s,clink(f,0.3),i*0.07)
    return s*a
def kaching(a):
    s=np.zeros(int(1.2*SR))
    for i,f in enumerate([2093,2637,3136]): put(s,clink(f,0.35),0.04*i)
    put(s,rs.randn(int(0.12*SR))*env(int(0.12*SR),0.001,0.03)*0.5,0); return s*a
def door(a): n=int(0.6*SR); x=np.arange(n)/SR; return (np.sin(2*np.pi*70*x)*env(n,0.002,0.2)+lp(rs.randn(n),0.2)*env(n,0.002,0.15))*a
put(sfx,impact(1.0),0.0); put(sfx,whoosh(0.6,0.25),0.0)
for c in cuts: put(sfx,whoosh(0.4,0.2),c-0.2)
put(sfx,impact(0.6),3.77)
put(sfx,clink(3000,0.4),7.1); put(sfx,clink(2600,0.3),7.45); put(sfx,kaching(0.6),7.76)
put(sfx,impact(0.5),9.15)
for i,tt in enumerate(np.arange(10.95,12.95,0.36)): put(sfx,thud(0.25),tt)   # шаги
put(sfx,door(0.7),12.95); put(sfx,stamp(0.5),12.08)
# тиканье: обычное → ускоренное в таймлапсе
for tt in np.arange(13.4,15.6,0.5): put(sfx,tick(0.35),tt)
tt=15.6; step=0.25
while tt<17.6: put(sfx,tick(0.3,2600),tt); tt+=step; step=max(0.035,step*0.9)
put(sfx,chime(0.35),17.6)
put(sfx,impact(0.7),17.95)
put(sfx,whoosh(1.2,0.12),23.2)
put(sfx,riser(1.6,0.25),25.8); put(sfx,stamp(1.0),28.97); put(sfx,impact(0.5),28.97)
for i in range(30): put(sfx,clink(1800+i*60,0.05*np.exp(-i/14)),30.3+i*0.05)  # крутящаяся монета
for tt in [32.37,33.57,34.29]: put(sfx,kaching(0.45),tt); put(sfx,pop(900,0.2),tt)
put(sfx,riser(1.0,0.3),34.6); put(sfx,impact(0.9),35.65); put(sfx,chime(0.45),35.7)
put(sfx,pop(800,0.2),39.2); put(sfx,stamp(1.0),42.1); put(sfx,impact(0.6),42.1)
put(sfx,riser(2.0,0.2),44.6); put(sfx,impact(0.5),46.95)
for tt in np.arange(47.1,51.4,1.1): put(sfx,tear(0.45),tt+0.2); put(sfx,thud(0.3),tt+1.05)
put(sfx,chime(0.6),52.0); put(sfx,whoosh(0.8,0.25),54.3)
for i,tt in enumerate(np.arange(55.0,62.0,0.55)): put(sfx,clink(2800+(i*170)%700,0.12),tt)
for tt in [62.4,63.0,63.6]: put(sfx,pop(700,0.2),tt)
put(sfx,stamp(0.8),63.86); put(sfx,kaching(0.5),63.9)
for i,tt in enumerate(np.arange(67.4,69.3,0.12)): put(sfx,clink(2400+(i*230)%1200,0.1),tt)
put(sfx,impact(0.9),71.6)
for a,f in [(0.29,700),(1.4,800),(2.6,900),(5.2,800),(9.45,900),(13.9,700),(20.3,900),(22.6,800),(23.6,600),(26.55,800),(30.95,900),(45.95,900),(48.75,800),(50.1,700),(53.85,1000),(54.9,900),(56.95,1000),(60.0,1100),(66.75,600),(67.9,1000)]: put(sfx,pop(f,0.15),a)
sfx/=np.abs(sfx).max()*1.1
sf.write(outdir+"/bed.wav",np.stack([mus,mus],1).astype(np.float32),SR)
sf.write(outdir+"/sfx.wav",np.stack([sfx,sfx],1).astype(np.float32),SR)
print("ok")
