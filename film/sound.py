# The whole soundtrack: recorded voices, effects made from noise and sines like in the game, and a plucked bass that nobody else owns.
#   python film/sound.py -> film/out/sound.wav
import subprocess,numpy as np; from scipy.signal import butter,sosfilt,lfilter
import cut
SR=48000; N=int((cut.T['end']+.2)*SR); R=np.random.default_rng(5)
def load(p,g=1,a=0,b=None):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).copy(); x=x[int(a*SR):int(b*SR) if b else None]
    act=np.abs(x)>.02; x*=.11/(np.sqrt((x[act]**2).mean())+1e-6)*g; f=min(int(.006*SR),len(x)//2); x[-f:]*=np.linspace(1,0,f); return x
def env(n,peak,at,end): t=np.arange(n)/SR; return np.where(t<at,1e-4*(peak/1e-4)**np.clip(t/at,0,1),peak*(1e-4/peak)**np.clip((t-at)/(end-at),0,1))
def tone(kind,f0,f1,d,pk,at=0):
    n=int((d+.05)*SR); t=np.arange(n)/SR; f=f0*(f1/f0)**np.clip(t/d,0,1); ph=np.cumsum(f)/SR; w={'sine':np.sin(2*np.pi*ph),'square':np.sign(np.sin(2*np.pi*ph)),'triangle':2*np.abs(2*(ph%1)-1)-1}[kind]; return pad(w*env(n,pk,.006,d),at)
def pad(x,at): return np.concatenate([np.zeros(int(at*SR)),x])
def bp(x,f,q): return sosfilt(butter(2,[f/(1+.5/q)/1,min(f*(1+.5/q),SR*.48)],'bandpass',fs=SR,output='sos'),x)
def burst(f,q,d,pk,at=0): n=int((d+.05)*SR); return pad(bp(R.uniform(-1,1,n+800),f,q)[800:]*env(n,pk,.004,d)*1.6,at)
def mix(*xs): n=max(map(len,xs)); o=np.zeros(n); [o.__setitem__(slice(0,len(x)),o[:len(x)]+x) for x in xs]; return o
def sweep(f0,f1,d,pk,shape=.9,q=1.4):
    n=int((d+.1)*SR); x=R.uniform(-1,1,n); o=np.zeros(n); K=24
    for i in range(K): f=f0*(f1/f0)**((i+.5)/K); c=(i+.5)/K*d; t=np.arange(n)/SR; o+=bp(x,f,q)*np.clip(1-np.abs(t-c)/(d/K),0,1)
    t=np.arange(n)/SR; return o*np.where(t<d*shape,1e-3*(pk/1e-3)**(t/(d*shape)),pk*(1e-3/pk)**np.clip((t-d*shape)/(d*(1-shape)+.05),0,1))*1.8
FX=dict(
 lever=lambda d: mix(burst(900,3,.05,.5),tone('square',170,70,.09,.16,.05),burst(300,2,.12,.7,.09)),
 trapdoor=lambda d: mix(burst(240,1.2,.18,1.1),tone('triangle',140,46,.22,.6),burst(700,4,.07,.4,.2),burst(620,4,.06,.25,.34)),
 fall=lambda d: sweep(240,1500,d,.3), rise=lambda d: sweep(300,900,d,.10,.5), down=lambda d: mix(sweep(900,160,d,.22,.2),tone('triangle',220,40,d,.25)),
 thump=lambda d: mix(tone('sine',120,38,.32,.95),burst(180,.8,.22,.8),tone('sine',210,330,.12,.1,.16)), pop=lambda d: tone('sine',420,640,.07,.2),
 click=lambda d: burst(1500,6,.04,.3), key=lambda d: burst(2100+R.uniform(-400,500),5,.028,.16), beep=lambda d: mix(tone('square',660,660,.11,.05),tone('square',440,440,.22,.05,.13)),
 cardboard=lambda d: mix(burst(420,.9,.16,.9),burst(1300,.8,.22,.35,.02),tone('sine',90,60,.2,.6)))
def pluck(f,d=.9,pk=.5,dark=.5):   # Karplus-Strong string
    n=int(d*SR); p=int(SR/f); x=np.zeros(n); e=R.uniform(-1,1,p); e=lfilter([1-dark],[1,-dark],e); x[:p]=e/np.abs(e).max(); y=lfilter([1],np.concatenate([[1],np.zeros(p-1),[-.496,-.496]]),x); y=y[:n]*np.minimum(1,np.arange(n)[::-1]/(.05*SR)); return sosfilt(butter(2,[45,2600],'bandpass',fs=SR,output='sos'),y)*pk
M=lambda m: 440*2**((m-69)/12)
def snap(): return mix(burst(1900,2.5,.05,.22),burst(3100,3,.03,.14,.004))
def hat(): n=int(.05*SR); return sosfilt(butter(2,7000,'highpass',fs=SR,output='sos'),R.uniform(-1,1,n))*np.exp(-np.arange(n)/SR*90)*.05
def music(kind,d):
    o=np.zeros(int((d+2)*SR)); put=lambda t,x: o.__setitem__(slice(int(t*SR),int(t*SR)+len(x)),o[int(t*SR):int(t*SR)+len(x)]+x[:max(0,len(o)-int(t*SR))]) if int(t*SR)<len(o) else None
    if kind=='sneak':   # tiptoeing in D minor, 112 to the minute, swung
        b=60/112; bars=[[38,None,45,44,43,None,41,40],[38,None,45,44,43,41,None,37],[43,None,50,49,48,None,46,45],[45,None,44,43,41,40,None,37]]; k=0
        while k*b*4<d:
            for i,m in enumerate(bars[k%4]):
                t=k*4*b+(i//2)*b+(i%2)*b*.64
                if m: put(t,pluck(M(m),.55,.5)); 
                if m and k%4>=2 and i%2==0: put(t,pluck(M(m+24),.3,.13,.2))
            for q in range(4): put((k*4+q)*b+b*.64,hat()); q%2 and put((k*4+q)*b,snap())
            k+=1
    if kind=='pulse':   # a clock, and one low note that does not leave
        t=0
        while t<d: put(t,burst(1750 if int(t*2)%2 else 1400,9,.03,.16)); t+=.5
        n=int(d*SR); s=np.arange(n)/SR; w=sum(np.sin(2*np.pi*M(m)*s*(1+e))*g for m,e,g in ((26,0,.5),(38,.0012,.32),(45,-.001,.12))); put(0,w*np.clip(s/2.5,0,1)*(.16+.12*s/d)*(.8+.2*np.sin(2*np.pi*.9*s)))
    if kind=='end':
        b=60/112
        for t,m in ((0,38),(.64,45),(1,44),(1.64,43),(2,41),(3,45),(3.64,37),(4,38)): put(t*b,pluck(M(m),1.2 if t==4 else .55,.55)); 
        for m in (50,53,57,62): put(4*b,pluck(M(m),1.6,.16,.25))
        put(3*b,snap()); put(4*b,snap())
    return o[:int(d*SR)]
voice=np.zeros(N); fx=np.zeros(N); mus=np.zeros(N)
def lay(bus,t,x): i=int(t*SR); x=x[:N-i]; bus[i:i+len(x)]+=x
for t,p,g,a,b,_,who in cut.SAY: lay(voice,t,load(p,g,a,b))
for t,n,g,d in cut.FX: lay(fx,t,FX[n](d)*g*.42)
for a,b,k in cut.MUSIC: x=music(k,b-a); f=int(.012*SR); x[-f:]*=np.linspace(1,0,f); lay(mus,a,x*.36)
# the music steps back while somebody talks
e=np.abs(voice); e=sosfilt(butter(1,4,fs=SR,output='sos'),np.minimum(1,e*18)); mus*=1-.55*np.clip(e*1.6,0,1)
room=np.zeros(N); h=int(.35*SR); ir=R.normal(0,1,h)*np.exp(-np.arange(h)/SR*14); ir=sosfilt(butter(1,[250,3800],'bandpass',fs=SR,output='sos'),ir); ir/=np.sqrt((ir**2).sum()); from scipy.signal import fftconvolve
room=fftconvolve(voice*.10+fx*.16+mus*.05,ir)[:N]; L=voice+fx+mus+room; Rr=voice+fx+mus+np.roll(room,int(.011*SR)); s=np.stack([L,Rr],1); s=np.tanh(s*1.15)/1.15
out=cut.HERE+'/out/sound.wav'; raw=lambda x: x.astype(np.float32).tobytes(); base=['ffmpeg','-hide_banner','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-']
# one gain for the whole film, so that quiet stays quiet: -15 LUFS, peaks under -1.5 dB
import re; e=subprocess.run(base+['-af','ebur128','-f','null','-'],input=raw(s),capture_output=True).stderr.decode(); I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1]); g=10**((-15-I)/20)
subprocess.run(base+['-v','error','-af',f'volume={g:.4f},alimiter=limit=0.84:level=disabled:attack=2:release=60','-ar',str(SR),out],input=raw(s),check=True)
db=lambda x: 20*np.log10(np.sqrt((x[np.abs(x)>1e-3]**2).mean())*g+1e-9)
print(out,round(N/SR,2),'s, was',I,'LUFS; voice',round(db(voice)),'effects',round(db(fx)),'music',round(db(mus)),'dB')
