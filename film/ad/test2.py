import sys; sys.path.insert(0,__file__.rsplit('test2.py',1)[0]); from sets import *; import time
k=sys.argv[1]; reset(); t=time.time(); world((.010,.014,.026),1.); c=camera(); setup(960,540,40)
if k=='office':
    s=office(); kip=Person('kip',s['e']); kip.pose(at=(-HX,0,.01),mouth='grin',brow=(.25,-.12),hR='open',aR=((.36,-.08,.62),(.6,.1,-.3),(.15,-.05,1),1.57),hL='grip',aL=((-.17,-.20,.13),(-.6,.2,-.2),(.55,-.15,.75),1.57),drop=1); m=Person('morrow',s['e']); m.pose(at=(HX,0,.01),mouth='flat',lid=.55,brow=(-.45,.0),low=.2,hR='grip',aR=((.20,-.24,.30),(.5,.2,-.6),(-.1,-.5,.8),0))
    area('fill',(0,-4,2.2),(0,0,.8),3,14,(.6,.78,1)); area('warm',(-3.,-2.5,2),(0,0,1),1.2,16,(1,.72,.45)); print('built',time.time()-t)
    look(c,(0,-6.0,1.25),(0,0,1.02),lens=50,fstop=2); shoot(OUT+'/t-office0.jpg'); look(c,(.75,-1.75,.72),(-.02,-.28,.52),lens=60,focus=(0,-.28,.7),fstop=1.6); shoot(OUT+'/t-office1.jpg'); look(c,(-.8,-2.3,1.35),(-.8,0,1.2),lens=50,focus=(-.8,-.2,1.3),fstop=1.6); shoot(OUT+'/t-office2.jpg')
if k=='tower':
    e,s=tower(); sg=Sign(e,FH+.12); city(None,-6,14,n=40,spread=22); sn=Snow(None,1500,(-9,-6,-13),(9,6,6),.018); print('built',time.time()-t); area('moon',(-8,-10,10),(0,0,-4),6,500,(.45,.6,1)); cube('g',(0,0,-4*FH-.6),(40,30,.3),mat('snow',(.86,.90,.97),.7),None,0)
    look(c,(3.5,-21,-3.0),(0,0,-3.2),lens=38,fstop=2); shoot(OUT+'/t-tower0.jpg'); look(c,(0,-6,-FH*2-.2+1.2),(0,0,-FH*2+1.0),lens=30,fstop=2); shoot(OUT+'/t-tower1.jpg'); look(c,(0,-6,-FH*4+1.2),(0,0,-FH*4+1.0),lens=34,fstop=2); shoot(OUT+'/t-tower2.jpg')
if k=='real':
    s=office(); a=Machine(s['e'],(-1.85,.1,0),'A'); b=Machine(s['e'],(1.85,.1,0),'B',(.25,.7,1)); q=[]
    for n,x,w in(('A',-HX,'morrow'),('B',HX,'kip')): p_=Person(w,s['e']); p_.pose(at=(x,0,.01)); ct=carton(p_.neck,n); ct.location=(0,-.01,-.045); q.append(p_)
    for o in ('lampL','lampR'): s[o].set(.8)
    area('fill',(0,-4,2.4),(0,0,.8),3,9,(.4,.6,1)); crt(s['e'],(0,-1.0,0),0,1,'gone3'); print('built',time.time()-t); look(c,(0,-5.6,1.15),(0,0,.95),lens=45,fstop=2); shoot(OUT+'/t-real0.jpg'); look(c,(2.3,-2.2,.8),(1.55,0,.6),lens=45,fstop=2); shoot(OUT+'/t-real1.jpg'); look(c,(0.1,-2.3,.33),(0,-1,.30),lens=60,fstop=2); shoot(OUT+'/t-real2.jpg')
print('done',time.time()-t)
