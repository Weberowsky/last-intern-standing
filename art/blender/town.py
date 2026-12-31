# modele kamienic. Wymiary podaje sie tak, jak maja wyjsc na ekranie (px CSS miasta 1280x1700, ulica na y=816);
# funkcje same przeliczaja je na glebokosc yd.
from lib import *
INK='#1b2a38'; TD=14; TW=12.8; TZC=2.1; GY=816
ITEMS=[]
def sx(p,yd): return (p-640)/100*(TD+yd)/TD
def sz(p,yd): return ((GY-p)/100-TZC)*(TD+yd)/TD+TZC
def house(x0,x1,ytop,col,trim,cols,seed,yd,roof=None,dep=2.4,door=None,shop=False,items=True):
    a,b=sx(x0,yd),sx(x1,yd); top=sz(ytop,yd); W=b-a; cx=(a+b)/2; body=M(col,.9); t=M(trim,.7); wh=M('#ffffff'); ik=M(INK)
    box(cx,yd+dep/2,top/2,W,dep,top,body,0); box(cx,yd+dep/2-.06,top+.07,W+.16,dep+.12,.16,t,.01); box(cx,yd+dep/2-.03,top-.12,W+.05,dep+.05,.06,t,0); box(cx,yd-.02,.09,W+.03,.06,.18,M('#8f9aa3'),0)
    if roof=='chimney': box(cx-W*.24,yd+1.0,top+.36,.34,.4,.5,M('#b9654a'),0); box(cx-W*.24,yd+1.0,top+.64,.42,.48,.07,t,0); [cyl(cx-W*.24+s*.08,yd+1.0,top+.74,.05,.16,M('#d9774c'),bev=0) for s in (-1,1)]
    if roof=='tank':
        q=cx+W*.2; cyl(q,yd+1.1,top+.66,.32,.58,M('#b98255'),bev=0); cyl(q,yd+1.1,top+1.06,.37,.26,M('#8a5a36'),bev=0,r2=.02); [cyl(q,yd+1.1,top+k,.328,.03,M('#8a5a36'),bev=0) for k in (.52,.8)]
        for s in (-1,1): box(q+s*.22,yd+.95,top+.24,.05,.05,.34,ik,0)
    if roof=='shed': box(cx,yd+1.2,top+.33,W*.34,.6,.42,M('#c5ced1'),0); box(cx,yd+1.2,top+.57,W*.4,.7,.06,t,0); box(cx-.02,yd+.89,top+.3,.2,.03,.34,M('#5c6872'),0)
    if roof=='antenna': cyl(cx+W*.18,yd+.8,top+.5,.02,.9,ik,bev=0); [box(cx+W*.18,yd+.8,top+.9-k*.16,.5-k*.1,.025,.025,ik,0) for k in range(3)]
    gl=M('#cfe3ee'); wa=M('#ffe9a8'); z0=top-.62; use=z0-1.5; rows=int(use/.74); pitch=use/max(rows,1); cw=(W-.2)/cols; ww=cw-.2
    for r in range(rows+1):
        zz=z0-r*pitch
        for c in range(cols):
            wx=a+.1+cw*(c+.5); k=(r*7+c*5+seed)%9
            window(wx,yd,zz,ww,.62,wa if k in (2,5) else gl)
            if items and k in (0,2,5): ITEMS.append((k,wx,yd-.1,zz-.325,(r+c)%5,(r+c+seed)%3,yd))
            if k in (7,3):
                for s in (-1,1): box(wx+s*ww*.33,yd-.05,zz+.05,ww*.26,.03,.5,t,0)
    # parter: drzwi z daszkiem i duza szyba
    dc=a+W*(door if door is not None else .22); box(dc,yd-.02,.42,.52,.06,.84,wh,0); box(dc,yd-.05,.4,.4,.05,.76,t,0); box(dc,yd-.08,.56,.24,.03,.26,gl,0); sph(dc+.13,yd-.09,.36,.022,.02,.022,M('#ffc930')); box(dc,yd-.16,.03,.6,.36,.07,M('#c5ced1'),0); box(dc,yd-.16,.9,.62,.34,.06,t,0)
    L,R=(dc+.36,b-.14) if (door if door is not None else .22)<.5 else (a+.14,dc-.36)
    if shop:
        m=(L+R)/2; w=R-L; box(m,yd-.02,.46,w,.06,.56,wh,0); box(m,yd-.04,.46,w-.1,.06,.46,gl,0); n=max(4,int(w/.16)); 
        for i,cc in enumerate(('#c9a558','#8fb7a6','#c8506e','#e6e2d3','#5a7fa8')):   # towar na wystawie
            q=L+.16+(w-.32)*i/4; h=(.2,.14,.24,.17,.21)[i]
            box(q,yd-.08,.24+h/2,.17,.05,h,M(cc),0) if i%2 else cyl(q,yd-.08,.24+h/2,.075,h,M(cc),bev=0)
        for i in range(n): box(L+w*(i+.5)/n,yd-.2,.84,w/n,.42,.05,t if i%2 else wh,0,(24,0,0))
    else:
        n=max(1,int((R-L)/.75)); 
        for i in range(n): window(L+(R-L)*(i+.5)/n,yd,.52,min(.5,(R-L)/n-.16),.5,wa if (i+seed)%3==0 else gl)
def window(x,yd,z,w,h,glass):
    fr=M('#ffffff'); box(x,yd-.005,z,w+.08,.05,h+.08,fr,0); box(x,yd-.02,z,w,.05,h,glass,0); box(x,yd-.045,z,.03,.03,h,fr,0); box(x,yd-.045,z+h*.09,w,.03,.03,fr,0); box(x,yd-.12,z-h/2-.05,w+.1,.24,.06,fr,0)
def tree(p,yd,s=1):
    x=sx(p,yd); cyl(x,yd,.3*s,.05*s,.6*s,M('#7f5a35'),bev=0); g=M('#5cab6b')
    for a,b,q in ((0,1.02,.36),(-.22,.8,.26),(.23,.82,.27)): sph(x+a*s,yd+(.05 if a else 0),b*s,q*s,q*s*.8,q*s,g)
def post(p,yd):
    x=sx(p,yd); m=M('#2f3a49'); cyl(x,yd,.62,.025,1.24,m,bev=0); cyl(x,yd,.05,.06,.1,m,bev=0); box(x,yd,1.27,.3,.05,.05,m,0)
    for s in (-1,1): sph(x+s*.13,yd,1.19,.065,.065,.065,M('#fff4d8'))
def town():
    # tylny rzad: domyka szczeliny za biurowcem
    house(352,482,508,'#bfe3d5','#3f8f70',2,5,2.6,'antenna',door=.75)
    house(478,640,556,'#e9dcc3','#8a6a48',3,2,3.0,None,door=.3)
    house(640,800,528,'#c3c8d4','#5c6872',3,8,3.0,'shed',door=.3)
    house(796,928,586,'#f3b6b0','#a8505a',2,1,2.6,'chimney',door=.25)
    # boczne w glebi
    house(-40,176,520,'#a3c4de','#4d6f9c',3,1,1.2,'chimney',door=.7)
    house(1112,1330,474,'#cfc6ec','#7a5aa0',3,4,1.2,'tank',door=.3)
    # pierwszy plan; dachy puste, bo stoja na nich billboardy gry
    house(150,376,452,'#f6c0a5','#a63d4a',3,0,0,None,door=.2,shop=True)
    house(904,1144,560,'#f5da8d','#b9862a',4,3,0,None,door=.8,shop=True)
    box(0,2.6,-.06,22,5.6,.12,M('#c3cbd0'),0)            # chodnik
    box(0,-.28,-.05,22,.16,.13,M('#8f9aa3'),0)          # kraweznik
    for p in (430,852): tree(p,-.12,.86)
    for p in (128,1160): post(p,-.02)
    tree(28,.3,.8); tree(1252,.3,.85)
