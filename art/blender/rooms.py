from lib import *
INK='#1b2a38'; RED='#d8433a'; random.seed(4)
def pz(py): return (637-py)/100
def px(p): return (p-195)/100
DEP=1.75
CON=lambda: M('#a9b3b7',.9,bump=.35)
def bricks(z0,z1):
    cols=[M(c,.9,bump=.4) for c in ('#c4603f','#b95636','#cf6d49','#a94b30')]; mor=M('#8d7a70',.95)
    for s in (-1,1):
        box(s*1.89,DEP/2+.02,(z0+z1)/2,.1,DEP,z1-z0,mor,0)
        z=z0+.045; k=0
        while z<z1-.03:
            # front: polowki; bok wewnetrzny gladki
            for (a,w) in (((-.03,.062),(.032,.05)) if k%2 else ((-.032,.05),(.03,.062))): box(s*1.89+a,.0,z,w,.12,.074,random.choice(cols),.008,seg=2)
            z+=.087; k+=1
def shell(z0,z1,col,col2,dado=.42,panels=False,side=None):
    w=M(col,.85,bump=.06); box(0,DEP+.05,(z0+z1)/2,3.9,.1,z1-z0,w,0)
    for s in (-1,1): box(s*1.832,DEP/2,(z0+z1)/2,.016,DEP,z1-z0,M(side or col,.85),0)
    d=M(col2,.8); box(0,DEP-.012,z0+dado/2,3.66,.024,dado,d,.004); box(0,DEP-.025,z0+dado,3.66,.05,.035,M('#ffffff',.6),.01); box(0,DEP-.02,z0+.05,3.66,.05,.1,M('#ffffff',.6),.012)
    for s in (-1,1): box(s*1.818,DEP/2,z0+dado/2,.02,DEP,dado,d,.004); box(s*1.81,DEP/2,z0+dado,.045,DEP,.035,M('#ffffff',.6),.01); box(s*1.812,DEP/2,z0+.05,.045,DEP,.1,M('#ffffff',.6),.012)
    if panels:
        i=-1.7
        while i<1.75: box(i,DEP-.006,(z0+z1)/2+.2,.018,.02,z1-z0-.4,M('#9fcfbd',.8),.004); i+=.24
LN=(-.97,.97)
def slab(zt,zb,top='#c9b596',holes=True,open_=True):
    """strop z dwoma szybami otwartymi od frontu (szyb y 0..1.05)"""
    c=CON(); zm=(zt+zb)/2; h=zt-zb; segs=[(-1.84,-1.39),(-.55,.55),(1.39,1.84)]
    for a,b in segs: box((a+b)/2,.525,zm,b-a,1.05,h,c,.012)
    box(0,(1.05+DEP)/2,zm,3.68,DEP-1.05,h,c,.005)
    fl=M(top,.55,.15)
    for a,b in segs: box((a+b)/2,.54,zt+.012,b-a,1.03,.03,fl,.006)
    box(0,(1.05+DEP)/2,zt+.012,3.66,DEP-1.05,.03,fl,.004)
    dk=M('#2a3644',.8)
    for l in LN:
        ye=M('#ffc930',.5,.2); bk=M('#23303d',.6)
        for s in (-1,1):
            box(l+s*.435,-.012,zm+.01,.055,.05,h+.06,ye,.008)
            for k in range(int(h/.12)+1): 
                if zb+.05+k*.12<zt: box(l+s*.435,-.039,zb+.05+k*.12,.053,.006,.045,bk,.002,(0,s*35,0))
def flap(l,z,openang=0):
    org=M('#ff5a1f',.4,.4); bk=M('#23303d',.5,.2)
    for s in (-1,1):
        g=grp(l+s*.42,.0,z); 
        box(-s*.21,.53,0,.415,1.02,.05,org,.012)
        for k in range(4): 
            for kk in range(1): box(-s*(.06+k*.1),-.0+.53,.0,.045,1.026,.054,bk,.004,(0,0,0))
        g.rotation_euler=(0,math.radians(s*openang),0); PAR[0]=None
def frame(x,z,w,h,t,col='#ffffff',sz=.09,y=None,ink=INK):
    y=DEP-.04 if y is None else y
    box(x,y,z,w+.05,.05,h+.05,M(INK,.4,.3),.012); box(x,y-.022,z,w,.02,h,M(col,.6),.004)
    if t: text(t,x,y-.036,z,sz,M(ink),ls=1.05)
def clock(x,z,r=.15,y=None):
    y=DEP-.05 if y is None else y
    cyl(x,y,z,r,.07,M(INK,.35,.4),'y',.015); cyl(x,y-.03,z,r*.86,.03,M('#ffffff',.5),'y',.004); box(x,y-.05,z+r*.28,.016,.01,r*.6,M(INK),.002); box(x+r*.22,y-.05,z-r*.1,.016,.01,r*.45,M(INK),.002,(0,120,0)); sph(x,y-.052,z,.014,.01,.014,M(RED))
def window(x,z,w,h):
    y=DEP-.02; box(x,y,z,w,.02,h,M('#cfe6f2',.3,emit=.9),0); bl=[M('#8fabbb',.8),M('#a5bdc9',.8),M('#7d9aab',.8)]; X=x-w/2; i=0
    while X<x+w/2-.02:
        ww=min(random.uniform(.12,.22),x+w/2-X); hh=random.uniform(.25,.7)*h; box(X+ww/2,y-.012-.006*(i%2),z-h/2+hh/2,ww,.012,hh,bl[i%3],0); X+=ww; i+=1
    fr=M('#ffffff',.45,.2)
    for s in (-1,1): box(x+s*w/2,y-.03,z,.05,.09,h+.05,fr,.01); box(x,y-.028,z+s*h/2,w+.04,.082,.05,fr,.01)
    box(x,y-.03,z,.03,.06,h,fr,.008); box(x,y-.03,z+h*.12,w,.06,.03,fr,.008); box(x,y-.09,z-h/2-.05,w+.2,.2,.05,fr,.014)
def flange(y,z,r,c,sides=(-1,1)):
    # kolnierz tam, gdzie rura wchodzi w boczna sciane
    for s in sides: cyl(s*1.8,y,z,r*1.7,.05,M(c),'x',.006)
def stool(x,y,z,h=.25,c='#7f8b91'):
    cyl(x,y,z+h-.03,.17,.06,M(c,.5),bev=.015); cyl(x,y,z+h/2,.03,h-.06,M('#5c6872'),bev=0); cyl(x,y,z+.02,.14,.035,M('#5c6872'),bev=.008)
def lamp(x,z,w,y=.75):
    m=M('#ffffff',.4,.2); box(x,y,z-.06,w,.2,.05,m,.015); box(x,y,z-.092,w-.05,.14,.02,M('#fff4d8',.4,emit=5),.006)
    for s in (-1,1): cyl(x+s*w*.35,y,z-.02,.01,.08,M(INK),bev=0)
def crt(x,y,z,s=1,c='#9ad7c0'):
    b=M('#e8e2cf',.55,.1); box(x,y,z+.17*s,.36*s,.3*s,.3*s,b,.035*s); box(x,y+.12*s,z+.17*s,.24*s,.2*s,.22*s,b,.03*s); box(x,y-.15*s,z+.18*s,.27*s,.02,.2*s,M(INK,.3,.5),.02*s); box(x,y-.158*s,z+.18*s,.23*s,.012,.16*s,M(c,.2,.8,emit=.9),.012); box(x,y,z+.012,.3*s,.24*s,.03,b,.01)
def plant(x,y,z,s=1):
    cyl(x,y,z+.1*s,.1*s,.2*s,M('#d9774c',.8),bev=.012,r2=.13*s); cyl(x,y,z+.2*s,.14*s,.04*s,M('#d9774c',.8)); cyl(x,y,z+.215*s,.115*s,.02,M('#4a372c',1),bev=0)
    for i in range(9):
        a=i*2.4; r=.1+.05*(i%3); h=(.32+.1*((i*7)%4))*s; g=M(('#3f8f57','#5cab6b','#2f7a49')[i%3],.45,.3)
        o=sph(x+math.cos(a)*r*s,y+math.sin(a)*r*s,z+.2*s+h*.5,.035*s,.012*s,h*.55,g,(math.degrees(-math.sin(a)*.42),math.degrees(math.cos(a)*.42),0))
def chair(x,y,z,rot=0,c='#138a5e'):
    g=grp(x,y,z); f=M(c,.85,bump=.15); k=M('#2a323c',.4,.3); m=M('#aeb9be',.25,metal=.8)
    for i in range(5):
        a=math.radians(90+72*i); tube([(0,0,.14),(math.cos(a)*.27,math.sin(a)*.27,.09)],.024,k,[1.2,.8]); sph(math.cos(a)*.28,math.sin(a)*.28,.045,.045,.045,.045,k)
    cyl(0,0,.28,.032,.3,m); cyl(0,0,.2,.05,.12,k); blob(0,-.02,.5,.56,.52,.14,f,.45,n=4); blob(0,.24,.95,.54,.13,.6,f,.42); tube([(0,.2,.45),(0,.33,.55),(0,.33,.8)],.028,k)
    for zz in (.82,.95,1.08): box(0,.172,zz,.4,.01,.012,M('#0c5f41'),.003)
    for s in (-1,1): tube([(s*.25,.05,.5),(s*.33,.05,.55),(s*.33,.05,.68)],.022,k); blob(s*.33,-.02,.71,.08,.32,.05,k,.4,n=3)
    g.rotation_euler=(0,0,math.radians(rot)); PAR[0]=None; return g
def gear(x,y,z,r,c='#e2c47e'):
    m=M(c,.35,.2,metal=.35); cyl(x,y,z,r*.85,.09,m,'y',.012); n=int(r*60)
    for i in range(n): a=2*math.pi*i/n; o=box(x+math.cos(a)*r*.9,y,z+math.sin(a)*r*.9,r*.2,.085,.055,m,.01,(0,-math.degrees(a),0),2)
    cyl(x,y-.05,z,r*.45,.03,M('#c9a558',.35,metal=.35),'y'); cyl(x,y-.07,z,r*.17,.05,M(INK,.3,.5),'y')
def roof(z):
    c=M('#8f9aa3',.85,bump=.2); box(0,DEP/2,z+.1,3.96,DEP+.16,.2,c,.02); box(0,-.05,z+.22,4.0,.14,.07,M('#b6bfc5',.7),.015)
    for s in (-1,1): box(s*1.93,DEP/2,z+.22,.14,DEP+.1,.07,M('#b6bfc5',.7),.015)
def room5():
    z1=pz(216); shell(0,z1,'#bfe3d5','#93c9b4',.42,True); bricks(-.65,z1+.0)
    slab(0,-.65,'#d8c7a6'); roof(z1); 
    # komora z zebatkami
    box(0,.02,-.33,1.02,.06,.5,M('#5c6872',.8),.01); gear(-.24,-.05,-.3,.2); gear(.05,-.05,-.4,.14,'#d1b16b'); gear(.29,-.05,-.27,.18)
    for s in (-1,1): tube([(s*1.7,-.03,-.2),(s*1.7,-.03,-.5),(s*1.42,-.03,-.52)],.025,M('#7f8b91',.35,.3,metal=.3))
    tube([(-1.82,1.2,z1-.28),(1.82,1.2,z1-.28)],.045,M('#9fb0b7',.3,metal=.6)); flange(1.2,z1-.28,.045,'#7f8b91')
    for x in (-1.35,0,1.35): cyl(x,1.2,z1-.28,.066,.08,M('#7f8b91',.3,metal=.6),'x'); box(x,1.2,z1-.12,.03,.03,.24,M('#7f8b91'),0)
    frame(1.32,pz(265),.56,.2,'', '#dfe7ea'); 
    for k in range(4): box(1.32,DEP-.085,pz(258)-k*.045,.5,.03,.014,M('#8b98a3',.5),.003)
    clock(0,pz(425),.15); window(0,pz(490),.86,.68)
    frame(-1.42,pz(278),.4,.46,'ASK\nLESS','#ffc930',.1)
    # biurko
    wd=M('#d8b07a',.5,.15); mt=M('#7f8b91',.4,metal=.5); y=1.36
    box(0,y,.36,.84,.46,.045,wd,.012)
    for s in (-1,1): box(s*.38,y-.18,.18,.035,.035,.34,mt,.006); box(s*.38,y+.18,.18,.035,.035,.34,mt,.006)
    box(-.22,y,.21,.24,.4,.26,M('#a9b6bb',.5),.012)
    for k in (0,1): box(-.22,y-.2,.27-k*.12,.2,.02,.1,M('#c5d0d4',.5),.006); box(-.22,y-.215,.27-k*.12,.07,.012,.015,mt,.003)
    crt(.03,y+.02,.385,.88); box(.03,y-.17,.395,.26,.09,.02,M('#efe9d8',.6),.006); cyl(-.3,y-.1,.43,.035,.08,M('#ffffff',.3,.6),bev=.006)
    for k in range(3): box(.3+(k%2)*.014,y-.02,.398+k*.034,.17,.2,.032,M(('#fffdf6','#7fb3a0','#fffdf6')[k],.8),.002,(0,0,(k*17)%9-4))
    plant(1.58,.9,.02,1.15); r=M('#e23b2e',.25,.6); cyl(-1.68,.75,.16,.06,.26,r,bev=.03); cyl(-1.68,.75,.31,.022,.06,M(INK)); tube([(-1.68,.75,.33),(-1.62,.72,.34),(-1.6,.7,.24)],.012,M(INK))
    for x in (-1.0,1.0): lamp(x,z1-.32,.8,.95)
def room4():
    z0=pz(962); z1=-.65; shell(z0,z1,'#f4cf72','#dfae48',.42); bricks(z0-.24,z1); slab(z0,z0-.24,'#b98d5a')
    for x,w in ((-1.61,.3),(0,.72),(1.61,.3)): lamp(x,z1,w,.7)
    frame(0,pz(760),.86,.22,'4  ACCOUNTING','#ffffff',.112,DEP-.1); frame(-1.55,pz(772),.36,.42,'0 DAYS\nSINCE\nAUDIT','#ffffff',.076); window(-.92,pz(795),.56,.6)
    frame(.02,pz(812),.86,.56,'', '#ffffff'); y=DEP-.085; ax=M(INK); box(-.33,y,pz(812),.014,.01,.42,ax,.002); box(.03,y,pz(832),.74,.01,.014,ax,.002); tube([(-.31,y,pz(794)),(-.16,y,pz(803)),(-.02,y,pz(799)),(.13,y,pz(817)),(.35,y,pz(828))],.016,M(RED,.4),res=1)
    cols=['#d8433a','#2f63a8','#ffc930','#1c8f63','#ffffff','#7a5aa0','#ef8a5a','#3b4658']
    for zz in (pz(792),pz(838)):
        box(.98,DEP-.14,zz,.74,.26,.04,M('#b57b47',.5,.15),.008); X=.68; i=int(zz*10)
        while X<1.27: w=random.uniform(.05,.085); h=random.uniform(.2,.3); box(X,DEP-.14,zz+.02+h/2,w-.006,.18,h,M(cols[i%8],.6),.008,(0,0,0)); X+=w; i+=1
    # szafa kartotekowa
    x=-1.6; box(x,1.0,z0+.52,.36,.44,1.0,M('#9fb0b7',.45,.1,metal=.2),.015)
    for k in range(5): box(x,.775,z0+.125+k*.197,.31,.02,.175,M('#b4c2c8',.45,.1),.01); box(x,.755,z0+.15+k*.197,.1,.025,.025,M(INK,.3,.5),.006)
    box(x+.01,.98,z0+1.1,.3,.34,.15,M('#d3a262',.85),.01); box(x+.01,.98,z0+1.19,.32,.36,.05,M('#c3914f',.85),.008)
    wd=M('#c08b52',.5,.15); y=1.0; box(-.02,y,z0+.4,1.0,.5,.05,wd,.012)
    for a in (-.45,.42): 
        for b in (-.2,.2): box(a,y+b,z0+.2,.04,.04,.38,M('#7f5a35',.6),.006)
    crt(-.3,y,z0+.43,.95,'#b7e08a')
    for k in range(18): box(-.03+random.uniform(-.012,.012),y+.02,z0+.44+k*.024,.17,.22,.022,M('#fffdf6' if k%2 else '#ddd6c2',.85),.002,(0,0,random.uniform(-6,6)))
    stool(.3,.86,z0+.02)
    # ksiegowa
    sm(.32,.82,z0+.02,'#7b4a30','#1f1c22','#7a5aa0','#3b4658','afro',sit=True); sm(1.52,.7,z0+.02,'#f0c7a4','#c9c4bc','#4f8a7f','#39485a','bald',paper=True)
def sm(x,y,z,skin,hair,top,legs,style,sit=False,paper=False,face=0):
    g=grp(x,y,z); sk=M(skin,.5,.15,sss=.1); h=M(hair,.6 if style=='afro' else .4,.1,bump=.8 if style=='afro' else 0); t=M(top,.8); l=M(legs,.75); k=M('#1d1e24',.35,.3); up=0
    if sit:
        up=.0
        for s in (-1,1): tube([(s*.07,.02,.38),(s*.075-.12,-.13,.37),(s*.075-.12,-.15,.1)],.062,l); blob(s*.075-.13,-.19,.045,.11,.2,.08,k,.5,n=3)
        cyl(0,.02,.28,.15,.05,M('#7f8b91',.4)); cyl(0,.02,.14,.025,.26,M('#7f8b91',.4,metal=.5)); cyl(0,.02,.02,.14,.03,k)
    else:
        for s in (-1,1): tube([(s*.075,0,.1),(s*.07,0,.44)],.066,l); blob(s*.078,-.03,.04,.12,.22,.08,k,.5,n=3)
    blob(0,0,.6,.33,.24,.38,t,.55,n=4)
    if sit: 
        for s in (-1,1): tube([(s*.15,0,.7),(s*.17-.06,-.12,.56),(-.17+s*.05,-.2,.5)],.048,t,[1,.95,.8]); sph(-.2+s*.05,-.22,.5,.042,.04,.035,sk)
    else:
        tube([(-.16,0,.7),(-.21,-.02,.54),(-.19,-.05,.4)],.05,t,[1,.95,.8]); sph(-.19,-.06,.36,.042,.04,.045,sk)
        if paper: tube([(.16,0,.7),(.21,-.05,.54),(.14,-.17,.52)],.05,t,[1,.95,.8]); sph(.13,-.2,.52,.042,.04,.04,sk); box(.13,-.235,.58,.14,.012,.19,M('#ffffff',.8),.004)
        else: tube([(.16,0,.7),(.21,-.02,.54),(.19,-.05,.4)],.05,t,[1,.95,.8]); sph(.19,-.06,.36,.042,.04,.045,sk)
    tube([(0,0,.76),(0,0,.84)],.06,sk); H=.98; blob(0,0,H,.33,.3,.32,sk,.65,n=4)
    if style=='afro': 
        o=sph(0,.05,H+.09,.255,.2,.225,h); 
        for i in range(60):
            a=random.uniform(0,6.28); b=random.uniform(-.5,1.5); q=Vector((math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b)))
            if q.y<-.45 and q.z<.45: continue
            sph(q.x*.245,.05+q.y*.19,H+.09+q.z*.215,.05,.05,.05,h)
    if style=='bald':
        for s in (-1,1): sph(s*.165,.03,H-.0,.035,.09,.07,h)
    for s in (-1,1): sph(s*.066,-.148,H-.005,.018,.01,.025,M('#101418',.1,1)); sph(s*.17,.0,H-.02,.028,.028,.04,sk); tube([(s*.09,-.142,H+.05),(s*.045,-.15,H+.055)],.008,M(hair if style!='bald' else '#9a948b'))
    tube([(-.035,-.148,H-.085),(.035,-.148,H-.085)],.007,M('#6b2f25')); sph(0,-.158,H-.035,.017,.016,.015,sk); PAR[0]=None
