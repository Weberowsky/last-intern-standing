# Music and effects of the ad, played on recorded orchestra samples (VSCO 2 Community Edition, CC0). python film/ad/score.py -> film/out/ad/mix.wav
import glob, os, re, subprocess, sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
import plan, shotsmeta as SM; from plan import T, D, S
SR=48000; VS=plan.V.replace('/voice/','/assets/vsco/'); N=int((plan.END+1.2)*SR); rs=np.random.RandomState(7)
_c={}
def wav(p):
    if p not in _c: x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy(); e=np.abs(x).max(1); i=int(np.argmax(e>.02*e.max())); _c[p]=x[max(0,i-60):]
    return _c[p]
NOTE={n:i for i,n in enumerate(('C','C#','D','D#','E','F','F#','G','G#','A','A#','B'))}
m=lambda s: NOTE[s[:-1]]+12*(int(s[-1])+1)
def bank(d,octave=0):   # {midi: {loudness: [files]}}
    b={}
    for p in glob.glob(f'{VS}{d}/*.wav'):
        f=os.path.basename(p); q=re.search(r'_([A-G]#?)(-?\d)[_.]',f)
        if q: v=re.search(r'_v(\d)',f); b.setdefault(NOTE[q[1]]+12*(int(q[2])+1+octave),{}).setdefault(int(v[1]) if v else 1,[]).append(p)
    return b
# octave: some of these libraries count octaves from one lower; checked by measuring the pitch of a sample
B=dict(vc=bank('Strings/Cello Section/pizzT'),va=bank('Strings/Viola Section/pizz'),vn=bank('Strings/Violin Section/Pizz'),cb=bank('Strings/Solo Contrabass/Pizz'),bsn=bank('Woodwinds/Bassoon/stac'),cl=bank('Woodwinds/Clarinet/stac'),gl=bank('Percussion/Glock'),harp=bank('Strings/Harp'),tuba=bank('Brass/Tuba/stac'),hn=bank('Brass/F Horn/sus'),tb=bank('Brass/Tenor Trombone/stac'),tr=bank('Brass/Trumpet/stac'),
 vns=bank('Strings/Violin Section/susVib'),vas=bank('Strings/Viola Section/susvib'),vcs=bank('Strings/Cello Section/susvib'),trem=bank('Strings/Violin Section/Trem'),cbs=bank('Strings/Solo Contrabass/SusVib'),spv=bank('Strings/Violin Section/Spic'),spa=bank('Strings/Viola Section/spic'),spc=bank('Strings/Cello Section/spic'))
def pitch(p):
    x=wav(p).mean(1)[SR//20:SR//20+SR//3]; x=x-x.mean(); f=np.fft.rfft(x*np.hanning(len(x)),1<<17); a=np.fft.irfft(np.abs(f)**2)[:SR//25]; lo=SR//1800; a[:lo]=0; z=np.argmax(np.diff(a[lo:])>0)+lo; k=int(np.argmax(a[z:]))+z; return 69+12*np.log2(SR/k/440)
def tune():   # bring every bank to true pitch: whole octaves and cents
    for k,b in B.items():
        off=[]
        for n in list(b)[:7]:
            if k!='gl': off.append(pitch(sorted(sum(b[n].values(),[]))[-1])-n)
        o=round(float(np.median(off))/12)*12 if off else 12
        if k=='gl':   # bars ring at one clear peak: read it off the spectrum
            z=sorted(b)[0]; x=wav(b[z][1][0]).mean(1)[:SR]; h=np.abs(np.fft.rfft(x*np.hanning(len(x)))); o=round((69+12*np.log2(np.argmax(h)*SR/len(x)/440)-z)/12)*12
        if o: B[k]={n+o:v for n,v in b.items()}
        print(k,'octave shift',o,'spread',[round(x,1) for x in off],flush=True) if '-v' in sys.argv else None
tune()
bus={k:np.zeros((N,2),np.float32) for k in('mus','fx','voice')}
def put(b,t,x,g=1.,pan=0.):
    i=int(t*SR); x=x[:max(0,N-i)]*g*np.array([min(1,1-pan),min(1,1+pan)]); 
    if i>=0 and len(x): bus[b][i:i+len(x)]+=x
def note(ins,n,t,v=.7,dur=None,pan=0.,g=1.,rel=.12,att=0.,b='mus'):
    n=m(n) if isinstance(n,str) else n; q=min(B[ins],key=lambda k:abs(k-n)); L=B[ins][q]; ks=sorted(L); f=L[ks[min(len(ks)-1,int(v*len(ks)))]]; x=wav(f[rs.randint(len(f))]); r=2**((n-q)/12)
    if abs(r-1)>1e-4: i=np.arange(0,len(x)-1,r); j=i.astype(int); w=(i-j)[:,None]; x=x[j]*(1-w)+x[np.minimum(j+1,len(x)-1)]*w
    x=x/(np.abs(x).max()+1e-6)*(.25+.75*v)
    if dur: k=int((dur+rel)*SR); x=x[:k].copy(); r_=min(len(x),int(rel*SR)); x[-r_:]*=np.linspace(1,0,r_)[:,None]**1.5
    if att: a=min(len(x),int(att*SR)); x=x.copy(); x[:a]*=np.linspace(0,1,a)[:,None]
    put(b,t+rs.normal()*.004,x,g*.42,pan)
P=lambda f: wav(f'{VS}Percussion/{f}.wav')
def hit(f,t,g=1.,pan=0,b='mus',dur=None,rate=1.,rev=False):
    x=P(f)
    if rate!=1: i=np.arange(0,len(x)-1,rate).astype(int); x=x[i]
    if dur: k=int(dur*SR); x=x[:k].copy(); r=min(len(x),SR//12); x[-r:]*=np.linspace(1,0,r)[:,None]
    if rev: x=x[::-1]
    put(b,t,x/(np.abs(x).max()+1e-6)*.5,g,pan)
# ---------- music: a polite, sneaking pizzicato in D minor, 104 beats a minute ----------
q=60/104
BASS=['D2','A1','D2','A1','A#1','F1','A1','A1']
CH=[('A3','D4','F4'),('A3','D4','F4'),('A3','D4','F4'),('G3','C#4','E4'),('F3','A#3','D4'),('F3','A3','D4'),('E3','A3','C#4'),('G3','C#4','E4')]
TUNE=[('D5',0,.5),('F5',.5,.5),('A5',1,.75),('G#5',1.75,.25),('A5',2,1),('F5',3.5,.5),('E5',4,.5),('G5',4.5,.5),('A#4',5,.75),('A4',5.75,.25),('C#5',6,1),('A4',7,.5)]
def sneak(t0,t1,tune=None,v=.6,low=True,ch=True,ins='cl',oct_=0,walk=True):
    k=0
    while t0+k*q<t1-.05:
        t=t0+k*q; i=k%8
        if low: note('cb',BASS[i],t,v,pan=-.1,g=1.25); 
        if low and walk and k%2: note('bsn',m(BASS[i])+12,t+q/2,v*.7,g=.42,dur=.14,pan=.2)
        if ch:
            for j,c in enumerate(CH[i]): note('va' if j else 'vc',c,t+q/2,v*.8,pan=(-.25,.1,.3)[j],g=.62)
        k+=1
    if tune:
        L=0
        while t0+L*q<t1:
            for n,b,d in TUNE:
                t=t0+(L+b)*q
                if t<t1-.1: note(ins,m(n)+oct_,t,v*.95,dur=d*q*.8,pan=.15,g=.62); note('vn',m(n)+oct_,t,v*.7,pan=-.3,g=.42)
            L+=8
def chord(ns,t,d,v=.6,g=.5,att=.25,rel=.6):
    for n in ns: k=m(n); note('cbs' if k<41 else 'vcs' if k<55 else 'vas' if k<67 else 'vns',n,t,v,dur=d,g=g,att=att,rel=rel,pan=(k-60)/60)
def stab(t,ns=('D2','A2','D3','F3','A3','D4'),v=.95,g=1.):
    for n in ns: k=m(n); note('tuba' if k<45 else 'tb' if k<60 else 'tr',n,t,v,dur=.32,g=.62*g,rel=.25)
    for n in ns: note('spc' if m(n)<55 else 'spa' if m(n)<65 else 'spv',m(n),t,v,g=.6*g)
    hit('BDrumNewhit_v6_rr1_Sum',t,1.0*g); hit('Timpani/Timpani1_Hit_v3_rr1_Sum',t,.8*g)
# intro
t=T['mail']; chord(('D2','A2'),t+.05,2.0,.35,.40,.05,.5); note('gl','A6',t+2.0,.45,g=.25); [note('cb',n,t+2.3+i*q,.45,g=1.) for i,n in enumerate(('D2','A1','D2','A1'))]
sneak(T['intro']+.30,T['kip']-.02,v=.42,ch=True); note('gl','D7',T['intro']+.27,.4,g=.22); sneak(T['kip'],T['lever']-.05,tune=1,v=.50,ins='cl')
chord(('D2','D3','A3'),T['lever'],2.0,.45,.42); note('gl','D7',T['lever']+.55,.6,g=.35); hit('Triangle3-Hit_v1_rr1_Sum',T['lever']+.55,.30,.3)
chord(('A4','D5'),T['glance']+.35,.8,.3,.22,.2); note('bsn','D2',T['glance']+.45,.6,dur=.2,g=.6); note('bsn','C#2',T['glance']+.75,.6,dur=.25,g=.6)
for k in range(5): note('vn',('D5','E5','F5','G5','A5')[k],T['glance']+1.25+k*.13,.5,g=.4)
hit('Timpani/Rolls/Timpani2_Roll_v3_rr1_Sum',T['glance']+2.15,.55,dur=1.05)
# the fall: strings run down, brass answers
f=T['fall']-.45; B2=60/168; hit('cymbal-crash1_f_rr1' if os.path.exists(f'{VS}Percussion/cymbal-crash1_f_rr1.wav') else 'cymbal-crash1_ff_rr1',f,.55); stab(f); run=['D6','C#6','D6','A5','A#5','A5','G5','F5','E5','F5','D5','E5','C#5','D5','A4','A#4','A4','G4','F4','E4','F4','D4','E4','C#4','D4','A3','A#3','A3','G3','F3','E3','C#3']
for k,n in enumerate(run):
    t=f+k*B2/2.7; 
    if t<T['land']-.1: note('spv' if m(n)>66 else 'spa' if m(n)>54 else 'spc',n,t,.85,g=.85,pan=-.2); note('cl',min(m(n),84),t,.6,dur=.08,g=.35,pan=.3)
for k in range(12):
    t=f+k*B2; 
    if t<T['land']-.15: note('tuba',('D2','A1')[k%2],t,.8,dur=.16,g=.75); note('tb',('A2','C#3')[k%4//2],t+B2/2,.7,dur=.1,g=.42); note('tb',('D3','E3')[k%4//2],t+B2/2,.7,dur=.1,g=.42); hit('Snare2-HitSN_v5_rr1_Sum',t+B2/2,.26)
hit('susCymb1-cresc-Short_v1',T['land']-.95,.5)
# title: the big chord
t=T['title']; hit('susCymb1-cresc-Median_v1',t-.25,.55,dur=2.3); hit('Timpani/Rolls/Timpani1_Roll_v5_rr1_Sum',t+.2,.6,dur=1.75); chord(('D3','A3','D4'),t+.1,1.8,.45,.4,.8,.2)
for a,g in((1.55,.55),(1.95,1.)): stab(t+a,('D2','A2','D3','F#3','A3','D4','F#4','A4'),g=g)
hit('cymbal-crash1_ff_rr2',t+1.95,.5); chord(('D2','A2','D3','A3','D4','F#4','A4','D5'),t+1.95,1.7,.8,.42,.02,.9)
for n in('D3','F#3','A3','D4'): note('hn',n,t+1.95,.75,dur=1.6,g=.40,rel=.7)
for i,n in enumerate(('D5','F#5','A5','D6')): note('harp',n,t+2.0+.07*i,.7,g=.4)
# he is back, and not alone
sneak(T['back']+.05,T['morrow']-.05,tune=1,v=.46,ins='cl')
t=T['morrow']; sneak(t+.1,t+2.6,v=.42,ch=False); note('bsn','D2',t+2.7,.6,dur=.25,g=.6); [note('bsn',n,t+4.25+i*.2,.6,dur=.14,g=.6) for i,n in enumerate(('A1','D2'))]
sneak(T['phone']+.05,T['phone']+3.4,tune=1,v=.50,ins='cl',oct_=0); stab(T['phone']+3.52,('D2','A2'),.6,.45); t=T['clone']; sneak(t+.05,t+5.4,v=.42,ch=False); sneak(t+5.5,t+9.1,tune=1,v=.50,ins='cl',oct_=0); sneak(T['loop']+.05,T['loop']+6.3,tune=1,v=.46,ins='cl')
# Thursday: low, slow, real
t=T['thursday']; hit('gongHit_mf',t-.33,.45,dur=5); chord(('D2','A2'),t+.2,D['thursday']+D['machine']-.6,.4,.55,1.2,.4); chord(('D2','A2'),T['drop'],SM.PULL-.4,.4,.5,.5,.3)

for k in range(12):
    a=t+.25+k*.75 if k<8 else T['drop']+.2+(k-8)*.62; hit('BDrumNewhit_v3_rr%d_Sum'%(1+k%2),a,.34); hit('BDrumNewhit_v2_rr1_Sum',a+.22,.22)
for a,ns in((1.6,('D4','F4')),(3.8,('D4','G#4')),(T['drop']-t+.3,('D4','F4','A4','C#5'))):
    for n in ns: note('trem',m(n)+12,t+a,.3,dur=1.9,g=.26,att=.6,rel=.5)
p=T['drop']+SM.PULL; hit('susCymb1-cresc-Short_v1',p-1.05,.5)
t=T['play']; sneak(t+.02,t+4.3,tune=1,v=.42,low=True,ch=True,walk=False); sneak(t+4.5,t+13.0,v=.30,low=True,ch=True,walk=False)
# silence after the machine is gone; then the two checks
note('cb','A1',T['gone']+1.8,.7,g=1.1); note('cb','D2',T['gone']+3.30,.7,g=1.1)
# what you take home: the tune again, lightly
t=T['keep']; sneak(t+.05,t+D['keep']-.15,tune=1,v=.42,ch=True); note('gl','A6',t+8.95,.5,g=.3); note('gl','D7',t+9.07,.5,g=.3)
# the winner: a very small fanfare
t=T['job']; fan=[('D4',0),('D4',.17),('D4',.34),('F#4',.52),('A4',.86),('F#4',1.10),('A4',1.27),('D5',1.45)]
for n,a in fan: note('tr',n,t+.95+a,.6,dur=.13 if n!='D5' else .7,g=.5); note('tb',m(n)-12,t+.95+a,.5,dur=.13 if n!='D5' else .7,g=.38)
for a in(0,.52,.86,1.45): hit('Snare2-HitSN_v3_rr1_Sum',t+.95+a,.25)
chord(('D3','A3','F#4'),t+2.4,.7,.6,.35,.03,.4); sneak(T['boss']+.05,T['boss']+3.3,v=.38,ch=False); [note('vn',n,T['boss']+1.25+i*q/2,.4,g=.35) for i,n in enumerate(('D5','F5','A5','G#5'))]
t=T['boss']+3.5; stab(t,g=.7); 
for k,n in enumerate(run[::1]):
    a=t+.4+k*.062
    if a<T['end']-.12: note('spv' if m(n)>66 else 'spa' if m(n)>54 else 'spc',n,a,.9,g=.8)
hit('susCymb1-cresc-Median_v1',T['end']-1.9,.5,dur=1.9)
# the end: warm, and one last wink
t=T['end']+2.35; prog=[('D2','D3','A3','F#4'),('A#1','D3','A#3','F4'),('D2','D3','A3','F#4','D5')]
for i,c in enumerate(prog): chord(c,t+i*1.05,1.15 if i<2 else 1.3,.6,.42,.12,.5 if i<2 else 1.2)
for i,n in enumerate(('A5','D6','F#6','A6','A#5','D6','F6','A#6','A5','D6','F#6','D7')): note('gl',n,t+i*.2625,.5,g=.24); note('harp',m(n)-12,t+i*.2625,.6,g=.34)
note('cb','D2',t+3.45,.8,g=1.2); note('bsn','D2',t+3.45,.6,dur=.2,g=.6)
# ---------- effects ----------
bp=lambda x,a,b,o=2: sosfilt(butter(o,[a,min(b,SR*.49)],'band',fs=SR,output='sos'),x); st=lambda x: np.stack([x,x],-1)
def noise(d): return rs.normal(size=int(d*SR))
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)
def thud(f0,f1,d,n=.3): t=np.arange(int(d*3*SR))/SR; f=f1+(f0-f1)*np.exp(-t*18); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/d)+n*bp(rs.normal(size=len(t)),80,900)*np.exp(-t/(d*.35))
def fx(t,x,g=1.,pan=0): x=np.asarray(x,np.float32); put('fx',t,st(x/(np.abs(x).max()+1e-9)) if x.ndim==1 else x,g,pan)
def clank(t,g=1.):   # lever: ratchet, then iron on iron
    hit('Ratchet1-Fast_v1_rr1_Sum',t-.16,.30*g,b='fx',dur=.2); hit('Anvil_Hit1_v2_Sum',t,.42*g,b='fx',rate=.62,dur=.9); hit('BrakeDrum1_Hammer_v2_Sum',t+.01,.35*g,b='fx',rate=.7,dur=.7); fx(t,thud(160,48,.12),.62*g)
def doors(t,g=1.): fx(t,thud(120,55,.10,.8),.55*g); fx(t+.10,thud(95,42,.16,.6),.6*g); fx(t+.13,bp(noise(.5),300,1600)*env(SR//2,.004,.09),.25*g)
def whoosh(t,d,g=.4,lo=180,hi=2600,up=False): n=int(d*SR); x=noise(d); k=np.linspace(0,1,n); e=np.sin(np.pi*k)**1.4*(k if up else 1); fx(t,bp(x,lo,hi)*e,g)
def click(t,g=.4): fx(t,bp(noise(.05),1500,7000)*env(int(.05*SR),.0006,.006),g); fx(t+.004,thud(400,170,.02,.2),g*.7)
def hum(t,d,g=.1,f=100): x=np.arange(int(d*SR))/SR; y=sum(np.sin(2*np.pi*f*k*x+k)/k**1.3 for k in(1,2,3,5))+.5*bp(rs.normal(size=len(x)),200,900); a=np.minimum(1,np.minimum(x/.15,(d-x)/.12)); fx(t,y*a,g)
def steps(t,d,g=.2,rate=15):
    k=0
    while k/rate<d: fx(t+k/rate,thud(220,120,.018,1.2),g*rs.uniform(.6,1)); k+=1
def paper(t,d,g=.12):
    for _ in range(int(d*9)): a=t+rs.rand()*d; n=int(rs.uniform(.04,.13)*SR); fx(a,bp(rs.normal(size=n),1800,9000)*np.sin(np.pi*np.linspace(0,1,n))**2*(1+.8*np.sin(np.arange(n)*.02)),g*rs.uniform(.4,1),rs.uniform(-.6,.6))
def boing(t,g=.3): x=np.arange(int(.7*SR))/SR; y=sum(np.sin(2*np.pi*np.cumsum(f*(1+.10*np.sin(2*np.pi*11*x)*np.exp(-x*5)))/SR)*a for f,a in((98,1),(197,.5),(331,.25)))*np.exp(-x*7); fx(t,y,g)
def beep(t,f=1046,d=.07,g=.12): x=np.arange(int(d*SR))/SR; fx(t,np.sign(np.sin(2*np.pi*f*x))*.4*np.minimum(1,np.minimum(x/.004,(d-x)/.01)),g)
t=T['intro']; hum(t+.25,6.8,.022); click(t+.25,.6); click(t+.42,.3); click(t+.80,.45)
t=T['lever']; whoosh(t,1.2,.10,900,6000)
t=T['glance']; fx(t+.45,thud(700,520,.02,.1),.18); fx(t+1.10,thud(520,700,.02,.1),.18)
clank(T['pull']+.52); doors(T['open']+.04); t=T['open']; steps(t+.24,.78,.20); paper(t+1.05,.9,.2); whoosh(t+1.0,.9,.42)
t=T['fall']; whoosh(t,4.3,.30,140,1500); paper(t,4,.14); [(fx(t+(i*2.55-.4)/2.06,thud(170,75,.06,.7),.55),paper(t+(i*2.55-.4)/2.06,.5,.12)) for i in(1,2,3)]      # he clips every floor
for i in(1,2,3): a=t+(2.55*i-.5)/2.08; doors(a-.36,.5); whoosh(a-.12,.32,.42,300,4000)
t=T['land']+.10; fx(t,thud(110,38,.22,.5),1.0); boing(t+.02,.30); fx(t+.44,thud(90,45,.10,.4),.45); paper(t+.2,1.2,.16); whoosh(t,.5,.3,200,1500)
t=T['title']; whoosh(t-.1,2.3,.30,120,1400)
for a in(1.55,1.68,1.79,1.95,2.08,2.19): beep(t+a,120,.05,.16); click(t+a,.30)
hum(t+1.95,2.1,.045,120)
t=T['mail']; hum(t,4.5,.02,120); beep(t+.03,1318,.07,.12); beep(t+.12,1760,.10,.12)
for a,b in((.02,.28),(.32,.72),(.76,1.15)):
    for x in np.arange(a,b,.055): click(t+x,.09)
t=T['back']; hum(t+.02,1.0,.05,90); whoosh(t+.05,.9,.20,200,1800,True); fx(t+.98,thud(300,120,.05,.5),.45); beep(t+1.0,1568,.30,.08)
for a in(T['land']+.75,T['clone']+2.15): click(a,.35); beep(a+.03,1318,.06,.08); beep(a+.10,1760,.10,.08)      # a complaint becomes a rule
t=T['phone']; click(t+1.48,.45); click(t+3.46,.45); doors(t+3.54,.40); whoosh(t+3.54,2.3,.18); fx(t+6.05,thud(180,70,.05,.5),.35); doors(t+6.26,.5); whoosh(t+6.34,.6,.3); whoosh(t+6.95,.8,.25,300,3500,True)
t=T['clone']; hum(t+.85,1.1,.05,90); whoosh(t+.95,.95,.22,200,1800,True); fx(t+1.95,thud(300,120,.05,.5),.45); beep(t+1.98,1568,.35,.10); beep(t+1.98,2349,.30,.05); [fx(t+x,thud(240,110,.03,.4),.25) for x in(7.20,7.5)]; k=T['loop']; [(click(k+x,.35),beep(k+x,f,.06,.07)) for x,f in((.25,784),(1.05,988),(1.85,1174))]; [(whoosh(k+x-.1,.4,.12,400,4000),click(k+x+.35,.35),beep(k+x+.38,1318,.06,.08),beep(k+x+.46,1760,.10,.08)) for x in(2.95,4.05)]; beep(k+5.4,1174,.06,.06); clank(k+6.42,.55); fx(k+6.42,thud(90,36,.3,.3),.6)
t=T['thursday']; click(t+.22,.7); hum(t+.22,D['thursday']+D['machine']-.2,.05,60); hum(T['drop'],SM.TAUT+.8,.05,60); click(t+.62,.7); hum(t+.9,D['thursday']+D['machine']-.9,.035,150); hum(T['drop'],SM.TAUT+.8,.035,150); whoosh(T['machine']+.05,1.5,.12,300,2500)
for a in np.arange(.9,D['thursday']+D['machine'],.31): beep(t+a+rs.rand()*.1,rs.choice([1568,1976,2093]),.025,.018)
t=T['play']; whoosh(t-.05,.3,.2,400,5000); [click(t+x,.12) for x in np.arange(.04,1.02,.055)]; click(t+1.10,.3); whoosh(t+1.0,.4,.14,400,4000); beep(t+1.80,880,.06,.09); beep(t+1.88,1174,.09,.09); beep(t+4.40,784,.06,.09); beep(t+4.48,1046,.09,.09); whoosh(t+4.3,.3,.12,400,4000); whoosh(t+4.75,.35,.10,400,4000); whoosh(t+12.85,.35,.12,400,4000); click(t+14.05,.55); click(t+15.35,.5)
t=T['drop']; clank(t+SM.PULL+.07); doors(t+SM.PULL+.12); whoosh(t+SM.PULL+.3,.6,.4); k=t+SM.TAUT; fx(k,thud(320,150,.05,.9),.45); n=int(.62*SR); fx(k,bp(noise(.62),250,2200)*(.4+.6*np.abs(np.sin(np.arange(n)*.012)))*np.linspace(.3,1,n)**1.2,.48); beep(k+.40,300,.16,.12); beep(k+.56,180,.12,.10)
whoosh(k+.72,.8,.35,120,900); c=k+1.5; fx(c,thud(85,30,.35,.9),1.0); hit('Anvil_Hit1_v3_Sum',c+.02,.25,b='fx',rate=.4,dur=1.2); hit('BrakeDrum1_Hammer_v3_Sum',c+.12,.28,b='fx',rate=.5,dur=1.); hit('gongHit_p',c,.22,b='fx',dur=2.2); fx(c+.34,bp(noise(.7),500,5000)*env(int(.7*SR),.003,.13),.16); hit('Triangle6-Hit_v1_rr1_Sum',c+.75,.12,b='fx',dur=.8)
t=T['gone']; hum(t,4.4,.018,120); beep(t+3.30,392,.12,.13); beep(t+3.42,294,.22,.13); [click(t+x,.10) for x in(.06,.13,.2,.27,.34,.41)]; beep(t+.55,1046,.08,.10); [click(t+x,.10) for x in(1.05,1.11,1.18,1.25)]; beep(t+1.75,392,.12,.13); beep(t+1.90,294,.22,.13)
t=T['keep']; whoosh(t-.05,.25,.2,400,5000); whoosh(t+1.0,.4,.16,400,4000); click(t+3.35,.5); beep(t+3.42,1174,.09,.09); whoosh(t+3.55,.3,.2,400,5000); [click(t+x,.16) for x in(4.0,4.13,4.26)]; click(t+5.04,.55); whoosh(t+5.2,.5,.34,500,6000,True); click(t+8.9,.5); beep(t+8.97,1318,.08,.09)
t=T['job']; whoosh(t+1.0,.8,.22,300,2600,True); fx(t+2.62,thud(500,160,.03,1.),.55); fx(t+2.63,bp(noise(.4),1500,9000)*env(int(.4*SR),.002,.07),.30); paper(t+2.8,2,.07)
t=T['boss']; clank(t+3.50); doors(t+3.54); whoosh(t+3.9,.8+D['plunge'],.55,120,1700,True); [whoosh(T['plunge']+x,.25,.4,300,4000) for x in(.15,.55,.85,1.12)]
t=T['end']; fx(t,thud(100,34,.25,.5),1.); boing(t+.03,.30); paper(t+.2,2.5,.10); whoosh(t+.3,.4,.14,300,2500); whoosh(t+2.0,.4,.12,300,2500); whoosh(t+4.2,.3,.2,400,3500); fx(t+4.55,thud(220,80,.06,.6),.6)
# ---------- voices ----------
for shot,_,L in S:
    for at,f,a,b,w,_c_ in L:
        a,b=plan.bounds(f,a,b); x=plan.load(f)[int(a*SR):int(b*SR)].astype(float).copy(); k=int(.012*SR); x[:k]*=np.linspace(0,1,k); x[-k:]*=np.linspace(1,0,k); s=bp(x,70,15000,1); r=np.sqrt((s[np.abs(s)>.02]**2).mean()); s=s/r*{'N':.150,'K':.120,'C':.120,'M':.125,'B':.115}[w]
        if w=='N': s=s+.35*bp(x/r*.15,90,220,1)   # closer to the microphone
        put('voice',T[shot]+at,st(np.tanh(s*1.5)/1.5),1.,{'K':-.12,'M':.12,'C':.12}.get(w,0))
def room(x,d,wet,lo=250,hi=6500,seed=1):
    r=np.random.RandomState(seed); n=int(d*2.2*SR); t=np.arange(n)/SR; h=np.stack([bp(r.normal(size=n),lo,hi,1)*np.exp(-t*6.9/d) for _ in(0,1)],-1); h[:int(.012*SR)]=0; h/=np.sqrt((h**2).sum(0)); return x+wet*np.stack([fftconvolve(x[:,i],h[:,i])[:len(x)] for i in(0,1)],-1)
mus=room(bus['mus'],1.7,.30); fxb=room(bus['fx'],.9,.16,seed=2); vo=room(bus['voice'],.45,.055,seed=3)
e=np.sqrt(np.convolve((bus['voice']**2).mean(1),np.ones(SR//12)/(SR//12),'same')); duck=1-.55*np.clip(e/.07,0,1); k=SR//8; duck=np.convolve(np.pad(duck,(k,k),'edge'),np.ones(k)/k,'same')[k:-k]; GM,GF=float(os.environ.get('GM',.62)),float(os.environ.get('GF',.40)); mix=vo+mus*GM*duck[:,None]+fxb*GF*(1-.35*(1-duck))[:,None]
end=int(plan.END*SR); mix=mix[:end]; fade=int(.6*SR); mix[-fade:]*=np.linspace(1,0,fade)[:,None]
raw=mix.astype(np.float32).tobytes(); base=['ffmpeg','-hide_banner','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-']; I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run(base+['-af','ebur128','-f','null','-'],input=raw,capture_output=True).stderr.decode())[-1]); g=10**((-15-I)/20)
out=plan.V.replace('/voice/','/')+'mix.wav'; subprocess.run(base+['-v','error','-af',f'volume={g:.4f},alimiter=limit=0.84:level=disabled:attack=3:release=80','-ar',str(SR),out],input=raw,check=True)
db=lambda x: 20*np.log10(np.sqrt((x[np.abs(x)>1e-3]**2).mean())*g+1e-9); print('was',I,'LUFS; voice',round(db(vo)),'music',round(db(mus*GM*duck[:N,None])),'effects',round(db(fxb*GF)))
for n in T: a,b=int(T[n]*SR),int((T[n]+D[n])*SR); print(f"{n:9s} voice {db(vo[a:b]+1e-9):5.0f} music {db((mus*GM*duck[:,None])[a:b]+1e-9):5.0f} fx {db((fxb*GF)[a:b]+1e-9):5.0f}  peak {np.abs(mix[a:b]).max()*g:.2f}")
