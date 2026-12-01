# Лоу-фай подложка + SFX для ролика R (детерминированно, numpy)
import numpy as np, soundfile as sf, sys
SR=48000; D=11.0; N=int(SR*D); out=sys.argv[1]
rs=np.random.RandomState(7); t=np.arange(N)/SR
def env(n,a=0.005,r=1.0):
    x=np.arange(n)/SR; return np.minimum(1,x/a)*np.exp(-x/r)
def put(buf,s,start):
    i=int(start*SR); e=min(len(buf),i+len(s)); buf[i:e]+=s[:e-i]
mus=np.zeros(N)
bpm=84; beat=60/bpm
def ep(f,dur,vel=1):  # электропиано
    n=int(dur*SR); x=np.arange(n)/SR
    s=(np.sin(2*np.pi*f*x)+0.35*np.sin(2*np.pi*2*f*x)*np.exp(-x*3)+0.12*np.sin(2*np.pi*3.01*f*x)*np.exp(-x*6))
    s*=env(n,0.01,1.6)*(1+0.15*np.sin(2*np.pi*4.5*x)); return s*vel
chords=[[220,261.6,329.6,392],[174.6,220,261.6,329.6],[196,246.9,293.7,349.2],[164.8,207.7,246.9,329.6]]
st=1.2; k=0
while st<D:
    for f in chords[k%4]: put(mus,ep(f,beat*4,0.08),st+rs.rand()*0.03)
    put(mus,ep(chords[k%4][0]/2,beat*4,0.12),st); st+=beat*4; k+=1
drum=np.zeros(N); b=1.2; i=0
while b<D:
    if i%4 in (0,): n=int(0.35*SR); x=np.arange(n)/SR; put(drum,np.sin(2*np.pi*(50+70*np.exp(-x*30))*x)*env(n,0.002,0.12)*0.55,b)
    if i%4==2: n=int(0.25*SR); put(drum,rs.randn(n)*env(n,0.002,0.07)*0.18,b)
    n=int(0.05*SR); put(drum,np.diff(np.r_[0,rs.randn(n)])*env(n,0.001,0.015)*0.06,b+beat/2)
    b+=beat; i+=1
crackle=np.zeros(N); idx=rs.randint(0,N,700); crackle[idx]=rs.randn(700)*0.08
noise=np.convolve(rs.randn(N),np.ones(40)/40,'same')*0.02
bed=(mus+drum)
# лёгкий лоупасс
a=0.25; y=np.zeros(N); 
for j in range(1,N): y[j]=y[j-1]+a*(bed[j]-y[j-1])
bed=y+crackle+noise
fade=np.clip((t-1.0)/0.5,0,1)*np.clip((D-t)/1.2,0,1); bed*=fade
# SFX: глитч/свуш на интро и переходах
sfx=np.zeros(N)
def whoosh(dur,amp):
    n=int(dur*SR); x=np.arange(n)/SR; w=rs.randn(n)
    w=np.convolve(w,np.ones(6)/6,'same'); e=np.sin(np.pi*x/dur)**2; return w*e*amp
def glitch(dur,amp):
    n=int(dur*SR); x=np.arange(n)/SR
    s=np.sign(np.sin(2*np.pi*(300+2000*rs.rand())*x))*(rs.rand(n)>0.3)
    s*= (np.floor(x*60)%2); return s*amp*np.exp(-x*4)
def pop(f,amp):
    n=int(0.09*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*f*(1+3*np.exp(-x*60))*x)*env(n,0.001,0.03)*amp
put(sfx,whoosh(0.7,0.25),0.05)
put(sfx,glitch(0.25,0.18),0.62); put(sfx,glitch(0.2,0.15),0.98)
n=int(0.5*SR); x=np.arange(n)/SR; put(sfx,np.sin(2*np.pi*(45+40*np.exp(-x*20))*x)*env(n,0.002,0.25)*0.5,1.18)
put(sfx,whoosh(0.8,0.22),3.45)
put(sfx,glitch(0.3,0.12),3.95)
for tt,f in [(4.0,900),(4.6,700),(5.6,1000),(5.85,1100),(6.1,1200),(6.85,900),(7.05,1000),(7.2,1100),(7.5,900),(7.9,750),(8.6,1000),(8.8,1100)]: put(sfx,pop(f,0.12),tt)
put(sfx,whoosh(0.5,0.18),6.55)
put(sfx,whoosh(1.0,0.15),6.85)
for j,tt in enumerate(np.arange(9.2,9.6,0.07)): put(sfx,pop(600+j*120,0.16),tt)
L=bed*0.9+sfx; R=bed*0.9+sfx
st=np.stack([L,R],1); st/=max(1e-9,np.abs(st).max())*1.25
sf.write(out,st.astype(np.float32),SR)
print("ok")
