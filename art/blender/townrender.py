# python townrender.py [bez-renderu]   kamienice -> o/town.png (przezroczyste niebo), pas y=TOPY..BOTY
import sys; sys.path.insert(0,'.')
from full import *
import town as t
TOPY,BOTY=300,826; CAM=(t.TZC,(t.GY-TOPY)/100,(t.GY-BOTY)/100); WT=3200
IT=OUTD+'t/town_items.json'
if len(sys.argv)<2:
    C['to']=None; z=Scene('#d4e6ee',D=t.TD,width=t.TW,w=WT); t.town(); z.so.rotation_euler=(Vector((.5,1.0,-.42))).to_track_quat('-Z','Y').to_euler()
    json.dump(t.ITEMS,open(IT,'w')); z.passes({'town':CAM})
c,sky=ink('town',dd_t=.14)
def item(name,x,y,z,k,clip=1):   # z: gora parapetu
    _,vy,_,vh=PJ[name]; put(c,name,x,y,z+(vy+vh*clip-1)/100*k,CAM,D=t.TD,width=t.TW,k=k,clip=clip)
dep=rd('town','nd')[...,0]*24
def free(x,y,z,yd):   # czy okna nie zaslania inny dom albo drzewo
    s=t.TD/(t.TD+yd); u=c.shape[1]/t.TW
    P=[(int(c.shape[1]/2+(x+a)*s*u),int((CAM[1]-CAM[0])*u-(z+b-CAM[0])*s*u)) for a in (-.24,0,.24) for b in (.05,.3)]
    return all(0<=i<c.shape[1] and 0<=j<c.shape[0] and dep[j,i]>t.TD+yd-.2 for i,j in P)
for k,x,y,z,a,b,yd in json.load(open(IT)):
    if not free(x,y,z,yd): continue
    if k==0: item('cat',x+(a-2)*.05,y,z,.85)
    if k==2: item('wplant',x,y,z,.85)
    if k==5: item(f'per{b}',x-.03,y,z,.72,.62)
c[-6:][~sky[-6:]]=INKC
cv2.imwrite(OUTD+'town.png',np.clip(np.dstack([c,np.where(sky,0,255)]),0,255).astype(np.uint8))
