# python sheet.py   sklada to, co wyszlo z export.py (WebP + manifest), w obrazy do obejrzenia w docs/noc/
import json,cv2,numpy as np
from PIL import Image
D='../../web/public/art/deep/'; DOC='../../docs/noc/'; M=json.load(open(D+'manifest.json')); PJ=json.load(open('p/parts.json'))
def webp(f): return Image.open(D+f).convert('RGBA')
def lay(base,im,x,y,w,h,s,al=1):
    im=im.resize((max(1,round(w*s)),max(1,round(h*s))),Image.LANCZOS); al<1 and im.putalpha(im.getchannel('A').point(lambda v:int(v*al))); t=Image.new('RGBA',base.size); t.paste(im,(round(x*s),round(y*s))); base.alpha_composite(t)
def E(base,e,s,dy=0,dx=0,**k): lay(base,webp(e['file']),e['x']+dx,e['y']+dy,e['w'],e['h'],s,**k)
def building(s=2,doors={'L':'closed','R':'closed'},actors=(('kip','L',0),('mor','R',0)),people=True,look=False,sky=True):
    b=Image.new('RGBA',(int(390*s),int(2406*s)),(0xd4,0xe6,0xee,255 if sky else 0))
    for f in M['floors']: E(b,f,s)
    for L,n in doors.items(): d=M['trapdoor'][L]; lay(b,webp(d[n]),d['x'],d['y'],d['w'],d['h'],s)
    for k in ('mattress-L','mattress-R','box'): E(b,M['basement'][k],s)
    if people:
        for p in M['people']: lay(b,webp(p['look' if look else 'file']),p['x'],p['y'],p['w'],p['h'],s)
    for n,L,dy in actors:
        if not dy: E(b,M['shadows'][{'mor':'morrow'}.get(n,n)][L],s)
        k=.941; vx,vy,vw,vh=PJ[n]; lay(b,Image.open(f'p/{n}.png').convert('RGBA'),M['character']['laneX'][L]+vx*k,622+vy*k+dy,vw*k,vh*k,s)
    return b
def town(s=2):
    t=Image.new('RGBA',(int(1280*s),int(1700*s)),(0xd4,0xe6,0xee,255)); [E(t,e,s) for e in M['town']['layers']]; return t
def save(im,p,**k): im.convert('RGB').save(p,optimize=True,**k)
def pal(im,p,n=256): im.convert('RGB').quantize(n,method=Image.Quantize.MAXCOVERAGE,kmeans=3,dither=Image.Dither.NONE).save(p,optimize=True)
if __name__=='__main__':
    b=building(2); pal(b.crop((0,340,780,4812)),DOC+'d-budynek.png')
    # arkusz: piec pieter i piwnica obok siebie
    y=[f['y'] for f in M['floors']]+[2406]; P=[b.crop((0,340 if i==0 else y[i]*2,780,y[i+1]*2)) for i in range(6)]; b0=building(2,actors=(('kipf','L',1533),('mor','R',0)),doors={'L':'open','R':'closed'}); P+=[b0.crop((0,1000,780,1500)),b0.crop((0,3652,780,4470))]; g=24; col=[[P[0],P[1]],[P[2],P[3],P[4]],[P[5],P[7]]]
    W=3*780+4*g; H=max(sum(p.height+g for p in c)+g for c in col); s=Image.new('RGB',(W,H),(0x1b,0x2a,0x38))
    for i,c in enumerate(col):
        yy=g
        for p in c: s.paste(p.convert('RGB'),(g+i*(780+g),yy)); yy+=p.height+g
    pal(s.resize((W*3//4,H*3//4),Image.LANCZOS),DOC+'d-pietra.png')
    t=town(1.25); w=t.copy(); wk=.326; bb=building(1).resize((round(390*wk*1.25),round(2406*wk*1.25)),Image.LANCZOS)
    sk=building(1,sky=False).resize(bb.size,Image.LANCZOS); w.alpha_composite(sk,(round((640-195*wk)*1.25),round((816-1826*wk)*1.25))); pal(w.crop((0,round(120*1.25),1600,round(1000*1.25))),DOC+'d-miasto.png')
    # kadr z komputera: gra i ladowanie, 1280x800
    for n,(by,ty,kw) in {'gra':(-149,0,{}),'ladowanie':(-1886,-606,dict(actors=(('kipf','L',1533),('mor','R',0)),doors={'L':'open','R':'closed'}))}.items():
        f=Image.new('RGBA',(1600,1000),(0xd4,0xe6,0xee,255)); f.paste(t,(0,round(ty*1.25)))
        q=building(2,sky=False,**kw).resize((round(390*1.4375),round(2406*1.4375)),Image.LANCZOS); m=Image.new('RGBA',f.size); m.paste(q,(round(415.75*1.25),round(by*1.25))); f.alpha_composite(m); pal(f,DOC+f'd-kadr-{n}.png')
