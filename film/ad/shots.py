# What happens in every shot. Each function builds its set and returns update(t): the state of everything t seconds into the shot.
from sets import *; import plan,json
from ragdoll import Ragdoll, MID; from mathutils import Euler
ss=lambda t,a,b: (lambda k: k*k*(3-2*k))(min(1,max(0,(t-a)/(b-a)))); lin=lambda t,a,b: min(1,max(0,(t-a)/(b-a))); io=lambda t,a,b: (lambda k: k**5*(k*(k*6-15)+10) if False else k*k*k*(k*(6*k-15)+10))(min(1,max(0,(t-a)/(b-a))))
back=lambda t,a,b: (lambda k: 1+2.7*(k-1)**3+1.7*(k-1)**2)(min(1,max(0,(t-a)/(b-a)))); mix=lambda a,b,k: a+(b-a)*k; mv=lambda a,b,k: V(a).lerp(V(b),k); two=lambda t: math.floor(t*12+.01)/12
def tw(a,b,k):
    if isinstance(a,(tuple,list,Vector)): return tuple(tw(x,y,k) for x,y in zip(a,b))
    return a+(b-a)*k
class Act:   # poses on a time line: (time, {what changes}, seconds it takes)
    def __init__(s,p,base,*keys): s.p=p; s.b={**p.REST,**base}; s.k=keys
    def at(s,t,**over):
        q=dict(s.b)
        for a,ch,d in s.k:
            if t<a: break
            k=back(t,a,a+d) if d<=.4 else ss(t,a,a+d)
            for n,v in ch.items(): q[n]=v if isinstance(v,str) else tw(q[n],v,k)
        q.update(over); s.p.pose(**q)
def blink(t,*at): return max([0]+[1-abs(t-a-.08)/.10 for a in at if abs(t-a-.08)<.10])
def _h(L): return [[s0,e0,L[i+1][2] if p=='HH' and i+1<len(L) else p] for i,(s0,e0,p) in enumerate(L)]      # an h already has the shape of the vowel after it
LIPS={k:_h(L) for k,L in json.load(open(os.path.dirname(os.path.abspath(__file__))+'/lips.json')).items()}      # from lips.py: which sound when
SHAPE=dict(AY=('grin','ee'),AE=('grin','grin'),EY=('talk','ee'),IY=('ee','ee'),IH=('ee','ee'),EH=('talk','talk'),AH=('talk','talk'),AO=('O','o'),OW=('O','oo'),UW=('oo','oo'),ER=('o','o'),W=('oo','oo'),R=('o','o'),M=('mm','mm'),B=('mm','mm'),P=('mm','mm'),F=('fv','fv'),V=('fv','fv'),S=('ee','ee'),Z=('ee','ee'),L=('talk','talk'),TH=('talk','talk'),DH=('talk','talk'))
COOL=dict(grin='talk',talk='tiny',ee='tiny',O='o',o='o',oo='oo',mm='flat',fv='tiny')      # Morrow does not open her mouth for just anyone
def say(shot,who,t,rest,*_):   # the mouth for the sound being made, held for two frames, a touch ahead of the voice
    for at,f,a,b,w,_c in dict((n,l) for n,_d,l in plan.S)[shot]:
        L=LIPS.get(os.path.basename(f)) if w==who else None; u=t-at+.03; v=u+1/12
        if not L or v<L[0][0] or u>L[-1][1]: continue
        best=(0,None)
        for s0,e0,p in L:
            o=min(v,e0)-max(u,s0)
            if o<=.012: continue
            k=o*(1.5 if p[:2] in('AY','AE','IY','IH','OW','UW','AO','AH','EH','EY','ER') else 6 if p in('M','B','P','F','V') and o>.025 else 1)
            if k>best[0]: best=(k,(p,((u+v)/2-s0)/(e0-s0)))
        m='mm' if not best[1] else SHAPE.get(best[1][0],('ee','ee'))[best[1][1]>.55]
        if not best[1] and rest in('O','worry'): return rest
        return COOL[m] if who=='M' else m
    return rest
KIP=dict(hL='grip',aL=((-.17,-.20,.13),(-.6,.2,-.2),(.55,-.15,.75),1.57),brow=(.15,-.10)); WAVE=lambda k: dict(hR='open',aR=((.36+.03*k,-.10,.60),(.6,.1,-.3),(.12+.32*k,-.05,1),1.57))
MOR=dict(hR='grip',aR=((.20,-.24,.28),(.5,.2,-.6),(-.1,-.5,.8),0),aL=((-.30,-.02,.04),(-.5,.3,0),(.1,-.1,-1),0),lid=.55,low=.2,brow=(-.45,0),mouth='flat'); SIP=dict(aR=((.075,-.265,.47),(.6,.1,-.5),(-.25,-.35,.8),0))
def rig(e,warm=1.,cool=1.,key=1.):
    area('key',(-2.5,-3.9,2.7),(0,0,1.0),1.3,150*key,(1,.84,.66),e); area('fill',(3.0,-3.8,1.6),(0,0,.9),2.2,42*cool,(.62,.78,1),e); area('room',(0,-.2,2.30),(0,.6,0),2.6,34*warm,(1,.80,.56),e); area('rimL',(-2.0,1.15,2.15),(-HX,0,1.3),.4,26,(1,.80,.6),e); area('rimR',(2.0,1.15,2.15),(HX,0,1.3),.4,26,(.62,.80,1),e)
class Sheets:   # papers in the air
    def __init__(s,p,n,seed=1):
        r=np.random.RandomState(seed); m=mat('paper2',rgb('F3EFE4'),.8,sss=.1); s.r=r.rand(n,8); s.o=[]
        for i in range(n):
            v=[((i_/4-.5)*.20,(j/2-.5)*.27,.018*math.sin(i_*1.2+i)) for j in range(3) for i_ in range(5)]; f=[(a+5*b,a+1+5*b,a+6+5*b,a+5+5*b) for b in range(2) for a in range(4)]; s.o.append(mesh('sheet',v,f,m,p))
def cam0(x=0,z=1.02,y=-6.2,lens=50,f=2.0): return dict(pos=(x,y,z+.18),to=(x,0,z),lens=lens,fstop=f)

def intro():
    s=office(); rig(s['e']); k=Person('kip',s['e']); c=camera(); L=s; a=Act(k,dict(at=(-HX,0,.01),mouth='smile',**KIP),(.95,dict(eyes=(.35,.1),head=(0,.05,.18)),.5),(1.75,dict(eyes=(-.1,-.05),head=(0,-.03,-.05)),.4),(2.9,dict(eyes=(0,0),head=(-.05,0,0)),.3),(3.2,dict(bob=.035,brow=(.55,-.12)),.25),(3.2,WAVE(0),.35),(5.7,dict(bob=0,brow=(.3,-.12)),.3))
    lights=[o for o in D.objects if o.type=='LIGHT' and o.name.split('.')[0] in('key','fill','room','rimL','rimR')]; E={o:o.data.energy for o in lights}
    def up(t):
        u=two(t); on=0 if t<.25 else (.7 if t<.33 else (.15 if t<.42 else 1)); s['lampL'].set(on); s['lampR'].set(on*(0 if t<.8 else 1)*.75); r=ss(t,.25,1.3)*(on>.1)
        for o in lights: o.data.energy=E[o]*(.02+.98*r)
        w=WAVE(math.sin((u-3.3)*11)) if 3.5<u<5.6 else {}; a.at(u,lid=blink(u,.75,2.3,4.6,5.8),mouth=say('intro','K',u,'smile'),drop=ss(u,2.3,2.7),**({'aR':w['aR']} if w else {}))
        q=io(t,.3,6.4); look(c,mv((-.45,-6.4,1.35),(-.72,-3.6,1.28),q),mv((-.45,0,1.0),(-.70,0,1.12),q),lens=50,fstop=1.8,focus=mv((-HX,-.2,1.2),(-HX,-.2,1.3),q)); s['snow'].set(t+3)
    return up
def lever():
    s=office(); rig(s['e'],key=.55); Act(Person('kip',s['e']),dict(at=(-HX,0,.01),**KIP)).at(0); c=camera(); g=area('sweep',(1,-1.4,1.2),(0,-.28,.6),.35,16,(1,.93,.8)); g2=area('kick',(-.8,.35,.9),(0,-.28,.5),.3,9,(.6,.8,1))
    def up(t):
        k=t/1.9; g.location=(mix(1.3,-.5,k),-1.35,1.15); g.rotation_euler=(V((0,-.28,.55))-g.location).to_track_quat('-Z','Y').to_euler(); look(c,mv((.62,-1.75,.36),(.42,-1.55,.98),ss(t,-.3,1.9)),mv((.06,-.28,.36),(.03,-.28,.74),ss(t,-.3,1.9)),lens=58,focus=(0,-.30,.62),fstop=1.7); s['snow'].set(t)
    return up
def glance():
    s=office(); rig(s['e']); k=Person('kip',s['e']); c=camera(); a=Act(k,dict(at=(-HX,0,.01),mouth='grin',drop=1,**KIP),(.45,dict(eyes=(.62,-.55)),.16),(.62,dict(head=(.14,.04,.26)),.35),(.95,dict(mouth='O',brow=(.8,-.2)),.1),(1.15,dict(eyes=(0,0),head=(-.04,.06,0),brow=(.9,-.25)),.25),(2.35,dict(brow=(.45,-.3)),.3))
    def up(t): u=two(t); a.at(u,lid=blink(u,.40,1.08,2.45),mouth=say('glance','K',u,'grin' if u<.45 or u>2.3 else ('smile' if u<.95 else 'O')),drop=1+.9*ss(u,1.6,2.8)); look(c,mv((-.66,-2.15,1.42),(-.70,-1.86,1.42),ss(t,0,2.8)),(-.78,0,1.33),lens=55,focus=(-HX,-.2,1.36),fstop=1.7); s['snow'].set(t+4)
    return up
def pull():
    s=office(); rig(s['e'],key=.7); Act(Person('kip',s['e']),dict(at=(-HX,0,.01),drop=1,**KIP)).at(0); c=camera(); h=Hand(s['e']); g=area('sweep',(.6,-1.4,1.2),(0,-.28,.6),.35,12,(1,.93,.8)); a=s['lever'].arm
    def up(t):
        k=-.10*ss(t,.10,.30)*(1-ss(t,.36,.40))-1.0*lin(t,.40,.52)**2; k+= .05*math.sin((t-.52)*60)*math.exp(-(t-.52)*14) if t>.52 else 0; s['lever'].set(k); bpy.context.view_layer.update(); hold(h,s['lever']); j=.012*math.exp(-(t-.52)*12)*math.sin(t*95) if t>.52 else 0
        look(c,(.12+j,-1.75,.90+j),(-.10+j,-.28,.62),lens=48,focus=(-.05,-.36,.72),fstop=2.2)
    return up
def hold(h,lv,fw=(-.80,.56,-.05)):   # the glove around the handle, the arm coming from the right and towards us
    M=lv.arm.matrix_world; p=M@V((0,0,.70)); h.e.location=p; ax=(M.to_3x3()@V((1,0,0))).normalized(); fw=V(fw).normalized(); up_=(M.to_3x3()@V((0,0,1))).normalized().lerp(V((0,0,1)),.45).normalized(); y=(-(fw)).normalized()
    z=(fw-up_*fw.dot(up_)).normalized(); x=up_; y=z.cross(x); R=Matrix((x,y,z)).transposed(); h.e.rotation_euler=R.to_euler(); h.h.location=(0,.055,-.115)
def open_():
    s=office(); rig(s['e']); k=Person('kip',s['e']); c=camera(); sh=Sheets(s['e'],7); up_=dict(aL=((-.42,-.1,.52),(-.6,.2,-.3),(-.3,-.1,1),1.57),aR=((.42,-.1,.52),(.6,.2,-.3),(.3,-.1,1),1.57),hL='open',hR='open')
    a=Act(k,dict(at=(-HX,0,.01),mouth='grin',drop=1,**KIP,**{}),(.24,dict(eyes=(0,-.75),head=(.22,0,0)),.12),(.42,dict(eyes=(0,0),head=(-.04,.08,0),brow=(.8,-.35)),.14),(.96,dict(brow=(1.1,-.4),eyes=(0,.1)),.08))
    def up(t):
        u=two(t); d=lin(t,.04,.16); s['L'].set(d+(.10*math.sin((t-.16)*26)*math.exp(-(t-.16)*6) if t>.16 else 0)); f=max(0,t-1.04); z=-4.9*f*f; ov=dict(at=(-HX,0,.01+z)); 
        if f>0: ov.update(squash=min(1.16,1+f*1.2),mouth='grin',**up_)
        else: ov.update(toeL=.35*math.sin(u*30)*(u>.2),toeR=-.35*math.sin(u*30)*(u>.2),mouth=say('open','K',u,'grin' if u<.24 or u>.42 else 'flat'))
        a.at(u if f==0 else t,lid=blink(u,.36),**ov)
        for i,o in enumerate(sh.o):
            r=sh.r[i]; q=max(0,t-1.08-.03*i); o.hide_render=q<=0; o.location=(-HX+(r[0]-.5)*.8+.12*math.sin(q*4+i),-.1+(r[1]-.5)*.5,.55+r[2]*.6+1.3*q*(1-q*1.05)*r[3]); o.rotation_euler=(r[4]*6+q*3*(r[5]-.3),r[6]*3+q*4,r[7]*6+q*2)
        j=.02*math.exp(-t*7)*math.sin(t*80); look(c,(-.45,-5.0+.25*t,1.18+j),(-.45,0,.92+j),lens=48,focus=(-HX,-.1,1.1),fstop=2.2); s['snow'].set(t+6)
    return up
def fly(z0=0,scale=1): pass
def frontlights(e):
    for i,(col) in enumerate(((1,.84,.66),(1,.80,.50),(1,.76,.62),(.90,.82,1),(.80,.90,1))): area('front%d'%i,(-1.8,-3.3,-i*FH+2.0),(0,0,-i*FH+.8),1.3,95 if i else 70,col,e)
def fall():
    e,s=tower(); frontlights(e); k=Person('kip',e); m=Person('morrow',e); c=camera(); city(None,-9.5,14,n=44,spread=24,emit=1.6,big=1.7); sh=Sheets(e,9,4); D_=plan.D['fall']; g=area('chase',(-1.6,-3,0),(-HX,0,0),.9,60,(1,.9,.78))
    zk=lambda t: -.5-2.0*t-.06*t*t   # steady, a little faster towards the end
    am=Act(m,dict(at=(.42,.32,-3*FH),**{**MOR,**SIP}),)
    K=[(i*FH-.5+.10)/2.06 for i in(1,2,3)]      # he clips the edge of each hole on the way
    kn=lambda t,a,f,w: math.exp(-(t-a)*f)*math.sin((t-a)*w) if t>a else 0.
    def path(t):
        side=.13*ss(t,.35,.95)-.27*ss(t,K[0]+.02,K[0]+.55)+.06*ss(t,K[1]+.02,K[1]+.5)+.08*ss(t,K[2],K[2]+.3)
        roll=.20*math.sin(t*4)*(1-ss(t,1.0,1.4))+pi*io(t,K[0]+.03,K[1]-.12)+pi*io(t,K[1]+.03,K[2]-.12)+.30*kn(t,K[0],5,15)-.34*kn(t,K[1],5,15)+.34*kn(t,K[2],4,14)
        return V((-HX+side*.8,.02*math.sin(t*5),zk(t)+MID+.10*sum(kn(t,a,6,11) for a in K))),.10*math.sin(t*3.1)+.22*sum(kn(t,a,5,12) for a in K),roll,.22*math.sin(t*2.2)
    def inside(t,x):      # hands and feet have to fit through the holes too
        for i in range(4):
            top=-i*FH
            if top-.34<x.z<top+.10: return V((max(-HX-.36,min(-HX+.36,x.x)),max(-.34,min(.34,x.y)),x.z))
        return x
    rag=Ragdoll(k,path,D_+.2,lambda t: 7.5+2.5*math.sin(t*23)+3*math.sin(t*9),inside=inside)
    def up(t):
        z=zk(t); u=t; v=math.sin(u*7+1); at,tip,_=rag.at(t); q=rag.limbs(t); shake=sum(kn(t,a,4.5,19) for a in K); lag=rag.at(max(0,t-.09))[1]
        k.pose(at=at,tip=(tip[0],tip[1]),turn=tip[2],lean=(.10*shake,-.35*(tip[1]-lag[1]),0),head=(-.08+.28*shake,-.55*(tip[1]-lag[1])+.10*v,.22*math.sin(u*3.1)),eyes=(.3*math.sin(u*3.1)+.35*shake,-.2*math.cos(tip[1])),brow=(1.0,-.45),lid=max(blink(u,2.05),*[1-abs(t-a-.07)/.09 if abs(t-a-.07)<.09 else 0 for a in K]),drop=1,mouth=say('fall','K',two(u),'O',('O','talk','grin','O','o')),hL='open',hR='open',badge=-1.2+.9*shake+.4*math.sin(u*10),**q)
        for i in range(4):
            for q in 'L': s[i][q].set(back(t,(i*FH-.5)/2.08-.42,(i*FH-.5)/2.08-.16) if i else 1)
        am.at(two(t),eyes=(-.45,max(-.5,min(.5,(z+1.3-(-3*FH+1.3))*.5))),head=(max(-.25,min(.25,-(z+1.3-(-3*FH+1.3))*.25)),0,-.35),lid=.45)
        for i,o in enumerate(sh.o):
            r=sh.r[i]; o.location=(-HX+(r[0]-.5)*1.1+.1*math.sin(t*5+i),-.1+(r[1]-.5)*.7,z+1.9+r[2]*1.6+.25*math.sin(t*3+i*2)); o.rotation_euler=(r[4]*6+t*5*(r[5]-.4),r[6]*3+t*6*(r[3]-.3),r[7]*6+t*3)
        zc=z+.88-.28*math.sin(t*1.5); g.location=(-1.9,-3.0,zc+1.2); g.rotation_euler=(V((-HX,0,zc))-g.location).to_track_quat('-Z','Y').to_euler(); sh_=.02*math.sin(t*31); look(c,(-.45+.35*math.sin(t*.9)+sh_,-5.0+.35*math.sin(t*1.2),zc+.15),(-.55,0,zc+sh_),roll=.05*math.sin(t*1.7),lens=36,focus=(-HX,-.1,zc),fstop=2.4)
    up.blur=[c,k.root,k.hips,k.torso,k.neck,*k.wr.values(),*k.foot.values()]+sh.o; return up
def land():
    b=basement(None,0); area('k',(-2.2,-3.2,2.2),(-HX,0,.4),1.1,95,(1,.86,.70)); area('f',(2.5,-3.2,1.4),(0,0,.5),1.8,36,(.6,.78,1)); beam('hole',(-HX,0,2.4),2.4,.40,.62,.10,(1,.88,.68)); spot('sp',(-HX,0,2.4),(-HX,0,0),160,.62,.5,(1,.88,.68),.2)
    k=Person('kip'); c=camera(); sh=Sheets(None,9,8); mt=[o for o in D.objects if o.name.startswith('mattress') and o.type=='EMPTY' and o.location.x<0][0]
    def body(t):
        h=t-.10; z=1.8-12*t if h<0 else 0; bz=.34*max(0,math.sin(min(pi,max(0,h-.06)*7.2))) if h>0 else z; sq=1-.30*math.exp(-h*7)*math.cos(h*17) if h>=0 else 1.1; y=.27*max(.45,1-1.5*max(0,1-sq)); fl=lambda a,w_: math.exp(-max(0,h)*a)*math.sin(max(0,h)*w_); ry=-pi/2+.05+.16*fl(3.5,11)
        return V((-HX+.62,-.02,y+.20+bz))+Euler((0,ry,.10*fl(3,8))).to_matrix()@V((0,0,MID)),0,ry,.10*fl(3,8)
    rag=Ragdoll(k,body,plan.D['land']+.2,lambda t: 16 if t<.1 else -9.8,drag=.7,floor=lambda t: .30 if t>.1 else -9,spring=(1.,5.),stand=dict(aL=(-.36,-.10,.30),aR=(.36,-.14,.30),fL=(-.13,-.02,.03),fR=(.13,-.02,.03)))
    def up(t):
        u=two(t); h=t-.10; z=1.8-12*t if h<0 else 0; sq=1-.30*math.exp(-h*7)*math.cos(h*17) if h>=0 else 1.1; bz=.34*max(0,math.sin(min(pi,max(0,h-.06)*7.2))) if h>0 else z; mt.scale=(1+.06*(1-sq),1,max(.45,1-1.5*max(0,1-sq))); y=.27*mt.scale.z
        q=rag.limbs(max(0,t)); wk=ss(u,1.0,1.25); q['aR']=tuple(tuple(x+(y-x)*wk for x,y in zip(m_,n_)) if hasattr(m_,'__len__') else m_+(n_-m_)*wk for m_,n_ in zip(q['aR'],((.30,-.30,.54),(.5,-.2,-.5),(.1,-.35,1),1.57+.3*math.sin(u*14)*(u>1)))); fl=lambda a,w_: math.exp(-max(0,h)*a)*math.sin(max(0,h)*w_)
        st=ss(h,.40,.95)      # then the legs come to rest, stretched out
        for n_,v_ in dict(fL=(-.14,-.10,.02),fR=(.13,-.02,.06),toeL=.5,toeR=.4).items(): q[n_]=tuple(x+(y_-x)*st for x,y_ in zip(q[n_],v_)) if hasattr(v_,'__len__') else q[n_]+(v_-q[n_])*st
        k.pose(at=(-HX+.62,-.02,y+.20+(z if h<0 else bz)),tip=(0,-pi/2+.05+.16*fl(3.5,11)),turn=.10*fl(3,8),squash=1,lean=(0,.18*fl(4,13),0),head=(-.05+.30*fl(4,15),-.10-.30*fl(3.5,12),.75-.45*fl(3,9)),eyes=(.35*fl(2.5,16),.35*fl(2.5,16+3)) if u<1.0 else (.25,.05),brow=(.7,-.35),lid=max(1-abs(h-.03)/.08 if abs(h-.03)<.08 else 0,blink(u,.80)),mouth='O' if u<.6 else ('worry' if u<1.0 else 'grin'),drop=1,hL='open',hR='open',**q)
        for i,o in enumerate(sh.o): r=sh.r[i]; q=max(0,t-.1); o.location=(-HX+(r[0]-.5)*1.8+.15*math.sin(q*3+i),-.2+(r[1]-.5)*1.0,2.5+r[2]*1.0-q*(1.0+r[3]*.6)); o.rotation_euler=(.5*math.sin(q*4+i),.6*math.sin(q*3+i*2),r[7]*6+q)
        j=.035*math.exp(-h*9)*math.sin(h*70) if h>0 else 0; look(c,(-.62,-3.15+.12*t,1.05+j),(-.72,0,.52+j),lens=44,focus=(-HX+.0,-.2,.5),fstop=2.2)
    return up
def title():
    e,s=tower(); frontlights(e); sg=Sign(e,FH+.22,size=.72); city(None,-9.5,26,n=60,spread=44,emit=1.3,big=2.2); city(None,-9,15,n=40,spread=34,seed=8,emit=1.2,big=1.25); sn=Snow(None,2600,(-12,-13,-11),(12,8,9),.022,glow=.5); area('moon',(-9,-12,12),(0,0,0),7,900,(.42,.58,1)); c=camera()
    ground=mat('snowg',(.70,.78,.95),.8,noise=.2,nscale=3); cube('g',(0,0,-4*FH-.6),(60,40,.3),ground,None,0); s[0]['L'].set(1); m=Person('morrow',e); Act(m,dict(at=(HX,0,.01),**MOR)).at(0)
    fl=lambda t,a: 0 if t<a else (1 if t<a+.05 else .1 if t<a+.13 else .9 if t<a+.17 else .2 if t<a+.24 else 1)
    def up(t):
        k=io(t,-.2,2.3); look(c,mv((4.2,-25,-6.0),(.5,-9.4,2.35),k)+V((-.18*max(0,t-1.8),0,0)),mv((0,0,-3.6),(0,0,3.05),k),lens=mix(34,40,k),focus=(0,-.6,2.5),fstop=1.4); sg.set(fl(t,1.55),fl(t,1.95)); sn.set(t+2)
    up.blur=[c]; return up
def mail():
    s=office(); rig(s['e'],key=.30,warm=.35,cool=.7); k=crt(s['e'],(0,-1.05,.55),0,1.0,'mail0'); m=D.materials[k['mat']]; cube('desk',(0,-1.05,.50),(1.0,.45,.05),wood(),s['e'],.012); prop('stationery_supplies',(.62,-1.0,.55),.4,.20,s['e']); prop('office_notepads',(-.62,-1.2,.55),.3,.03,s['e']); mg=mug(s['e']); mg.location=(-.55,-1.0,.61); mg.scale=(1.3,)*3; mg.rotation_euler=(0,0,.3); c=camera(); g=area('glow',(0,-1.9,.95),(0,-1.1,.8),.5,3.5,(1,.65,.25))
    K=Person('kip',s['e']); Act(K,dict(at=(-HX,0,.01),eyes=(.4,-.3),**KIP)).at(0)
    def up(t): n=2 if t<.30 else 3 if t<.75 else 4; screen(m,f'mail{n}'); q=io(t,-1.1,2.0); look(c,mv((1.05,-3.6,1.35),(.10,-2.45,.93),q)+V((-.03*t,.03*t,0)),mv((0,-1,.80),(0,-1.05,.855),q),lens=48,focus=(0,-1.14,.86),fstop=2.0); s['snow'].set(t+7)
    return up
def kip():
    s=office(); rig(s['e']); k=Person('kip',s['e']); c=camera(); Act(Person('morrow',s['e']),dict(at=(HX,0,.01),**MOR)).at(0); a=Act(k,dict(at=(-HX,0,.01),drop=1,mouth='grin',**KIP),(.05,dict(brow=(1,-.1),head=(-.10,0,0),bob=.03),.2),(.05,WAVE(.2),.3),(.95,dict(brow=(.5,-.6),head=(.12,.10,-.1),eyes=(-.1,.1),bob=-.01),.25),(.95,dict(aR=((.16,-.24,.30),(.6,.2,-.6),(-.35,-.3,.8),.4)),.3),(2.1,dict(brow=(1,-.15),head=(-.06,-.08,.08),eyes=(0,0),bob=.03),.2),(2.1,WAVE(-.2),.25),(3.05,dict(brow=(.6,-.7),head=(.10,.14,-.05),bob=-.02),.2))
    def up(t): u=two(t); a.at(u,lid=blink(u,.9,2.05,3.0,3.75),mouth=say('kip','K',u,'grin' if u<.2 else 'worry'),drop=1+.8*((u*.8)%1)*(u>1),turn=.03*math.sin(u*9)); look(c,mv((-.92,-2.65,1.30),(-.86,-2.25,1.34),ss(t,0,4.1)),(-.78,0,1.22),lens=52,focus=(-HX,-.2,1.34),fstop=1.7); s['snow'].set(t+9)
    return up
def back_():   # the lift brings Kip up again, next to somebody who never fell
    s=office(); rig(s['e']); c=camera(); k=Person('kip',s['e']); m=Person('morrow',s['e']); lift=cube('lift',(-HX,0,-.03),(.33,.26,.025),mat('liftm',rgb('3B4450'),.35,.8),s['e'],.004); s['L'].set(1)
    a=Act(k,dict(at=(-HX,0,.01),drop=1,mouth='smile',eyes=(0,0),brow=(.9,-.3),head=(-.04,0,.0),**{x:v for x,v in KIP.items() if x!='brow'}),(1.15,dict(head=(.03,.05,.05),bob=.02),.2),(1.9,dict(eyes=(.58,0),head=(0,.05,.42)),.25),(2.6,dict(brow=(1.1,-.35)),.2)); b=Act(m,dict(at=(HX,0,.01),**{**MOR,**SIP}),(1.0,dict(aR=MOR['aR']),.3),(1.45,dict(eyes=(-.55,0),head=(0,0,-.22)),.25),(2.75,dict(eyes=(0,.25),head=(0,0,0)),.25))
    def up(t):
        u=two(t); z=-2.05*(1-back(t,.05,1.0)); lift.location=(-HX,0,-.03+min(0,z)); a.at(u,at=(-HX,0,.01+z),lid=blink(u,.75,1.7,3.0),mouth='grin' if u<1.9 else 'O' if u<2.7 else 'worry',drop=1+.8*((u*.8)%1)); b.at(u,lid=max(.52,blink(u,1.4,2.7)),mouth='flat')
        q=io(t,.9,2.6); look(c,mv((-.70,-3.5,1.22),(.0,-4.6,1.22),q),mv((-.72,0,1.02),(0,0,1.02),q),lens=50,focus=(0,-.2,1.2),fstop=2.6); s['snow'].set(t+8)
    return up
def morrow():
    s=office(); rig(s['e']); m=Person('morrow',s['e']); c=camera(); Act(Person('kip',s['e']),dict(at=(-HX,0,.01),drop=1,eyes=(.5,0),head=(0,0,.4),**KIP)).at(0); a=Act(m,dict(at=(HX,0,.01),**{**MOR,**SIP}),(1.0,dict(aR=MOR['aR'],eyes=(0,.25)),.3),(1.75,dict(eyes=(-.45,.0),head=(0,0,-.10)),.2),(2.45,dict(eyes=(0,0),head=(0,0,0)),.2),(4.05,dict(aR=SIP['aR'],head=(.03,0,0)),.5))
    def up(t): u=two(t); a.at(u,lid=max(.52,blink(u,.62,2.42,3.95)),mouth=say('morrow','M',u,'flat')); look(c,mv((.70,-2.35,1.34),(.72,-2.20,1.34),ss(t,0,4.8)),(.78,0,1.27),lens=55,focus=(HX,-.2,1.34),fstop=1.7); s['snow'].set(t+11)
    return up
def phone_():
    s=office(); rig(s['e']); f0=224; base=ROOT+'/film/frames/ui-phone/%04d.jpg'; ph=phone(s['e'],(0,-.42,0),1.62,base%f0); pm=D.materials[ph['mat']]; s['lever'].e.location=(0,-.20,0); s['lever'].e.scale=(.001,)*3; ph0=ph.location.copy(); k=Person('kip',s['e']); m=Person('morrow',s['e']); c=camera(); al=[o for o in D.objects if o.type=='LIGHT']; E={o:o.data.energy for o in al}
    a=Act(k,dict(at=(-HX,0,.01),turn=.25,drop=1,mouth='grin',eyes=(.6,0),head=(0,0,.35),**KIP),(1.55,dict(brow=(1.1,-.3),head=(.05,.05,.5)),.15),(4.0,dict(eyes=(.65,-.4)),.3),(6.15,dict(eyes=(.62,.0),head=(0,.04,.42),brow=(1.1,-.3)),.15),(6.75,dict(eyes=(.55,-.75),head=(.12,.04,.40)),.15),(7.35,dict(eyes=(0,0),head=(0,0,0),brow=(.15,-.10)),.2)); b=Act(m,dict(at=(HX,0,.01),turn=-.2,**{**MOR,'eyes':(-.55,0),'head':(0,0,-.35)}),(3.9,dict(head=(.22,0,-.2),eyes=(-.1,-.75),lid=.35),.3),(5.75,dict(head=(0,0,-.05),eyes=(-.05,0),lid=.55),.25))
    def up(t):
        u=two(t); i=round(np.interp(t,[0,1.5,2.05,3.5,6.05,7.9],[f0,290,326,329,537,592])); i=min(619,i); g=f'tapA{int((t-1.20)*24)}' if 1.20<=t<1.5 else f'tapB{int((t-2.70)*24)}' if 2.70<=t<3.5 else None; g=g or (f'why{i}' if 291<=i<=329 else None); screen(pm,ROOT+f'/film/frames/ui-tap/{g}.jpg' if g else base%i); a.at(u,lid=blink(u,.8,2.6,4.6),mouth='grin' if u<1.55 else 'O' if u<4.4 else 'worry' if u<6.2 else 'O' if u<7.1 else 'worry'); g3=max(0,t-6.34); drp=-4.9*g3*g3*1.1; s['R'].set(lin(t,6.24,6.35)+(.08*math.sin((t-6.35)*26)*math.exp(-(t-6.35)*5) if t>6.35 else 0)); s['lever'].e.scale=(1,)*3 if t>5.3 else (.001,)*3; hg=max(0,t-6.95); ph.location=ph0+V((0,0,3.2*hg*hg*(1+hg)-.05*math.sin(min(1,hg/.18)*pi)*(hg<.18))); b.at(u,at=(HX,0,.01+(drp if g3>0 else 0)),lid=max(.35 if 4.0<u<5.7 else .55,blink(u,5.70)))
        dark=1
        for o in al: o.data.energy=E[o]*dark
        for q in ('lampL','lampR'): s[q].set(dark)
        pm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.80*dark; q=io(t,3.65,5.1); zz=.86-.46*io(t,.65,1.15); look(c,mv((.03,-2.08-.012*t,zz),(-.10+.05*(t-5.0),-4.45,1.08),q),mv((0,-.47,zz),(0,-.2,.97),q),lens=50,focus=(0,-.47,1.0),fstop=mix(5.6,2.6,q)); s['snow'].set(t+13)
    return up

def clone():   # practice floor: the survivor is copied, and the copy heard "Too cold"
    s=office(); rig(s['e']); c=camera(); k=Person('kip',s['e']); b=Person('kip',s['e']); al=[o for o in D.objects if o.type=='LIGHT']; E={o:o.data.energy for o in al}
    wool=mat('scarf',rgb('F0AE22'),.95,tex='wool_boucle',scale=6,bump=1.0,tint=.35,sheen=.6)
    for r,z,w,x in((.128,.452,.040,0),(.118,.500,.038,.4)): tube('scarf',[((r+.012*math.sin(3*i+x))*math.cos(i*pi/6),-.012+(r*.92)*math.sin(i*pi/6),z+.010*math.sin(i*1.3+x)) for i in range(12)],w,wool,b.torso,8,True)
    tl=empty('tail',b.torso,(.085,-.150,.43)); cube('tail',(0,-.012,-.12),(.047,.019,.13),wool,tl,.017,5,uv=True); [cyl('fringe',(-.036+.018*i,-.012,-.262),.0065,.034,wool,tl) for i in range(5)]
    pp=empty('note',b.items['papers'],(-.012,.0075,.104)); pp.rotation_euler=(0,0,pi); cube('sticky',(0,0,0),(.078,.0012,.072),mat('sticky',rgb('FFD23F'),.7,emit=.05),pp,.0006); ink=mat('ink2',rgb('1B2A38'),.6); text('t1','TOO',.062,ink,pp,(0,-.0022,.030),ex=.0006); text('t2','COLD',.062,ink,pp,(0,-.0022,-.030),ex=.0006)
    lift=cube('lift',(HX,0,-.03),(.33,.26,.025),mat('liftm',rgb('3B4450'),.35,.8),s['e'],.004); s['R'].set(1)
    A=Act(k,dict(at=(-HX,0,.01),drop=1,mouth='smile',eyes=(0,0),**KIP),(.75,dict(eyes=(.5,-.35),head=(.08,.04,.40)),.25),(1.55,dict(eyes=(.55,0),head=(0,.05,.42)),.35),(3.0,dict(eyes=(0,0),head=(0,0,0),brow=(.9,-.3)),.2),(4.0,dict(eyes=(.55,.02),head=(0,.04,.40)),.2),(6.0,dict(eyes=(.62,.0),lean=(0,-.06,0),brow=(1.05,-.35)),.2),(7.75,dict(eyes=(0,0),head=(0,0,.05),lean=(0,0,0)),.2))
    B=Act(b,dict(drop=0,mouth='grin',eyes=(0,0),**{**KIP,'brow':(.5,-.1)}),(4.0,dict(head=(-.04,0,0)),.2),(5.75,dict(eyes=(-.55,.0),head=(0,-.07,-.42),lean=(0,-.10,0)),.25),(6.75,dict(head=(0,-.16,-.36)),.25),(7.8,dict(eyes=(-.2,0),head=(0,-.12,-.12)),.3))
    def up(real):
        t=real if real<2.6 else 2.6+(real-2.6)*1.4/2.9 if real<5.5 else real-1.5      # they stand still while the narrator explains
        v=two(real); u=two(t); r=back(u,.95,1.95); z=-2.05*(1-r); st=io(u,5.55,6.15); hop=.05*abs(math.sin(st*pi*2)); lift.location=(HX,0,-.03+min(0,z)); dark=1 if t<9.72 else 0
        A.at(u,lid=blink(v,.6,2.4,4.4,6.7,9.1,10.2),mouth='smile' if u<1.7 else 'O' if u<2.5 else 'worry' if u<7.8 else 'smile')
        w=WAVE(math.sin((u-4)*11))['aR'] if 4.1<u<5.6 else None; hug=ss(u,6.0,6.3); q=dict(at=(HX-.62*st,-.02*st,.01+z+hop),lid=blink(v,2.7,4.8,6.4,8.4,10.1),mouth=say('clone','C',v,'smile' if v<5.5 else 'grin'),bob=.03*math.sin(u*9)*(4<u<5.6))
        if w: q.update(hR='open',aR=w)
        B.at(u,**q)
        for o in al: o.data.energy=E[o]*dark
        for n in('lampL','lampR'): s[n].set(dark)
        g=io(t,1.9,3.6); h=io(t,5.4,6.8); look(c,mv(mv((-.10,-4.9,1.20),(.10,-3.55,1.24),g),(-.42,-3.05,1.28),h),mv(mv((-.06,0,.98),(.10,0,1.08),g),(-.36,0,1.14),h),lens=50,focus=(0,-.2,1.2),fstop=2.8); s['snow'].set(real+17)
    return up

def real(key=.42):
    s=office(); rig(s['e'],key=key,warm=.10,cool=.8); s['A']=Machine(s['e'],(-1.86,-.02,0),'A'); s['B']=Machine(s['e'],(1.86,-.02,0),'B',(.25,.65,1)); s['pA']=Person('morrow',s['e']); s['pB']=Person('kip',s['e'])
    for n in 'AB': ct=carton(s['p'+n].neck,n); ct.location=(0,-.01,-.050); s['c'+n]=ct
    cb=mat('cable',rgb('E8551B'),.45,coat=.2); s['wA']=tube('cable',[(0,0,0)]*9,.017,cb,s['e'],5); s['wB']=tube('cable',[(0,0,0)]*9,.017,cb,s['e'],5); area('floorglow',(0,-2.8,.4),(0,0,.5),1.4,8,(.4,.6,1),s['e']); return s
def cable(o,a,b,slack,sx,lie=True):   # from the intern's back to the machine, resting on the floor in between
    a,b=V(a),V(b); p=[]
    for i in range(9):
        k=i/8; q=a.lerp(b,k); sag=4*k*(1-k); z=mix(q.z,.02,min(1,sag*1.25)*slack) if lie else q.z; p.append((q.x,q.y-.28*sag*slack*math.sin(k*pi*2+.4),max(z,.018) if lie else z))
    retube(o,p)
BOX=dict(hL='soft',hR='soft',mouth='smile')
def boxes(s,t,A={},B={}):
    s['pA'].pose(**{**dict(at=(-HX,0,.01),**{**MOR,'lid':.45}),**A}); s['pB'].pose(**{**dict(at=(HX,0,.01),brow=(.4,-.3),**BOX),**B}); s['A'].set(t); s['B'].set(t)
def thursday():
    s=real(); c=camera(); al=[o for o in D.objects if o.type=='LIGHT' and not o.name.startswith(('spot','glow'))]; E={o:o.data.energy for o in al}; [k.set(0) for k in(s['L'],s['R'])]
    cable(s['wA'],(-HX-.05,.16,.72),(-1.62,.05,.30),1,-1); cable(s['wB'],(HX+.05,.16,.72),(1.62,.05,.30),1,1)
    def up(t):
        u=two(t); l=1. if t>.22 else 0; r=1. if t>.62 else 0; s['lampL'].set(l); s['lampR'].set(r); amb=.03+.97*ss(t,.7,1.5)
        for o in al: o.data.energy=E[o]*amb
        boxes(s,u+3,dict(eyes=(.55*ss(u,4.3,4.5),0),head=(0,0,.12*math.sin(u*1.2)+.35*ss(u,4.3,4.6)),lid=max(.45,blink(u,1.6))),dict(eyes=(.5*math.sin(u*2.4),0),head=(0,.05*math.sin(u*3),.22*math.sin(u*2.4)),lid=blink(u,1.2,2.6,4.6),**(dict(hR='open',aR=WAVE(math.sin(u*12))['aR'],bob=.02*abs(math.sin(u*9))) if 4.0<u<5.6 else {})))
        for n,v in(('A',l),('B',r)): s[n].set(u+3,.15+.85*v*(ss(t,.9,1.1)))
        look(c,mv((0,-6.6,1.05),(0,-5.2,1.12),ss(t,-.6,6.9)),(0,0,.98),lens=45,focus=(0,-.1,1.2),fstop=2.2); s['snow'].set(t+20)
    return up
def machine():
    s=real(); c=camera(); s['lampL'].set(1); cable(s['wA'],(-HX-.05,.16,.72),(-1.62,.05,.30),1,-1); cable(s['wB'],(HX+.05,.16,.72),(1.62,.05,.30),1,1); area('lab',(2.2,-1.9,1.3),(1.86,-.2,.4),.5,9,(1,.86,.7))
    def up(t): u=two(t); boxes(s,u+9,{},dict(eyes=(.55,-.3),head=(.05,0,.45),lid=blink(u,1.3))); q=io(t,-.1,1.75); look(c,mv((.62,-2.5,1.42),(1.62,-1.95,.58),q)+V((.02*t,.03*t,0)),mv((HX,0,1.30),(1.80,-.1,.44),q),lens=mix(48,50,q),focus=mv((HX,-.28,1.35),(1.86,-.26,.35),q),fstop=2.0); s['snow'].set(t+24)
    return up
P0=2.75
def drop():
    s=real(.5); c=camera(); h=Hand(s['e']); s['lampL'].set(1); cable(s['wA'],(-HX-.05,.16,.72),(-1.62,.05,.30),1,-1); mach=s['B'].e; al=[s['lampR']]
    def up(t):
        u=two(t); en=io(t,1.2,2.1); f=max(0,t-P0-.10); g=max(0,f-.22); k=.10*-ss(t,P0-.35,P0-.15)*(t<P0)+1.0*lin(t,P0-.02,P0+.09)**2; s['lever'].set(k); bpy.context.view_layer.update(); hold(h,s['lever'],(-.80,.60,-.02)); out=(1-en)+ss(t,P0+.7,P0+1.4); h.e.location+=V((2.1,-1.4,-.1))*out; h.e.scale=(1,1,1)
        s['R'].set(lin(t,P0+.06,P0+.17)+(.08*math.sin((t-P0-.17)*26)*math.exp(-(t-P0-.17)*5) if t>P0+.17 else 0)); z=-4.9*g*g*1.1
        lookL=ss(t,P0+2.0,P0+2.3); back_=ss(t,P0+2.7,P0+2.95); B=dict(at=(HX,0,.01+z),eyes=(-.3,-.4) if t<P0 else (0,.3),head=(.1,0,-.3) if P0-.9<t<P0 else (0,0,0),lid=blink(u,.8,2.0))
        if g>0: B.update(hL='open',hR='open',aL=((-.42,-.1,.50),(-.6,.2,-.3),(-.3,-.1,1),1.57),aR=((.42,-.1,.50),(.6,.2,-.3),(.3,-.1,1),1.57),squash=min(1.14,1+g))
        elif f>0: B.update(eyes=(0,-.7),head=(.25,0,0))
        A_=dict(lid=max(.45,blink(u,1.5,P0+.35,P0+2.6)),eyes=(.6*lookL*(1-back_),-.45*lookL*(1-back_)),head=(.14*lookL*(1-back_),0,.55*lookL*(1-back_)))
        boxes(s,u+12,A_,B); T1=P0+.10+.22+.52; m=max(0,t-T1); x=1.86-min(.80,1.3*m*m+.3*m); over=max(0,1.86-x-.42)/.38; mz=0; ti=0
        if over>=1: q=m-(-.3+math.sqrt(.09+4*1.3*.80))/2.6; mz=-5.5*q*q-1.2*q; ti=1
        mach.location=(x,-.02,-.22*over**2+mz); mach.rotation_euler=(0,-(.85*over**1.5+ti*max(0,-mz)*.25),0); mach.location.y=-.02+.02*math.sin(m*60)*(0<m<.6)
        cut=1-lin(t,T1+.75,T1+.90); s['B'].set(u+12,cut if t<T1 or int(t*24)%2 else cut*.4); on=1 if t<T1+.62 else (.2+.6*(int(t*24)%3==0) if t<T1+.85 else .0); s['lampR'].set(on)
        a=V((HX+.05,.16,.72+z)); b=mach.matrix_basis@V((-.24,.07,.30)); 
        if g<=0: cable(s['wB'],a,b,1,1)
        else:
            sl=max(0,1-g/.50); e_=V((HX+HW-.03,.12,.02)); pts=[]
            if a.z>.1: cable(s['wB'],a,b,sl,1)
            elif over<.6:
                for i in range(9): k_=i/8; pts.append(a.lerp(e_,k_/.5) if k_<=.5 else e_.lerp(b,(k_-.5)/.5)+V((0,-.22*sl*math.sin((k_-.5)*2*pi),.0)))
                retube(s['wB'],pts)
            else: retube(s['wB'],[a.lerp(b,i/8) for i in range(9)])
        im=lambda t0,a_: a_*math.exp(-(t-t0)*8)*math.sin((t-t0)*75) if t>t0 else 0; j=im(P0+.12,.02)+im(T1,.012)+im(T1+1.5,.035); look(c,mv((.05,-5.7,1.10+j),(.30,-5.05,1.06+j),ss(t,-.3,6.3)),(mix(0,.25,ss(t,-.3,6.3)),0,.92+j),lens=45,focus=(HX*.6,-.1,1.0),fstop=2.6); s['snow'].set(t+30)
    up.blur=[c,s['pB'].root,mach]; return up
def gone():
    s=office(); rig(s['e'],key=.16,warm=.08,cool=.5); s['lampR'].set(.0); s['lampL'].set(.7); k=crt(s['e'],(0,-1.05,.55),0,1.0,'gone0','CFC9B6',2.2); m=D.materials[k['mat']]; cube('desk',(0,-1.05,.50),(1.0,.45,.05),wood(),s['e'],.012); prop('office_notepads',(-.62,-1.2,.55),.3,.03,s['e']); c=camera(); s['R'].set(1); g=area('glow',(0,-1.9,.95),(0,-1.1,.8),.5,1.6,(.4,1,.6))
    def up(t): n=0 if t<.55 else 1 if t<1.05 else 2 if t<1.75 else 3 if t<3.3 else 4; screen(m,f'gone{n}'); z=(.16 if t>=1.75 else 0)+(.16 if t>=3.3 else 0); look(c,(0,-2.62+z+.03*t,.90),(0,-1.05,.862),lens=48,focus=(0,-1.14,.86),fstop=2.2); s['snow'].set(t+36)
    return up
class Confetti:
    def __init__(s,p,n,at,seed=3):
        r=np.random.RandomState(seed); s.r=r.rand(n,9); s.at=at; ms=[mat('cf%d'%i,rgb(h),.4,coat=.3) for i,h in enumerate(('FF4B12','F2B632','2FA58E','F3EFE4','D2614C'))]; s.o=[mesh('cf',[(-.022,-.013,0),(.022,-.013,0),(.022,.013,0),(-.022,.013,0)],[(0,1,2,3)],ms[i%5],p,False) for i in range(n)]
    def set(s,t):
        for o,r in zip(s.o,s.r):
            o.hide_render=t<=0
            if t<=0: continue
            a=r[0]*6.28; v=.35+1.0*r[1]; d=1-math.exp(-t*2.6); up=1.5+1.5*r[2]; z=s.at[2]+up*d*.52-(.16+.30*r[3])*t*t*(1 if t<1 else 1/t); o.location=(s.at[0]+math.cos(a)*v*d+.05*math.sin(t*5+a),s.at[1]+math.sin(a)*v*d*.5,max(.012,z)); o.rotation_euler=(r[4]*6+t*(4+6*r[5]),r[6]*6+t*(3+5*r[7]),a) if z>.02 else (0,0,a)
def job():
    s=real(.75); rig2=area('hero',(-1.6,-3.0,2.2),(-HX,0,1.2),.7,40,(1,.88,.72)); c=camera(); s['lampR'].set(0); s['R'].set(1); s['B'].e.location=(0,0,-20); s['pB'].root.location=(0,0,-20); s['wB'].location=(0,0,-20); cable(s['wA'],(-HX-.05,.16,.72),(-1.62,.05,.30),1,-1); cf=Confetti(s['e'],60,(-HX+.1,-.25,1.35)); a=Act(s['pA'],dict(at=(-HX,0,.01),**{**MOR,'lid':.55}),(2.75,dict(eyes=(.15,.35)),.2),(3.3,dict(eyes=(0,0)),.25),(4.15,SIP,.45)); ct=s['cA']
    def up(t):
        u=two(t); k=io(t,1.0,1.75); ct.location=(0,-.01,-.050+1.5*k); ct.rotation_euler=(0,.10*math.sin(t*5)*k,.25*k); a.at(u,lid=max(.55,blink(u,1.75,3.45)),mouth=say('job','M',u,'flat')); s['A'].set(u+20); cf.set(t-2.62); q=ss(t,.2,5.2); look(c,mv((-.55,-3.55,1.28),(-.72,-2.5,1.34),q),mv((-.72,0,1.10),(-.78,0,1.24),q),lens=50,focus=(-HX,-.22,1.34),fstop=2.0); s['snow'].set(t+42)
    return up
def boss():
    e_,fl=tower(); s=fl[0]; frontlights(e_); D.objects.remove(D.objects['front0']); [fl[i]['L'].set(1) for i in range(1,4)]; rig(s['e'],key=.8,warm=.6); city(s['e'],0,8); s['snow']=Snow(s['e'],260,(-2.5,1.6,-.5),(2.5,5.5,3.5),.014); m=Person('morrow',s['e']); c=camera(); lv=s['lever']; a=Act(m,dict(at=(.44,.06,.01),turn=-.56,**{**MOR,'eyes':(-.10,.04),'brow':((-.45,-.45),0),'hR':'soft','aR':((.31,-.02,.04),(.5,.3,0),(-.1,-.1,-1),0)}),(2.45,dict(eyes=(-.15,-.75),lid=.35),.18),(2.95,dict(eyes=(-.10,.04),lid=.5),.2),(3.05,dict(brow=((-.45,.35),0),mouth='smirk'),.2)); m.items['mug'].scale=(.001,)*3
    def up(t):
        k=-1.0*lin(t,3.42,3.53)**2-.08*ss(t,3.15,3.35)*(t<3.42); lv.set(k); bpy.context.view_layer.update(); p=lv.arm.matrix_world@V((0,0,.80)); M=m.torso.matrix_world.inverted(); w=M@(p+V((.045,.10,-.01))); d=(M.to_3x3()@V((-.45,-.80,.10))); u=two(t)
        a.at(u,lid=max(.35 if 2.5<u<2.95 else .52,blink(u,1.0,2.4)),hL='grip',aL=(tuple(w),(-.7,.5,-.2),tuple(d),-1.57),mouth='smirk' if u>3.05 else 'flat')
        s['L'].set(lin(t,3.50,3.62)); f=max(0,t-3.95); dn=io(t,3.45,3.95); z=1.42-4.9*f*f*1.4; q=ss(t,0,3.3); eye=mv((-1.20,-2.15,1.36),(-1.05,-1.72,1.36),q); eye=mv(eye,(-HX,-.02,1.42),io(t,3.4,3.9)); eye.z=z if f>0 else eye.z; to=mv((.16,.1,1.05),(.18,.1,1.09),q); to=mv(to,(-HX,.03,-9),dn**.35 if dn>0 else 0) if dn<1 else V((-HX,.03+0,-9)); j=.015*math.exp(-(t-3.55)*9)*math.sin(t*90) if t>3.55 else 0
        dirv=(mv((.16,.1,1.05),(.18,.1,1.09),q)-eye).normalized(); dirv=dirv.slerp(V((0,.05,-1)).normalized(),dn); look(c,eye+V((j,0,j)),eye+dirv*2,lens=mix(42,24,dn),focus=mix(2.3,3.5,dn),fstop=2.0); s['snow'].set(t+50)
    up.blur=[c]; return up
def plunge():
    e,s=tower(); frontlights(e); c=camera()
    for i in range(4): s[i]['L'].set(1)
    def up(t): z=.45-4.5*t-1.7*t*t; z=max(z,-4*FH+.42); look(c,(-HX+.02*math.sin(t*20),-.02+.02*math.cos(t*17),z),(-HX,.05,z-5),roll=1.1*ss(t,0,1.6),lens=22,focus=2.6,fstop=4)
    up.blur=[c]; return up
def end():   # on our back on the mattress, looking up the shaft
    e,s=tower(); frontlights(e); [D.objects.remove(o) for o in list(D.objects) if o.name=='front4']; [setattr(o.data,'energy',5) for o in D.objects if o.type=='LIGHT' and o.parent==s[4]['e']]; c=camera(); [s[i][q].set(1) for i in range(4) for q in 'L']; k=Person('kip'); b=Person('kip'); ct=carton(b.neck,'B'); ct.location=(0,-.01,-.05); zb=-4*FH; area('face',(-HX-.9,-1.2,zb+.55),(-HX,.3,zb+1.3),.9,26,(1,.84,.66)); area('face2',(-HX+1.5,-.8,zb+.4),(-HX+.3,.3,zb+1.3),.7,16,(.6,.78,1)); sh=Sheets(None,8,12)
    K=Act(k,dict(mouth='grin',drop=1,**KIP),(.75,dict(brow=(1,-.1)),.2)); B=Act(b,dict(brow=(.5,-.2)))
    def up(t):   # they stand at our feet and bend over us, so their faces are the right way up
        u=two(t); i1=back(u,.30,.70); i2=back(u,2.0,2.45); w=WAVE(math.sin(u*10) if .9<u<3.2 else .2)
        K.at(u,at=(-HX-.52,1.10-.24*i1,zb),tip=(.02+.42*i1,.10),lid=blink(u,.8,2.4,4.2,5.9,7.4),mouth=say('end','K',u,'grin'),head=(.42,.05*math.sin(u*2),.16+.05*math.sin(u*3)),eyes=(.16,-.62),hL='soft',aL=((-.27,-.02,.02),(-.4,.3,0),(0,-.1,-1),0),aR=((.40,-.02,.40),*w['aR'][1:]),hR='open')
        B.at(u,at=(-HX+.57,1.12-.22*i2,zb),tip=(.02+.42*i2,-.10),lid=blink(u,2.6,4.9),eyes=(-.15+.25*math.sin(u*1.7),-.60),head=(.42,0,-.12+.08*math.sin(u*1.7)))
        for i,o in enumerate(sh.o): r=sh.r[i]; o.location=(-HX+(r[0]-.5)*.9,(r[1]-.5)*.8-.15,zb+2.2+(r[2]*6+1.5-t*.55)%6); o.rotation_euler=(r[4]*6+t*(r[5]-.3)*2,r[6]*3+t*1.2*(r[3]-.3),r[7]*6)
        look(c,(-HX,0,zb+.30),(-HX,.1,zb+9),lens=19,focus=1.05,fstop=2.6); F=V((.012*math.sin(t*.8),.05+.01*math.cos(t*.6),1)).normalized(); R_=V((1,0,0)); U_=R_.cross(F)*1; U_=-U_ if U_.y>0 else U_; R_=F.cross(U_); c.rotation_euler=Matrix((R_,U_,-F)).transposed().to_euler()
    return up
SHOTS=dict(back=back_,intro=intro,lever=lever,glance=glance,pull=pull,open=open_,fall=fall,land=land,title=title,mail=mail,kip=kip,morrow=morrow,phone=phone_,clone=clone,thursday=thursday,machine=machine,drop=drop,gone=gone,job=job,boss=boss,plunge=plunge,end=end)
