"""The phone shot: the filmed page with a fingertip on it, and without the narrator's joke under the heading, so that the reasons can be read.
   python film/ad/taps.py      film/frames/ui-phone -> film/frames/ui-tap"""
import cv2,numpy as np,os
os.makedirs('film/frames/ui-tap',exist_ok=True)
def page(src):
    im=cv2.imread(f'film/frames/ui-phone/{src:04d}.jpg').astype(np.float32); s=im.shape[1]/390
    if 291<=src<=329: im[int(512*s):int(563*s),int(8*s):int(382*s)]=im[int(565*s),int(6*s)]
    return im,s
def save(im,out): cv2.imwrite(f'film/frames/ui-tap/{out}.jpg',np.clip(im,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93])
def tap(src,x,y,k,out,row=None):
    im,s=page(src); press=max(0,(k-.55)/.45)
    if row and press>0: X,Y,w,h=[int(v*s) for v in row]; r=im[Y+6:Y+h-6,X+6:X+w-6]; m=(r.min(2,keepdims=True)>200); r[:]=np.where(m,r*(1-.8*press)+np.array([84,196,255])*.8*press,r)
    q=(1-min(1,k/.5))**2; c=(int((x+q*30)*s),int((y+q*40)*s)); R=int((27-6*press)*s); o=min(1,k/.25); a=np.zeros(im.shape[:2],np.float32); e=a.copy(); cv2.circle(a,c,R,1,-1,cv2.LINE_AA); cv2.circle(e,c,R,1,int(2.6*s),cv2.LINE_AA)
    im=im*(1-.34*a[...,None]*o)+np.array([56,42,27])*.34*a[...,None]*o; save(im*(1-e[...,None]*o)+255*e[...,None]*o,out)
for i in range(8): tap(min(289,round(np.interp(1.2+i/24,[0,1.5],[224,290]))),287,793,min(1,(i+1)/7),f'tapA{i}')
for i in range(20): tap(326,292,592,min(1,(i+1)/18),f'tapB{i}',(18,568,354,48))
for i in range(291,330): save(page(i)[0],f'why{i}')
