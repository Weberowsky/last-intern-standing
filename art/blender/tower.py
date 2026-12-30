import sys; sys.path.insert(0,'.')
from full import *
pz=r.pz; Q=lambda p:(p-195)/100; only=sys.argv[1] if len(sys.argv)>1 else 'all'
C={'f5':(1.75,6.37,-.65),'f4':(-1.95,-.65,-3.49),'f3':(-4.75,-3.49,-6.29),'f2':(-7.55,-6.29,-9.09),'f1':(-10.35,-9.09,-11.89),'fB':(-14.2,-11.89,-15.59)}
PPL={'f4':[('accp',.27,.78,962),('bald',1.6,.75,962)],'f3':[('mug',-1.66,.7,1242),('bobr',-.36,.95,1239),('blu',.38,.95,1239),('wave',1.66,.7,1242)],'f2':[('tech',-1.64,.7,1522)],'f1':[('cook',-1.64,.7,1802)],'fB':[('care',-1.66,.6,2196)]}
z=Scene('#d4e6ee'); r.room5(); r.room4(); fl.room3(); fl.room2(); fl.room1(); fl.roomB()
SI={n:[sil(k,x,y,pz(p)+.02) for k,x,y,p in v] for n,v in PPL.items()}
t0=time.time()
for ang,n in ((0,'f5c'),(-42,'f5h'),(-84,'f5o')):
    a=set(S.objects); r.flap(-.97,.0,ang); r.flap(.97,.0,ang)
    if only in ('all','f5'): z.passes({n:C['f5']})
    for o in set(S.objects)-a: bpy.data.objects.remove(o)
r.flap(-.97,.0,0); r.flap(.97,.0,0)
# cienie postaci na 5 pietrze
if only in ('all','f5'):
    setpass('clay'); z.day(True); z.shot('sun','base',C['f5'],W*2,4,'Raw',False,1.2)
    for n,x in (('kip',-.97),('mor',.97),('chair',-.97),('mor',-.97),('kip',.97)):
        o=sil(n,x,.5,.045); z.shot('sun',f'sh_{n}_{"L" if x<0 else "R"}',C['f5'],W*2,4,'Raw',False,1.2); bpy.data.objects.remove(o)
    z.day(False)
if only!='f5': z.passes({k:v for k,v in C.items() if k!='f5' and only in ('all',k)})
print('render',round(time.time()-t0))
