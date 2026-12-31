# Inks the 3D frames the way the game is drawn: flat colour, navy outline, dot shading. Then puts the people in.
#   python film/paint.py SHOT [workers]      film/frames/SHOT/NNNN.exr -> NNNN.png (1920x1080), while set.py is still rendering
import sys,os,json,math,time,glob; import numpy as np, cv2
from multiprocessing import Process,Queue
HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','art','blender'); sys.path[:0]=[HERE,ART]
import shots
from cfg import PPL,C as FLOORS
W,H=shots.W,shots.H; OW,OH=1920,1080; INK=np.array([0x38,0x2a,0x1b],np.float32); SKY=np.array([0xee,0xe6,0xd4],np.float32); Q=W/OW
cv2.setNumThreads(1)
PJ=json.load(open(ART+'/p/parts.json')); _c={}
def cast(n):
    if n.startswith('c:'):   # somebody at a window: only what is above the sill
        if n not in _c: mip,(x,y,w,h)=cast('p:'+n[2:]); _c[n]=([m[:int(m.shape[0]*.62)] for m in mip],(x,y,w,h*.62))
        return _c[n]
    if n in ('cloud1','cloud2'): return cast('p:'+n)
    return cast_(n)
def cast_(n):   # drawing with premultiplied alpha, and its box in units (x0, top, w, h) around the feet
    if n in _c: return _c[n]
    if n.startswith('p:'):
        n2=n[2:].replace('~',''); im=cv2.imread(f'{ART}/p/{n2}.png',-1).astype(np.float32)
        if n2=='cook': a,b=np.array([0x39,0x7b,0xe0],np.float32),np.array([0x6e,0x50,0xc8],np.float32); im[...,:3][np.abs(im[...,:3]-a).max(-1)<13]=b
        x,y,w,h=PJ[n2]
        if n.endswith('~'):   # looks the other way
            cut={'mug':172,'wave':140,'cook':140,'accp':179,'bobr':147,'blu':146,'bald':116,'tech':172,'care':116}[n2]; k,lab,st_,_=cv2.connectedComponentsWithStats((im[:cut,:,3]>20).astype(np.uint8)); b=1+int(np.argmax(st_[1:,4])); X,Y,WW,HH=st_[b][:4]; m=lab==b; r=np.where(m[Y:Y+HH,X:X+WW,None],im[Y:Y+HH,X:X+WW],0)[:,::-1].copy(); im[:cut][m]=0; t=im[Y:Y+HH,X:X+WW]; a=r[...,3:]/255; t[...,:3]=t[...,:3]*(1-a)+r[...,:3]*a; t[...,3:]=np.maximum(t[...,3:],r[...,3:])
    else:
        im=cv2.imread(f'{HERE}/out/cast/{n}.png',-1).astype(np.float32); x,y,w,h=(-20,-20,40,40) if n.startswith('paper') else (-62,-212,124,220) if n!='chair' else (-52,-132,104,140)
    im[...,:3]*=im[...,3:]/255; im=cv2.copyMakeBorder(im,8,8,8,8,cv2.BORDER_CONSTANT); s=w/(im.shape[1]-16); mip=[im]
    while min(mip[-1].shape[:2])>40: mip.append(cv2.resize(mip[-1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
    _c[n]=(mip,(x-8*s,y-8*s,w+16*s,h+16*s)); return _c[n]
class Cam:
    def __init__(s,c):
        p,l,roll,lens=c; s.p=np.array(p,float); f=np.array(l,float)-s.p; f/=np.linalg.norm(f); up=np.array([0,0,1.]) ; r=np.cross(f,up); r/=np.linalg.norm(r); u=np.cross(r,f); a=math.radians(roll); s.r=r*math.cos(a)+u*math.sin(a); s.u=-r*math.sin(a)+u*math.cos(a); s.f=f; s.k=lens/36*OW
    def __call__(s,q): d=np.asarray(q,float)-s.p; z=d@s.f; z=max(z,1e-3); return OW/2+d@s.r/z*s.k,OH/2-d@s.u/z*s.k,z
def ink(path,q,t):
    import OpenEXR; g={k.split('.',1)[1]:v.pixels.astype(np.float32) for p in OpenEXR.File(path,separate_channels=True).parts for k,v in p.channels.items()}
    al=np.dstack([g['Diffuse Color.B'],g['Diffuse Color.G'],g['Diffuse Color.R']]); al=np.where(al<.0031308,al*12.92,1.055*np.maximum(al,1e-6)**(1/2.4)-.055)*255; dep=g['Depth.Z']; idm=g['Material Index.X']
    nx,nz,ny=g['Normal.X'],g['Normal.Z'],g['Normal.Y']; ao=g['Ambient Occlusion.G']; sn=g['Diffuse Direct.G']; sky=(dep>390)|(dep<=0); dep=np.where(sky,400,dep)
    # outlines: change of paint, of depth, or of direction
    ld=np.log(dep); e=np.zeros(dep.shape,bool); far=dep>16
    for ax in (0,1):
        e|=np.abs(np.roll(idm,-1,ax)-idm)>.4; dd=np.abs(np.roll(dep,-1,ax)-2*dep+np.roll(dep,1,ax)); e|=dd>np.where(far,.03*dep,.075+.006*dep)
        e|=(np.maximum(np.abs(np.roll(nx,-1,ax)-nx),np.maximum(np.abs(np.roll(nz,-1,ax)-nz),np.abs(np.roll(ny,-1,ax)-ny)))>.42)&~sky
    e[:2]=e[-2:]=False; e[:,:2]=e[:,-2:]=False; e=e.astype(np.uint8); near=e.copy(); near[far]=0; n=cv2.dilate(near,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(4,4))); mid=e.copy(); mid[dep>34]=0; n|=cv2.dilate(mid,np.ones((2,2),np.uint8)); fe=e.astype(np.float32); fe[(dep>34)]*=.72; ln=np.maximum(n.astype(np.float32),fe); ln=.96*cv2.GaussianBlur(ln,(3,3),0)
    c=al; sh=cv2.GaussianBlur(cv2.medianBlur((sn<.13).astype(np.uint8)*255,5),(3,3),0).astype(np.float32)/255; sh[sky]=0; c=c*(1-sh[...,None]*(1-np.array([.90,.84,.80],np.float32)))
    a=cv2.resize(ao,(W//6,H//6),interpolation=cv2.INTER_AREA); a=cv2.GaussianBlur(a,(0,0),1.6); a=cv2.resize(a,(W,H),interpolation=cv2.INTER_LINEAR); dark=np.clip((.62-a)/.42,0,1); dark[sky]=0; dark*=np.clip(1.4-dep/30,0,1)
    P=8.4*Q; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); d=np.minimum(np.hypot((xx%P)-P/2,(yy%P)-P/2),np.hypot(((xx+P/2)%P)-P/2,((yy+P/2)%P)-P/2)); dot=np.clip((dark**.8*P*.4)-d+.5,0,1); c=c*(1-dot[...,None]*.24*(1-np.array([.15,.05,0],np.float32)))
    c=np.where(sky[...,None],SKY,c); c=c*(1-ln[...,None])+INK*ln[...,None]
    im=cv2.resize(c.astype(np.float32),(OW,OH),interpolation=cv2.INTER_AREA); return im,dep
def quad(cam,s):   # the four corners of a drawing that stands in the set, turned around its pivot
    mip,(x0,y0,w,h)=cast(s['img']); k=s.get('k',1)/100; a=math.radians(s.get('rot',0)); ca,sa=math.cos(a),math.sin(a); py=(0 if s.get('mid') else -105); f=s.get('flat',1); out=[]; lie=s.get('pivot')=='lie'
    for X,Y in ((x0,y0),(x0+w,y0),(x0+w,y0+h),(x0,y0+h)):
        X*=s.get('flip',1); Y-=py; u,v=X*ca-Y*sa,(X*sa+Y*ca)*f; v+=-24 if lie else py
        out.append((s['x']+u*k,s['y'],s['z']-v*k))
    return mip,out
def lay(im,cam,mip,corners,dep,occl=.12,tint=None,op=1,plane=None):
    P=np.array([cam(c) for c in corners]); 
    if (P[:,2]<.05).any(): return
    q=P[:,:2].astype(np.float32); x0,y0=np.floor(q.min(0)).astype(int)-1; x1,y1=np.ceil(q.max(0)).astype(int)+2; x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,OW),min(y1,OH)
    if x1<=x0 or y1<=y0: return
    span=max(np.linalg.norm(q[1]-q[0]),1); m=mip[0]
    for c in mip:
        if c.shape[1]>=span*1.15: m=c
    hh,ww=m.shape[:2]; T=cv2.getPerspectiveTransform(np.float32([[0,0],[ww,0],[ww,hh],[0,hh]]),q-np.float32([x0,y0])); a=cv2.warpPerspective(m,T,(x1-x0,y1-y0),flags=cv2.INTER_AREA if span<ww else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
    z=P[:,2].mean(); d=dep[int(y0*Q):int(y1*Q),int(x0*Q):int(x1*Q)]; vis=cv2.resize((d>z-occl).astype(np.float32),(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)[...,None]
    r=im[y0:y1,x0:x1]; al=a[...,3:]/255*vis*op
    if tint is not None: r[:]=r*(1-al*(1-tint))
    else: r[:]=r*(1-al)+a[...,:3]*vis*op
def sprite(im,cam,s,dep):
    mip,q=quad(cam,s)
    if s.get('shade'): dy=1.735-s['y']; lay(im,cam,mip,[(x+.5/1.5*dy,y+dy,z-.36/1.5*dy) for x,y,z in q],dep,.03,np.array([.90,.84,.80],np.float32)*.97)
    if s.get('foot'):
        P=np.array([cam((s['x']+.30*math.cos(a)+.05,s['y']+.13*math.sin(a),s['z']+.012))[:2] for a in np.linspace(0,6.28,40)]); m=np.zeros((OH,OW),np.uint8); cv2.fillPoly(m,[np.round(P*16).astype(np.int32)],255,cv2.LINE_AA,4); im*=1-(m[...,None]/255*.22)
    lay(im,cam,mip,q,dep)
def people(im,cam,q,dep):
    if q.get('nopeople'): return
    for k,v in PPL.items():
        for n,x,y,p in v:
            z=(637-p)/100+.02; look=q['look'](z); sprite(im,cam,dict(img='p:'+n+('~' if look else ''),x=x,y=y,z=z,k=1,shade=1),dep)
    for i,(x,z,k) in enumerate(((-16,8,3.2),(13,9.5,3.6),(25,5,2.6),(-28,3.4,2.4),(4,13,2.6))): lay(im,cam,*quad(cam,dict(img=f'cloud{1+i%2}',x=x+q.get('wind',0),y=26,z=z,k=k)),dep)
    it=json.load(open(HERE+'/out/items.json')); s=2.9
    for k,x,y,z,a,b,yd in it:
        n,kk,dx=(('cat',.85,(a-2)*.05) if k==0 else ('wplant',.85,0) if k==2 else (f'per{b}',.72,-.03)); _,vy,_,vh=PJ[n]; 
        if k==5: n='c:'+n; mip,(_,y0,_,h0)=cast(n); lay(im,cam,*quad(cam,dict(img=n,x=x+dx*s,y=y,z=z+(y0+h0-3)/100*kk*s,k=kk*s)),dep); continue
        sprite(im,cam,dict(img='p:'+n,x=x+dx*s,y=y,z=z+(vy+vh-1)/100*kk*s,k=kk*s),dep)
def line(im,p,q,w,col,a=1):
    m=np.zeros((OH,OW),np.uint8); cv2.line(m,tuple(int(v*16) for v in p),tuple(int(v*16) for v in q),255,max(1,round(w)),cv2.LINE_AA,4); m=m[...,None]/255*a; im[:]=im*(1-m)+np.array(col,np.float32)*m
def fx(im,q,t,cam):
    v=q.get('speed',0)
    if v>.05:
        import random; r=random.Random(int(t*30))
        for i in range(int(26*v)):
            if q.get('radial'):
                a=r.uniform(0,6.28); d0=r.uniform(.42,.75)*OW/1.6; d1=d0+r.uniform(120,420)*v; line(im,(OW/2+math.cos(a)*d0,OH/2+math.sin(a)*d0),(OW/2+math.cos(a)*d1,OH/2+math.sin(a)*d1),r.choice((2,3,5)),(255,255,255),.8)
            else:
                x=r.choice((r.uniform(0,OW*.33),r.uniform(OW*.67,OW),r.uniform(0,OW))); y=r.uniform(-200,OH); ln=r.uniform(120,420)*v; line(im,(x,y),(x,y+ln),r.choice((2,3,5)),(255,255,255) if r.random()<.75 else INK,.75*v)
    for x,y,z,s,k in q['dust']:
        for i in range(11):
            a=math.pi*(i/10); d=(.25+.75*(1-(1-min(1,s/.6))**3))*k*(1+.25*((i*7)%3)); r=.17*k*(1+.5*((i*5)%3)/2)*max(0,1-s/.8)*min(1,s/.08+.3); X,Y,Z=cam((x+math.cos(a)*d*1.1,y,z+.1+math.sin(a)*d*.35)); R=r/Z*cam.k
            if R<1.5: continue
            for rr,col in ((R+2.4,INK),(R,(255,255,255))): m=np.zeros((OH,OW),np.uint8); cv2.circle(m,(int(X*16),int(Y*16)),int(rr*16),255,-1,cv2.LINE_AA,4); m=m[...,None]/255; im[:]=im*(1-m)+np.array(col,np.float32)*m
def frame(shot,f,path):
    t=f/shots.FPS; q=shots.state(shot,t); cam=Cam(q['cam']); im,dep=ink(path,q,t); people(im,cam,q,dep)
    v=q.get('speed',0)
    if v>.05:   # the building rushes past, the one who falls stays sharp
        a=Cam(shots.state(shot,t-.5/shots.FPS)['cam']); b=Cam(shots.state(shot,t+.5/shots.FPS)['cam'])
        if q.get('radial'):
            acc=im.copy(); dz=abs(a.p[2]-b.p[2]); z=max(1.2,cam.p[2]+15.6); n=6
            for i in range(1,n): acc+=cv2.warpAffine(im,cv2.getRotationMatrix2D((OW/2,OH/2),0,1+dz/2.2*.6*i/n),(OW,OH),borderMode=cv2.BORDER_REPLICATE)
            im=acc/n
        else:
            pt=np.array([-.97,1.2,cam.p[2]-.7]); L=abs(a(pt)[1]-b(pt)[1])*.55; n=int(L)|1
            if n>2: k=np.zeros((n,n),np.float32); k[:,n//2]=1/n; k=cv2.warpAffine(k,cv2.getRotationMatrix2D((n//2,n//2),q['cam'][2],1),(n,n)); im=cv2.filter2D(im,-1,k/k.sum(),borderType=cv2.BORDER_REPLICATE)
    for s in sorted(q['sprites'],key=lambda s:-s['y']): sprite(im,cam,s,dep)
    fx(im,q,t,cam); cv2.imwrite(path[:-4]+'.png',np.clip(im+.5,0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,1])
def worker(shot,Qu,keep):
    while (p:=Qu.get()) is not None:
        try: frame(shot,int(os.path.basename(p)[:4]),p); keep or os.remove(p)
        except Exception as e: import traceback; traceback.print_exc()
if __name__=='__main__':
    shot=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 8; keep='keep' in sys.argv; d=f'{HERE}/frames/{shot}'; Qu=Queue(); W_=[Process(target=worker,args=(shot,Qu,keep)) for _ in range(n)]; [w.start() for w in W_]; seen=set(); t=time.time(); idle=0
    while True:
        new=[p for p in sorted(glob.glob(d+'/????.exr')) if p not in seen]; [Qu.put(p) for p in new]; seen|=set(new)
        if len(glob.glob(d+'/????.png'))+len(seen)>=shots.length(shot) and not new and not glob.glob(d+'/????.exr'): break
        if 'once' in sys.argv: break
        time.sleep(.3)
    [Qu.put(None) for _ in W_]; [w.join() for w in W_]; print('painted',len(seen),'in',round(time.time()-t),'s')
