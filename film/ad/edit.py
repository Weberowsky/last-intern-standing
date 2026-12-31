# Colour, glow, grain, captions, titles, sound: film/frames/ad -> film/out/ad/ad.mp4
#   python film/ad/edit.py [still T...] [draft] [from A to B]
import sys, os, glob, subprocess, math, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFont
import plan; from plan import T, N, S, FPS
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); O=R+'/film/out/ad/'; DR='draft' in sys.argv; FR=R+('/film/frames/draft/' if DR else '/film/frames/ad/'); W,H=1920,1080; F=R+'/art/blender/b612b.ttf'
ss=lambda t,a,b: (lambda k: k*k*(3-2*k))(min(1,max(0,(t-a)/(b-a))))
def layer(lines,shadow=.55):   # [(text, size, colour, x, y, anchor)] -> premultiplied BGR and alpha
    im=Image.new('RGBA',(W,H),(0,0,0,0)); sh=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); q=ImageDraw.Draw(sh)
    for t,s,c,x,y,a in lines: f=ImageFont.truetype(F,s); d.text((x,y),t,font=f,fill=c,anchor=a); q.text((x,y+2),t,font=f,fill=255,anchor=a)
    a=np.asarray(im,np.float32)/255; k=np.asarray(sh,np.float32)/255; k=np.clip(cv2.GaussianBlur(k,(0,0),9)*1.5+cv2.GaussianBlur(k,(0,0),3)*.6,0,1)*shadow; al=a[...,3:]; tot=al+(1-al)*k[...,None]; return a[...,2::-1]*al,tot
_l={}
def cap(t):
    for n,_,L in S:
        for at,f,a,b,w,c in L:
            if not c: continue
            a,b=plan.bounds(f,a,b); s=T[n]+at; e=min(s+(b-a)+.12,T[n]+N[n]/FPS)
            if s-.02<=t<e: return c
def over(im,l,k=1.):
    c,a=l; return im*(1-a*k)+c*k
VG=None
def frame(i):
    global VG
    t=i/FPS; n=[k for k in T if T[k]<=t+1e-6][-1]; j=min(N[n]-1,round((t-T[n])*FPS)); p=f'{FR}{n}/{j:04d}.jpg'
    while DR and not os.path.exists(p) and j>0: j-=1; p=f'{FR}{n}/{j:04d}.jpg'
    im=cv2.imread(p); im=np.zeros((H,W,3),np.uint8) if im is None else im
    if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4)
    x=im.astype(np.float32)/255; bl=cv2.GaussianBlur(x,(0,0),1.1); x=np.clip(x+.35*(x-bl),0,1)
    s=cv2.resize(x,(W//4,H//4),interpolation=cv2.INTER_AREA); lum=s@np.array([.114,.587,.299],np.float32); hot=s*np.clip((lum-(.80 if n!='title' else .62))/.2,0,1)[...,None]; g=cv2.GaussianBlur(hot,(0,0),5)*.5+cv2.GaussianBlur(hot,(0,0),18)*.6; g=g*np.array([.55,.85,1.15],np.float32); amt=.30 if n!='title' else .85
    x=1-(1-x)*(1-np.clip(cv2.resize(g,(W,H))*amt,0,1))
    l=(x@np.array([.114,.587,.299],np.float32))[...,None]; x=x+np.array([.020,.004,-.012],np.float32)*(1-l)**2*np.clip(l*6,0,1)+np.array([-.022,.002,.018],np.float32)*l**2; x=l+(x-l)*1.05; x=np.clip(x,0,1); x=x+.10*(x*x*(3-2*x)-x)
    if VG is None: yy,xx=np.mgrid[-1:1:H*1j,-1:1:W*1j]; VG=(1-.30*np.clip((xx**2*.8+yy**2*.7)-.25,0,1.3)**1.2)[...,None].astype(np.float32)
    x=x*VG; r=np.random.RandomState(i); gr=cv2.resize(r.normal(size=(H*2//3,W*2//3)).astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR)[...,None]; x=x+gr*.016*(1-.5*l)
    u=t-T[n]
    if n=='intro': x*=ss(u,.12,.24) if u<.5 else 1
    if n=='plunge' and u>1.40: x*=0
    if n=='end':
        x*=ss(u,.0,.35); k=ss(u,2.45,2.95); 
        if k>0:
            if 'e' not in _l: _l['e']=layer([('LAST INTERN STANDING',118,(255,247,232,255),W/2,150,'mm'),('What kind of boss are you?',54,(255,196,84,255),W/2,254,'mm')],.75); _l['u']=layer([('boss-bfj3g.sprites.app',50,(255,247,232,255),W/2,336,'mm'),('Built on Fly.io Sprites. Voices by Deepgram.',25,(255,247,232,215),W/2,396,'mm')],.75)
            x=x*(1-.30*k*(1-np.clip((np.mgrid[0:H,0:1][0]/H-.30)/.35,0,1))[...,None].astype(np.float32)); x=over(x,_l['e'],k); x=over(x,_l['u'],ss(u,3.3,3.8))
        x*=1-ss(u,6.6,6.98)
    if n=='phone' and .1<u<5.6:
        if 'g' not in _l: _l['g']=layer([('The real game',26,(255,247,232,235),64,1024,'lm')])
        x=over(x,_l['g'],ss(u,.1,.4))
    if n in('gone','drop') and not(n=='drop' and u<2.9):
        if 'd' not in _l: _l['d']=layer([('Dramatised. The deleted computer, the 200 and the 404 were real: 31 December 2026.',24,(255,247,232,225),W/2,48,'mm')])
        if n=='gone': x=over(x,_l['d'],ss(u,.5,.8))
    c=cap(t)
    if c:
        if c not in _l: _l[c]=layer([(c,46,(255,250,240,255),W/2,(1004),'mm')])
        x=over(x,_l[c])
    return (np.clip(x,0,1)*255+.5).astype(np.uint8)
def job(i): return frame(i).tobytes()
if __name__=='__main__':
    cv2.setNumThreads(1); a=sys.argv
    if 'still' in a:
        for t in [float(q) for q in a[a.index('still')+1:] if q.replace('.','').isdigit()]: cv2.imwrite(f'{O}cut-{t:05.1f}.jpg',frame(round(t*FPS)))
        sys.exit()
    n=sum(N.values()); lo,hi=(round(float(a[a.index('from')+1])*FPS),round(float(a[a.index('to')+1])*FPS)) if 'from' in a else (0,n); out=O+('draft.mp4' if DR else 'ad.mp4')
    ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-ss',str(lo/FPS),'-i',O+'mix.wav','-map','0:v','-map','1:a','-t',str((hi-lo)/FPS),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-crf','17','-c:a','aac','-b:a','256k','-movflags','+faststart',out],stdin=subprocess.PIPE)
    with ProcessPoolExecutor(10) as ex:
        for b in ex.map(job,range(lo,hi),chunksize=4): ff.stdin.write(b)
    ff.stdin.close(); ff.wait(); print(out,(hi-lo)/FPS,'s')
