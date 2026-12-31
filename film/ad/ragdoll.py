"""Loose arms and legs. Hands and feet are weights on strings: the air pushes them up while he falls, knocks throw them about,
the holes in the floors squeeze them, and a mattress stops them. The body itself follows a path given by the shot."""
import math
from mathutils import Vector as V, Matrix, Euler
DT=1/120; ARM=.425; LEG=.50; MID=.95
class Ragdoll:
    def __init__(s,p,path,T,air,drag=2.2,inside=None,floor=None,spring=(14.,34.),stand=None):
        """path(t) -> (middle of the body, tip x, tip y, turn). air(t): upward push. inside(t,point): keeps a point out of the floors."""
        s.p=p; s.out=[]; q={}; hold={'aL':V((-.34,-.12,.42)),'aR':V((.34,-.12,.42)),'fL':V((-.12,-.10,.10)),'fR':V((.12,-.10,.10))}; stand=stand or {}
        for k,v in stand.items(): hold[k]=V(v)
        for i in range(int(T/DT)+2):
            t=i*DT; c,ax,ay,az=path(t); R=Euler((ax,ay,az)).to_matrix(); at=c-R@V((0,0,MID)); w=lambda v: at+R@v; hip=V((0,0,p.H))
            for k,h in hold.items():
                arm=k[0]=='a'; sx=-1 if k[1]=='L' else 1; joint=w(hip+p.sh[k[1]]) if arm else w(V((sx*.085,.005,p.H+.02))); rest=w(hip+h) if arm else w(h); L=ARM if arm else LEG
                if k not in q: q[k]=[rest.copy(),V((0,0,0)),joint.copy()]
                x,v,j0=q[k]; vj=(joint-j0)/DT; j0[:]=joint; rel=v-vj*.0
                a=V((0,0,air(t)*(1. if arm else .75)))+(rest-x)*(spring[0] if arm else spring[1])-(rel-V((0,0,vj.z)))*drag; v+=a*DT; x+=v*DT
                for _ in range(3):
                    d=x-joint; n=d.length
                    if n>L: x[:]=joint+d*(L/n); u=d/n; r=(v-vj).dot(u); v-=u*max(0,r)*1.25
                    if n<.16: x[:]=joint+(d/n if n>1e-4 else V((sx,0,0)))*.16
                    if inside: y=inside(t,x); v+=(y-x)*6.; x[:]=y
                    if floor is not None and x.z<floor(t)+(.05 if arm else .02): x.z=floor(t)+(.05 if arm else .02); v.z=abs(v.z)*.25; v.x*=.96; v.y*=.96
                b=R.transposed()@(x-at); q[k]=[x,v,j0]
                if arm: b-=hip
                s.now=getattr(s,'now',{}); s.now[k]=b.copy()
            s.out.append((at.copy(),(ax,ay,az),{k:v.copy() for k,v in s.now.items()}))
    def at(s,t):
        f=max(0,min(len(s.out)-1.001,t/DT)); i=int(f); k=f-i; A,B=s.out[i],s.out[i+1]; return A[0].lerp(B[0],k),tuple(x+(y-x)*k for x,y in zip(A[1],B[1])),{n:A[2][n].lerp(B[2][n],k) for n in A[2]}
    def limbs(s,t):
        _,_,q=s.at(t); r={}
        for S in 'LR':
            sx=-1 if S=='L' else 1; w=q['a'+S]; d=(w-s.p.sh[S]).normalized(); r['a'+S]=(tuple(w),(sx*.6,.35,-.35),tuple(d+V((0,-.12,.05))),1.57); f=q['f'+S]; r['f'+S]=tuple(f); r['toe'+S]=max(-.5,min(1.2,.35+(-f.y)*1.6))
        return r
