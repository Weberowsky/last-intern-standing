"""Which mouth when. Lines up the sounds of every character line with its recording and writes film/ad/lips.json: [start, end, sound].
The recording is cut into the known sounds by how they look: closed lips are quiet, s hisses, vowels are loud, ee is bright and oo is dark.
python film/ad/lips.py (after words.py)"""
import json,os,sys,re,math; import numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import plan
HERE=os.path.dirname(os.path.abspath(__file__))
D={k:v.split() for k,v in dict(hi='HH AY',im='AY M',so='S OW',happy='HH AE P IY',to='T UW',be='B IY',here='HH IY R',oh='OW',that='DH AE T',**{'is':'IH Z','for':'F AO R'},me='M IY',thank='TH AE NG K',you='Y UW',sorry='S AO R IY',excuse='IH K S K Y UW Z',coming='K AH M IH NG',through='TH R UW',absolutely='AE B S AH L UW T L IY',i='AY',didnt='D IH D N T',offer='AO F ER',first='F ER S T',can='K AE N',also='AO L S OW',do='D UW',sunday='S AH N D EY',no='N OW',best='B EH S T',m='EH M',kip='K IH P',ii='T UW',love='L AH V',warm='W AO R M',enough='IH N AH F',boss='B AO S',came='K EY M',visit='V IH Z IH T').items()}
VOW='AY AE IY IH OW UW AO AH EH EY ER'.split(); BRIGHT='AE IY IH EH EY'.split(); DARK='OW UW AO'.split()
HISS='S Z'.split(); SOFT='F V TH DH HH'.split(); STOP='P B T D K'.split()      # the rest hums: m n ng l r w y
LEN={**{p:.13 for p in VOW},**{p:.10 for p in HISS},**{p:.07 for p in SOFT},**{p:.07 for p in STOP}}
def feats(x,sr,h=.01):
    n=int(.025*sr); H=int(h*sr); w=np.hanning(n); F=[np.abs(np.fft.rfft(x[i:i+n]*w))**2 for i in range(0,len(x)-n,H)]; F=np.array(F)+1e-9; f=np.fft.rfftfreq(n,1/sr)
    b=lambda a,c: F[:,(f>=a)&(f<c)].sum(1); E=10*np.log10(F.sum(1)); E-=np.percentile(E,97); return E,b(3800,11000)/F.sum(1),np.log10(b(1700,3300)/b(250,1000))
def align(x,sr,words):
    E,hf,br=feats(x,sr); T=len(E); br=br-np.median(br[E>-15]); g=lambda v,m,s: -np.clip((v-m)/s,-3,3)**2/2
    up=lambda v,m,s: -np.clip((m-v)/s,0,3)**2/2; dn=lambda v,m,s: -np.clip((v-m)/s,0,3)**2/2
    S=[('sil',None,0)]
    for w,a,b in words:
        ph=D[re.sub(r'[^a-z]','',w.lower())]
        for i,p in enumerate(ph): S.append((p,(a,b),(i+.5)/len(ph)))
        S.append(('sil',None,0))
    L=[]
    for p,win,k in S:
        if p=='sil': l=dn(E,-34,5)*1.5
        elif p in VOW: l=up(E,-9,6)+dn(hf,.25,.15)+(up(br,0,.5) if p in BRIGHT else dn(br,-.1,.5) if p in DARK else 0)
        elif p in HISS: l=up(hf,.45,.15)+up(E,-30,8)
        elif p in SOFT: l=g(E,-20,9)
        elif p in STOP: l=dn(E,-22,6)
        else: l=g(E,-10,8)+dn(hf,.2,.15)
        if win: t=np.arange(T)*.01; c=win[0]+(win[1]-win[0])*k; l=l+.0-np.clip(np.abs(t-c)-(win[1]-win[0])/2-.08,0,.5)*45
        L.append(np.concatenate([[0],np.cumsum(l)]))
    B=np.full((len(S)+1,T+1),-1e9); K=np.zeros_like(B,int); B[0,0]=0
    for j,(p,_,_) in enumerate(S):
        sil=p=='sil'; mx=250 if sil else 45 if p in VOW else 28
        if sil: B[j+1]=B[j]; K[j+1]=0       # a pause may be missing
        for d in range(4 if sil else 3,mx+1):
            pr=-1.5 if sil else -(math.log(d*.01/LEN.get(p,.07))/.55)**2/2*(2.5 if p in VOW else 6)
            v=np.full(T+1,-1e9); v[d:]=B[j][:-d]+L[j][d:]-L[j][:-d]+pr; m=v>B[j+1]; B[j+1][m]=v[m]; K[j+1][m]=d
    out=[]; t=T
    for j in range(len(S),0,-1):
        d=K[j][t]
        if d and S[j-1][0]!='sil': out.append([round((t-d)*.01+.008,3),round(t*.01+.008,3),S[j-1][0]])
        t-=d
    return out[::-1]
if __name__=='__main__':
    W=json.load(open(HERE+'/words.json')); R={}
    for n,_,l in plan.S:
        for at,f,a,b,w,c in l:
            if w in 'KCM': k=os.path.basename(f); R[k]=align(plan.load(f).astype(float),plan.SR,W[k]); print(k,' '.join(f'{p}{s:.2f}' for s,e,p in R[k]),'| end',R[k][-1][1],'gaps',[(a[1],b[0]) for a,b in zip(R[k],R[k][1:]) if b[0]-a[1]>.06])
    json.dump(R,open(HERE+'/lips.json','w'))
