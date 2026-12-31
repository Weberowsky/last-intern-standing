# Kip and Morrow as puppets: sculpted heads, swappable mouths, arms with elbows. One Person = one puppet with a pose.
from kit import *

SK={'kip':rgb('EDB48E'),'morrow':rgb('A8683F')}
def skin(who,painted=False):
    m=mat('skin-'+who+('-p' if painted else ''),SK[who],.5,sss=.3,sssr=(1,.32,.16),noise=.10,nscale=9,coat=.04)
    if painted and 'done' not in m: m['done']=1; a=m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name='tone'; m.node_tree.links.new(a.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs[0])
    return m
def paint(o,who):   # rosy cheeks, nose and ears, a slightly darker brow
    P=np.array([v.co for v in o.data.vertices]); M=np.stack([np.abs(P[:,0]),P[:,1],P[:,2]],-1); y=-HR[who][1]; g=lambda c,r: np.exp(-(((M-np.array(c))/r)**2).sum(-1))
    w=np.clip(.75*g((.135,y+.05,.205),.055)+.5*g((0,y-.03,.255),.035)+.6*g((HR[who][0]+.02,.0,.265),.05),0,1)*(1. if who=='kip' else .55); base=np.array(SK[who]); red=base*np.array([1.0,.50,.42]) if who=='kip' else base*np.array([1.05,.55,.5])
    d=.35*g((.082,y,.305),.075); c=base*(1-w[:,None])+red*w[:,None]; c=c*(1-d[:,None]*np.array([.25,.42,.45])); a=o.data.color_attributes.new('tone','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([c,np.ones((len(c),1))],1).ravel())
def cloth(name,c,tex='poly_wool_herringbone',s=3,b=.7,tint=.5,sheen=.4,rough=.85): return mat(name,c,rough,tex=tex,scale=s,bump=b,tint=tint,sheen=sheen)

# head space: origin at the bottom of the neck, face towards -Y
HC=(0,0,.275); HR={'kip':(.225,.215,.262),'morrow':(.215,.21,.255)}
def head_d(P,who,g=0.):
    r=np.array(HR[who])+g; q=P.copy(); t=np.clip((P[:,2]-HC[2])/r[2],-1,1); q[:,0]=P[:,0]/(1-.10*np.clip(-t,0,1)**1.5-.03*np.clip(t,0,1)**2)   # narrower at the chin
    return ell(q,HC,r,2.45)
def face(P,who):
    d=head_d(P,who); s=np.abs(P[:,0]); M=np.stack([s,P[:,1],P[:,2]],-1); y=-HR[who][1]
    ear=smax(ell(M,(HR[who][0]+.008,.015,.265),(.035,.045,.062)),-ell(M,(HR[who][0]+.034,-.018,.265),(.022,.03,.036)),.012); d=smin(d,ear,.018)
    d=smin(d,ell(P,(0,y-.012,.262),(.027,.036,.032) if who=='kip' else (.024,.034,.036)),.022)       # nose
    if who=='kip': d=smin(d,ell(M,(.125,y+.055,.195),(.05,.035,.04)),.05)                              # cheeks
    else: d=smin(d,cap(M,(.05,y+.006,.232),(.115,y+.03,.24),.0105),.012)                               # bags under the eyes
    for sx in (-1,1): d=smax(d,-ell(P,(sx*.082,y+.012,.305),(.052,.045,.056)),.014)                    # sockets
    return smin(d,cap(P,(0,.02,-.03),(0,.02,.10),.082),.03)
def hair_kip(P):
    x,y,z=P.T; a=np.arctan2(x+.05,-y); line=.405+.035*np.cos(np.clip((x+.03)*9,-pi,pi)); side=.235+.02*np.sin(a*3)
    f=np.clip((-y-.02)/.09,0,1); f=f*f*(3-2*f); cut=side*(1-f)+line*f
    g=(.0050*np.sin(70*(z*.55-x*.8+.25*y)+2*np.sin(9*x))+.0018*np.sin(210*(z*.55-x*.8+.25*y)+4*np.sin(9*x)))*np.clip((z-.25)*9,0,1)
    d=smax(head_d(P,'kip',.030)+g,cut-z,.022); d=smax(d,-(head_d(P,'kip',-.02)),.01)
    q=smin(ell(P,(.05,-.165,.485),(.145,.085,.062)),ell(P,(-.085,-.15,.475),(.085,.08,.05)),.05); q=smin(q,ell(P,(.0,-.03,.52),(.19,.16,.055)),.06)
    u=x*.45+z*.9-.5*y; q=q+.0060*np.sin(80*u+3*np.sin(8*x))+.0022*np.sin(230*u+5*np.sin(11*x)); d=smin(d,q,.04)
    return smax(d,-ell(np.stack([np.abs(x),y,z],-1),(HR['kip'][0]+.02,.005,.265),(.05,.05,.07)),.012)
def hair_morrow(P):
    x,y,z=P.T; a=np.arctan2(x,-y); fl=.035+.03*np.clip((.3-z)/.35,0,1); q=P.copy(); q[:,2]=np.maximum(z,.20)
    d=head_d(q,'morrow',0)-fl*1.35-.006; g=.0042*np.sin(a*34+2.2*np.sin(a*5))+.0016*np.sin(a*71+3*np.sin(z*9)); d=d+g
    d=smax(d,.055+.012*np.sin(a*5)-z,.02); d=smax(d,-(head_d(P,'morrow',-.02)),.01)
    w=np.stack([np.abs(x)-.168+.02*np.clip((z-.1)*3,0,1),z-.372-.006*np.sin(x*60),y+.02],-1); hole=np.maximum(np.maximum(w[:,0],w[:,1]),w[:,2]); d=smax(d,-hole,.02)
    return smax(d,-cap(P,(0,.0,-.1),(0,.0,.14),.115),.02)

MOUTHS={}   # outlines in face space: x, z relative to the middle of the mouth
def arc(n,fx,fz): return [(fx(i/(n-1)),fz(i/(n-1))) for i in range(n)]
def _shapes():
    q=lambda w,up,dn,n=28: arc(n,lambda t:-w+2*w*t,lambda t:up*(4*(t-.5)**2-1)+up)+arc(n,lambda t:(w-2*w*t),lambda t: up*(4*(t-.5)**2)-dn*(1-abs(2*t-1)**2.2))[1:-1]
    el=lambda a,b,n=48: [(a*math.cos(6.2832*i/n),b*math.sin(6.2832*i/n)) for i in range(n)]
    MOUTHS.update(grin=q(.072,.022,.066),talk=q(.060,.014,.036),ee=q(.070,.012,.020),o=el(.026,.030),O=el(.040,.050),oo=el(.016,.018),flat=None,smile=None,worry=None,tiny=el(.024,.011),fv=q(.054,.010,.012),mm=None)
_shapes()
LINES={'mm':arc(13,lambda t:-.046+.092*t,lambda t:.012*(2*t-1)**2-.008),'smile':arc(13,lambda t:-.062+.124*t,lambda t:.022*(2*t-1)**2-.012),'flat':arc(7,lambda t:-.042+.084*t,lambda t:-.002+.003*t),'worry':arc(17,lambda t:-.055+.11*t,lambda t:.007*math.sin(t*15.7)),'smirk':arc(9,lambda t:-.044+.088*t,lambda t:.016*t**2.5-.004)}
def mouths(who,bvh,parent,cz):
    dark=mat('mouth',rgb('3A0D12'),.4,sss=.1); teeth=mat('teeth',rgb('F4EFE4'),.25,coat=.4); tongue=mat('tongue',rgb('C24A4A'),.4,sss=.3,coat=.3); lip=mat('lip-'+who,tuple(c*k for c,k in zip(SK[who],(.62,.40,.38))),.5,sss=.2); out={}
    def on(x,z,off):
        h=bvh.ray_cast(V((x,-1,cz+z)),V((0,1,0))); p=h[0] if h[0] else V((x,-HR[who][1],cz+z)); return p+V((0,-off,0))
    def sheet(name,pts,off,m,par):
        n=D.meshes.new(name); bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,0,z)) for x,z in pts]); bmesh.ops.triangulate(bm,faces=[f])
        for _ in range(3): bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.008],cuts=1,use_grid_fill=False); bmesh.ops.triangulate(bm,faces=bm.faces)
        for v in bm.verts: v.co=on(v.co.x,v.co.z,off)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(n); bm.free(); n.shade_smooth(); n.materials.append(m); o=D.objects.new(name,n); link(o,par); return o
    def strip(name,xs,top,bot,off,m,par,rows=7):      # filled between two curves, so a curved lip stays curved
        v=[]; n=len(xs)
        for j in range(rows):
            for x in xs: a,b=top(x),bot(x); v.append(on(x,a+(b-a)*j/(rows-1),off))
        return mesh(name,[tuple(q) for q in v],[(j*n+i,(j+1)*n+i,(j+1)*n+i+1,j*n+i+1) for j in range(rows-1) for i in range(n-1)],m,par)
    for k,p in MOUTHS.items():
        e=empty(f'm-{k}',parent)
        if p:
            w=max(x for x,_ in p); lo=min(z for _,z in p); wide=k in('grin','talk','ee','fv')
            if wide: srt=lambda q: tuple(zip(*sorted(q))); T_,B_=srt(p[:28]),srt(p[28:]+[p[0],p[27]]); zt=lambda x: float(np.interp(x,*T_)); zb=lambda x: float(np.interp(x,*B_))
            else: hh_=max(z for _,z in p); zt=lambda x: hh_*math.sqrt(max(0,1-(x/w)**2)); zb=lambda x: -zt(x)
            xs=[w*math.sin(a) for a in np.linspace(-pi/2,pi/2,33)]; strip(k,xs,zt,zb,.0012,dark,e)
            tube(k+'-lip',[on(x,z,.0015) for x,z in p],.0042,lip,e,4,True,False)
            if wide: dn={'grin':.019,'talk':.013,'ee':.014,'fv':.013}[k]; strip(k+'-t',[x*.94 for x in xs],zt,lambda x: max(zt(x)-dn,zb(x)),.0026,teeth,e,4)
            if k in('grin','O','talk'):
                r=w*.62; h_=abs(lo)*(.42 if k!='O' else .36); tt=lambda x: lo+h_*math.sqrt(max(0,1-(x/r)**2)); X=[x for x in np.linspace(-r,r,41) if tt(x)>zb(x)+.002]; strip(k+'-g',X,tt,zb,.0022,tongue,e,5)
        else: tube(k,[on(x,z,.0005) for x,z in LINES[k]],[.0035]+[.0055]*(len(LINES[k])-2)+[.0035],lip,e,5)
        out[k]=e
    if who=='morrow':
        e=empty('m-smirk',parent); tube('smirk',[on(x,z,.0005) for x,z in LINES['smirk']],.005,lip,e,5); out['smirk']=e
    return out

def hand(P,kind):   # wrist at 0, fingers up +Z, palm towards -Y, thumb towards +X
    pal=ell(P,(0,0,.052),(.040,.021,.046),2.6); d=smin(pal,cap(P,(0,0,-.02),(0,0,.02),.025),.02)
    for i,x in enumerate((-.031,-.0105,.0105,.031)):
        ln=(.052,.064,.066,.056)[i]
        if kind=='open': d=smin(d,cap(P,(x*.9,0,.085),(x*1.55,-.004,.085+ln),.0125,.0115),.010)
        elif kind=='soft': d=smin(smin(d,cap(P,(x*.9,0,.085),(x*1.05,-.014,.088+ln*.55),.0128),.010),cap(P,(x*1.05,-.014,.088+ln*.55),(x,-.036,.088+ln*.75),.012,.011),.008)
        else: d=smin(smin(smin(d,cap(P,(x*.95,-.002,.085),(x*.95,-.034,.108),.0135),.010),cap(P,(x*.95,-.034,.108),(x*.95,-.062,.09),.013),.006),cap(P,(x*.95,-.062,.09),(x*.95,-.056,.062),.012),.006)
    if kind=='grip': d=smin(smin(d,cap(P,(.034,-.006,.04),(.044,-.042,.062),.0145),.012),cap(P,(.044,-.042,.062),(.02,-.066,.078),.013),.006)
    else: d=smin(smin(d,cap(P,(.03,-.004,.03),(.058,-.012,.058),.0145,.013),.014),cap(P,(.058,-.012,.058),(.070,-.016,.088),.013,.0115),.006)
    return d

class Person:
    H=.60   # hips above the floor
    def __init__(s,who,parent=None,props_=True):
        s.who=who; s.root=empty(who,parent); s.hips=empty('hips',s.root,(0,0,s.H)); s.torso=empty('torso',s.hips); s.neck=empty('neck',s.torso,(0,.0,.475)); s.sk=skin(who); s.props=props_; s.p={}
        s.sh={'L':V((-.205,.0,.395)),'R':V((.205,.0,.395))}; s._head(); s._arms(); (s._kip if who=='kip' else s._morrow)(); s.pose()
    def _head(s):
        w=s.who; h=sculpt('head',lambda P: face(P,w),(-.29,-.29,-.05),(.29,.27,.57),.0062,skin(w,True),s.neck); paint(h,w); bm=BVHTree.FromPolygons([v.co for v in h.data.vertices],[p.vertices for p in h.data.polygons])
        hm=mat('hair-kip',rgb('6E3917'),.52,coat=.10,sheen=.3,noise=.12,nscale=70) if w=='kip' else mat('hair-morrow',rgb('100D16'),.46,coat=.12,noise=.10,nscale=70)
        sculpt('hair',hair_kip if w=='kip' else hair_morrow,(-.34,-.33,.02),(.34,.34,.62),.0042,hm,s.neck)
        y=-HR[w][1]; wh=mat('eyeball',rgb('F6F2EA'),.12,coat=1,sss=.1); s.eye={}; s.lid={}; s.low={}; s.brow={}
        e=mat('iris-'+w,(1,1,1),.12,coat=1)
        if 'done' not in e:   # white, iris, pupil by angle from the front of the eye
            e['done']=1; N=e.node_tree.nodes; K=e.node_tree.links; tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); K.new(tc.outputs['Object'],sx.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-.0495; mr.inputs[2].default_value=-.030; K.new(sx.outputs[1],mr.inputs[0]); cr=N.new('ShaderNodeValToRGB'); K.new(mr.outputs[0],cr.inputs[0]); r=cr.color_ramp
            ir=rgb('5A3218') if w=='kip' else rgb('2E2A20'); r.elements[0].color=(.004,.004,.006,1); r.elements[1].position=1; r.elements[1].color=(*rgb('F6F2EA'),1)
            for pos,c in ((.20,(.004,.004,.006)),(.24,ir),(.50,tuple(q*.5 for q in ir)),(.56,rgb('F6F2EA'))): k=r.elements.new(pos); k.color=(*c,1)
            K.new(cr.outputs[0],e.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
        for k,sx in (('L',-1),('R',1)):
            c=(sx*.082,y+.036,.305); o=cyl0('eye',.0495,e,s.neck); o.location=c; s.eye[k]=o
            for nm,st in (('lid',s.lid),('low',s.low)):
                g=dome(nm,.0535,.0045,s.sk,s.neck,nm=='low'); g.location=c; st[k]=g
            b=empty('brow',s.neck,(sx*.084,y-.002,.385)); s.brow[k]=b; r=.0125 if w=='kip' else .014
            pts=[(-.05*1,.022,-.010),(-.022,.0,.006),(.012,-.006,.008),(.046,.012,-.006)] if w=='kip' else [(-.052,.020,.0),(-.02,.0,.0),(.02,-.002,.0),(.05,.014,.0)]
            tube('brow',[(p[0]*sx,p[1],p[2]) for p in pts],[r*.6,r,r,r*.55],hm,b,6)
        s.m=mouths(w,bm,s.neck,.150)
        if w=='kip':
            bl=mat('blush',rgb('E8876A'),.6,alpha=.0)
            s.drop=sculpt('sweat',lambda P: smin(ell(P,(0,0,0),(.017,.017,.018)),cap(P,(0,0,.01),(0,0,.040),.011,.001),.012),(-.03,-.03,-.03),(.03,.03,.05),.0025,mat('sweat',rgb('8FD0F5'),.05,coat=1,sss=.6,emit=.25),s.neck,(-.185,-.165,.40))
    def _arms(s):
        w=s.who; m=s.sleeve=cloth('shirt',rgb('E9E6DC'),'rough_linen',2.5,.5,.25,.2) if w=='kip' else cloth('jacket',rgb('3F5A45'),'cotton_jersey',3,.8,.5,.5)
        r=(.062,.060,.054,.047,.043) if w=='kip' else (.076,.074,.068,.060,.056); s.ar=r; s.arm={}; s.cuff={}; s.hand={}; s.wr={}
        for k in 'LR':
            s.arm[k]=tube('arm'+k,[(0,0,i*.1) for i in range(9)],.05,m,s.torso,8); e=s.wr[k]=empty('wrist'+k,s.torso); q=r[-1]+.006
            sculpt('cuff',lambda P: smax(cap(P,(0,0,-.055),(0,0,.0),q),np.abs(P[:,2]+.022)-.022,.008)+.0,(-.08,-.08,-.07),(.08,.08,.03),.004,m,e)
            s.hand[k]={}
            for kind in ('open','soft','grip'):
                f=(lambda kind,sx: lambda P: hand(P*np.array([sx,1,1]),kind))(kind,-1 if k=='R' else 1); s.hand[k][kind]=sculpt('hand',f,(-.10,-.10,-.03),(.10,.05,.18),.0035,s.sk,e)
        s.leg={}; s.foot={}
        lm=s.trs=cloth('trousers',rgb('2C4568'),'poly_wool_herringbone',3,.7,.5,.3) if w=='kip' else cloth('pants',rgb('23232E'),'denim_fabric',3,.7,.4,.2)
        sole=mat('sole',rgb('16181C'),.7) if w=='kip' else mat('sole-o',rgb('FF5A1F'),.5); sh=mat('shoe',rgb('17181C'),.22,coat=.6,noise=.06,nscale=14) if w=='kip' else mat('shoe-w',rgb('E8E4DA'),.55,noise=.1,nscale=60)
        for k,sx in (('L',-1),('R',1)):
            s.leg[k]=tube('leg',[(0,0,-i*.1) for i in range(7)],.08,lm,s.hips,8); f=s.foot[k]=empty('foot',s.hips)
            sculpt('shoe',lambda P: smax(smin(ell(P,(0,-.055,.035),(.062,.105,.055),2.3),cap(P,(0,.02,.04),(0,.02,.085),.052),.03),-(P[:,2]-.014),.004),(-.09,-.19,0),(.09,.1,.15),.005,sh,f)
            sculpt('sole',lambda P: smax(ell(P,(0,-.045,.0),(.069,.122,.06),2.4),np.abs(P[:,2]-.008)-.009,.004),(-.09,-.19,-.01),(.09,.11,.04),.004,sole,f)
            cyl('sock',(0,.02,.10),.043,.06,mat('sock',rgb('F1EDE2'),.9),f)
    def _kip(s):
        t=s.torso; m=s.sleeve
        def shirt(P):
            z=P[:,2]; k=1+.13*np.clip((z-.1)/.3,0,1); q=P/np.stack([k,1+.0*z,1+0*z],-1); d=ell(q,(0,0,.21),(.185,.128,.262),3.2); M=np.stack([np.abs(P[:,0]),P[:,1],z],-1)
            d=smin(d,ell(M,(.178,0,.395),(.07,.075,.066)),.05); d=smax(d,-z+.0,.02); return d+(.0085*wob(P*np.array([1,1,2.2]),24,3)+.004*wob(P*np.array([1.4,1,1.2]),52,5))*np.clip(1.25-z*2.2,.18,1)
        b=sculpt('shirt',shirt,(-.30,-.2,-.02),(.30,.2,.52),.006,m,t); s.chest=BVHTree.FromPolygons([v.co for v in b.data.vertices],[p.vertices for p in b.data.polygons])
        fy=lambda x,z,o=0: (s.chest.ray_cast(V((x,-1,z)),V((0,1,0)))[0] or V((x,-.12,z)))+V((0,-o,0))
        col=lambda P: smax(smax(np.abs(np.sqrt((P[:,0]/1.0)**2+((P[:,1]-.01)/.95)**2)-(.097+.25*(.50-P[:,2])*.5))-.0085,np.abs(P[:,2]-.475-.12*np.clip(P[:,1]+.02,0,.1))-.036,.008),-slab(poly2(P[:,0],P[:,2],[(0,.462),(-.045,.56),(.045,.56)]),P[:,1]+.12,.09),.008)
        sculpt('collar',col,(-.15,-.15,.40),(.15,.15,.55),.004,m,t)
        tie=cloth('tie',rgb('FF4B12'),'velour_velvet',2,.4,.2,.7,.55)
        kn=[(-.026,.445),(.026,.445),(.017,.400),(-.017,.400)]; bl=[(-.016,.402),(.016,.402),(.040,.135),(0,.085),(-.040,.135)]
        def tied(P):
            y0=np.interp(P[:,2],[.05,.15,.3,.45],[fy(0,z).y for z in (.05,.15,.3,.42)]); return smin(slab(poly2(P[:,0],P[:,2],bl),P[:,1]-y0+.008,.010,.008),slab(poly2(P[:,0],P[:,2],kn),P[:,1]-y0+.016,.018,.014),.008)
        sculpt('tie',tied,(-.06,-.19,.07),(.06,-.05,.46),.0032,tie,t); st=mat('tie2',rgb('7A1E06'),.6)
        cube('belt',(0,0,.005),(.190,.130,.024),mat('belt',rgb('17181C'),.35,coat=.4),t,.02,5); cube('buckle',(0,-.134,.005),(.026,.006,.019),mat('brass',rgb('E0A63A'),.22,1),t,.004)
        gr=mat('lanyard',rgb('0E8A55'),.6,tex='rough_linen',scale=5,bump=.4); P=[(-.10,.02,.475),(-.115,-.07,.45),fy(-.09,.36,.006),fy(-.02,.25,.026),fy(.055,.175,.012)]; tube('strap',P,.0065,gr,t,4); P=[(.10,.02,.475),(.115,-.07,.45),fy(.10,.36,.006),fy(.085,.26,.010),fy(.06,.175,.012)]; tube('strap',P,.0065,gr,t,4)
        s.badge=badge(t,fy(.058,.12,.016),SK['kip'],rgb('6B3614'))
        s.items={'papers':papers(s.wr['L'])}
    def _morrow(s):
        t=s.torso; tee=cloth('tee',rgb('D9D2BE'),'cotton_jersey',3,.5,.3,.2)
        sculpt('tee',lambda P: smin(ell(P,(0,.01,.2),(.165,.112,.27),3),ell(np.stack([np.abs(P[:,0]),P[:,1],P[:,2]],-1),(.15,.0,.39),(.07,.07,.06)),.05),(-.28,-.16,-.1),(.28,.16,.52),.007,tee,t)
        def coat(P):
            x,y,z=P.T; M=np.stack([np.abs(x),y,z],-1); k=1.16-.36*np.clip((z+.12)/.6,0,1)+.10*np.clip((z-.2)/.2,0,1); q=np.stack([x/k,y/(1.05-.2*np.clip(z,0,.4)),z],-1); d=ell(q,(0,.004,.16),(.205,.150,.345),4.2)
            d=smin(d,ell(M,(.182,.0,.392),(.085,.088,.076)),.05); d=smax(d,-.155-z,.012); d=d+.007*wob(P*np.array([1,1,1.6]),20,7)*np.clip(1.1-z*1.6,.2,1)
            d=smax(d,-(d+.026),.004); w=.040+.075*np.clip(z+.02,0,.5)+.02*np.clip(-z,0,1); return smax(smax(d,-np.maximum(np.abs(x)-w,y+.02),.012),-cap(P,(0,.0,.42),(0,-.02,.6),.088),.012)
        b=sculpt('coat',coat,(-.34,-.22,-.18),(.34,.22,.53),.006,s.sleeve,t); s.chest=BVHTree.FromPolygons([v.co for v in b.data.vertices],[p.vertices for p in b.data.polygons]); fy=lambda x,z,o=0: (s.chest.ray_cast(V((x,-1,z)),V((0,1,0)))[0] or V((x,-.13,z)))+V((0,-o,0))
        sculpt('hood',lambda P: smin(np.sqrt((np.sqrt((P[:,0]/1.12)**2+(P[:,1]-.03)**2)-.128)**2+((P[:,2]-.455-.22*(P[:,1]-.03))*.8)**2)-.034+.004*wob(P,40,2),ell(P,(0,.15,.36),(.12,.05,.10)),.04)+0*P[:,0],(-.23,-.2,.22),(.23,.24,.56),.006,s.sleeve,t)
        br=mat('brass',rgb('E0A63A'),.22,1)
        for z in (.30,.19,.08,-.03): cyl('button',fy(-.118,z,.004),.013,.008,br,t,rot=(pi/2,0,0),bevel=.002)
        for z in (.30,.19,.08,-.03): cyl('button',fy(.118,z,.004),.013,.008,br,t,rot=(pi/2,0,0),bevel=.002)
        dk=cloth('jacket2',rgb('34493A'),'cotton_jersey',3,.8,.5,.5)
        for sx in (-1,1):
            o=cube('pocket',fy(sx*.150,.0,.006),(.044,.010,.048),s.sleeve,t,.008); cube('flap',fy(sx*.150,.045,.012),(.048,.010,.014),dk,t,.006)
        gr=mat('lanyard',rgb('0E8A55'),.6,tex='rough_linen',scale=5,bump=.4)
        for sx in (-1,1): tube('strap',[(sx*.095,.03,.475),(sx*.085,-.06,.455),(sx*.062,-.122,.36),(sx*.03,-.150,.25),(0,-.153,.17)],.0065,gr,t,4)
        s.badge=badge(t,V((0,-.158,.115)),SK['morrow'],rgb('16121C')); s.items={'mug':mug(s.wr['R'])}
    # ---------- pose ----------
    REST=dict(at=(0,0,0),turn=0,tip=(0,0),lean=(0,0,0),bob=0,head=(0,0,0),eyes=(0,0),lid=.0,low=0.,brow=(0,0),mouth='smile',squash=1.,hL='soft',hR='soft',aL=((-.27,-.02,.02),(-.4,.3,0),(0,-.1,-1),0),aR=((.27,-.02,.02),(.4,.3,0),(0,-.1,-1),0),fL=(-.085,0,0),fR=(.085,0,0),toeL=0,toeR=0,drop=0,badge=0,open=0)
    def pose(s,**k):
        p={**s.REST,**k}; s.p=p; s.root.location=p['at']; s.root.rotation_euler=(p['tip'][0],p['tip'][1],p['turn']); q=p['squash']; s.root.scale=(q**-.5,q**-.5,q)
        s.hips.location=(0,0,s.H+p['bob']); s.torso.rotation_euler=p['lean']; s.neck.rotation_euler=p['head']
        for k_ in 'LR':
            sx=-1 if k_=='L' else 1; ex,ez=p['eyes']; s.eye[k_].rotation_euler=(-ez,0,ex)
            ld=p['lid'] if not hasattr(p['lid'],'__len__') else p['lid'][0 if k_=='L' else 1]
            s.lid[k_].rotation_euler=(-1.12+1.62*ld-ez*.35,0,0); s.low[k_].rotation_euler=(1.05-.8*p['low'],0,0)
            b=s.brow[k_]; up,an=p['brow']; up=up if not hasattr(up,'__len__') else up[0 if k_=='L' else 1]; b.location.z=.385+up*.04; b.location.y=-HR[s.who][1]-.002+max(0,up)*.016; b.rotation_euler=(0,sx*an,0)
            w,hint,d,roll=p['a'+k_]; S=s.sh[k_]; W=V(w); r=s.ar; a=W-S; n=a.length; U=.215; F=.215; n2=min(n,(U+F)*.999); a.normalize(); W=S+a*n if n<=(U+F)*1.06 else S+a*(U+F)*1.06
            h=V(hint)-a*V(hint).dot(a); h.normalize(); x=(n2*n2+U*U-F*F)/(2*n2); hh=math.sqrt(max(0,U*U-x*x)); E=S+a*x+h*hh; dv=V(d).normalized(); B=W-dv*.05
            retube(s.arm[k_],[S+V((-sx*.05,0,.0)),S,S.lerp(E,.5),E.lerp(S,.14),E,E.lerp(B,.14),E.lerp(B,.5),B,W],[r[0]*.9,r[0],r[1],r[2]*1.04,r[2]*1.04,r[2],r[3],r[4],r[4]])
            e=s.wr[k_]; e.location=W; e.rotation_euler=(dv.to_track_quat('Z','Y')@Euler((0,0,roll)).to_quaternion()).to_euler()
            for kind,o in s.hand[k_].items(): o.hide_render=kind!=p['h'+k_]
            f=V(p['f'+k_]); H=V((sx*.085,.005,.02)); f=f-V((0,0,s.H+p['bob'])); s.foot[k_].location=f; toe=p['toe'+k_]; s.foot[k_].rotation_euler=toe if hasattr(toe,'__len__') else (toe,0,0); A=f+V((0,.02,.07)); d2=A-H; ln=d2.length; T=.52; kn=math.sqrt(max(0,(T/2)**2-(ln/2)**2)) if ln<T else 0; M=H.lerp(A,.5)+V((sx*kn*.25,-kn,0)); w_=1. if s.who=='kip' else .92
            retube(s.leg[k_],[H+V((-sx*.01,0,.05)),H,H.lerp(M,.5),M,M.lerp(A,.5),A.lerp(M,.12),A],[.108*w_,.106*w_,.096*w_,.090*w_,.086*w_,.086*w_,.088*w_])
        for n_,o in s.m.items():
            v=n_==p['mouth']; 
            for c in o.children: c.hide_render=not v
        if s.who=='kip': o=s.drop; dd=p['drop']; o.hide_render=dd<=0; o.location=(-.198,-.150,.43-.16*max(0,dd-1)); o.scale=(min(1,dd*1.0),)*3
        s.badge.rotation_euler=(p['badge'],0,0); return s
    def show(s,v=True):
        def go(o):
            for c in o.children: c.hide_render=not v; go(c)
        go(s.root)
        if v: s.pose(**s.p)
def cyl0(name,r,m,parent):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=48,v_segments=32,radius=r); me=D.meshes.new(name); bm.to_mesh(me); bm.free(); me.shade_smooth(); me.materials.append(m); return link(D.objects.new(name,me),parent)
def dome(name,r,th,m,parent,low=False):   # half a sphere, open towards the front when raised: the lid turns about X
    v=[];f=[];n=40;k=16
    for ring,(rr) in enumerate((r+th,r)):
        for j in range(k+1):
            t=(j/k)*pi/2
            for i in range(n): a=2*pi*i/n; v.append((rr*math.cos(a)*math.cos(t),rr*math.sin(a)*math.cos(t),(rr*math.sin(t))*(-1 if low else 1)))
    N=(k+1)*n
    for g in (0,N):
        for j in range(k):
            for i in range(n):
                q=(g+j*n+i,g+j*n+(i+1)%n,g+(j+1)*n+(i+1)%n,g+(j+1)*n+i); f.append(q if (g==0)!=low else q[::-1])
    for i in range(n): q=(i,N+i,N+(i+1)%n,(i+1)%n); f.append(q if not low else q[::-1])
    return mesh(name,v,f,m,parent)
def badge(t,at,sk,hr):
    b=empty('badge',t,at); cube('card',(0,0,-.0),(.034,.004,.046),mat('card',rgb('F4F1E8'),.3,coat=.6),b,.004); cyl('face',(0,-.0052,.010),.014,.002,mat('bf%d'%int(sk[0]*999),sk,.5),b,rot=(pi/2,0,0),bevel=0); cyl('fh',(0,-.0050,.017),.0145,.002,mat('bh%d'%int(hr[0]*999),hr,.5),b,rot=(pi/2,0,0),bevel=0)
    for i,w in enumerate((.022,.016)): cube('ln',(0,-.0045,-.018-.010*i),(w,.001,.002),mat('ink',rgb('1B2A38'),.5),b,0)
    cube('clip',(0,-.002,.047),(.008,.005,.009),mat('steel',(.6,.6,.62),.25,1),b,.003); return b
def papers(w):
    e=empty('papers',w,(0,-.026,.06)); r=np.random.RandomState(2)
    for i in range(7): cube('sheet',(r.normal()*.004,-.0045*i,.05+r.normal()*.004),(.095,.0018,.125),mat('paper',rgb('F3EFE4'),.75,noise=.03),e,.0008,rot=(0,r.normal()*.035,0))
    return e
def mug(w):
    e=empty('mug',w,(0,-.064,.085)); e.rotation_euler=(0,0,0); text('NO','NO',.040,mat('ink',rgb('1B2A38'),.5),e,(0,-.0465,.0),ex=.0022); c=mat('mugc',rgb('F1EEE6'),.16,coat=.8)
    sculpt('mug',lambda P: smin(smax(smax(np.sqrt(P[:,0]**2+P[:,1]**2)-.047,np.abs(P[:,2])-.055,.006),-smax(np.sqrt(P[:,0]**2+P[:,1]**2)-.040,-.045-P[:,2],.004),.004),smax(np.sqrt((np.sqrt((P[:,1]-.052)**2+(P[:,2]*.85)**2)-.030)**2+P[:,0]**2)-.0075,-(P[:,1]-.045),.002),.006),(-.06,-.06,-.07),(.06,.11,.07),.003,c,e)
    cyl('coffee',(0,0,.036),.040,.004,mat('coffee',rgb('2A1408'),.08,coat=.5),e,bevel=0)
    return e
