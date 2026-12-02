# Музыка (лоу-фай) и SFX для ролика Rich Dad (детерминированно, numpy)
import numpy as np, soundfile as sf, sys, json
SR=48000; D=66.0; N=int(SR*D); outdir=sys.argv[1]
rs=np.random.RandomState(11); t=np.arange(N)/SR
def env(n,a=0.005,r=1.0):
    x=np.arange(n)/SR; return np.minimum(1,x/max(a,1e-4))*np.exp(-x/r)
def put(buf,s,start,g=1.0):
    i=int(start*SR); 
    if i>=len(buf): return
    e=min(len(buf),i+len(s)); buf[i:e]+=s[:e-i]*g
def lp(x,a):
    y=np.zeros_like(x); acc=0.0
    # быстрый однополюсный фильтр через lfilter-эквивалент
    from scipy.signal import lfilter
    return lfilter([a],[1,-(1-a)],x)
# ---------- музыка ----------
mus=np.zeros(N); bpm=88; beat=60/bpm
def ep(f,dur,vel):
    n=int(dur*SR); x=np.arange(n)/SR
    s=np.sin(2*np.pi*f*x)+0.35*np.sin(2*np.pi*2*f*x)*np.exp(-x*3)+0.12*np.sin(2*np.pi*3.01*f*x)*np.exp(-x*6)
    return s*env(n,0.01,1.6)*(1+0.15*np.sin(2*np.pi*4.5*x))*vel
prog=[[220,261.6,329.6,392],[174.6,220,261.6,329.6],[196,246.9,293.7,349.2],[164.8,207.7,246.9,329.6]]
st=0.0;k=0
while st<D:
    for f in prog[k%4]: put(mus,ep(f,beat*4,0.07),st+rs.rand()*0.03)
    put(mus,ep(prog[k%4][0]/2,beat*4,0.13),st); st+=beat*4; k+=1
drum=np.zeros(N); b=0.0; i=0
while b<D:
    n=int(0.35*SR); x=np.arange(n)/SR
    if i%4==0 or (i%8==6): put(drum,np.sin(2*np.pi*(50+70*np.exp(-x*30))*x)*env(n,0.002,0.12)*0.6,b)
    if i%4==2: n2=int(0.25*SR); put(drum,rs.randn(n2)*env(n2,0.002,0.07)*0.2,b)
    n3=int(0.05*SR); put(drum,np.diff(np.r_[0,rs.randn(n3)])*env(n3,0.001,0.015)*0.07,b+beat/2)
    b+=beat;i+=1
try:
    bed=lp(mus+drum,0.25)
except Exception:
    bed=mus+drum
crackle=np.zeros(N); idx=rs.randint(0,N,3500); crackle[idx]=rs.randn(3500)*0.07
bed=bed+crackle
# дропы музыки на ударных моментах
duck=np.ones(N)
for a,bb in [(13.15,14.5),(53.45,54.2),(61.4,61.9)]:
    duck[int(a*SR):int(bb*SR)]=0.25
bed*=duck*np.clip((D-t)/1.0,0,1)
bed/=np.abs(bed).max()*1.3
# ---------- SFX ----------
sfx=np.zeros(N)
def noise(dur): return rs.randn(int(dur*SR))
def whoosh(dur,amp):
    n=int(dur*SR); x=np.arange(n)/SR; w=np.convolve(rs.randn(n),np.ones(8)/8,'same'); return w*np.sin(np.pi*x/dur)**2*amp
def impact(amp=0.9):
    n=int(1.6*SR); x=np.arange(n)/SR
    s=np.sin(2*np.pi*(42+80*np.exp(-x*18))*x)*env(n,0.001,0.5)
    s+=np.convolve(rs.randn(n),np.ones(30)/30,'same')*env(n,0.001,0.08)*0.8
    return s*amp
def sizzle(dur,amp):
    n=int(dur*SR); w=rs.randn(n)*(rs.rand(n)>0.85); w=np.diff(np.r_[0,w]); x=np.arange(n)/SR
    return w*amp*np.minimum(1,x/0.1)*np.minimum(1,(dur-x)/0.2)
def clink(f,amp):
    n=int(0.5*SR); x=np.arange(n)/SR
    return (np.sin(2*np.pi*f*x)+0.6*np.sin(2*np.pi*f*2.76*x)+0.4*np.sin(2*np.pi*f*5.4*x))*env(n,0.001,0.12)*amp
def pop(f,amp):
    n=int(0.09*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*f*(1+3*np.exp(-x*60))*x)*env(n,0.001,0.03)*amp
def stamp(amp):
    n=int(0.9*SR); x=np.arange(n)/SR
    return (np.sin(2*np.pi*(60+120*np.exp(-x*40))*x)*env(n,0.001,0.25)+np.convolve(rs.randn(n),np.ones(4)/4,'same')*env(n,0.001,0.04)*1.2)*amp
def riser(dur,amp):
    n=int(dur*SR); x=np.arange(n)/SR
    s=np.sin(2*np.pi*(120*x+200*x*x/dur))*(x/dur)**2; w=np.diff(np.r_[0,rs.randn(n)])*(x/dur)**3*0.5
    return (s+w)*amp
def creak(dur,amp):
    n=int(dur*SR); x=np.arange(n)/SR
    return np.sin(2*np.pi*(180+40*np.sin(2*np.pi*3*x))*x)*np.sign(np.sin(2*np.pi*23*x))*0.5*np.exp(-x*1.5)*amp
def kaching():
    s=np.zeros(int(1.2*SR)); 
    for i,f in enumerate([2093,2637,3136]): put(s,clink(f,0.35),0.04*i)
    put(s,np.convolve(rs.randn(int(0.15*SR)),np.ones(3)/3,'same')*env(int(0.15*SR),0.001,0.03)*0.5,0)
    return s
def down(amp):
    n=int(0.9*SR); x=np.arange(n)/SR; return np.sign(np.sin(2*np.pi*(320-200*x)*x))*env(n,0.01,0.35)*amp*0.4
cuts=json.load(open(sys.argv[2]))
put(sfx,impact(1.0),0.0)
put(sfx,sizzle(1.7,0.25),0.0); put(sfx,sizzle(1.7,0.22),5.0)
for j,a in enumerate(np.arange(0.5,9.8,0.42)): put(sfx,clink(2400+(j*137)%900,0.12),a)
for c in cuts: put(sfx,whoosh(0.45,0.22),max(0,c-0.22))
for a,f in [(0.35,700),(1.75,900),(2.6,800),(3.85,1000),(5.15,900),(6.87,900),(8.02,1000),(11.1,800),(15.9,900),(17.25,1000),(18.85,700),(20.5,900),(20.85,950),(21.2,1000),(23.4,800),(24.85,900),(25.9,1000),(26.5,1050),(28.45,800),(29.9,900),(32.2,1100),(33.55,600),(35.3,1200),(37.35,900),(41.15,900),(42.6,1000),(45.0,900),(46.35,800),(47.85,1000),(49.95,700),(51.8,900),(52.35,700),(52.7,700),(53.0,700),(54.95,900),(55.45,900),(56.1,900),(58.05,900),(60.1,1000),(62.1,1100),(63.4,700)]:
    put(sfx,pop(f,0.16),a)
for a in [3.9,4.15,4.4,4.6]: put(sfx,clink(3000,0.22),a)
put(sfx,creak(0.8,0.25),10.1)
put(sfx,riser(1.1,0.25),12.05)
put(sfx,stamp(1.0),13.2); put(sfx,impact(0.6),13.2)
n=int(2.2*SR); put(sfx,np.convolve(rs.randn(n),np.ones(200)/200,'same')*8*env(n,0.3,0.8),19.2)  # гул растущего города
put(sfx,impact(0.5),23.4)
put(sfx,stamp(0.5),30.75)
put(sfx,kaching(),38.4)
put(sfx,down(0.6),39.95)
put(sfx,whoosh(1.5,0.12),46.3)
put(sfx,stamp(1.0),53.5); put(sfx,impact(0.5),53.5)
for a in np.arange(54.9,58.0,0.23): put(sfx,clink(900,0.05),a)
put(sfx,impact(0.8),61.45); put(sfx,impact(0.6),63.4)
sfx/=np.abs(sfx).max()*1.15
sf.write(outdir+"/bed.wav",np.stack([bed,bed],1).astype(np.float32),SR)
sf.write(outdir+"/sfx.wav",np.stack([sfx,sfx],1).astype(np.float32),SR)
print("ok")
