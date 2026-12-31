# Flat pictures used inside the set: stripes, posters, screens, labels. python film/ad/pictures.py
import os, random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(os.path.dirname(H)); O=R+'/film/out/ad/pic'; os.makedirs(O,exist_ok=True); FB=R+'/art/blender/b612b.ttf'; F=lambda s: ImageFont.truetype(FB,s); MONO=lambda s: ImageFont.truetype('C:/Windows/Fonts/consolab.ttf',s)
def worn(im,k=.5,seed=1):
    r=np.random.RandomState(seed); w,h=im.size; n=sum(np.asarray(Image.fromarray((r.rand(h//d+2,w//d+2)*255).astype('uint8')).resize((w,h),Image.BICUBIC),float)*a for d,a in ((90,.5),(24,.3),(5,.2)))/255
    a=np.asarray(im.convert('RGB'),float); m=np.clip((n-.60)*9,0,1)[...,None]*k; return Image.fromarray(np.clip(a*(1-m)+np.array([70,62,58])*m,0,255).astype('uint8'))
# trapdoor stripes, 1024 per leaf
im=Image.new('RGB',(1024,2048),(232,78,20)); d=ImageDraw.Draw(im)
for i in range(-10,24): y=i*256; d.polygon([(0,y),(1024,y-600),(1024,y-600+128),(0,y+128)],fill=(24,28,34))
worn(im,.55).save(O+'/stripes.png')
def poster(name,bg,lines,fg=(250,244,230),size=(700,900),draw=None):
    im=Image.new('RGB',size,bg); d=ImageDraw.Draw(im); d.rectangle((26,26,size[0]-27,size[1]-27),outline=fg,width=7); 
    if draw: draw(d)
    y=size[1]/2-sum(s*1.12 for _,s in lines)/2
    for t,s in lines: d.text((size[0]/2,y+s*.56),t,font=F(s),fill=fg,anchor='mm'); y+=s*1.12
    worn(im,.12,3).save(f'{O}/{name}.png')
poster('askless',(214,160,40),[('ASK',190),('LESS',190)],(27,42,56)); poster('team',(30,78,90),[('THERE IS',88),('NO “I”',140),('IN INTERN.',88),('THERE ARE',62),('TWO.',62)])
def pie(d): d.pieslice((180,470,520,810),-90,240,fill=(232,78,20)); d.pieslice((180,470,520,810),240,270,fill=(250,244,230))
poster('synergy',(170,72,62),[('SYNERGY',120),('',560)],draw=pie); poster('chart',(245,240,226),[('MORALE',110),('',620)],(27,42,56),draw=lambda d: d.line([(90,260),(230,330),(330,300),(460,560),(600,780)],fill=(232,78,20),width=26,joint='curve'))
poster('hr',(60,66,84),[('FORMER',110),('INTERNS',110)],size=(900,420))
# screens: green phosphor, amber mail
def crt(name,rows,fg,bg,size=(1280,960),x0=90,y0=110,wrap=None,top=None):
    im=Image.new('RGB',size,bg); d=ImageDraw.Draw(im); y=y0
    for t,s,c in rows: d.text((x0,y),t,font=MONO(s) if c!='F' else F(s),fill=fg if c in('','F') else c); y+=int(s*1.38)
    g=im.filter(ImageFilter.GaussianBlur(9)); a=np.asarray(im,float)+np.asarray(g,float)*.75; a[::4]*=.72; a[1::4]*=.86; yy,xx=np.mgrid[-1:1:size[1]*1j,-1:1:size[0]*1j]; a*=(1-.28*(xx**2+yy**2)/2)[...,None]; Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'{O}/{name}.png')
G=(120,255,170); DG=(60,150,95); BG=(3,14,10); W=(214,255,226)
crt('gone0',[('$ DELETE intern-b0067076',74,''),('  _',74,'')],G,BG); crt('gone1',[('$ DELETE intern-b0067076',74,''),('  200',74,W)],G,BG)
crt('gone2',[('$ DELETE intern-b0067076',74,''),('  200',74,W),('$ is it still there?',74,'')],G,BG); crt('gone3',[('$ DELETE intern-b0067076',74,''),('  200',74,W),('$ is it still there?',74,''),('  404',250,(255,150,80)),('  Not Found',96,(255,150,80))],G,BG)
crt('gone4',[('$ is it still there?',74,''),('  404 Not Found',74,(255,150,80)),('$ are you sure?',74,''),('  404',250,(255,150,80)),('  Not Found',96,(255,150,80))],G,BG)
A=(255,196,96); 
msg=['Can you work','this Saturday?','We’re like a','family here.']
for k in range(5): crt(f'mail{k}',[('NEW MAIL',56,(190,120,50)),('From: Your boss',62,(255,226,170)),('',30,'')]+[(m,106,'F') for m in msg[:k]],A,(20,10,3))
for n,c in (('A','intern-f469ef92'),('B','intern-b0067076')):
    im=Image.new('RGB',(900,300),(240,235,220)); d=ImageDraw.Draw(im); d.rectangle((12,12,887,287),outline=(27,42,56),width=8); d.rectangle((12,12,887,96),fill=(27,42,56)); d.text((450,54),'PROPERTY OF INTERN '+n,font=F(46),fill=(240,235,220),anchor='mm'); d.text((450,192),c,font=MONO(88),fill=(27,42,56),anchor='mm'); worn(im,.1,5).save(f'{O}/label{n}.png')
# the letter on a carton
for n in 'AB':
    im=Image.new('RGBA',(600,600),(0,0,0,0)); d=ImageDraw.Draw(im); d.text((300,300),n,font=F(520),fill=(30,26,24,255),anchor='mm'); a=np.array(im); r=np.random.RandomState(4); q=np.asarray(Image.fromarray((r.rand(120,120)*255).astype('uint8')).resize((600,600),Image.BICUBIC),float)/255; a[...,3]=(a[...,3]*np.clip(1.25-q*.7,0,1)).astype('uint8'); Image.fromarray(a).save(f'{O}/letter{n}.png')
im=Image.new('RGBA',(500,260),(0,0,0,0)); d=ImageDraw.Draw(im)
for x in (90,210): d.line([(x,230),(x,40)],fill=(30,26,24,255),width=22); d.polygon([(x-45,80),(x,15),(x+45,80)],fill=(30,26,24,255))
d.text((380,130),'THIS\nWAY\nUP',font=F(58),fill=(30,26,24,255),anchor='mm',align='center'); im.save(O+'/up.png')
# lit windows of the city
for s in range(4):
    r=random.Random(s); im=Image.new('RGB',(512,1024),(9,12,22)); d=ImageDraw.Draw(im)
    for y in range(24,1000,64):
        for x in range(28,480,60):
            if r.random()<.42: c=r.choice([(255,190,100),(255,214,150),(255,160,80),(190,215,255)]); k=r.uniform(.35,1); d.rectangle((x,y,x+32,y+40),fill=tuple(int(q*k) for q in c))
    im.save(f'{O}/city{s}.png')
