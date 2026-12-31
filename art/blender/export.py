# python export.py   o/ -> ../../web/public/art/deep/*.webp + manifest.json (2x, polozenia w px CSS budynku 390x2406)
import cv2,json,os,sys,numpy as np
from PIL import Image
from cfg import *
OUT='../../web/public/art/deep/'; PJ=json.load(open('p/parts.json')); os.makedirs(OUT,exist_ok=True); SZ={}
rd=lambda n: cv2.imread(f'o/{n}.png',-1)
def shrink(im,w,h):
    if im.shape[2]==3: return cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA)
    f=im.astype(np.float32); a=f[...,3:]/255; f[...,:3]*=a; f=cv2.resize(f,(w,h),interpolation=cv2.INTER_AREA); a=f[...,3:]/255; f[...,:3]=np.where(a>0,f[...,:3]/np.maximum(a,1e-4),0); return np.clip(f+.5,0,255).astype(np.uint8)
def out(n,im,q=93,lossless=False):
    im=np.ascontiguousarray(im[...,[2,1,0]+([3] if im.shape[2]==4 else [])]); os.makedirs(os.path.dirname(OUT+n),exist_ok=True)
    Image.fromarray(im).save(OUT+n,'WEBP',quality=90 if lossless else q,method=6,lossless=lossless,alpha_quality=100); SZ[n]=os.path.getsize(OUT+n)
def entry(n,x,y,w,h,**k): return dict(file=n,x=round(float(x),2),y=round(float(y),2),w=round(float(w),2),h=round(float(h),2),**k)
def crop(im,x,y,w,h): return im[y*5:(y+h)*5,x*5:(x+w)*5]
M={'version':1,'scale':2,'building':{'w':390,'h':2406},'character':{'feetY':622,'laneX':{'L':104,'R':286},'scale':.941,'fall':1533},'sky':'#d4e6ee'}
# 1. pietra
M['floors']=[]
for k,name,src in (('f5','Interns','f5c'),('f4','Accounting','f4_empty'),('f3','Could be an email','f3_empty'),('f2','Server room','f2_empty'),('f1','Kitchen','f1_empty'),('fB','Former interns','fB_empty'),('ground','Ground','ground')):
    ks=list(TOP.values())+[END]; y0=TOP[k]; h=ks[ks.index(y0)+1]-y0; im=rd(src)
    if k=='ground':   # pod piwnica tylko plyta; ziemie widac z warstwy miasta. Wersja z wlasna ziemia: solid
        out('floor-ground-solid.webp',shrink(im,780,h*2)); im=np.dstack([im,np.full(im.shape[:2],255,np.uint8)]); im[95:,:,3]=0
    elif k!='f5': im=im[...,:3]
    f=f'floor-{k[-1] if k!="ground" else "ground"}.webp'; out(f,shrink(im,780,h*2)); M['floors'].append(entry(f,0,y0,390,h,id=k[-1] if k!='ground' else 'ground',name=name))
M['floors'][-1]['solid']='floor-ground-solid.webp'
# 2. klapy: ten sam wycinek w trzech polozeniach
S5={n:rd(s)[...,:3] for n,s in (('closed','f5c'),('half','f5h'),('open','f5o'))}; M['trapdoor']={}
d=sum(np.abs(S5[n].astype(int)-S5['closed']).max(-1) for n in ('half','open'))>12; d=cv2.morphologyEx(d.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
for L,(a,b) in (('L',(0,195)),('R',(195,390))):
    ys,xs=np.nonzero(d[:,a*5:b*5]); x0,x1,y0,y1=a+xs.min()//5-2,a+xs.max()//5+3,ys.min()//5-2,min(702,ys.max()//5+3); q={}
    for n in S5: f=f'trapdoor-{L}-{n}.webp'; out(f,shrink(crop(S5[n],x0,y0,x1-x0,y1-y0),(x1-x0)*2,(y1-y0)*2),93); q[n]=f
    M['trapdoor'][L]=dict(x=int(x0),y=int(y0),w=int(x1-x0),h=int(y1-y0),**q)
# 3. cienie postaci
M['shadows']={}
def tight(im,pad=2):
    ys,xs=np.nonzero(im[...,3]>8); return max(0,xs.min()//5-pad),max(0,ys.min()//5-pad),min(im.shape[1]//5,xs.max()//5+pad+1),min(im.shape[0]//5,ys.max()//5+pad+1)
for n,x in SHADOWS:
    L='L' if x<0 else 'R'; im=rd(f'sh_{n}_{L}'); x0,y0,x1,y1=tight(im); f=f'shadow-{ {"mor":"morrow"}.get(n,n)}-{L}.webp'; out(f,shrink(crop(im,x0,y0,x1-x0,y1-y0),(x1-x0)*2,(y1-y0)*2),70); M['shadows'].setdefault({'mor':'morrow'}.get(n,n),{})[L]=entry(f,x0,y0,x1-x0,y1-y0)
# 4. rzeczy w piwnicy
M['basement']={}
for s,n in (('mattress_L','mattress-L'),('mattress_R','mattress-R'),('box','box')):
    im=rd('sp_'+s); x0,y0,x1,y1=tight(im,1); f=n+'.webp'; out(f,shrink(crop(im,x0,y0,x1-x0,y1-y0),(x1-x0)*2,(y1-y0)*2),90); M['basement'][n]=entry(f,x0,TOP['fB']+y0,x1-x0,y1-y0)
def scr(x,y,z,k): zc=C[k][0]; s=8/(8+y); return 195+x*s*100,637-((z-zc)*s+zc)*100,s
M['basement']['labels']=[]
for x,y,z,w,h in json.load(open('o/t/labels.json'))[::-1]: X,Y,s=scr(x,y,z,'fB'); M['basement']['labels'].append(dict(x=round(X-w*s*50,1),y=round(Y-h*s*50,1),w=round(w*s*100,1),h=round(h*s*100,1)))
M['basement']['labels'].sort(key=lambda b:(b['y'],b['x']))
M['basement']['newBoxLabel']=1
# 5. ludzie; "look" to ten sam rysunek z glowa odwrocona w druga strone
CUT={'mug':172,'wave':140,'cook':140,'accp':179,'bobr':147,'blu':146,'bald':116,'tech':172,'care':116}
from imgs import img
def look(im,cut):
    o=im.copy(); k,lab,st,_=cv2.connectedComponentsWithStats((im[:cut,:,3]>20).astype(np.uint8)); b=1+int(np.argmax(st[1:,4])); x,y,w,h=st[b][:4]; m=(lab==b)
    o[:cut][m]=0; r=np.where(m[y:y+h,x:x+w,None],im[y:y+h,x:x+w],0)[:,::-1]; t=o[y:y+h,x:x+w]; a=r[...,3:]/255; t[...,:3]=t[...,:3]*(1-a)+r[...,:3]*a; t[...,3:]=np.maximum(t[...,3:],r[...,3:]); return o
M['people']=[]
NM={'accp':'accountant','bald':'auditor','mug':'mug','bobr':'meeting-1','blu':'meeting-2','wave':'waver','tech':'tech','cook':'cook','care':'caretaker'}
for k,v in PPL.items():
    for n,x,y,p in v:
        im=img(n); vx,vy,vw,vh=PJ[n]; X,Y,s=scr(x+vx/100,y,(637-p)/100+.02-vy/100,k); w,h=round(vw*s*2),round(vh*s*2); f=f'people/{NM[n]}.webp'
        out(f,shrink(im,w,h),90); out(f.replace('.webp','-look.webp'),shrink(look(im,CUT[n]),w,h),90)
        M['people'].append(entry(f,X,Y,vw*s,vh*s,id=NM[n],floor=k[-1],look=f.replace('.webp','-look.webp')))
# 6. miasto
def clouds():   # p/clouds.png ma wklejone niebo: zamien je na przezroczystosc, zostawiajac wygladzony kontur
    im=cv2.imread('p/clouds.png').astype(np.float32); sky=im[5,5]; ink=np.array([0x38,0x2a,0x1b],np.float32)
    near=(np.abs(im-sky).max(-1)<3).astype(np.uint8); _,lab=cv2.connectedComponents(near); bg=lab==lab[5,5]; ed=cv2.dilate(bg.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)&~bg
    al=np.where(bg,0,255).astype(np.float32); t=np.clip(((sky-im)@(sky-ink))/((sky-ink)@(sky-ink)),0,1); al[ed]=t[ed]*255; im[ed|bg]=ink; return np.dstack([im,al]).astype(np.uint8)
t=rd('town'); e=rd('earth'); cl=clouds()
out('town-houses.webp',shrink(t,2560,t.shape[0]*2//5),88); out('town-earth.webp',shrink(e,2560,1768),86); out('town-clouds.webp',shrink(cl,2560,480),88)
M['town']={'w':1280,'h':1700,'ground':816,'layers':[entry('town-clouds.webp',0,0,1280,240),entry('town-houses.webp',0,300,1280,t.shape[0]/5),entry('town-earth.webp',0,816,1280,884)]}
# 7. swiatlo: granatowa plaszczyzna z ostrym wycieciem
def cone(x0,x1,y0,y1,a,b,r): return f'M{x0-a} {y0} L{x1-b} {y1} A{b} {r} 0 0 0 {x1+b} {y1} L{x0+a} {y0} Z'
A,B=cone(106,104,282,620,35,82,16),cone(284,286,282,620,35,82,16); ROOM='M0 196 H390 V702 H0 Z '; DB='M0 1826 H390 V2406 H0 Z '
P={'L':(ROOM+A,196,506),'R':(ROOM+B,196,506),'both':(ROOM+A+' '+B,196,506),'none':(ROOM,196,506),'deepL':(DB+cone(98,104,1828,2180,40,72,12),1826,580),'deepR':(DB+cone(292,286,1828,2180,40,72,12),1826,580),
   'message':(ROOM+'M40 196 L4 0 H386 L350 196 Z',0,702)}
os.makedirs(OUT+'light',exist_ok=True); M['light']={'color':'#1b2a38','masks':{}}
for n,(p,y,h) in P.items():
    if n=='message': p='M0 0 H390 V702 H0 Z M52 196 L14 30 H376 L338 196 Z'
    f=f'light/{n}.svg'; open(OUT+f,'w',newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="390" height="{h}" viewBox="0 {y} 390 {h}"><path fill="#1b2a38" fill-rule="evenodd" d="{p}"/></svg>\n'); SZ[f]=os.path.getsize(OUT+f); M['light']['masks'][n]=entry(f,0,y,390,h,path=p)
json.dump(M,open(OUT+'manifest.json','w',newline='\n'),indent=1)
for k,v in sorted(SZ.items(),key=lambda q:-q[1])[:40]: print(f'{v/1024:7.1f} KB  {k}')
print('razem KB',sum(SZ.values())//1024,' budynek',sum(v for k,v in SZ.items() if not k.startswith('town'))//1024,' miasto',sum(v for k,v in SZ.items() if k.startswith('town'))//1024)
