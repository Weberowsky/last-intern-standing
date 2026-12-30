# python comp.py [f5 f4 ...]   sklada warstwy z o/t/ w obrazy pieter w o/ (5x) i podglad o/tower.png
import sys; sys.path.insert(0,'.')
from full import *
from cfg import *
fl_parts=('mattress_L','mattress_R','box')
pz=r.pz; only=set(sys.argv[1:]); want=lambda k: not only or k in only
def save(n,im): cv2.imwrite(OUTD+n+'.png',np.clip(im,0,255).astype(np.uint8))
def seam(c,top=True,bot=True,y0=0):
    c[y0:,:6]=c[y0:,-6:]=INKC   # zewnetrzna krawedz budynku
    # linia na laczeniu pieter: jest pod stropem, nie ma jej w szybach
    for a,b in ((-1.84,-1.39),(-.55,.55),(1.39,1.84)):
        i,j=round((a+1.95)*500),round((b+1.95)*500)
        if top: c[:4,i:j]=INKC
        if bot: c[-4:,i:j]=INKC
if want('f5'):
    for n in ('f5c','f5h','f5o'):
        c,sky=ink(n); c[sky]=INKC*0+c[sky]; seam(c,False,y0=int(np.argmin(sky[:,975]))); save(n,np.dstack([c,np.where(sky,0,255)]))
    b0=shmask(rd('base','sun')[...,1])
    for n,x in SHADOWS:
        k=n+('_L' if x<0 else '_R'); d=np.clip(shmask(rd('sh_'+k,'sun')[...,1])-b0,0,1); d=cv2.morphologyEx(d,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
        save('sh_'+k,np.dstack([np.full_like(d,v) for v in INKC]+[d*255*.2]))
for n in ('f4','f3','f2','f1','fB'):
    if not want(n): continue
    c,_=ink(n)
    if n=='fB':
        full,_=ink('fBs')
        put(c,'web',-1.93+.13,.02,-11.9,C[n]); put(c,'web',1.8,.02,-11.9,C[n],flip=-1)
        for s in fl_parts: 
            m=rd('fB_'+s,'mask')[...,1]; _,lb,st,_=cv2.connectedComponentsWithStats((m>.5).astype(np.uint8)); m=cv2.dilate((lb==1+st[1:,4].argmax()).astype(np.uint8)*255,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))); save('sp_'+s,np.dstack([full,cv2.GaussianBlur(m,(3,3),0)]))
    seam(c,True,n!='fB'); save(n+'_empty',c)
    if n=='fB':
        for s in fl_parts: q=cv2.imread(OUTD+'sp_'+s+'.png',-1).astype(np.float32); a=q[...,3:]/255; c=c*(1-a)+q[...,:3]*a
        put(c,'mouse',1.53,.3,pz(2196)+.01,C[n])
    for k,x,y,p in PPL[n]: put(c,k,x,y,pz(p)+.02,C[n])
    save(n,c)
