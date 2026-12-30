import sys; sys.path.insert(0,'.')
import re
src=open('./tower.py').read(); exec(src[:src.index("z=Scene(")])
def save(n,im): cv2.imwrite(OUTD+n+'.png',im)
for n in ('f5c','f5h','f5o'):
    c,sky=ink(n); a=np.dstack([c,np.where(sky,0,255)]); h=cv2.resize(np.clip(a,0,255).astype(np.uint8),(W,a.shape[0]//2),interpolation=cv2.INTER_AREA); save(n,h)
b0=shmask(rd('base','sun')[...,1])
for n in ('kip_L','mor_R','chair_L','mor_L','kip_R'):
    d=np.clip(shmask(rd('sh_'+n,'sun')[...,1])-b0,0,1); d=cv2.resize(d,(W,d.shape[0]//2),interpolation=cv2.INTER_AREA); save('sh_'+n,np.dstack([np.full_like(d,v) for v in (0x38,0x2a,0x1b)]+[d*255*.2]).astype(np.uint8))
for n in ('f4','f3','f2','f1','fB'):
    c,_=ink(n)
    if n=='fB': put(c,'web',-1.93+.13,.02,-11.9,C[n]); put(c,'web',1.8,.02,-11.9,C[n],flip=-1); put(c,'mouse',1.42,.3,pz(2196)+.01,C[n])
    save(n+'_empty',half(c))
    for k,x,y,p in PPL[n]: put(c,k,x,y,pz(p)+.02,C[n])
    save(n,half(c))
so=cv2.imread('./p/soil.png'); save('ground',cv2.resize(so,(W,525),interpolation=cv2.INTER_AREA))
ims=[cv2.imread(OUTD+n+'.png')[...,:3] for n in ('f5c','f4','f3','f2','f1','fB','ground')]; print([i.shape for i in ims]); save('tower',np.vstack(ims))
