# What happens in the three drawn shots, as a function of time. Read by the 3D side (set.py) and by the painter (paint.py).
# World: 1 unit = 100 px of the game's building, x to the right, y into the picture, z up; z=0 is the floor the interns stand on.
import math,random
FPS=60; W,H=2880,1620
LX,RX,LY=-.97,.97,.5; BED=-15.6+.36
FL=[-.03,-3.25+.0,-6.05,-8.85,-11.65,-15.59]
# --- cues, in seconds -------------------------------------------------------------------------------------------
A=dict(this=.15,hi=2.62,lever=3.42,open=3.5,go=3.78,land=6.0,was=6.75,out=8.25,title=9.0,back=13.55,end=14.35)
B=dict(drop=.75,look=1.05,end=3.6)
C=dict(watched=.2,down=2.3,lever=5.55,open=5.62,go=5.75,land=7.15,up=7.3,visit=7.55,mine=9.75,box=10.85,end=11.25)
def length(n): return round({'a':A,'b':B,'c':C}[n]['end']*FPS)
clamp=lambda x,a=0,b=1: max(a,min(b,x))
def ss(t,a,b): x=clamp((t-a)/(b-a)); return x*x*(3-2*x)
def s5(t,a,b): x=clamp((t-a)/(b-a)); return x*x*x*(x*(6*x-15)+10)
def out(t,a,b,p=3): return 1-(1-clamp((t-a)/(b-a)))**p
mix=lambda a,b,k: a+(b-a)*k
mixv=lambda a,b,k: tuple(mix(x,y,k) for x,y in zip(a,b))
def pop(t,a,d=.32):  # 0 -> 1 with a little overshoot
    x=clamp((t-a)/d); return 0 if x<=0 else 1+2.4*(x-1)**3+1.4*(x-1)**2
def shake(t,a,amp,d=.45):
    if t<a or t>a+d: return 0,0
    k=amp*(1-(t-a)/d)**2; return k*math.sin((t-a)*71),k*math.cos((t-a)*93)
def swing(t,a,to=88):  # a trapdoor falls open and bounces
    if t<a: return 0
    x=t-a; return to*min(1,(x/.13)**2)-(18*math.exp(-9*(x-.13))*abs(math.sin((x-.13)*17)) if x>.13 else 0)
def drop(t,a,z0,z1,T):  # hangs, then falls: gravity first, then a steady rush
    x=clamp((t-a)/T); return mix(z0,z1,(1.55*x*x if x<.42 else None) if x<.42 else mix(1.55*.42**2,1,(x-.42)/.58*(.92+.08*(x-.42)/.58)))
def fallz(t): return drop(t,A['go'],0,BED,A['land']-A['go'])
def talk(t,cues,seed=1):  # mouth shapes while somebody speaks
    for a,b in cues:
        if a<=t<b: return [1,2,1,0,2,1,2,0][int((t-a)*11+seed)%8]
    return 0
blink=lambda t,p=2.7,o=.9: 1 if (t+o)%p<.12 else 0
P=random.Random(7); PAPERS=[(P.uniform(-.5,.45),P.uniform(-.3,.3),P.uniform(-.1,.25),P.uniform(0,6.28),P.uniform(4,9),P.randrange(4),P.uniform(.5,.9)) for _ in range(13)]
def papers(t,a,land,z0,floor,x=LX):
    S=[]
    for i,(dx,dy,dz,ph,sp,k,sl) in enumerate(PAPERS):
        s=t-a-.05*i
        if s<0: continue
        T=2.55+1.7*sl*(.6+.4*(i%3)); z=z0+dz+1.5*min(s,.5)*(1-min(s,.5))-(z0+dz-floor+.5)*min(1.2,s/T)**1.45; px=x-.12+dx*min(1,s*3.2)*(1+.9*min(s,1.6))+.10*min(1,s*3)*math.sin(sp*s+ph); py=.45+dy*.8
        rest=floor+.02+.012*i; z2=max(z,rest); lying=z<=rest
        S.append(dict(img=f'paper-{(k+int(s*sp))%4 if not lying else k}',x=clamp(px,-1.6,1.6),y=py,z=z2,k=.95,rot=math.degrees(math.sin(sp*s*.6+ph))*1.1 if not lying else (i*37)%40-20,mid=1,flat=.45 if lying else 1))
    return S
def shot_a(t):
    c=A; zk=fallz(t); S=[]
    st=dict(flap=(swing(t,c['open']),0),squash=(1-.55*math.exp(-7*(t-c['land']))*math.cos((t-c['land'])*19) if t>=c['land'] else 1,1),rack=(0,0,0))
    if t>c['out']+1.6: st['flap']=(0,0)
    # camera
    v=clamp((t-c['go'])/(c['land']-c['go']))
    p0=mixv((-.30,-4.75,1.42),(-.72,-3.75,1.22),ss(t,0,3.4)); l0=mixv((-.62,LY,1.05),(-.88,LY,1.02),ss(t,0,3.4)); roll=0; lens=40
    f=ss(t,c['go']-.05,c['go']+.75); g=s5(t,c['land']-.25,c['land']+.55); zc=mix(fallz(t-.05),BED,g)
    pf=(-.55+.35*math.sin(v*5.2),-3.15,zc+mix(1.75,1.25,g)); lf=(mix(-.9,-.72,g),LY,zc+mix(.72,.62,g))
    p,l=mixv(p0,pf,f),mixv(l0,lf,f); roll=f*(1-g)*7*math.sin(v*7.5); lens=mix(40,25,f*(1-g)); lens=mix(lens,33,g)
    if t>c['land']+.5: p=mixv(p,(-.60,-2.95,BED+1.05),ss(t,c['land']+.5,c['out'])*.6)
    o=s5(t,c['out'],c['out']+2.15)
    if o>0:
        k=o; far=(0,-41,-3.6); p=(mix(p[0],0,k),-math.exp(mix(math.log(-p[1]),math.log(41),k)),mix(p[2],far[2],k**1.35)); l=mixv(l,(0,0,-3.6),k**1.35); lens=mix(lens,40,k)
        p=(p[0],p[1]+.35*(t-c['out'])*k,p[2])
    b=s5(t,c['back'],c['end']+.05)
    if b>0: q=p; p=(0,-math.exp(mix(math.log(-q[1]),math.log(6.1),b)),mix(q[2],1.72,b)); l=mixv(l,(0,LY,1.72),b)
    dx,dz=shake(t,c['land'],.10); dx2,dz2=shake(t,c['open'],.035,.3); p=(p[0]+dx+dx2,p[1],p[2]+dz+dz2)
    st['cam']=(p,l,roll,lens)
    # people
    if t<c['out']+1.6:
        hang=c['open']+.05<=t<c['go']; falling=c['go']<=t<c['land']; down=t>=c['land']
        if down:
            x=t-c['land']; b1=.42*math.exp(-3.2*x)*abs(math.sin(x*7.2)); lift=0
            S.append(dict(img=f"panic-{[2,3,4,3][int(x*7)%4] if 1.55<x<2.3 else 2}-0",x=LX+.02+.40*min(1,(t-c['land'])/.12),y=LY,z=BED-.02+.30*(st['squash'][0]-1)+b1,k=1,rot=-86+10*math.exp(-3*x)*math.sin(x*9),pivot='lie',shade=0))
        elif falling: S.append(dict(img=f'panic-{[0,2,4,2][int(t*14)%4]}-{int(t*9)%2}',x=LX+.05*math.sin(t*5),y=LY,z=zk,k=1,rot=13*math.sin((t-c["go"])*5.4),shade=1))
        elif hang: S.append(dict(img=f'panic-{[1,2,3,2][int(t*22)%4]}-0',x=LX,y=LY,z=.03*math.sin((t-c['open'])*9),k=1,rot=0,shade=1))
        else:
            hi=c['hi']-.12<=t; w=[1,2,3,4,3,2][int(t*10)%6] if hi or .7<t<1.55 else 2; m=talk(t,[(c['hi'],c['lever'])])
            bob=.018*abs(math.sin((t-c['hi'])*9)) if hi else 0
            S.append(dict(img=f'kip-{w}-{m}-{blink(t)}',x=LX,y=LY,z=.012+bob,k=1,rot=0,shade=1,foot=1))
    if t>c['back']-1.2:
        S.append(dict(img=f'kip-2-0-{blink(t)}',x=LX,y=LY,z=.012,k=1,shade=1,foot=1)); S.append(dict(img='morrow-0-0',x=RX,y=LY,z=.012,k=1,shade=1,foot=1))
    if c['go']-.1<t<c['out']+1.6: S+=papers(t,c['go']-.1,c['land'],.6,BED-.0)
    st['sprites']=S; st['look']=lambda z: abs(z-zk-.8)<1.9 and falling_(t)
    st['speed']=f*(1-g) if t<c['land'] else 0; st['dust']=[(LX,.2,BED-.05,t-c['land'],1)] if c['land']<=t<c['land']+.8 else []
    st['title']=(t,c); return st
def falling_(t): return A['go']<=t<A['land']+.2
def shot_b(t):
    c=B; k=s5(t,c['look']+.1,c['look']+1.2); z=-8.85; d=t-c['drop']
    fall=0 if d<0 else -min(3.2,.5*26*d*d); push=ss(t,0,.8)
    p=mixv((-.1,-2.9+.25*push,z+1.35),(1.18,-1.55,z+.95),k); l=mixv((.12,1.1,z+1.02),(1.5,1.1,z+.66),k)
    dx,dz=shake(t,c['drop']+.33,.05,.4); p=(p[0]+dx,p[1]-.10*ss(t,2.2,3.6),p[2]+dz)
    return dict(flap=(0,0),squash=(1,1),rack=(0,0,fall),cam=(p,l,mix(-1.5,1.5,k),mix(30,34,k)),sprites=[],speed=0,look=lambda z:False,dust=[(.36,1.02,z+.05,d-.06,.42)] if .06<d<.86 else [],tech=d>.05)
def shot_c(t):
    c=C; S=[]; st=dict(flap=(swing(t,c['open'],86),0),squash=(1,1),rack=(0,0,0),speed=0,look=lambda z:False,dust=[])
    if t<c['up']:
        k=s5(t,c['down']-.4,c['down']+1.5); x=clamp((t-c['go'])/(c['land']-c['go'])); z=mix(1.55,BED+.12,x*x*(1.55-.55*x)) if t>=c['go'] else 1.55
        p0=mixv((-.05,-4.6,1.75),(-.6,-3.4,1.7),ss(t,0,c['down'])); l0=(-.35,1,1.35)
        p=mixv(p0,(LX,.42,z),k); pit=math.radians(mix(0,87.5,s5(t,c['down'],c['down']+1.5))); yaw=(1-k)
        fwd=(mix(l0[0]-p0[0],0,k),math.cos(pit)*mix(l0[1]-p0[1],1,k),-math.sin(pit)*mix(1,1.0,k)+(1-k)*(l0[2]-p0[2])); l=tuple(a+b*3 for a,b in zip(p,fwd))
        dx,dz=shake(t,c['open'],.03,.3); st['cam']=((p[0]+dx,p[1]+dz,p[2]),l,(9*math.sin(x*4.2) if x>0 else 0),mix(34,20,k)); st['speed']=x if t>=c['go'] else 0; st['radial']=1
        st['nopeople']=k>.25
    else:
        u=t-c['up']; dx,dz=shake(t,c['up'],.05,.4); p=(-.35+dx,-1.95+.12*ss(t,c['up'],c['end']),BED+.18+dz); l=(-.05,.8,BED+1.12)
        st['cam']=(p,l,-4+2.5*ss(t,c['up'],c['up']+2),23); st['flap']=(86,0)
        a=pop(t,c['up']+.02,.3); b=pop(t,c['mine']-.55,.35); m=talk(t,[(c['visit'],c['visit']+2.1)]); w=[1,2,3,4,3,2][int(t*10)%6] if t<c['visit']+2.1 else 2
        S.append(dict(img=f'kip-{w}-{m}-{blink(t)}',x=-.62,y=.98,z=-15.55-1.9*(1-a),k=1,rot=5,shade=1)); S.append(dict(img=f"morrow-{talk(t,[(c['mine'],c['mine']+.95)],2)}-{blink(t,3.1,.3)}",x=.62+.9*(1-b),y=.9,z=-15.55,k=1,rot=-4,shade=1))
        S+= [dict(img=f'paper-{i%4}',x=-1.2+.55*i+.06*math.sin(t*3+i),y=1.25,z=BED+2.9-(.6+.12*(i%3))*u-.3*(i%2),k=1.0,rot=25*math.sin(t*2.4+i*2),mid=1) for i in (0,2,4)]
    st['sprites']=S; return st
def state(n,t): return {'a':shot_a,'b':shot_b,'c':shot_c}[n](t)
