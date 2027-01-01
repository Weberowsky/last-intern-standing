# Colour, glow, grain, captions, titles, sound: film/frames/ad -> film/out/ad/ad.mp4
#   python film/ad/edit.py [still T...] [draft] [part K | join]
import sys, os, glob, subprocess, math, numpy as np, cv2
import collections
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFont
import plan; from plan import T, N, S, FPS, D as D_
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); O=R+'/film/out/ad/'; DR='draft' in sys.argv; FR=R+('/film/frames/draft/' if DR else '/film/frames/ad/'); W,H=1920,1080; F=R+'/art/blender/b612b.ttf'
ss=lambda t,a,b: (lambda k: k*k*(3-2*k))(min(1,max(0,(t-a)/(b-a))))
def layer(lines,shadow=.55):   # [(text, size, colour, x, y, anchor)] -> premultiplied BGR and alpha
    im=Image.new('RGBA',(W,H),(0,0,0,0)); sh=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); q=ImageDraw.Draw(sh)
    for t,s,c,x,y,a in lines: f=ImageFont.truetype(F,s); d.text((x,y),t,font=f,fill=c,anchor=a); q.text((x,y+2),t,font=f,fill=255,anchor=a)
    a=np.asarray(im,np.float32)/255; k=np.asarray(sh,np.float32)/255; k=np.clip(cv2.GaussianBlur(k,(0,0),9)*1.5+cv2.GaussianBlur(k,(0,0),3)*.6,0,1)*shadow; al=a[...,3:]; tot=al+(1-al)*k[...,None]; return a[...,2::-1]*al,tot
_l={}
def pill(txt,size,y):   # words on a dark label, for the bright pages of the game
    f=ImageFont.truetype(F,size); k=2; w=int(f.getlength(txt)+size*1.3); h=int(size*1.75); im=Image.new('RGBA',(w*k,h*k),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle((0,0,w*k-1,h*k-1),h*k*.28,fill=(22,30,40,238)); d.text((w*k/2,h*k/2),txt,font=ImageFont.truetype(F,size*k),fill=(255,250,240,255),anchor='mm'); im=im.resize((w,h),Image.LANCZOS)
    b=np.asarray(im,np.float32)/255; c=np.zeros((H,W,3),np.float32); a=np.zeros((H,W,1),np.float32); x=(W-w)//2; y=int(y-h/2); a[y:y+h,x:x+w]=b[...,3:]; c[y:y+h,x:x+w]=b[...,2::-1]*b[...,3:]; return c,a
def cap(t):
    for n,_,L in S:
        for at,f,a,b,w,c in L:
            if not c: continue
            a,b=plan.bounds(f,a,b); s=T[n]+at; e=min(s+(b-a)+.12,T[n]+N[n]/FPS)
            if s-.02<=t<e: return c
def over(im,l,k=1.):
    c,a=l; return im*(1-a*k)+c*k
# ---------- the real game, filmed from the page (film/capture.mjs): one genuine drop, only the waiting is cut ----------
UI=R+'/film/frames/ui-real/'
PLAY=[(0,61),(1.05,119),(1.10,121),(1.75,205),(1.80,208),(3.0,280),(4.35,297),(4.40,299),(5.2,345),(13.6,509),(14.6,511)]      # seconds into the shot -> frame on disk
VIEW=[(0,640,528,560),(1.10,492,272,965),(4.9,640,213,770),(13.0,662,560,560)]                       # from when: middle and width of the picture, in page points
KEEP=[(0,640,578,560),(1.1,563,215,700)]; KGM=(528,197)      # where the camera looks after the drop; the Gmail button
sm=lambda k: k*k*k*(k*(6*k-15)+10)
def view(t,V_,d=.45):
    at=lambda v: np.array([v[1],v[2],v[3]*(1-.014*min(3,max(0,t-v[0])))]); c=at(V_[0])
    for v in V_[1:]: c=c+(at(v)-c)*sm(min(1,max(0,(t-v[0]+d*.4)/d)))
    return c
def ui(f,c):
    im=cv2.imread(f'{UI}{int(f):04d}.jpg'); s=W/(c[2]*3); M=np.float32([[s,0,W/2-c[0]*3*s],[0,s,H/2-c[1]*3*s]]); x=im
    if s<.75: x=cv2.GaussianBlur(im,(0,0),.42/s)
    return cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def pointer(x,c,px,py,press=0,a=1.):
    s=W/c[2]; X=W/2+(px-c[0])*s; Y=H/2+(py-c[1])*s
    if '_p' not in _l:
        k=4; im=Image.new('RGBA',(120*k,150*k),(0,0,0,0)); d=ImageDraw.Draw(im); P=[(20,12),(20,112),(44,90),(61,129),(80,121),(63,83),(96,83)]; P=[(q*k,r*k) for q,r in P]; d.polygon(P,fill=(255,255,255,255)); d.line(P+P[:2],fill=(27,42,56,255),width=7*k,joint='curve'); im=im.resize((120,150),Image.LANCZOS); b=np.asarray(im,np.float32)/255; _l['_p']=(b[...,2::-1]*b[...,3:],b[...,3:])
    b,al=_l['_p']; z=.62*(1-.14*press); M=np.float32([[z,0,X-20*z],[0,z,Y-12*z]]); B=cv2.warpAffine(b,M,(W,H)); A_=cv2.warpAffine(al,M,(W,H))[...,None]*a; sh=cv2.GaussianBlur(np.roll(A_,(7,4),(0,1))[...,0],(0,0),6)[...,None]*.4; return x*(1-sh)*(1-A_)+B*a
def play(n,u):
    if n=='play':
        f=np.interp(u,[a for a,_ in PLAY],[b for _,b in PLAY]); c=view(u,VIEW); x=ui(round(f),c).astype(np.float32)/255
        q=ss(u,4.7,5.2)*(1-ss(u,12.95,13.2))
        if q>0:      # while they are read, only the two replies and the two boxes stay sharp
            hs=cv2.cvtColor(x,cv2.COLOR_BGR2HSV); m=np.zeros((H,W),np.uint8); g=(x.min(2)>.90).astype(np.uint8); tan=((hs[...,0]>14)&(hs[...,0]<42)&(hs[...,1]>.38)&(hs[...,2]>.60)).astype(np.uint8)
            for c_ in cv2.findContours(cv2.morphologyEx(cv2.morphologyEx(g,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)),cv2.MORPH_OPEN,np.ones((61,61),np.uint8)),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
                X,Y,w_,h_=cv2.boundingRect(c_)
                if X<W*.16 or w_*h_<60000 or X>W*.8: continue
                r=22; cv2.rectangle(m,(X+r,Y),(X+w_-r,Y+h_),1,-1); cv2.rectangle(m,(X,Y+r),(X+w_,Y+h_-r),1,-1); [cv2.circle(m,(a_,b_),r,1,-1) for a_ in(X+r,X+w_-r) for b_ in(Y+r,Y+h_-r)]; e_=min(H,Y+h_+46); m[Y+h_:e_,X:X+w_]|=g[Y+h_:e_,X:X+w_]
            for c_ in cv2.findContours(cv2.morphologyEx(tan,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
                if cv2.contourArea(c_)>9000 and W*.16<cv2.boundingRect(c_)[0]<W*.8: cv2.drawContours(m,[cv2.convexHull(c_)],-1,1,-1)
            m=cv2.GaussianBlur(cv2.dilate(m,np.ones((9,9),np.uint8)).astype(np.float32),(0,0),1.6)[...,None]; bg=cv2.GaussianBlur(x,(0,0),16)*.42; x=x*(1-q)+(bg*(1-m)+x*m)*q
        if u>13.0: k=sm(min(1,(u-13.0)/.75)); g=sm(min(1,max(0,(u-14.3)/.7))); x=pointer(x,c,900+(745-900)*k-60*g,690+(672-690)*k-130*g,max(0,1-abs(u-14.05)/.12,1-abs(u-15.35)/.12),min(1,(u-13.0)/.2))
        return x
    if n=='keep':      # what is left for you: the reply, then the rules
        KP=R+'/film/frames/ui-keep/'; f=np.interp(u,[0,3.35,3.36,3.95],[98,130,131,170]); c=view(u,KEEP)
        if u>5.55:      # only the card: the complaints, crossed out for good
            im=cv2.imread(R+'/film/frames/ui-style/0030.jpg'); z=560*(1-.012*(u-5.55)); s=W/(z*3); cx,cy=892.6,415; x=cv2.warpAffine(im,np.float32([[s,0,W/2-cx*3*s],[0,s,H/2-cy*3*s]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255
            yy=np.abs((np.arange(H)-H/2)/(H/2))[:,None,None]; top=H/2+(352.5-4-cy)*3*s; bot=H/2+(482.5+4-cy)*3*s; r=np.arange(H)[:,None,None]; q_=np.arange(W)[None,:,None]; lf=W/2+(682.6-4-cx)*3*s; rt=W/2+(1102.6+4-cx)*3*s; x=x*(1-.90*((r<top)|(r>bot)|(q_<lf)|(q_>rt)))      # the rest of the page steps back
            if u>7.3: k=sm(min(1,(u-7.3)/.8)); x=pointer(x,(cx,cy,z),930+110*(1-k),452+60*(1-k),max(0,1-abs(u-8.9)/.12),min(1,(u-7.3)/.2))
            return x*ss(u,5.55,5.75)+mail_(np.zeros_like(x),u-3.62)*(1-ss(u,5.55,5.75)) if u<5.75 else x
        im=cv2.imread(f'{KP}{round(f):04d}.jpg'); s=W/(c[2]*3); x=cv2.warpAffine(im,np.float32([[s,0,W/2-c[0]*3*s],[0,s,H/2-c[1]*3*s]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255
        if u>3.62: return mail_(cv2.GaussianBlur(x,(0,0),9*min(1,(u-3.62)/.15)+.01),u-3.62)
        if 2.2<u<3.95: k=sm(min(1,(u-2.2)/.8)); x=pointer(x,c,KGM[0]+150*(1-k),KGM[1]+90*(1-k),max(0,1-abs(u-3.35)/.12),min(1,(u-2.2)/.2))
        return x
    c=view(u,[(0,640,560,620),(.0,640,585,500)],.9); return ui(round(1262+u*24),c).astype(np.float32)/255
ROWS=(('Too many sorrys','No apologies'),('Too cold','One warm sentence'))      # said in the real game on 31 December, and what it turned into
def rules(x,rows,a,X=None,Y=36,more=0):   # the card that fills up with every complaint: rows = how far each row has arrived, 0..1
    w,h0,rh,k=424,74,96,2; n=sum(r>0 for r in rows); X=W-24-w if X is None else int(X)
    if a<=0: return x
    hh=h0+sum(rh*min(1,r*1.6) for r in rows)+64*more+14; h=int(round(hh)); im=Image.new('RGBA',(w*k,h*k),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle((3,3,w*k-4,h*k-4),30,fill=(255,200,46,255),outline=(27,42,56,255),width=8); d.text((24*k,42*k),'How you want to sound',font=ImageFont.truetype(F,33*k),fill=(27,42,56,255),anchor='lm'); y=h0
    for (said,rule),r in zip(ROWS,rows):
        if r>.35:
            q=min(1,(r-.35)/.65); z=1+.16*(1-q)**2; f=ImageFont.truetype(F,int(31*k*z)); tw=f.getlength(rule); cy=(y+60)*k; x0=24*k; g=ImageFont.truetype(F,26*k); d.text((26*k,(y+15)*k),said,font=g,fill=(27,42,56,255),anchor='lm'); cut=min(1,max(0,(r-.5)/.35)); d.line((22*k,(y+17)*k,(22+(g.getlength(said)/k+8)*cut)*k,(y+17)*k),fill=(226,72,28,255),width=8) if cut>0 else None; d.rounded_rectangle((x0,cy-25*k*z,min(w*k-16,x0+tw+34*k),cy+25*k*z),25*k*z,fill=(255,255,255,255),outline=(27,42,56,255),width=6); d.text((x0+17*k,cy),rule,font=f,fill=(27,42,56,255),anchor='lm')
        y+=rh*min(1,r*1.6)
    if more>.5: d.rounded_rectangle((24*k,(y+6)*k,(w-24)*k,(y+54)*k),48,outline=(27,42,56,170),width=5); d.text((w*k/2,(y+30)*k),'your next complaint',font=ImageFont.truetype(F,25*k),fill=(27,42,56,200),anchor='mm')
    b=np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255; al=b[...,3:]*a; sh=np.zeros((H,W),np.float32); sh[Y+8:Y+8+h,X+2:X+2+w]=al[...,0]; sh=cv2.GaussianBlur(sh,(0,0),14)[...,None]*.45; x=x*(1-sh); r_=x[Y:Y+h,X:X+w]; r_[:]=r_*(1-al)+b[...,2::-1]*b[...,3:]*a; return x
REPLY=("Endorsing you for parenting is difficult,","as I was the project.","I hope you're well, Mum.")
def mail_(x,v):   # the button's other side: a new message with the reply in it. Drawn, and the label says so
    w,h,k=1220,640,1; im=Image.new('RGBA',(w*2,h*2),(0,0,0,0)); d=ImageDraw.Draw(im); ft=lambda s: ImageFont.truetype(F,s*2); ink=(27,42,56,255); d.rounded_rectangle((3,3,w*2-4,h*2-4),44,fill=(255,255,255,255),outline=ink,width=9); d.rounded_rectangle((8,8,w*2-9,170),38,fill=(233,239,245,255)); d.rectangle((8,110,w*2-9,170),fill=(233,239,245,255)); d.text((80,90),'New message',font=ft(38),fill=ink,anchor='lm')
    to='Mom'[:max(0,int((v-.25)/.13))]; d.text((80,240),'To',font=ft(34),fill=(110,122,134,255),anchor='lm'); d.text((210,240),to,font=ft(38),fill=ink,anchor='lm'); d.line((70,300,w*2-70,300),fill=(215,222,228,255),width=4)
    for i,l in enumerate(REPLY): d.text((80,400+i*116),l,font=ft(46),fill=ink,anchor='lm')
    p=max(0,1-abs(v-1.42)/.1); d.rounded_rectangle((80,h*2-210+6*p,430,h*2-70+6*p),70,fill=(11,87,208,255) if p<.3 else (8,62,150,255)); d.text((255,h*2-140+6*p),'Send',font=ft(44),fill=(255,255,255,255),anchor='mm')
    b=np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255; go=ss(v,1.62,2.05)**1.6; Y=int(150+(1-min(1,v/.22))**3*260-go*1000); X=(W-w)//2; k=min(1,v/.12); x=x*(1-.45*k); c=np.zeros((H,W,3),np.float32); a=np.zeros((H,W,1),np.float32); y0,y1=max(0,Y),min(H,Y+h)
    if y1>y0: a[y0:y1,X:X+w]=b[y0-Y:y1-Y,:,3:]; c[y0:y1,X:X+w]=b[y0-Y:y1-Y,:,2::-1]*b[y0-Y:y1-Y,:,3:]
    sh=cv2.GaussianBlur(np.roll(a,(18,0),(0,1))[...,0],(0,0),22)[...,None]*.5; x=x*(1-sh*k); x=x*(1-a*k)+c*k
    if .7<v<1.75: q=sm(min(1,(v-.7)/.6)); x=pointer(x,(W/2,H/2,W),X+150+330*(1-q),Y+h-62+60*(1-q)-90*(1-q),p,min(1,(v-.7)/.15))
    return x
STEPS=(('Drop the worse',(W/2+620,350)),('Say why',(W/2,838)),('Copy the better',(W/2-620,350)))
def loop(u):   # how it learns: three steps in a circle, and the card in the middle that gets longer every round
    if 'bg' not in _l: b=cv2.imread(FR+'clone/0219.jpg'); _l['bg']=cv2.GaussianBlur(cv2.resize(b,(W,H)),(0,0),26).astype(np.float32)/255*.34
    x=_l['bg'].copy(); ins=ss(u,.0,.25)
    starts=[.25,1.05,1.85]; rounds=[2.95,4.05,5.15]      # the first round step by step, the next ones faster
    now=max([i for i,q in enumerate(starts) if u>=q] or [0]) if u<rounds[0] else int((u-rounds[0])/1.1*3)%3; turn=0 if u<rounds[0] else min(3,1+int((u-rounds[0])/1.1))
    k=2; im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im); cx,cy,rx,ry=W/2,470,620,330; yel=(255,200,46,255); ink=(27,42,56,255)
    prog=(now+min(1,(u-(starts[now] if u<rounds[0] else rounds[0]+((u-rounds[0])//(1.1/3))*(1.1/3)))/(.5 if u<rounds[0] else .3))*1.)
    ang=[-20,90,200]      # where the steps sit on the circle, clockwise
    for i in range(3):
        a0,a1=ang[i]+(20 if i==0 else 24),(ang[(i+1)%3]+(360 if i==2 else 0))-(20 if i==1 else 24); lit=(u>=rounds[0]) or i<now; pts=[(cx+rx*math.cos(math.radians(a0+(a1-a0)*j/30)),cy+ry*math.sin(math.radians(a0+(a1-a0)*j/30))) for j in range(31)]; c=yel if lit else (255,255,255,70); d.line(pts,fill=c,width=12,joint='curve'); (px,py),(qx,qy)=pts[-3],pts[-1]; t=math.atan2(qy-py,qx-px); d.polygon([(qx+30*math.cos(t),qy+30*math.sin(t)),(qx+26*math.cos(t+2.2),qy+26*math.sin(t+2.2)),(qx+26*math.cos(t-2.2),qy+26*math.sin(t-2.2))],fill=c)
    f=ImageFont.truetype(F,50)
    for i,(w_,_p) in enumerate(STEPS):
        on=i==now and u>=starts[0]; seen=u>=starts[i]; X,Y=cx+rx*math.cos(math.radians(ang[i])),cy+ry*math.sin(math.radians(ang[i])); z=1.10 if on else 1.; g=ImageFont.truetype(F,int(48*z)); tw=g.getlength(w_)+64; h=46*z; d.rounded_rectangle((X-tw/2,Y-h,X+tw/2,Y+h),h*.5,fill=(232,86,28,255) if on else (255,255,255,255) if seen else (150,160,168,255),outline=ink,width=7); d.text((X,Y),w_,font=g,fill=(255,255,255,255) if on else ink,anchor='mm')
    d.text((cx,232),'Round %d'%(1 if u<3.55 else 2 if u<4.65 else 3),font=ImageFont.truetype(F,54),fill=yel,anchor='mm')
    b=np.asarray(im,np.float32)/255; al=b[...,3:]*ins; x=x*(1-al)+b[...,2::-1]*al
    rows=(ss(u,rounds[0]+.1,rounds[0]+.5),ss(u,rounds[1]+.1,rounds[1]+.5)); more=ss(u,rounds[2]+.1,rounds[2]+.5)
    return rules(x,rows,ins,W/2-212,300,more)*ss(u,0,.12)*(1 if u<6.42 else 0)
def week(x,lit,a,live):
    w,h,g=170,74,16; X0=int(W/2-(5*w+4*g)/2)
    for k,d in enumerate(('MON','TUE','WED','THU','FRI')):
        for on,al in((0,a*(1-lit[k])*(.45 if live and k!=3 else 1)),(1,a*lit[k])):
            if al<=0: continue
            q=f'w{k}{on}'
            if q not in _l:
                im=Image.new('RGBA',(w*2,h*2),(0,0,0,0)); D2=ImageDraw.Draw(im); D2.rounded_rectangle((3,3,w*2-4,h*2-4),14,fill=(255,200,46,255) if on else (240,243,241,255),outline=(27,42,56,255),width=7); D2.text((w,h),d,font=ImageFont.truetype(F,76),fill=(27,42,56,255),anchor='mm'); b=np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255; _l[q]=(b[...,2::-1]*b[...,3:],b[...,3:])
            b,m=_l[q]; r=x[48:48+h,X0+k*(w+g):X0+k*(w+g)+w]; r[:]=r*(1-m*al)+b*al
    return x
VG=None
def frame(i):
    global VG
    t=i/FPS; n=[k for k in T if T[k]<=t+1e-6][-1]; j=min(N[n]-1,round((t-T[n])*FPS)); p=f'{FR}{n}/{j:04d}.jpg'
    if n=='land': p=f'{FR}land/{min(j,37):04d}.jpg'      # he lies there a little longer
    if n in('play','keep'):
        u=t-T[n]; x=play(n,u); key='real '+n
        if key not in _l: _l[key]=pill('The real game. Only the waiting is cut.' if n=='play' else 'The real game. Her real reply, 31 December 2026.' if n=='keep' else 'The real game, 31 December 2026.',32,48)
        x=over(x,_l[key],ss(u,.0,.3)*(1-ss(u,4.5,4.8) if n=='play' else 1-ss(u,3.5,3.62) if n=='keep' else 1)); c=cap(t)
        if n=='keep' and 3.62<u<5.7:
            if 'gm' not in _l: _l['gm']=pill('A drawing. The button opens this reply in your own Gmail.',32,48)
            x=over(x,_l['gm'],ss(u,3.62,3.8)*(1-ss(u,5.4,5.6)))
        if c:
            if 'p'+c not in _l: _l['p'+c]=pill(c,46,1000)
            x=over(x,_l['p'+c])
        return (np.clip(x,0,1)*255+.5).astype(np.uint8)
    if n=='loop':
        x=loop(t-T[n]); c=cap(t)
        if c:
            if c not in _l: _l[c]=layer([(c,46,(255,250,240,255),W/2,1004,'mm')])
            x=over(x,_l[c],1 if t-T[n]<6.42 else 0)
        return (np.clip(x,0,1)*255+.5).astype(np.uint8)
    while DR and not os.path.exists(p) and j>0: j-=1; p=f'{FR}{n}/{j:04d}.jpg'
    im=cv2.imread(p); im=np.zeros((H,W,3),np.uint8) if im is None else im
    if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_LANCZOS4)
    x=im.astype(np.float32)/255; bl=cv2.GaussianBlur(x,(0,0),1.1); x=np.clip(x+.35*(x-bl),0,1)
    s=cv2.resize(x,(W//4,H//4),interpolation=cv2.INTER_AREA); lum=s@np.array([.114,.587,.299],np.float32); hot=s*np.clip((lum-(.80 if n!='title' else .62))/.2,0,1)[...,None]; g=cv2.GaussianBlur(hot,(0,0),5)*.5+cv2.GaussianBlur(hot,(0,0),18)*.6; g=g*np.array([.55,.85,1.15],np.float32); amt=.30 if n!='title' else .85
    x=1-(1-x)*(1-np.clip(cv2.resize(g,(W,H))*amt,0,1))
    l=(x@np.array([.114,.587,.299],np.float32))[...,None]; x=x+np.array([.020,.004,-.012],np.float32)*(1-l)**2*np.clip(l*6,0,1)+np.array([-.022,.002,.018],np.float32)*l**2; x=l+(x-l)*1.05; x=np.clip(x,0,1); x=x+.10*(x*x*(3-2*x)-x)
    if VG is None: yy,xx=np.mgrid[-1:1:H*1j,-1:1:W*1j]; VG=(1-.30*np.clip((xx**2*.8+yy**2*.7)-.25,0,1.3)**1.2)[...,None].astype(np.float32)
    x=x*VG; r=np.random.RandomState(i); gr=cv2.resize(r.normal(size=(H*2//3,W*2//3)).astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR)[...,None]; x=x+gr*.016*(1-.5*l)
    u=t-T[n]
    if n=='title' and u>2.3:      # the whole idea in one line, early
        if 'idea' not in _l: _l['idea']=pill('Two AIs answer your email. You drop the worse one.',52,800)
        x=over(x,_l['idea'],ss(u,2.3,2.6)*(1-ss(u,4.75,4.95)))
    if n=='plunge' and u>1.40: x*=0
    if n=='end':
        x*=ss(u,.0,.35); k=ss(u,2.45,2.95); 
        if k>0:
            if 'dark' not in _l: gy=np.clip(1-(np.arange(H)-300)/330,0,1)[:,None]; _l['dark']=(gy*gy*(3-2*gy)*np.exp(-((np.arange(W)-W/2)/760.)**4)[None])[...,None].astype(np.float32)
            x=x*(1-.62*_l['dark']*ss(u,2.2,3.2))
            if 'e' not in _l: _l['e']=layer([('LAST INTERN STANDING',118,(255,247,232,255),W/2,150,'mm'),('Leave with a reply you can send.',60,(255,196,84,255),W/2,258,'mm')],.75); _l['u']=layer([('boss-bfj3g.sprites.app',74,(255,247,232,255),W/2,356,'mm'),('Built on Fly.io Sprites. Voices by Deepgram.',30,(255,247,232,235),W/2,424,'mm')],.75)
            x=x*(1-.30*k*(1-np.clip((np.mgrid[0:H,0:1][0]/H-.30)/.35,0,1))[...,None].astype(np.float32)); x=over(x,_l['e'],k); x=over(x,_l['u'],ss(u,2.8,3.2))
        if u>4.35:      # the game's own answer for somebody who has just been dropped
            if 'badge' not in _l: b=cv2.imread(R+'/web/public/share/former-morrow.png').astype(np.float32)[28:602,28:1172]/255; h,w=b.shape[:2]; m=np.zeros((h*2,w*2),np.float32); r=58; cv2.rectangle(m,(r,0),(w*2-r,h*2),1,-1); cv2.rectangle(m,(0,r),(w*2,h*2-r),1,-1); [cv2.circle(m,(X,Y),r,1,-1,cv2.LINE_AA) for X in(r,w*2-r) for Y in(r,h*2-r)]; m=cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA); _l['badge']=(b*m[...,None],m)
            b,m=_l['badge']; k=min(1,(u-4.35)/.22); z=(.70+.55*(1-k)**2); an=math.radians(-3-5*(1-k)); h,w=m.shape; ca,sa=z*math.cos(an),z*math.sin(an); M_=np.float32([[ca,-sa,W/2-10-ca*w/2+sa*h/2],[sa,ca,838-sa*w/2-ca*h/2]]); B_=cv2.warpAffine(b,M_,(W,H),flags=cv2.INTER_AREA); A2=cv2.warpAffine(m,M_,(W,H),flags=cv2.INTER_AREA)[...,None]*min(1,k*3); sh=cv2.GaussianBlur(np.roll(A2,(16,8),(0,1))[...,0],(0,0),16)[...,None]*.55; x=x*(1-sh)*(1-A2)+B_*min(1,k*3)
        x*=1-ss(u,D_['end']-.4,D_['end']-.02)
    if n=='phone' and .1<u:
        if 'g' not in _l: _l['g']=layer([('The real game',36,(255,247,232,235),64,1024,'lm')])
        x=over(x,_l['g'],ss(u,.1,.4))
    if n in('gone','drop') and not(n=='drop' and u<2.9):
        if 'd' not in _l: _l['d']=pill('Dramatised. The deleted computer, the 200 and the 404 are real: 31 December 2026.',32,48)
        if n=='gone': x=over(x,_l['d'],ss(u,.5,.8))
    if n=='land' and u>.3: x=rules(x,(ss(u,.45,1.0),0),ss(u,.3,.45)*(1-ss(u,2.15,2.3)))      # a complaint, crossed out, and the rule it turns into
    if n=='clone': x=rules(x,(1,ss(u,1.9,2.45)),ss(u,.1,.35)*(1-ss(u,5.1,5.35)),710 if u<7 else None)      # between the two of them; away while the copy talks
    if n=='thursday' and u>.6:
        if 'live' not in _l: _l['live']=pill('Practice was scripted. From here, it is live AI.',40,84)
        x=over(x,_l['live'],ss(u,.6,.85)*(1-ss(u,3.45,3.7)))
    c=cap(t)
    if n=='machine' and u>.75:
        if 'fly2' not in _l: _l['fly2']=pill('A real computer in the cloud: a Fly.io Sprite',40,176)
        x=over(x,_l['fly2'],ss(u,.75,1.0))
    if c:
        if n=='machine':    # the name plate is at the bottom of this one
            if 'p'+c not in _l: _l['p'+c]=pill(c,46,84)
            x=over(x,_l['p'+c])
        elif n=='phone':      # the game has its own words at the bottom of the phone
            if 'p'+c not in _l: _l['p'+c]=pill(c,50,76 if u<1.6 else 1000)
            x=over(x,_l['p'+c])
        else:
            if c not in _l: _l[c]=layer([(c,46,(255,250,240,255),W/2,1004,'mm')])
            x=over(x,_l[c])
    return (np.clip(x,0,1)*255+.5).astype(np.uint8)
def job(i): return frame(i).tobytes()
if __name__=='__main__':
    cv2.setNumThreads(1); a=sys.argv
    if 'still' in a:
        for t in [float(q) for q in a[a.index('still')+1:] if q.replace('.','').isdigit()]: cv2.imwrite(f'{O}cut-{t:05.1f}.jpg',frame(round(t*FPS)))
        sys.exit()
    if 'range' in a:      # only some frames, to be joined with what has not changed
        f0,f1=int(a[a.index('range')+1]),int(a[a.index('range')+2])
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-crf','17',f'{O}range-{f0}.mp4'],stdin=subprocess.PIPE)
        with ProcessPoolExecutor(int(os.environ.get("P",6))) as ex:
            q=collections.deque()
            for i in range(f0,f1):
                q.append(ex.submit(job,i))
                if len(q)>=14: ff.stdin.write(q.popleft().result())
            while q: ff.stdin.write(q.popleft().result())
        ff.stdin.close(); assert ff.wait()==0; print('range',f0,f1); sys.exit()
    n=sum(N.values()); P=12; out=O+('draft.mp4' if DR else 'ad.mp4'); part=lambda k: O+f"part-{'d' if DR else 'a'}{k}.mp4"
    todo=[int(a[a.index('part')+1])] if 'part' in a else [] if 'join' in a else range(P)      # in parts, so that a stop costs one part and not the film
    for k in todo:
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-crf','17','-f','mp4',part(k)+'.tmp'],stdin=subprocess.PIPE)
        with ProcessPoolExecutor(int(os.environ.get("P",6))) as ex:      # at most 14 finished frames wait for the encoder, 6 MB each
            q=collections.deque()
            for i in range(n*k//P,n*(k+1)//P):
                q.append(ex.submit(job,i))
                if len(q)>=14: ff.stdin.write(q.popleft().result())
            while q: ff.stdin.write(q.popleft().result())
        ff.stdin.close(); assert ff.wait()==0; os.replace(part(k)+'.tmp',part(k)); print('part',k,flush=True)
    if 'part' not in a:
        open(O+'parts.txt','w').write(''.join(f"file '{part(k)}'\n" for k in range(P)))
        subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',O+'parts.txt','-i',O+'mix.wav','-map','0:v','-map','1:a','-c:v','copy','-t',str(n/FPS),'-c:a','aac','-b:a','256k','-movflags','+faststart',out],check=True); print(out,n/FPS,'s')
