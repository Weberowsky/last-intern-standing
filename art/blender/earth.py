# przekroj ziemi rysowany wektorowo (bez Blendera): o/earth.png pod miasto (1280x884, od y=816) i o/ground.png pod budynek (390x210, od y=2196)
import cv2,math,random,numpy as np
from PIL import Image,ImageDraw,ImageFont
K=5; hx=lambda h:tuple(int(h[i:i+2],16) for i in (1,3,5)); INK=hx('#1b2a38')
SOIL=[hx(c) for c in ('#75635a','#5f4f46','#4b3e36')]
class Sheet:
    def __init__(s,w,h,x0,y0,col): s.w,s.h,s.x0,s.y0=w,h,x0,y0; s.im=Image.new('RGB',(w*K,h*K),col); s.d=ImageDraw.Draw(s.im)
    def P(s,pts): return [((x-s.x0)*K,(y-s.y0)*K) for x,y in pts]
    def poly(s,pts,fill,lw=2,shadow=0):
        if shadow: s.tint(pts,shadow)
        q=s.P(pts); s.d.polygon(q,fill=fill); lw and s.line(pts+[pts[0]],lw)
    def line(s,pts,lw=2,col=INK):
        q=s.P(pts); s.d.line(q,fill=col,width=round(lw*K),joint='curve'); r=lw*K/2; [s.d.ellipse((x-r,y-r,x+r,y+r),fill=col) for x,y in (q[0],q[-1])]
    def tint(s,pts,off,k=.80):   # plaski cien przesuniety w prawo i w dol
        m=Image.new('L',s.im.size,0); ImageDraw.Draw(m).polygon(s.P([(x+off,y+off) for x,y in pts]),fill=255); s.mul(np.asarray(m)>0,k)
    def mul(s,mask,k):
        a=np.asarray(s.im).astype(np.float32); a[mask]*=np.array([k*.96,k,k*1.05]); s.im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); s.d=ImageDraw.Draw(s.im)
    def dots(s,dark,k=.84,p=6):   # raster: dark 0..1 w kazdym pikselu
        H,W=s.h*K,s.w*K; P=p*K; yy,xx=np.mgrid[0:H,0:W]; xx=xx+s.x0*K; yy=yy+s.y0*K
        g=np.minimum(np.hypot(xx%P-P/2,yy%P-P/2),np.hypot((xx+P/2)%P-P/2,(yy+P/2)%P-P/2)); s.mul(g<np.clip(dark,0,1)**.8*P*.42,k)
def ell(x,y,a,b,rot=0,n=40): c,q=math.cos(rot),math.sin(rot); return [(x+a*math.cos(t)*c-b*math.sin(t)*q,y+a*math.cos(t)*q+b*math.sin(t)*c) for t in (2*math.pi*i/n for i in range(n))]
def rect(x,y,w,h,rot=0): c,q=math.cos(rot),math.sin(rot); return [(x+a*c-b*q,y+a*q+b*c) for a,b in ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2))]
def stone(s,x,y,r,seed):
    R=random.Random(seed); P=[(x+math.cos(t)*r*R.uniform(.85,1.15),y+math.sin(t)*r*.66*R.uniform(.85,1.1)) for t in (2*math.pi*i/7 for i in range(7))]
    s.poly(P,hx('#94857a'),1.8,2.5); s.line([(x-r*.45,y-r*.2),(x-r*.05,y-r*.32)],1.4,hx('#b8aca2'))
def bone(s,x,y,L=70,r=0):
    c,q=math.cos(r),math.sin(r); T=lambda a,b:(x+a*c-b*q,y+a*q+b*c); col=hx('#f4f1e6')
    for lw,k in ((2,INK),(0,col)):
        for a,b in ((-L,-10),(-L,10),(L,-10),(L,10)): px,py=T(a,b); w=12+lw; s.d.ellipse([v for v in s.P([(px-w,py-w),(px+w,py+w)]) for v in v],fill=k)
        s.d.polygon(s.P([T(-L,-7-lw),T(L,-7-lw),T(L,7+lw),T(-L,7+lw)]),fill=k)
def worm(s,x,y,k=1):
    P=[(x+t*k,y+math.sin(t/11)*9*k) for t in range(0,66,2)]; s.line(P,11*k); s.line(P,7*k,hx('#ff9aa8')); [s.line([(x+t*k,y+math.sin(t/11)*9*k-2.6*k),(x+t*k,y+math.sin(t/11)*9*k+2.6*k)],1,hx('#d9707f')) for t in range(12,60,8)]
def monitor(s,x,y,k=1,rot=-.16):
    s.poly(rect(x,y,84*k,74*k,rot),hx('#e6e2d3'),2.2,4); s.poly(rect(x,y-4*k,62*k,46*k,rot),hx('#2f3a49'),1.8)
    f=ImageFont.truetype('b612b.ttf',int(17*k*K)); q=Image.new('L',(int(80*k*K),int(40*k*K)),0); ImageDraw.Draw(q).text((40*k*K,20*k*K),'1998',font=f,fill=255,anchor='mm'); q=q.rotate(-math.degrees(rot),expand=True,resample=Image.BICUBIC)
    a,b=s.P([(x,y-4*k)])[0]; s.im.paste(hx('#8ff0c4'),(int(a-q.width/2),int(b-q.height/2)),q)
def ammonite(s,x,y,r):
    s.poly(ell(x,y,r,r*.92),hx('#c9b28c'),2,3); s.line([(x+r*(1-t/46)*math.cos(t/6)*.9,y+r*(1-t/46)*math.sin(t/6)*.84) for t in range(0,44)],1.8)
def cabinet(s,x,y,rot=.22):
    c,q=math.cos(rot),math.sin(rot); T=lambda a,b:(x+a*c-b*q,y+a*q+b*c); s.poly(rect(x,y,46,92,rot),hx('#9fb0b7'),2.2,4)
    for i in (-1,0,1): X,Y=T(0,i*29); s.poly(rect(X,Y,37,24,rot),hx('#c5d0d4'),1.7); X,Y=T(0,i*29-4); s.line([(X-6*c,Y-6*q),(X+6*c,Y+6*q)],2.4)
def pipe(s,pts):
    s.line(pts,14); s.line(pts,9.6,hx('#8f9aa3')); 
    for (x,y) in pts[1:-1]: s.poly(ell(x,y,9,9),hx('#aab4bb'),2)
def ants(s,pts):
    s.line(pts,15); s.line(pts,11,hx('#382e28'))
    for i in range(1,len(pts)-1): x,y=pts[i]; [s.d.ellipse([v for v in s.P([(x+d-1.7,y-1.7),(x+d+1.7,y+1.7)]) for v in v],fill=hx('#c9b28c')) for d in (-3,0,3)]
def strata(s,curves):   # curves: funkcje y(x) granic warstw
    X=np.arange(s.w*K)/K+s.x0; yy=(np.arange(s.h*K)/K+s.y0)[:,None]; dark=np.zeros((s.h*K,s.w*K),np.float32)
    for f,c in curves:
        Y=np.array([f(x) for x in X]); s.d.polygon([(i,(y-s.y0)*K) for i,y in enumerate(Y)]+[(s.w*K,s.h*K),(0,s.h*K)],fill=c)
    for f,c in curves:
        Y=np.array([f(x) for x in X]); s.d.line([(i,(y-s.y0)*K) for i,y in enumerate(Y)][::3],fill=INK,width=2*K,joint='curve'); dark=np.maximum(dark,np.where(yy>Y,np.clip(1-(yy-Y)/46,0,1)*.8,0))
    s.dots(dark)
def save(s,n): cv2.imwrite(f'./o/{n}.png',np.asarray(s.im)[...,::-1])
def town_earth():
    s=Sheet(1280,884,0,816,SOIL[0]); w=lambda a,b,c,d:(lambda x:a+b*math.sin(x/c+d)+b*.4*math.sin(x/c*2.3+d*3))
    strata(s,[(w(948,17,150,.4),SOIL[1]),(w(1168,19,190,2.2),SOIL[2])])
    s.poly([(-5,812),(1285,812),(1285,823),(-5,823)],hx('#8f9aa3'),2); g=[(x,823+(5 if (x//12)%2 else 9)) for x in range(-12,1300,12)]; s.poly([(-12,823)]+g+[(1300,823)],hx('#5a4a41'),0)
    pipe(s,[(-20,892),(118,892),(118,1062),(330,1062),(330,1120),(520,1120)]); pipe(s,[(1300,912),(1168,912),(1168,1024),(960,1024),(960,1090),(800,1090)])
    worm(s,222,1004); worm(s,1040,1330,.8); bone(s,120,1222,62,-.05); monitor(s,1078,1236); ammonite(s,328,1236,25); cabinet(s,1204,1146); ammonite(s,1226,1420,19)
    ants(s,[(212,824),(206,850),(226,880),(262,896),(300,900),(326,922)]); ants(s,[(262,896),(258,928)]); ants(s,[(1010,824),(1018,856),(1052,872),(1088,870)])
    for i,(x,y,r) in enumerate(((60,962,13),(176,1130,11),(290,980,9),(396,1012,13),(388,1180,10),(46,1100,10),(1000,944,12),(908,1000,11),(1110,980,10),(1236,1010,14),(900,1200,13),(996,1168,9),(1250,1262,11),(230,1320,14),(60,1344,11),(380,1380,12),(930,1376,13),(1140,1480,14),(180,1500,12),(420,1560,13),(860,1540,11),(1040,1600,13),(300,1640,13),(640,1300,12),(560,1420,11),(720,1500,12))): stone(s,x,y,r,i)
    save(s,'earth')
def ground():
    s=Sheet(390,210,0,2196,SOIL[2]); s.dots(np.clip(1-(np.arange(210*K)[:,None]/K-18)/52,0,1)*np.ones((1,390*K))*.9)
    s.poly([(-5,2190),(395,2190),(395,2214),(-5,2214)],hx('#8d93a0'),2); s.mul(np.broadcast_to((np.arange(210*K)[:,None]<7*K),(210*K,390*K)),.86); s.line([(-5,2214),(395,2214)],2)
    for x in (62,195,328): s.line([(x,2197),(x,2213)],1.6)
    bone(s,82,2290,36,-.08); monitor(s,306,2300,.62); worm(s,170,2262,.62); ammonite(s,196,2338,15)
    for i,(x,y,r) in enumerate(((30,2244,9),(130,2250,8),(248,2244,9),(366,2256,9),(146,2318,9),(248,2366,9),(40,2356,10),(116,2376,8),(352,2372,10))): stone(s,x,y,r,i+40)
    save(s,'ground')
town_earth(); ground()
