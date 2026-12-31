# The miniature: one office with two trapdoors, the floors below it, the lever, the interns' computers, the snowy town.
from people import *
PIC=OUT+'/pic/'
HX=.80; HW=.43; HD=.43      # trapdoors: centre x, half width, half depth
FH=2.55; RW=2.35; Y0=-1.05; Y1=1.35   # floor to floor, half width, front edge, back wall
def slabs(name,boxes,m,parent=None,bevel=.004):   # boxes (x0,x1,y0,y1,z0,z1) as one mesh in shared coordinates, so that the texture runs on
    bm=bmesh.new()
    for x0,x1,y0,y1,z0,z1 in boxes:
        r=bmesh.ops.create_cube(bm,size=1); 
        for v in r['verts']: v.co=V(((x0+x1)/2+v.co.x*(x1-x0),(y0+y1)/2+v.co.y*(y1-y0),(z0+z1)/2+v.co.z*(z1-z0)))
    if bevel: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bevel,segments=2,affect='EDGES')
    me=D.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); o=D.objects.new(name,me); link(o,parent); return o
def pic(name,emit=0,rough=.6,coat=0): return mat('pic-'+name,(1,1,1),rough,emit=emit,img=PIC+name+'.png',coat=coat)
brass=lambda: mat('brass',rgb('D9A03A'),.24,1,noise=.02,nscale=30)
steel=lambda: mat('steel2',(.50,.51,.53),.32,1,tex='metal_plate_02',scale=2,bump=.15,tint=.25)
iron=lambda: mat('iron',rgb('1D2126'),.42,.6,noise=.12,nscale=60)
wood=lambda: mat('walnut',rgb('6A3F22'),.38,tex='black_walnut_veneer_01',scale=1.2,bump=.2,tint=.55,coat=.25)

class Trap:
    """Two leaves in a brass frame. open: 0 shut, 1 hanging down."""
    def __init__(s,x,parent=None,z=0,frame=True):
        e=s.e=empty('trap',parent,(x,0,z)); s.leaf=[]; st=mat('stripes',(1,1,1),.5,img=PIC+'stripes.png',noise=.05,nscale=25,coat=.12)
        for sx in (-1,1):
            h=empty('hinge',e,(sx*HW,0,-.012)); o=slabs('leaf',[(-sx*0 if sx<0 else -HW+.004,HW-.004 if sx<0 else 0,-HD+.006,HD-.006,-.022,.010)],st,h,.005); s.leaf.append((h,sx))
            u=o.data.uv_layers.new()
            for p in o.data.polygons:
                for li in p.loop_indices: c=o.data.vertices[o.data.loops[li].vertex_index].co; u.data[li].uv=((c.x*sx*-1/HW) if sx<0 else 1-(-c.x/HW),(c.y+HD)/(2*HD))
            for yy in (-.28,.28): cyl('barrel',(sx*HW,yy,.004),.013,.13,brass(),e,rot=(pi/2,0,0),bevel=.003)
            cube('rib',(-sx*HW/2,0,-.034),(HW*.42,.018,.012),steel(),h,.003)
        if frame:
            w=.026; slabs('frame',[(-HW-w,HW+w,-HD-w,-HD,-.05,.012),(-HW-w,HW+w,HD,HD+w,-.05,.012),(-HW-w,-HW,-HD,HD,-.05,.012),(HW,HW+w,-HD,HD,-.05,.012)],brass(),e,.004)
            for sx in(-1,1):
                for sy in(-1,1): cyl('screw',(sx*(HW+w/2),sy*(HD+w/2),.013),.007,.004,steel(),e,bevel=.0015,seg=20)
        s.set(0)
    def set(s,k):
        for h,sx in s.leaf: h.rotation_euler=(0,-sx*k*1.50*-1 if sx>0 else k*1.50,0)
        for h,sx in s.leaf: h.rotation_euler=(0,(-sx)*-k*1.50*-1,0)

def floor(parent,z,m,holes=(-HX,HX),x0=-RW,x1=RW,th=.12,edge=None):
    b=[]; xs=[x0]+[q for h in holes for q in (h-HW-.02,h+HW+.02)]+[x1]; t=(z-th,z)
    for i in range(0,len(xs),2): b.append((xs[i],xs[i+1],Y0,Y1,*t))
    for h in holes: b+= [(h-HW-.02,h+HW+.02,Y0,-HD-.02,*t),(h-HW-.02,h+HW+.02,HD+.02,Y1,*t)]
    slabs('floor',b,m,parent,0)
    slabs('edge',[(x0,x1,Y0-.05,Y0,z-th-.16,z+.004)],edge or mat('concrete-edge',rgb('B9B2A2'),.8,tex='brushed_concrete',scale=1,bump=.5,tint=.4),parent,.006)
    slabs('ceil',[(b_[0],b_[1],b_[2],b_[3],z-th-.10,z-th) for b_ in b],mat('ceiling',rgb('CFC8B6'),.85,tex='brushed_concrete',scale=.8,bump=.3,tint=.2),parent,0)
def walls(parent,z,color,low,h=FH-.22,tex='painted_plaster_wall',window=None,dado=.62,wood_=None):
    m=mat('wall-'+color,rgb(color),.78,tex=tex,scale=.55,bump=.6,tint=.22); l=mat('low-'+low,rgb(low),.5,tex='painted_plaster_wall',scale=.6,bump=.3,tint=.15) if not wood_ else wood_
    b=[]
    if window: wx,wz,ww,wh=window; b=[(-RW,wx-ww,Y1,Y1+.08,z,z+h),(wx+ww,RW,Y1,Y1+.08,z,z+h),(wx-ww,wx+ww,Y1,Y1+.08,z,z+wz-wh),(wx-ww,wx+ww,Y1,Y1+.08,z+wz+wh,z+h)]
    else: b=[(-RW,RW,Y1,Y1+.08,z,z+h)]
    b+=[(-RW-.08,-RW,Y0,Y1+.08,z,z+h),(RW,RW+.08,Y0,Y1+.08,z,z+h)]; slabs('wall',b,m,parent,0)
    if dado:
        pn=[]; n=9; w=2*RW/n
        pn+=[(-RW,RW,Y1-.02,Y1,z,z+dado),(-RW,-RW+.02,Y0,Y1,z,z+dado),(RW-.02,RW,Y0,Y1,z,z+dado)]
        for i in range(n): pn.append((-RW+i*w+.05,-RW+(i+1)*w-.05,Y1-.036,Y1-.018,z+.17,z+dado-.07))
        for i in range(4):
            q=(Y1-Y0)/4
            for sx in(-1,1): pn.append((min(sx*(RW-.036),sx*(RW-.018)),max(sx*(RW-.036),sx*(RW-.018)),Y0+i*q+.05,Y0+(i+1)*q-.05,z+.17,z+dado-.07))
        slabs('dado',pn,l,parent,.006); tr=mat('trim-'+low,tuple(min(1,c*1.35+.02) for c in rgb(low)),.45,coat=.2) if not wood_ else wood_
        slabs('rail',[(-RW,RW,Y1-.05,Y1,z+dado,z+dado+.035),(-RW,-RW+.05,Y0,Y1,z+dado,z+dado+.035),(RW-.05,RW,Y0,Y1,z+dado,z+dado+.035),(-RW,RW,Y1-.045,Y1,z,z+.11),(-RW,-RW+.045,Y0,Y1,z,z+.11),(RW-.045,RW,Y0,Y1,z,z+.11)],tr,parent,.008)
def window(parent,z,win):
    x,wz,w,h=win; fr=mat('sash',rgb('EDE6D4'),.45,coat=.2); y=Y1; zc=z+wz
    slabs('sash',[(x-w-.05,x+w+.05,y-.03,y+.06,zc+h,zc+h+.06),(x-w-.05,x-w,y-.03,y+.06,zc-h,zc+h),(x+w,x+w+.05,y-.03,y+.06,zc-h,zc+h),(x-.014,x+.014,y+.0,y+.04,zc-h,zc+h),(x-w,x+w,y,y+.04,zc-.014,zc+.014),(x-w/2-.009,x-w/2+.009,y+.01,y+.035,zc-h,zc+h),(x+w/2-.009,x+w/2+.009,y+.01,y+.035,zc-h,zc+h)],fr,parent,.004)
    slabs('sill',[(x-w-.10,x+w+.10,y-.10,y+.06,zc-h-.05,zc-h)],fr,parent,.008); sn=mat('snow',(.86,.90,.97),.7,sss=.4,sssr=(.5,.7,1),noise=.2,nscale=50)
    sculpt('drift',lambda P: smax(ell(P,(0,0,0),(w/2-.02,.03,.07),2.3)+.008*wob(P,30,1),-P[:,2],.004),(-w/2,-.04,-.01),(w/2,.04,.1),.008,sn,parent,(x-w/2,y+.055,zc-h)); sculpt('drift',lambda P: smax(ell(P,(0,0,0),(w/2-.02,.03,.045),2.3)+.008*wob(P,30,4),-P[:,2],.004),(-w/2,-.04,-.01),(w/2,.04,.1),.008,sn,parent,(x+w/2,y+.055,zc-h))
def city(parent,z=0,y=9,seed=3,n=26,spread=11,emit=2.2,big=1.):   # far lights: soft discs once the lens blurs them
    r=np.random.RandomState(seed)
    for i in range(n):
        w=r.uniform(.6,1.2)*big; h=r.uniform(2.5,7)*big; x=(i/n-.5)*2*spread+r.normal()*.3; yy=y+r.uniform(0,5); m=mat('city%d'%(i%4),(.02,.025,.04),.9,img=f'{PIC}city{i%4}.png'); m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=emit
        if 'e' not in m: m['e']=1; t=[q for q in m.node_tree.nodes if q.type=='TEX_IMAGE'][0]; m.node_tree.links.new(t.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'])
        plane('tower',(x,yy,z+h/2-2),w,h,m,parent)
class Snow:
    def __init__(s,parent,n,lo,hi,size=.012,seed=1,glow=.6):
        r=np.random.RandomState(seed); s.lo,s.hi=np.array(lo,float),np.array(hi,float); s.p=r.rand(n,3)*(s.hi-s.lo)+s.lo; s.v=r.uniform(.35,.6,n); s.ph=r.rand(n)*6.28; s.sz=size*r.uniform(.5,1.4,n)
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); bm.verts.ensure_lookup_table(); o=np.array([v.co for v in bm.verts]); f=[tuple(v.index for v in q.verts) for q in bm.faces]; K=len(o); s.o=o; s.n=n
        s.ob=mesh('snowfall',(s.p[:,None]+o[None]*s.sz[:,None,None]).reshape(-1,3),[tuple(a+K*i for a in q) for i in range(n) for q in f],mat('flake',(.9,.94,1),.6,emit=glow),parent)
    def set(s,t):
        q=s.p.copy(); H=s.hi-s.lo; q[:,2]=s.lo[2]+(q[:,2]-s.lo[2]-t*s.v)%H[2]; q[:,0]+=.10*np.sin(t*.9+s.ph); q[:,1]+=.06*np.cos(t*.7+s.ph)
        s.ob.data.vertices.foreach_set('co',(q[:,None]+s.o[None]*s.sz[:,None,None]).ravel()); s.ob.data.update()

class Lever:
    """A signal-box lever. tilt: -1 drops the left one, 1 drops the right one."""
    def __init__(s,parent=None,at=(0,-.30,0),scale=1.):
        e=s.e=empty('lever',parent,at); e.scale=(scale,)*3; b=brass(); i=iron()
        cube('base',(0,0,.03),(.17,.085,.03),i,e,.012); cube('base2',(0,0,.075),(.135,.060,.02),i,e,.010)
        for sx in(-1,1):
            for sy in(-1,1): cyl('bolt',(sx*.145,sy*.062,.066),.012,.014,b,e,seg=6,bevel=.002)
        for sy in(-1,1):   # two brass quadrants with notches
            def q(P,sy=sy):
                r=np.sqrt(P[:,0]**2+P[:,2]**2); a=np.arctan2(P[:,0],P[:,2]); d=smax(np.abs(r-.235)-.020,np.abs(P[:,1])-.008,.003); d=smax(d,(np.abs(a)-1.02)*.235,.004)
                n=np.cos(a*26); d=smax(d,-(smax(r*0+.247-r,(.72-n)*.018,.002)),.002); leg=smin(cap(P,(-.20,0,.12),(-.09,0,-.02),.012),cap(P,(.20,0,.12),(.09,0,-.02),.012),.01); return smin(d,smax(leg,np.abs(P[:,1])-.008,.003),.012)
            sculpt('quadrant',q,(-.28,-.02,-.05),(.28,.02,.28),.0032,b,e,(0,sy*.038,.10))
        a=s.arm=empty('arm',e,(0,0,.10)); cyl('pin',(0,0,.10),.022,.12,steel(),e,rot=(pi/2,0,0))
        cube('rod',(0,0,.30),(.018,.011,.30),steel(),a,.006); cyl('collar',(0,0,.60),.026,.03,b,a); cyl('collar',(0,0,.585),.021,.02,b,a)
        sculpt('grip',lambda P: smin(cap(P,(0,0,.0),(0,0,.12),.027,.034)+.0016*np.cos(np.arctan2(P[:,1],P[:,0])*10),ell(P,(0,0,.165),(.047,.047,.045)),.02),(-.06,-.06,-.04),(.06,.06,.23),.0035,mat('ball',rgb('FF4B12'),.14,coat=1,noise=.015,nscale=8),a,(0,0,.62))
        cyl('trigger',(.030,0,.52),.005,.2,b,a,rot=(0,.05,0)); s.set(0)
    def set(s,tilt): s.arm.rotation_euler=(0,tilt*.92,0)
class Hand:
    """The boss: a white glove, a black sleeve, a gold cufflink."""
    def __init__(s,parent):
        e=s.e=empty('boss',parent); g=mat('glove',rgb('F3F0E8'),.75,tex='cotton_jersey',scale=5,bump=.5,tint=.2,sheen=.5); h=empty('h',e); h.scale=(1.55,)*3; s.h=h
        sculpt('glove',lambda P: smin(hand(P,'grip')-.003,cap(P,(0,0,-.06),(0,0,-.02),.030),.02),(-.10,-.11,-.09),(.10,.06,.16),.0035,g,h)
        for x in(-.018,0,.018): cap_=tube('dart',[(x,.021,.03),(x*1.05,.024,.055),(x*1.1,.022,.085)],.0022,g,h,4)
        cl=cloth('suit',rgb('14161C'),'poly_wool_herringbone',4,.8,.5,.5); sculpt('cuff',lambda P: smax(cap(P,(0,0,-.5),(0,0,-.05),.040),(P[:,2]+.052),.006),(-.06,-.06,-.20),(.06,.06,-.03),.004,mat('cuffw',rgb('F6F3EA'),.7,tex='rough_linen',scale=5,bump=.3),h)
        sculpt('sleeve',lambda P: smax(cap(P,(0,0,-1.9),(0,0,-.05),.095,.053)+.004*wob(P,30,2),(P[:,2]+.082),.010),(-.11,-.11,-1.75),(.11,.11,-.06),.0075,cl,h); cyl('link',(.0,-.043,-.066),.009,.008,brass(),h,rot=(pi/2,0,0))

def carton(parent,n):   # a box to wear: two eye holes, tape, a letter
    c=mat('kraft',rgb('B5793F'),.82,tex='brushed_concrete',scale=.6,bump=.25,tint=.16,noise=.10,nscale=12); w,d,h=.30,.27,.30; e=empty('carton',parent); t=.007
    f=lambda P: smax(np.maximum(box(P,(0,0,h),(w,d,h),.012),-box(P,(0,0,h-.03),(w-t*1.6,d-t*1.6,h),.008)),-smin(ell(np.stack([np.abs(P[:,0])-.105,P[:,1]+d,P[:,2]-.375],-1),(0,0,0),(.062,.06,.034),4),P[:,0]*0+9,.001),.002)
    sculpt('box',f,(-.33,-.30,-.02),(.33,.30,.63),.0058,c,e); tp=mat('tape',rgb('D8BE8A'),.25,coat=.5,alpha=.92); slabs('tape',[(-.045,.045,-d-.0022,d+.0022,2*h-.0005,2*h+.0022),(-.045,.045,-d-.0028,-d+.0,2*h-.13,2*h+.0022)],tp,e,0)
    slabs('seam',[(-w+.01,w-.01,-.0015,.0015,2*h,2*h+.0012)],mat('seam',rgb('5A3A1C'),.9),e,0)
    m=mat('letter'+n,(0,0,0),.8,img=f'{PIC}letter{n}.png'); plane('letter',(0,-d-.0035,.17),.25,.25,m,e); plane('up',(.20,-d-.0035,.075),.12,.062,mat('up',(0,0,0),.8,img=PIC+'up.png'),e); return e
def crt(parent,at,rot=0,s=1.,image='gone0',body='D8CFB8',emit=2.6):
    e=empty('crt',parent,at); e.rotation_euler=(0,0,rot); e.scale=(s,)*3; b=mat('crt-'+body,rgb(body),.42,noise=.06,nscale=90,coat=.1)
    f=lambda P: smax(smin(box(P,(0,0,.29),(.32,.10,.26),.045),box(P,(0,.17,.30),(.25,.16,.20),.06),.05),-smax(box(P,(0,-.10,.31),(.262,.035,.198),.05),P[:,1]*0-1,.001),.012); sculpt('case',f,(-.35,-.13,.0),(.35,.36,.58),.006,b,e)
    m=mat('screen%d'%len(D.objects),(1,1,1),.08,img=PIC+image+'.png',emit=emit,coat=1); n=20; v=[];uv=[];q=[]
    for j in range(n+1):
        for i in range(n+1): x=i/n*2-1; z=j/n*2-1; v.append((x*.262,-.072-.022*(1-(x*x+z*z)/2),.31+z*.198)); uv.append((i/n,j/n))
    for j in range(n):
        for i in range(n): a=j*(n+1)+i; q.append((a,a+1,a+n+2,a+n+1))
    o=mesh('glass',v,q,m,e); u=o.data.uv_layers.new()
    for l in o.data.loops: u.data[l.index].uv=uv[l.vertex_index]
    cube('foot',(0,.06,.02),(.20,.15,.02),b,e,.01); cyl('knob',(.25,-.105,.075),.014,.014,mat('dkp',rgb('2A2A2C'),.4),e,rot=(pi/2,0,0)); l=cyl('led',(.20,-.103,.075),.006,.006,mat('ledg',(.1,1,.4),.3,emit=8),e,rot=(pi/2,0,0),bevel=0)
    for k in range(9): cube('slot',(-.26+.018*k,-.1015,.075),(.004,.002,.018),mat('dkp',rgb('2A2A2C'),.4),e,0)
    e['mat']=m.name; return e
def screen(m,name):
    t=[n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'][0]; t.image=D.images.load(name if os.path.isabs(name) or ':' in name else PIC+name+'.png',check_existing=True)
class Machine:
    """An intern's own computer: a small cabinet on wheels with lights, a fan and a name."""
    def __init__(s,parent,at,n,hue=(.2,1,.5)):
        e=s.e=empty('machine'+n,parent,at); b=mat('cab',rgb('31536B'),.36,.0,noise=.07,nscale=60,coat=.35); dk=mat('cabd',rgb('12161C'),.45); st=steel(); cube('cab',(0,0,.50),(.25,.23,.42),b,e,.022,4); cube('face',(0,-.222,.52),(.215,.014,.37),dk,e,.008)
        for sx in(-1,1):
            for sy in(-1,1): cyl('wheel',(sx*.19,sy*.17,.035),.035,.03,mat('rub',rgb('17181A'),.6),e,rot=(0,pi/2,0)); cube('fork',(sx*.19,sy*.17,.07),(.022,.014,.016),st,e,.003)
        s.led=[]
        for r in range(4):
            z=.80-.105*r; cube('unit',(0,-.238,z),(.195,.006,.043),mat('unit',rgb('3A4149'),.38,.5),e,.004); 
            for k in range(6): cube('vent',(-.03+.026*k,-.2445,z),(.008,.001,.028),dk,e,0)
            for k in range(3):
                m=D.materials.new('led'); m.use_nodes=True; i=m.node_tree.nodes['Principled BSDF'].inputs; c=hue if k<2 else (1,.55,.1); i['Emission Color'].default_value=(*c,1); i['Base Color'].default_value=(*[q*.1 for q in c],1); i['Emission Strength'].default_value=12; cyl('led',(-.17+.035*k,-.245,z),.0085,.006,m,e,rot=(pi/2,0,0),bevel=0); s.led.append((m,r*3+k))
        plane('label',(0,-.2375,.275),.36,.12,pic('label'+n,rough=.4,coat=.3),e); cyl('ring',(0,0,.925),.085,.02,st,e); f=s.fan=empty('fan',e,(0,0,.933))
        for k in range(5): cube('blade',(.038*math.cos(k*1.2566),.038*math.sin(k*1.2566),0),(.034,.014,.002),st,f,.001,rot=(.45,0,k*1.2566))
        g=D.lights.new('glow','POINT'); g.energy=2.2; g.color=hue; g.shadow_soft_size=.08; s.glow=D.objects.new('glow',g); link(s.glow,e); s.glow.location=(0,-.42,.62); s.on=1
    def set(s,t,on=1.):
        for m,k in s.led: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=on*(14 if math.sin(t*(5+k*1.7)+k*2.1)>-.35 else 1.)
        s.fan.rotation_euler=(0,0,t*9*on); s.glow.data.energy=2.2*on
class Lamp:
    def __init__(s,parent,x,z=2.24,watts=70,color=(1,.86,.66),y=-.05,strength=.045,length=2.2,angle=.62):
        e=empty('lamp',parent,(x,y,z)); en=mat('enamel',rgb('1C4A44'),.25,coat=.6); wh=mat('enamelw',rgb('FFF6E2'),.35); 
        sh=sculpt('shade',lambda P: smax(np.abs(ell(P,(0,0,-.02),(.19,.19,.17)))-.006,-(P[:,2]+.02),.004),(-.21,-.21,-.05),(.21,.21,.17),.006,en,e); cyl('neck',(0,0,.17),.03,.06,brass(),e); tube('cord',[(0,0,.2),(0,0,.35),(0,0,.6)],.006,iron(),e,3); s.m=mat('bulb%d'%int(x*100),color,.3,emit=30); s.b=cyl0('bulb',.045,s.m,e); s.b.location=(0,0,.03)
        s.l=spot('spot',(0,0,-.02),(0,0,-3),watts,angle*2,.45,color,.05,e); s.beam=beam('beam',(0,0,-.03),length,.16,.16+math.tan(angle)*length*.80,strength,color,e); s.w=watts; s.k=strength; s.e=e
    def set(s,v): s.l.data.energy=s.w*v; s.m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=30*v; s.beam.data.materials[0].node_tree.nodes['power'].inputs[1].default_value=s.k*v

WIN=(0,1.42,.62,.46)
def office(parent=None,z=0,traps=True,town=True):
    e=empty('office',parent,(0,0,z)); fl=mat('parquet',rgb('A9713F'),.34,tex='herringbone_parquet',scale=.75,bump=.35,tint=9,coat=.15); floor(e,0,fl); walls(e,0,'1F6A62','17443F',window=WIN,wood_=wood()); window(e,0,WIN)
    slabs('crown',[(-RW,RW,Y1-.09,Y1,FH-.36,FH-.22),(-RW,-RW+.09,Y0,Y1,FH-.36,FH-.22),(RW-.09,RW,Y0,Y1,FH-.36,FH-.22),(-RW-.08,RW+.08,.25,Y1+.08,FH-.22,FH-.12)],mat('crown',rgb('D9CFB6'),.6,coat=.1),e,.012)
    s={'e':e}
    if traps: s['L']=Trap(-HX,e); s['R']=Trap(HX,e)
    prop('metal_office_desk',(-1.72,.95,0),0,.62,e); s['crt']=crt(e,(-1.62,.95,.62),.18,.62,'mail4'); prop('desk_lamp_arm_01',(-2.08,1.02,.62),.6,.42,e); prop('SchoolChair_01',(-1.5,.52,0),2.7,.72,e)
    prop('potted_plant_01',(2.0,.95,0),0,1.25,e); prop('drawer_cabinet',(1.52,1.12,0),0,.72,e); prop('book_encyclopedia_set_01',(1.52,1.12,.72),0,.17,e); prop('wall_clock',(1.55,1.31,1.78),0,.36,e); prop('korean_fire_extinguisher_01',(-2.2,.15,0),pi/2,.5,e)
    plane('ask',(-1.55,1.335,1.62),.46,.59,pic('askless',rough=.35,coat=.4),e); fr=wood(); slabs('fr',[(-1.80,-1.30,1.318,1.35,1.915,1.94),(-1.80,-1.30,1.318,1.35,1.30,1.325),(-1.80,-1.775,1.318,1.35,1.30,1.94),(-1.325,-1.30,1.318,1.35,1.30,1.94)],fr,e,.004)
    if town: city(e,0,8); s['snow']=Snow(e,260,(-2.5,1.6,-.5),(2.5,5.5,3.5),.014)
    s['lampL']=Lamp(e,-HX); s['lampR']=Lamp(e,HX); s['lever']=Lever(e,(0,-.28,0),.92); return s
def accounting(p,z):
    e=empty('acc',p,(0,0,z)); floor(e,0,mat('carpet-y',rgb('7A5320'),.95,tex='dirty_carpet',scale=.8,bump=.8,tint=.4,sheen=.3)); walls(e,0,'D9962A','8A4F1C'); s={'e':e,'L':Trap(-HX,e),'R':Trap(HX,e)}
    prop('wooden_bookshelf_worn',(1.75,1.05,0),0,1.75,e); prop('metal_office_desk',(0,.95,0),0,.6,e); prop('classic_laptop',(0,.95,.6),0,.22,e); prop('binder_notebook',(-.42,.95,.6),.4,.05,e); prop('office_notepads',(.4,.85,.6),.2,.02,e); prop('drawer_cabinet',(-2.0,1.05,0),0,.9,e); prop('stationery_supplies',(-2.0,1.05,.9),0,.16,e)
    plane('chart',(-.95,1.335,1.55),.55,.71,pic('chart'),e); plane('chart',(.75,1.335,1.6),.42,.54,pic('team'),e); area('l',(0,0,2.1),(0,0,0),1.6,60,(1,.80,.5),e); return s
def meeting(p,z):
    e=empty('meet',p,(0,0,z)); floor(e,0,mat('parq2',rgb('8A4A34'),.4,tex='herringbone_parquet',scale=.6,bump=.4,tint=.6)); walls(e,0,'DB7F6A','8A3A32'); s={'e':e,'L':Trap(-HX,e),'R':Trap(HX,e)}
    prop('small_wooden_table_01',(0,.85,0),0,.55,e); prop('sofa_02',(1.75,.85,0),-.5,.75,e); prop('GreenChair_01',(-1.85,.85,0),.6,.85,e); prop('potted_plant_02',(-.0,.85,.55),0,.4,e); plane('syn',(-.75,1.335,1.55),.55,.71,pic('synergy'),e); prop('hanging_picture_frame_01',(.8,1.31,1.35),0,.5,e); area('l',(0,0,2.1),(0,0,0),1.6,44,(1,.74,.58),e); return s
def kitchen(p,z):
    e=empty('kit',p,(0,0,z)); floor(e,0,mat('tile',rgb('CFC6DA'),.3,tex='brushed_concrete',scale=1,bump=.2,tint=.3,coat=.3)); walls(e,0,'8F7CC0','574A86'); s={'e':e,'L':Trap(-HX,e),'R':Trap(HX,e)}
    prop('electric_stove',(-1.95,1.0,0),0,.85,e); cube('counter',(0,1.08,.40),(.62,.24,.40),mat('cnt',rgb('E9E2D2'),.4,coat=.2),e,.01); cube('top',(0,1.07,.82),(.65,.26,.02),wood(),e,.006); prop('vintage_microwave',(.3,1.1,.84),0,.3,e); prop('CoffeeCart_01',(1.95,.95,0),-.3,.9,e); prop('potted_plant_04',(-.38,1.1,.84),0,.3,e); plane('ask',(0,1.335,1.75),.4,.52,pic('askless'),e); area('l',(0,0,2.1),(0,0,0),1.6,44,(.92,.80,1),e); return s
def basement(p,z):
    e=empty('base',p,(0,0,z)); floor(e,0,mat('conc',rgb('77808C'),.7,tex='concrete_floor_02',scale=.6,bump=.6,tint=.5),holes=()); walls(e,0,'5E6A7E','3E4757',tex='plastered_wall',dado=0); s={'e':e}
    for x in(-HX,HX): mattress(e,(x,0,0))
    prop('steel_frame_shelves_03',(0,1.02,0),0,1.75,e); r=np.random.RandomState(5)
    for i in range(7): prop('cardboard_box_01',(1.45+.38*(i%3)-.1*(i//3),1.0-.05*r.rand(),.30*(i//3)),r.normal()*.12,.30,e)
    plane('hr',(0,1.33,2.02),.75,.35,pic('hr'),e); prop('modular_industrial_pipes_01',(-1.7,1.15,1.1),0,.9,e); prop('caged_hanging_light',(0,.3,1.95),0,.3,e); prop('industrial_storage_cart',(-1.95,.85,0),.2,.75,e); area('l',(0,.1,2.0),(0,0,0),.9,34,(.82,.90,1),e); return s
def mattress(p,at):
    m=mat('ticking',(1,1,1),.9,noise=.0); e=empty('mattress',p,at)
    if 'done' not in m:
        m['done']=1; N=m.node_tree.nodes; K=m.node_tree.links; tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); K.new(tc.outputs['Object'],sx.inputs[0]); q=N.new('ShaderNodeMath'); q.operation='PINGPONG'; q.inputs[1].default_value=.045; K.new(sx.outputs[0],q.inputs[0]); g=N.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.031; K.new(q.outputs[0],g.inputs[0]); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[6].default_value=(*rgb('E9E2D0'),1); mx.inputs[7].default_value=(*rgb('4C6E9A'),1); K.new(g.outputs[0],mx.inputs[0]); K.new(mx.outputs[2],N['Principled BSDF'].inputs[0])
    tuft=lambda P: .022*np.exp(-((((P[:,0]+.125)%.25)-.125)**2+(((P[:,1]+.125)%.25)-.125)**2)/.0016)
    o=sculpt('mattress',lambda P: box(P,(0,0,.14),(.60,.52,.13),.07)+np.where(P[:,2]>.15,tuft(P),0)+.006*wob(P,14,3),(-.64,-.56,-.01),(.64,.56,.32),.010,m,e); tube('pipe',[(x,y,.25) for x,y in ((-.57,-.49),(.57,-.49),(.57,.49),(-.57,.49))],.010,mat('pipeb',rgb('4C6E9A'),.9),e,4,True,False); return e

def tower(p=None):   # five floors in a brick box, open at the front, snow on the roof
    e=empty('building',p); s=[office(e,0,town=False),accounting(e,-FH),meeting(e,-2*FH),kitchen(e,-3*FH),basement(e,-4*FH)]; bk=mat('brick',rgb('8E3B2A'),.8,tex='red_brick_03',scale=.55,bump=1.2,tint=9); zt=FH-.10; zb=-4*FH-.3
    slabs('sides',[(-RW-.34,-RW-.08,Y0-.06,Y1+.2,zb,zt),(RW+.08,RW+.34,Y0-.06,Y1+.2,zb,zt)],bk,e,.01); st=mat('stone',rgb('C9BFA8'),.75,tex='brushed_concrete',scale=1,bump=.5,tint=.3)
    slabs('cornice',[(-RW-.42,RW+.42,Y0-.14,Y1+.25,zt,zt+.10),(-RW-.36,RW+.36,Y0-.10,Y1+.22,zt+.10,zt+.20)]+[(-RW-.38 if sx<0 else RW+.06,-RW-.06 if sx<0 else RW+.38,Y0-.09,Y0+.05,-i*FH-.28,-i*FH+.03) for i in range(5) for sx in(-1,1)],st,e,.012); sn=mat('snow',(.86,.90,.97),.7,sss=.4,sssr=(.5,.7,1),noise=.2,nscale=50)
    sculpt('roof-snow',lambda P: smax(box(P,(0,.14,0),(RW+.40,1.33,.14),.10)+.03*wob(P,3,2)+.012*wob(P,11,3),-P[:,2]-.0,.02),(-RW-.5,-1.3,-.03),(RW+.5,1.6,.24),.028,sn,e,(0,0,zt+.20)); return e,s
class Sign:
    """LAST INTERN STANDING in bulbs, on the roof."""
    def __init__(s,p,z,y=-.62,size=.50):
        e=empty('sign',p,(0,y,z)); s.row=[]; rd=mat('signf',rgb('B5310C'),.35,coat=.5)
        for r,(w,dz,sz) in enumerate((('LAST INTERN',size*1.02,size),('STANDING',0,size*1.18))):
            m=D.materials.new('tube%d'%r); m.use_nodes=True; i=m.node_tree.nodes['Principled BSDF'].inputs; i['Emission Color'].default_value=(1,.22,.03,1); i['Base Color'].default_value=(1,.4,.15,1); s.row.append(m)
            text('t',w,sz,rd,e,(0,.05,dz+.35),ex=.05,bev=.006); text('t',w,sz,m,e,(0,-.012,dz+.35),ex=.008,bev=.002)
        ir=iron(); slabs('truss',[(-1.75,1.75,.12,.16,z_,z_+.035) for z_ in (.12,.62,1.10)]+[(x-.015,x+.015,.12,.16,-.1,1.12) for x in(-1.7,-.85,0,.85,1.7)],ir,e,.003); s.l=area('signl',(0,-.8,.3),(0,-.2,-1.5),2.6,0,(1,.55,.25),e); s.set(1,1)
    def set(s,a,b):
        for m,v in zip(s.row,(a,b)): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.02+1.9*v
        s.l.data.energy=30*(a+b)
def phone(p,at,h=1.62,image=None):
    e=empty('phone',p,at); w=h*390/844; b=.045; cube('body',(0,0,h/2+b),(w/2+b,.045,h/2+b),mat('ph',rgb('16191E'),.22,.8,coat=.5),e,.06,6); m=mat('phs',(1,1,1),.12,emit=1.25,img=image or PIC+'mail4.png'); [m.node_tree.links.remove(l) for l in list(m.node_tree.links) if l.to_socket.name=='Base Color']; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.01,.01,.012,1); plane('scr',(0,-.0465,h/2+b),w,h,m,e); cube('btn',(w/2+b,0,h*.7),(.006,.018,.09),mat('ph',rgb('16191E'),.22,.8),e,.004); e['mat']=m.name; return e
