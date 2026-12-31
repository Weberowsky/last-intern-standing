import sys,time,json,os; sys.path.insert(0,'.')
from lib import *; import numpy as np, cv2
import rooms as r, floors as fl
from cfg import C
PJ=json.load(open('./p/parts.json')); INKC=np.array([0x38,0x2a,0x1b],float); W=975; T='./o/t/'; OUTD='./o/'; os.makedirs(T,exist_ok=True); os.makedirs(OUTD,exist_ok=True)
r.sm=lambda *a,**k:None; _sh=r.shell
KEEP=set(); ROOM={}; SMOOTH=[]   # KEEP: konstrukcja widoczna z kazdego pietra, ROOM: obiekt -> pietro
def keep(f):
    def g(*a,**k):
        b=set(S.objects); q=f(*a,**k); KEEP.update(o.name for o in S.objects if o not in b); return q
    return g
def _br(f):
    def g(*a,**k):
        b=set(S.objects); f(*a,**k)
        for o in S.objects:
            if o not in b and o.dimensions.x<.09: o.visible_shadow=False   # pojedyncze cegly robily zabki na krawedzi cienia
    return g
r.shell=fl.shell=keep(lambda *a,**k:_sh(*a[:4],.42,False)); r.slab=fl.slab=keep(r.slab); r.bricks=fl.bricks=keep(_br(r.bricks)); r.roof=keep(r.roof)
def build(key,f):
    b=set(S.objects); f(); ROOM.update({o.name:key for o in S.objects if o not in b})
NOTXT=[False]
def vis(key):
    for o in S.objects:
        if o.type in ('LIGHT','CAMERA'): continue
        o.hide_render=(NOTXT[0] and o.type=='FONT') or (o.name not in KEEP and ROOM.get(o.name,key)!=key)
WORLD=3.9; XC=0.0; PXC=195; PZ0=637
S.render.image_settings.color_depth='16'
# karta graficzna, a gdy jej brak: procesor z zapasem watkow dla innych
S.render.threads_mode='FIXED'; S.render.threads=20
def gpu():
    try:
        P=bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX','CUDA'):
            try: P.compute_device_type=t
            except TypeError: continue
            P.get_devices(); D=[d for d in P.devices if d.type==t]
            if D:
                for d in P.devices: d.use=d.type==t
                S.cycles.device='GPU'; print('render na',t,D[0].name,flush=True); return
    except Exception as e: print('bez GPU:',e)
    S.cycles.device='CPU'
gpu()
ALLSIL=[]
def sil(name,x,y,z,ang=0):
    im=cv2.imread(f'./p/{name}.png',-1); vx,vy,vw,vh=PJ[name]; cs,_=cv2.findContours((im[...,3]>120).astype(np.uint8)*255,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.01
    for c in cs:
        c=cv2.approxPolyDP(c,1,True)[:,0,:]
        if len(c)<4: continue
        s=cu.splines.new('POLY'); s.points.add(len(c)-1); s.use_cyclic_u=True
        for i,p in enumerate(c): s.points[i].co=(vx/100+p[0]/400,-vy/100-p[1]/400,0,1)
    cu.materials.append(M('#ffffff')); o=bpy.data.objects.new(name,cu); S.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(math.pi/2,math.radians(ang),0); o.visible_camera=False; return o
# kolory rysowane bez konturu: maja ten sam numer co tlo pod nimi
FLATID={'#7a8094':'#9aa0b4','#e8ecef':'#9aa0b4','#a7b6c9':'#f4f1e6'}
def setpass(p):
    for m in bpy.data.materials:
        if not m.node_tree: continue
        nt=m.node_tree; b=nt.nodes.get('Principled BSDF'); out=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'),None)
        if not b or not out: continue
        for n in [n for n in nt.nodes if n.name.startswith('zz')]: nt.nodes.remove(n)
        if p=='clay': n=nt.nodes.new('ShaderNodeBsdfDiffuse'); n.name='zz'; n.inputs['Color'].default_value=(.8,.8,.8,1); nt.links.new(n.outputs[0],out.inputs[0]); continue
        e=nt.nodes.new('ShaderNodeEmission'); e.name='zz'
        if p=='alb': e.inputs['Color'].default_value=b.inputs['Base Color'].default_value
        if p=='id': random.seed(FLATID.get(m.name[:7],m.name[:7])); e.inputs['Color'].default_value=(random.random(),random.random(),random.random(),1)
        if p=='nd':
            g=nt.nodes.new('ShaderNodeNewGeometry'); g.name='zz1'; s=nt.nodes.new('ShaderNodeSeparateXYZ'); s.name='zz2'; cd=nt.nodes.new('ShaderNodeCameraData'); cd.name='zz3'; c=nt.nodes.new('ShaderNodeCombineColor'); c.name='zz4'; f=[]
            for k,src in ((.5,s.outputs[0]),(.5,s.outputs[2]),(1/24,cd.outputs['View Z Depth'])):
                q=nt.nodes.new('ShaderNodeMath'); q.name='zz5'; q.operation='MULTIPLY_ADD'; q.inputs[1].default_value=k; q.inputs[2].default_value=.5 if k==.5 else 0; nt.links.new(src,q.inputs[0]); f.append(q)
            nt.links.new(g.outputs['Normal'],s.inputs[0]); [nt.links.new(f[i].outputs[0],c.inputs[i]) for i in range(3)]; nt.links.new(c.outputs[0],e.inputs['Color'])
        nt.links.new(e.outputs[0],out.inputs[0])
class Scene:
    def __init__(z,sky,D=8,width=3.9,w=W):
        reset(); setup(amb=1.0,samples=8,sky=sky); z.D=D; z.width=width; z.w=w
        sun=bpy.data.lights.new('sun','SUN'); sun.energy=3; sun.angle=.004; z.so=bpy.data.objects.new('sun',sun); S.collection.objects.link(z.so); z.so.rotation_euler=(Vector((.5,1.5,-.36))).to_track_quat('-Z','Y').to_euler(); z.so.hide_render=True; z.bg=S.world.node_tree.nodes['Background']
    def shot(z,tag,name,c,px,s,vt,den=False,filt=.01):
        vis(name[:2] if name[:2] in C else 'f5')
        S.cycles.samples=s; S.cycles.use_denoising=den; S.cycles.use_adaptive_sampling=False; S.cycles.filter_width=filt; S.view_settings.view_transform=vt; cam(*c,f'{T}{name}_{tag}.png',D=z.D,W=z.width,px=px,alpha=tag=='nd')   # w 'nd' niebo ma glebokosc 0
    def day(z,on): z.bg.inputs[1].default_value=0 if on else 1; z.bg.inputs[0].default_value=(1,1,1,1); z.so.hide_render=not on; S.cycles.max_bounces=0 if on else 5
    def passes(z,cams):
        t=time.time(); w=z.w; z.day(False)
        setpass('alb'); [z.shot('alb',n,c,w*2,6,'Standard',filt=1.2) for n,c in cams.items()]
        NOTXT[0]=True
        setpass('id'); [z.shot('id',n,c,w*2,1,'Raw') for n,c in cams.items()]; setpass('nd'); [z.shot('nd',n,c,w*2,1,'Raw') for n,c in cams.items()]
        setpass('clay'); [z.shot('ao',n,c,w,20,'Raw',True,1.5) for n,c in cams.items()]; z.day(True); [z.shot('sun',n,c,w*2,4,'Raw',False,1.2) for n,c in cams.items()]; z.day(False)
        NOTXT[0]=False
        print('passy',list(cams),round(time.time()-t),flush=True)
    def mask(z,objs,name,c):
        for k,col in (('zzw',(1,1,1,1)),('zzk',(0,0,0,1))):
            if k not in bpy.data.materials:
                m=bpy.data.materials.new(k); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=col; nt.links.new(e.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
        z.day(False); old=[(d,list(d.materials)) for d in {o.data for o in S.objects if hasattr(o.data,'materials')}]; hit={o.data for o in objs}
        for d,_ in old: d.materials.clear(); d.materials.append(bpy.data.materials['zzw' if d in hit else 'zzk'])
        z.shot('mask',name,c,z.w*2,4,'Raw',False,1.0)
        for d,l in old: d.materials.clear(); [d.materials.append(m) for m in l]
def rd(n,tag): return cv2.imread(f'{T}{n}_{tag}.png',cv2.IMREAD_UNCHANGED)[...,:3].astype(np.float32)/65535
def shmask(sn): s=(sn<.10).astype(np.uint8)*255; return cv2.GaussianBlur(cv2.medianBlur(s,5),(3,3),0).astype(np.float32)/255
def ink(n,lw=4,dots=True,dd_t=.09,pitch=30.0):
    al=rd(n,'alb'); idm=rd(n,'id'); nd=rd(n,'nd'); H,w=al.shape[:2]; ao=cv2.resize(rd(n,'ao'),(w,H),interpolation=cv2.INTER_CUBIC)[...,1]; sn=rd(n,'sun')[...,1]; dep=nd[...,0]*24; sky=dep<.5
    e=np.zeros((H,w),bool)
    for ax in (0,1):
        di=np.abs(np.roll(idm,-1,ax)-idm).max(-1)>.02; dd=np.abs(np.roll(dep,-1,ax)-2*dep+np.roll(dep,1,ax))>dd_t; dn=np.abs(np.roll(nd[...,1:],-2,ax)-nd[...,1:]).max(-1)>.24; e|=di|dd|dn
    e[:3]=e[-3:]=0; e[:,:3]=e[:,-3:]=False; e=e.astype(np.uint8)*255; k,lab,st,_=cv2.connectedComponentsWithStats(e,connectivity=8); keep=st[:,4]>90; keep[0]=False; e=(keep[lab]*255).astype(np.uint8)
    ln=.96*cv2.GaussianBlur(cv2.dilate(e,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(lw,lw))),(3,3),0).astype(np.float32)/255
    c=al*255; sh=shmask(sn); sh[sky]=0; c=c*(1-sh[...,None]*(1-np.array([.90,.84,.80])))
    if dots:
        dark=np.clip((.50-ao)/.42,0,1); dark[sky]=0; yy,xx=np.mgrid[0:H,0:w]; p=pitch; g=np.minimum(np.hypot((xx%p)-p/2,(yy%p)-p/2),np.hypot(((xx+p/2)%p)-p/2,((yy+p/2)%p)-p/2)); dot=np.clip((dark**.8*p*.4)-g+.5,0,1); c=c*(1-dot[...,None]*.24*(1-np.array([.15,.05,0])))
    c=c*(1-ln[...,None])+INKC*ln[...,None]; c[sky]=INKC; return c,np.where(sky,ln/.96,1)*255   # drugi wynik: krycie; kontur wystaje na niebo
from imgs import img
def put(C,name,x,y,z,c,D=8,width=3.9,k=1.0,flip=1,clip=1):
    zc,zt,zb=c; H,w=C.shape[:2]; im=img(name,clip)
    if im.shape[2]==3: im=np.dstack([im,np.full(im.shape[:2],255,np.float32)])
    vx,vy,vw,vh=PJ[name]; vh*=clip; s=D/(D+y); u=w/width; cx=x+flip*(vx+vw/2)/100*k; cz=z-(vy+vh/2)/100*k; sc=s*u/100/4*k; ox=w/2+cx*s*u; oy=(zt-zc)*u-(cz-zc)*s*u; iw,ih=im.shape[1],im.shape[0]; im[...,:3]*=im[...,3:]/255
    if flip<0: im=im[:,::-1].copy()
    q0=cv2.resize(im,None,fx=sc,fy=sc,interpolation=cv2.INTER_AREA); hh,ww=q0.shape[:2]; A=np.float32([[1,0,ox-ww/2],[0,1,oy-hh/2]]); q=cv2.warpAffine(q0,A,(w,H),flags=cv2.INTER_LINEAR); a=q[...,3:]/255; C[:]=C*(1-a)+q[...,:3]
def half(C): return cv2.resize(np.clip(C,0,255).astype(np.uint8),(C.shape[1]//2,C.shape[0]//2),interpolation=cv2.INTER_AREA)
