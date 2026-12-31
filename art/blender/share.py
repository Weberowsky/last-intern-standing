# python share.py   ilustracje do udostepniania bez napisow: art/deep/share/
import os,math,random; from sheet import *
def sprite(n,k,rot=0):
    im=Image.open(f'p/{n}.png').convert('RGBA'); im=im.resize((round(im.width*k/4),round(im.height*k/4)),Image.LANCZOS); return im.rotate(rot,expand=True,resample=Image.BICUBIC)
def paper(k,rot):
    im=np.zeros((60*4,48*4,4),np.uint8); cv2.rectangle(im,(8,8),(183,231),(56,42,27,255),-1); cv2.rectangle(im,(17,17),(174,222),(255,255,255,255),-1)
    for i in range(4): cv2.line(im,(38,62+i*36),(150 if i<3 else 100,62+i*36),(56,42,27,255),8)
    q=Image.fromarray(im[...,[2,1,0,3]]); return q.resize((round(24*k),round(30*k)),Image.LANCZOS).rotate(rot,expand=True,resample=Image.BICUBIC)
def make(name,W,H,k,bx,by,ck,cx,cy,fall,rot):
    S=2; f=Image.new('RGBA',(W*S,H*S),(0xd4,0xe6,0xee,255))
    def on(im,x,y): t=Image.new('RGBA',f.size); t.paste(im,(round(x*S),round(y*S))); f.alpha_composite(t)
    t=town(2); t=t.resize((round(1280*ck*S),round(1700*ck*S)),Image.LANCZOS); on(t,cx,cy)
    b=building(2,sky=False,actors=(('mor','R',0),),doors={'L':'open','R':'closed'})
    on(b.resize((round(390*k*S),round(2406*k*S)),Image.LANCZOS),bx,by)
    X=bx+104*k; Y=by+fall*k; d=ImageDraw.Draw(f)
    for dx,a,l in ((-10,-126,40),(12,-126,34),(32,-118,22)): d.line([((X+dx*k)*S,(Y+(a-l)*k)*S),((X+dx*k)*S,(Y+a*k)*S)],fill=(0x1b,0x2a,0x38,255),width=round(2.2*k*S))
    for i,(dx,dy,r) in enumerate(((-34,-190,24),(14,-222,-32),(-18,-268,58),(22,-300,12))): on(paper(k*S*.9,r),X+dx*k-14*k,Y+dy*k)
    q=sprite('kipf',.941*k*S,rot); on(q,X-q.width/2/S,Y-q.height/2/S)
    os.makedirs(D+'share',exist_ok=True); f=f.resize((W,H),Image.LANCZOS).convert('RGB'); f.save(D+f'share/{name}.webp','WEBP',quality=92,method=6); f.save(D+f'share/{name}.jpg',quality=90,optimize=True); print(name,os.path.getsize(D+f'share/{name}.jpg')//1024,'KB jpg')
from PIL import ImageDraw
make('share-1200x630',1200,630,1.0,690,-395,1.4,-11,-462,905,12)
make('share-1080x1350',1080,1350,1.42,263,-560,1.6,-484,94,1010,12)
