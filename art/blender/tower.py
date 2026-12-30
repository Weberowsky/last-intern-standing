# python tower.py [all|f5|f4|f3|f2|f1|fB ...]   render warstw do o/t/
import sys; sys.path.insert(0,'.')
from full import *
from cfg import *
pz=r.pz; only=set(sys.argv[1:]) or {'all'}; want=lambda k: 'all' in only or k in only
z=Scene('#d4e6ee')
for k,f in (('f5',r.room5),('f4',r.room4),('f3',fl.room3),('f2',fl.room2),('f1',fl.room1),('fB',fl.roomB)): build(k,f)
json.dump(fl.LABELS,open(T+'labels.json','w'))
for n,v in PPL.items():
    for k,x,y,p in v: ROOM[sil(k,x,y,pz(p)+.02).name]=n
t0=time.time()
if want('f5'):
    for ang,n in ((0,'f5c'),(-42,'f5h'),(-84,'f5o')):
        a=set(S.objects); r.flap(-.97,.0,ang); r.flap(.97,.0,ang); z.passes({n:C['f5']})
        for o in set(S.objects)-a: bpy.data.objects.remove(o)
r.flap(-.97,.0,0); r.flap(.97,.0,0)
if want('f5'):
    setpass('clay'); z.day(True); z.shot('sun','base',C['f5'],W*2,4,'Raw',False,1.2)
    for n,x in SHADOWS:
        o=sil(n,x,.5,.045); z.shot('sun',f'sh_{n}_{"L" if x<0 else "R"}',C['f5'],W*2,4,'Raw',False,1.2); bpy.data.objects.remove(o)
    z.day(False)
for k in ('f4','f3','f2','f1'):
    if want(k): z.passes({k:C[k]})
if want('fB'):
    # materace i nowe pudlo osobno: tlo ma ich cien, ale nie ma ich samych
    parts=[o for v in fl.SPR.values() for o in v]
    z.passes({'fBs':C['fB']})
    for n,v in fl.SPR.items(): z.mask(v,'fB_'+n,C['fB'])
    for o in parts: o.visible_camera=False
    for o in fl.SPR['box']: o.hide_render=True; ROOM[o.name]='off'
    z.passes({'fB':C['fB']})
print('render',round(time.time()-t0))
