# Puts the film together: python film/edit.py [from to]   -> film/out/film.mp4      python film/edit.py still T... -> film/out/still-T.png
import sys,os,json,math,subprocess; import numpy as np,cv2
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
import cut,shots; from cut import T,A,B,C,CAP,at,box; from shots import s5,ss,pop,mix,out
W,H=1920,1080; HERE=cut.HERE; F=HERE+'/frames/'; INK=(27,42,56); INKB=INK[::-1]; YE=(255,201,48); OR=(255,90,31); PAPER=(238,242,240); cv2.setNumThreads(1)
FONT=HERE+'/../art/blender/b612b.ttf'; _f={}
def font(s): return _f.setdefault(s,ImageFont.truetype(FONT,s))
def read(shot,i): return cv2.imread(f'{F}{shot}/{max(0,min(shots.length(shot)-1,i)):04d}.png')
# --- the game: which frame of the recording, and where the camera looks (centre x, centre y, width; page is 1280x720) ---
P=lambda k: at('practice',k); R=lambda k: at('real',k); taps=[x for x in cut.log('real') if x.get('what','').startswith('tap')]
def run(t,keys):   # keys: (time, frame): plays between them, holds after the last one when its frame is None-spaced
    for (a,fa),(b,fb) in zip(keys,keys[1:]):
        if t<b: return fa+min((t-a)*60,max(0,fb-1-fa))
    return keys[-1][1]+(t-keys[-1][0])*60
def lens(t,keys,d=.7):
    at_=lambda k: (k[1],k[2],k[3]*(1-.011*min(5,max(0,t-max(k[0],T['mail'])))))   # never quite still: a slow push while you read
    c=at_(keys[0])
    for k in keys[1:]: c=tuple(mix(a,b,s5(t,k[0]-d*.35,k[0]+d*.65)) for a,b in zip(c,at_(k)))
    return c
def game(t):
    if t<T['clone']: 
        n='practice'; f=run(t,[(T['mail'],0),(T['kip']-.05,P('left')),(T['mor']-.05,P('right')),(T['mor']+1.0,P('pick')),(T['tapM'],P('why')),(T['fallM'],P('fall')),(1e9,P('fall')+149)])
        c=lens(t,[(0,640,330,900),(T['mail']+.45,360,300,700),(T['kip'],560,345,700),(T['mor'],700,345,700),(T['say'],640,520,700),(T['tapM']+.5,640,470,700),(T['fallM'],640,392,1160)])
    elif t<T['real']: n='clone'; f=run(t,[(T['clone'],0),(1e9,189)]); c=lens(t,[(T['clone'],640,360,1000),(T['clone']+.5,710,330,640)],.9); c=(c[0],c[1],c[2]-6*(t-T['clone']))
    else:
        n='real'; f=run(t,[(T['real'],0),(T['real']+.75,R('ask')+1),(T['real']+1.0,R('type')),(T['send'],R('think')),(T['ansA'],R('rleft')),(T['ansB'],R('rpick')),(T['page'],R('rpick')+102),(T['tapB'],R('rwhy')),(T['fallB'],R('rfall')),(T['landB'],R('rland')),(T['reveal'],R('reveal')),(T['proof'],R('proof')+110),(1e9,1361)])
        c=lens(t,[(0,640,400,860),(T['real']+.9,640,500,640),(T['send']+.05,640,330,760),(T['ansA'],560,300,600),(T['ansB'],705,190,660),(T['page']+.3,640,526,690),(T['tapB']+.35,640,470,690),(T['fallB'],640,392,1160),(T['landB']+.1,690,330,680),(T['proof']-.5,640,520,620)])
        if T['reveal']<=t<T['rack']: c=(c[0]+10,c[1]+75,c[2]-60*s5(t,T['reveal'],T['rack']))
        if t>=T['proof']: c=(640,540,600-10*(t-T['proof']))
    return n,int(max(0,f)),c
def shoot(n,f,c):
    im=cv2.imread(f'{F}ui-{n}/{f:04d}.jpg'); cx,cy,w=c; h=w*9/16; cy=min(max(cy,h/2),720-h/2); cx=min(max(cx,w/2),1280-w/2); k=3840/w/3; M=np.float32([[k,0,(-(cx-w/2)*3)*k],[0,k,(-(cy-h/2)*3)*k]])
    M[0,2]=-(cx-w/2)*3*k; big=cv2.warpAffine(im,M,(3840,2160),flags=cv2.INTER_LINEAR); return cv2.resize(big,(W,H),interpolation=cv2.INTER_AREA),lambda x,y:((x-(cx-w/2))*W/w,(y-(cy-h/2))*H/h)
# --- things drawn on top ----------------------------------------------------------------------------------------------
_l={}
def layer(key,f):   # draws once at double size, remembers it as (premultiplied picture, alpha)
    if key not in _l: im=f(); im=im.resize((im.width//2,im.height//2),Image.LANCZOS); a=np.asarray(im).astype(np.float32); al=a[...,3:]/255; _l[key]=(a[...,2::-1]*al,al)
    return _l[key]
def put(im,l,cx,cy,k=1.0,op=1.0,rot=0):
    if k<=0 or op<=0: return
    p,al=l; h,w=al.shape[:2]; M=cv2.getRotationMatrix2D((w/2,h/2),rot,k); M[:,2]+=(cx-w/2,cy-h/2); r=int(math.hypot(w,h)*k/2)+3; x0,x1,y0,y1=max(0,int(cx-r)),min(W,int(cx+r)),max(0,int(cy-r)),min(H,int(cy+r))
    if x1<=x0 or y1<=y0: return
    M[:,2]-=(x0,y0); a=cv2.warpAffine(al,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)[...,None]*op; q=cv2.warpAffine(p,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)*op; s=im[y0:y1,x0:x1]; s[:]=np.clip(s*(1-a)+q+.5,0,255).astype(np.uint8)
def pill(text,size,fg,bg,pad=(26,14),edge=None,rad=12,dot=None):
    def f():
        fo=font(size*2); x0,y0,x1,y1=fo.getbbox(text); asc=fo.getbbox('Hg'); w=x1-x0+pad[0]*4+(size*2 if dot else 0); h=asc[3]-asc[1]+pad[1]*4; im=Image.new('RGBA',(w+12,h+12)); d=ImageDraw.Draw(im); d.rounded_rectangle((4,4,w+7,h+7),rad*2,fill=bg,outline=edge,width=6 if edge else 0); x=pad[0]*2+6
        if dot: d.ellipse((x,h/2+6-size*.42,x+size*.84,h/2+6+size*.42),fill=dot); x+=size*2-size*.5
        d.text((x-x0,pad[1]*2+6-asc[1]),text,font=fo,fill=fg); return im
    return layer(('pill',text,size,fg,bg,edge,dot),f)
def words(text,size,fg,edge=None):
    def f(): fo=font(size*2); s=size//5 if edge else 0; b=fo.getbbox(text,stroke_width=s); im=Image.new('RGBA',(b[2]-b[0]+8,b[3]-b[1]+8)); ImageDraw.Draw(im).text((4-b[0],4-b[1]),text,font=fo,fill=fg,stroke_width=s,stroke_fill=edge); return im
    return layer(('w',text,size,fg,edge),f)
def hand():
    def f():
        im=Image.new('RGBA',(150,176)); d=ImageDraw.Draw(im); p=[(56,10),(70,10),(76,20),(76,72),(92,68),(100,76),(114,74),(122,84),(134,84),(142,96),(140,130),(126,166),(62,166),(20,112),(14,98),(26,90),(40,98),(50,108),(50,20)]; d.polygon(p,fill=(255,255,255)); d.line(p+[p[0],p[1]],fill=INK,width=8,joint='curve'); [d.line((x,78,x,104),fill=INK,width=6) for x in (76,99,121)]; return im
    return layer('hand',f)
def cursor(im,xy,t,path):   # path: (time, x, y) on the page; a tap presses the hand down
    t0,t1=path[0][0],path[-1][0]+.35
    if not t0<=t<=t1: return
    x,y=path[0][1:3]
    for k in path[1:]: q=s5(t,k[0]-.5,k[0]-.06); x,y=mix(x,k[1],q),mix(y,k[2],q)
    press=max([0]+[1-abs(t-k[0])/.09 for k in path if len(k)>3 and abs(t-k[0])<.09]); X,Y=xy(x,y)
    for k in path:
        if len(k)>3 and 0<=t-k[0]<.3: q=(t-k[0])/.3; o=im.copy(); cv2.circle(o,(int(X),int(Y)),int(18+62*q),(255,255,255),max(1,int(9*(1-q))),cv2.LINE_AA); cv2.addWeighted(o,1-q,im,q,0,im)
    put(im,hand(),X+13,Y+36+0*press,1-.14*press,min(1,(t-t0)/.15,(t1-t)/.15))
def caption(im,t):
    for a,b,s,*top in CAP:   # low in the picture, or high up when the page needs the lower half
        if a<=t<b: k=min(1,(t-a)/.12); put(im,pill(s,34,(255,255,255),INK,(30,17),(255,255,255) if top else None),W/2,((92 if top[0]==1 else top[0]) if top else 962)+10*(1-k),1,k)
def center(b): return b[0]+b[2]/2,b[1]+b[3]/2
def title(im,t):
    a=A['title']+.95; z=A['back']+.05
    if not a<=t<z+.3: return
    o=1-ss(t,z,z+.25); y=205-60*s5(t,z,z+.3)
    for s,x,al,d in (('Last Intern',824,1,0),('Standing',1096,0,.12)): l=words(s,132,INK); w=l[1].shape[1]; k=pop(t,a+d,.34); put(im,l,x-w/2 if al else x+w/2,y,.6+.4*k if k else 0,min(1,k)*o)
    for s,x,al,d in (('Two AI interns.',824,1,A['title']+1.1),('One trapdoor.',1096,0,A['title']+1.68)): l=words(s,46,INK); w=l[1].shape[1]; k=pop(t,d,.3); put(im,l,x-w/2 if al else x+w/2,y+108,.7+.3*k if k else 0,min(1,k)*o)
def rack(im,t):
    b=T['rack']; u=t-b; q=shots.state('b',u); import paint; cam=paint.Cam(q['cam']); z=-8.85; fall=q['rack'][2]; x,y,_=cam((.36,1.06,z+1.66+fall)); k=pop(t,b+.02,.3)
    if fall>-1.7: put(im,pill(REAL['sprite'],30,(255,255,255),INK,(20,12),dot=(110,230,160)),x+70,y-46,k,1)
    put(im,pill('A real drop, 31 December 2026. Waiting cut.',22,INK,PAPER,(16,9),INK),330,64,1,min(1,u/.3))
    for i,(d,a,v,col) in enumerate(((B['drop']+.5,'DELETE  '+REAL['sprite'],str(REAL['destroyStatus']),(255,255,255)),(2.0,'Is it still there?',f"{REAL['goneStatus']} Not Found",(255,201,48)))):
        k=pop(u,d,.28); l=pill(f'{a}   {v}',38,col,INK,(28,18)); w=l[1].shape[1]; put(im,l,110+w/2,560+i*112,k,1)
REAL=None
def real():
    global REAL
    if REAL is None: L=[json.loads(x['body']) for x in json.load(open(HERE+'/out/real.json',encoding='utf8'))['log'] if '/drops/' in x['path'] and x['status']==200]; REAL=L[-1]['drop']
def card(im,t):   # the box comes down over the boss's head
    b=T['c']+C['box']; u=t-b
    if u<0: return im
    def f():
        im=Image.new('RGBA',(W*2,H*2),(211,164,105,255)); d=ImageDraw.Draw(im); rng=np.random.default_rng(3)
        for i in range(70): y=int(rng.uniform(0,H*2)); d.line((0,y,W*2,y),fill=(204,156,97,255),width=int(rng.uniform(2,7)))
        d.rectangle((1760,0,2080,250),fill=(239,224,194),outline=INK,width=8); [d.rounded_rectangle((x,300,x+520,540),110,fill=(0,0,0,0),outline=INK,width=16) for x in (1060,2260)]
        for x in (3440,3600): d.line((x,1960,x,1760),fill=INK,width=18); d.line((x-50,1820,x,1755,x+50,1820),fill=INK,width=18,joint='curve')
        d.line((240,1890,480,1890),fill=INK,width=14); d.line((240,1950,600,1950),fill=INK,width=14); return im
    k=s5(t,b,b+.42); im=cv2.warpAffine(im,np.float32([[mix(1,1.33,k),0,-320*k],[0,mix(1,1.33,k),-443*k]]),(W,H),flags=cv2.INTER_LINEAR,borderValue=INKB)   # the two of them stay in the eye holes
    p,al=layer('box',f); off=-H*(1-out(t,b,b+.3,3))+ (14*math.exp(-9*(u-.3))*math.cos((u-.3)*38) if u>.3 else 0); M=np.float32([[1,0,0],[0,1,off]]); a=cv2.warpAffine(al,M,(W,H))[...,None]; im=np.clip(im*(1-a)+cv2.warpAffine(p,M,(W,H))+.5,0,255).astype(np.uint8)
    c=T['card']
    for d,l,x,y in ((.05,words('Last Intern Standing',128,INK),960,465),(.35,words('Two AI interns. One trapdoor.',50,INK),960,590),(1.0,pill('What kind of boss are you?',56,INK,YE,(44,26),INK,18),960,735),(2.0,words('boss-bfj3g.sprites.app',44,INK),960,875),(2.3,words('Built on Fly.io Sprites. Voices by Deepgram.',28,INK),960,948)):
        k=pop(t,c+d,.3); put(im,l,x,y,.8+.2*k if k else 0,min(1,k))
    return im
def frame(i):
    t=i/60; real()
    if t<T['mail']: im=read('a',i); title(im,t)
    elif T['rack']<=t<T['proof']: im=read('b',round((t-T['rack'])*60)); rack(im,t)
    elif t>=T['c']: u=t-T['c']; im=read('c',round(u*60)); z=1+.05*ss(u,C['down']+1,C['lever'])*(1-s5(u,C['open'],C['open']+.25)); im=cv2.warpAffine(im,np.float32([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)]]),(W,H),flags=cv2.INTER_LINEAR) if z>1.0005 else im; im=card(im,t)
    else:
        n,f,c=game(t); im,xy=shoot(n,f,c)
        if n=='practice': k=center(box('practice','kip')); m=center(box('practice','tap .two button >> nth=1')); w=box('practice','tap .list button >> nth=0'); cursor(im,xy,t,[(T['say']-.35,640,560),(T['say']+.55,k[0]+20,k[1]+6),(T['tapM'],m[0]+20,m[1]+6,1),(T['why'],w[0]+150,w[1]+26,1)])
        if n=='real':
            s=center(taps[1]['box']); d=center(taps[2]['box']); w=taps[3]['box']; cursor(im,xy,t,[(T['send']-.7,760,600),(T['send'],s[0]+60,s[1]+6,1)]); cursor(im,xy,t,[(T['tapB']-1.1,640,560),(T['tapB'],d[0]+20,d[1]+6,1),(T['fallB'],w[0]+150,w[1]+26,1)])
            if T['send']+.9<t<T['ansA']+.1:
                for x,sp,dl in ((545,'intern-f469ef92',.95),(733,REAL['sprite'],1.12)): X,Y=xy(x,492); put(im,pill(sp,25,(255,255,255),INK,(16,10),dot=(110,230,160)),X,Y,pop(t,T['send']+dl,.3),1-ss(t,T['ansA']-.1,T['ansA']+.1))
    caption(im,t); return im
def raw(i): return frame(i).tobytes()
if __name__=='__main__':
    a=sys.argv[1:]
    if a and a[0]=='still':
        with Pool(8) as p: [cv2.imwrite(f'{HERE}/out/still-{float(x):06.2f}.png',im) for x,im in zip(a[1:],p.map(frame,[round(float(x)*60) for x in a[1:]]))]; sys.exit()
    f0,f1=(round(float(x)*60) for x in a[:2]) if len(a)>1 else (0,round(T['end']*60)); o=HERE+'/out/film.mp4'
    ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','60','-i','-','-ss',str(f0/60),'-i',HERE+'/out/sound.wav','-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',o],stdin=subprocess.PIPE)
    with Pool(12) as p:
        for x in p.imap(raw,range(f0,f1),chunksize=4): ff.stdin.write(x)
    ff.stdin.close(); ff.wait(); print(o,(f1-f0)/60,'s')
