from rooms import *
D2=DEP-.085
def rng(x,y,z,r,t,mat,seg=36):
    tube([(x+math.cos(2*math.pi*i/12)*r,y,z+math.sin(2*math.pi*i/12)*r) for i in range(12)],t,mat,cyclic=True,res=6)
def pipe(pts,r,c):  # rura z ostrymi kolanami
    m=M(c,.35,.3)
    for a,b in zip(pts,pts[1:]):
        a=Vector(a); b=Vector(b); d=b-a; o=cyl(*((a+b)/2),r,d.length,m,bev=0,seg=20); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for p in pts[1:-1]: sph(*p,r*1.25,r*1.25,r*1.25,m)
def base(zf,zc,col,col2,floor):
    shell(zf,zc,col,col2,.42); bricks(zf-.24,zc); slab(zf,zf-.24,floor)
def room3():
    z=pz(1242); zc=pz(986); base(z,zc,'#f7bfa2','#e79f7e','#d9a27c'); lamp(0,zc,.9,.7)
    frame(0,zc-.55,1.1,.26,'3  COULD BE AN EMAIL','#ffffff',.082,DEP-.1)
    x,zz=0,zc-1.14; frame(x,zz,1.04,.66,None,'#ffffff'); text('SYNERGY',x,D2,zz+.2,.12,M(INK))
    cyl(x-.17,D2,zz-.08,.15,.012,M('#9ad7c0'),'y',0)
    for k in (-1,0,1): rng(x+k*.17,D2-.012,zz-.08,.15,.009,M(INK))
    window(.98,zc-.98,.72,.78)
    frame(-1.0,zc-1.02,.6,.76,None,'#ffffff'); sph(-1.0,D2,zc-.92,.12,.012,.13,M('#d99e73')); blob(-1.0,D2,zc-1.18,.42,.02,.2,M('#3b4658'),.7,n=4); box(-1.0,D2-.02,zc-1.3,.44,.02,.1,M(YE_),.004); text('FOUNDER',-1.0,D2-.04,zc-1.3,.06,M(INK))
    clock(-1.6,zc-.62,.13); frame(1.62,zc-1.0,.34,.4,'AGENDA','#ffffff',.066); 
    # stol
    wd=M('#b98255',.5,.2); mt=M('#8f9aa3',.4,metal=.3); box(0,1.3,z+.45,1.12,.56,.06,wd,.02); cyl(0,1.3,z+.23,.05,.4,mt); cyl(0,1.3,z+.03,.24,.05,mt)
    cyl(-.02,1.16,z+.53,.04,.09,M('#ffffff'),bev=.004); box(.16,1.2,z+.49,.16,.12,.014,M('#ffffff'),.002)
    plant(1.6,1.45,z+.02,1.0)
YE_='#ffc930'
def room2():
    z=pz(1522); zc=pz(1266); base(z,zc,'#b7d6ec','#8fb6d4','#9db4c4')
    for k,c in ((.16,'#ff8f5c'),(.27,'#7fd0a8')): pipe([(-1.82,1.25,zc-k),(1.82,1.25,zc-k)],.032,c)
    frame(0,zc-.55,1.0,.26,'2  SERVER ROOM','#ffffff',.092,DEP-.1)
    for i,(x,n,c) in enumerate(((-.36,'BOSS','#0b7f56'),(0,'INTERN','#ff5a1f'),(.36,'INTERN','#ff5a1f'))):
        y=1.32; box(x,y,z+.76,.33,.5,1.5,M('#2f3a49',.5),.012); fy=y-.255; box(x,fy,z+1.4,.27,.012,.14,M('#ffffff'),.003); text(n,x,fy-.012,z+1.4,.066,M(INK))
        for k in range(8):
            zz=z+1.24-k*.15; box(x,fy,zz,.27,.02,.1,M('#5a6b82',.5),.006); 
            for q,cc in ((-.085,c if k%3 else YE_),(-.03,'#8ff0c4' if k%2 else c)): cyl(x+q,fy-.014,zz,.017,.01,M(cc),'y',0)
            box(x+.065,fy-.014,zz,.08,.006,.016,M('#c5d3dc'),0)
        tube([(x,1.32,z+1.5),(x+.02,1.36,z+1.75),(x,1.45,zc-.27)],.018,M('#3b4658'))
    x,zz=-1.02,zc-.98; cyl(x,DEP-.05,zz,.31,.1,M('#c5ced1'),'y',.012); cyl(x,DEP-.1,zz,.25,.03,M('#2f3a49'),'y',.004)
    for k in range(4):
        a=k*math.pi/2+.4; o=blob(x+math.cos(a)*.12,DEP-.13,zz+math.sin(a)*.12,.2,.02,.12,M('#9fb0b7'),.8,n=3); o.rotation_euler=(0,-a,0)
    cyl(x,DEP-.15,zz,.045,.03,M(YE_),'y',.004)
    frame(1.06,zc-.9,.66,.44,'DO NOT PET\nTHE SERVERS',YE_,.078)
    tube([(-.52,1.3,z+1.36),(-.85,1.35,z+.95),(-1.3,1.5,z+1.15),(-1.82,1.5,z+1.3)],.026,M('#ff8f5c')); tube([(.52,1.3,z+1.1),(.95,1.35,z+.75),(1.4,1.45,z+.98),(1.82,1.4,z+.95)],.026,M('#7fd0a8')); tube([(.52,1.3,z+.8),(.9,1.3,z+.45),(1.3,1.25,z+.36),(1.5,1.2,z+.4)],.026,M(YE_))
    y=1.1; x=1.6; box(x,y,z+.38,.36,.4,.74,M('#e6e2d3',.5),.02); box(x,y-.205,z+.6,.27,.012,.19,M('#2f3a49'),.01); text('404',x,y-.22,z+.6,.105,M('#8ff0c4'))
    for k in range(3): box(x-.02,y-.205,z+.4-k*.075,.22,.008,.014,M(INK),0)
    cyl(x+.1,y-.205,z+.13,.028,.02,M('#e23b2e'),'y',.003)
def room1():
    z=pz(1802); zc=pz(1546); base(z,zc,'#d5cfee','#b3abda','#c9bfa6'); lamp(0,zc,.74,.7)
    frame(0,zc-.5,.94,.25,'1  KITCHEN','#ffffff',.095,DEP-.1); window(-1.0,zc-.92,.68,.74); clock(.98,zc-.62,.15); frame(.98,zc-1.18,.62,.5,'WHOSE\nFISH IS\nTHIS',YE_,.086); frame(-1.6,zc-.98,.32,.42,'WASH\nYOUR\nCUP','#ffffff',.066)
    for r_ in range(4):
        for c in range(9): box(-.44+c*.11,DEP-.012,z+.72+r_*.1,.107,.02,.097,M('#ffffff' if (r_+c)%2 else '#dcd6f3',.4),0)
    y=1.4; wh=M('#f7f6f2',.5,.1); box(0,y,z+.27,1.02,.62,.5,wh,.01); box(0,y-.02,z+.55,1.1,.7,.06,M('#8f9aa3',.4),.012)
    for x in (-.34,0,.34): box(x,y-.32,z+.28,.31,.02,.44,M('#ffffff',.5),.008); box(x+.1,y-.34,z+.42,.05,.02,.02,M(INK),.002)
    wd=M('#d8b483',.5,.15)
    for s in (-1,1): box(s*.235,DEP-.17,z+1.36,.45,.32,.4,wd,.012); box(s*.235,DEP-.335,z+1.36,.4,.012,.35,M('#e0bf90'),.004); cyl(s*.07,DEP-.35,z+1.27,.02,.02,M(INK),'y',0)
    mb=M('#e6e2d3',.5); box(-.27,y-.05,z+.71,.44,.36,.25,mb,.016); box(-.32,y-.235,z+.71,.28,.012,.18,M('#6d5722'),.004); sph(-.33,y-.25,z+.71,.075,.01,.036,M('#ff9b52')); o=cyl(-.235,y-.25,z+.71,.036,.012,M('#ff9b52'),'y',0,seg=3)
    for k,c in ((.05,'#ff5a1f'),(-.03,INK)): cyl(-.1,y-.235,z+.71+k,.02,.014,M(c),'y',0)
    for k in range(3): tube([(-.38+k*.1,y-.1,z+.87),(-.41+k*.1,y-.1,z+.92),(-.37+k*.1,y-.1,z+.98),(-.4+k*.1,y-.1,z+1.03)],.013,M('#0b7f56'))
    rd=M('#e23b2e',.35,.4); box(.27,y,z+.74,.25,.3,.32,rd,.02); box(.27,y-.155,z+.82,.16,.012,.09,M('#ffffff'),.004); box(.27,y-.16,z+.64,.14,.02,.1,M('#8c211a'),.004); cyl(.27,y-.19,z+.62,.04,.07,M('#ffffff'),bev=.003)
    x=1.6; y=1.2; fr=M('#e4eef1',.35,.3); box(x,y,z+.4,.36,.5,.76,fr,.025); box(x,y,z+1.02,.36,.5,.44,fr,.025); box(x-.13,y-.262,z+.68,.025,.03,.18,M(INK),.004); box(x-.13,y-.262,z+.95,.025,.03,.16,M(INK),.004); box(x+.04,y-.258,z+1.04,.2,.01,.2,M('#ffffff'),.003); text('NOT\nYOURS',x+.04,y-.27,z+1.04,.05,M(INK))
def roomB():
    z=pz(2196); zc=pz(1826); shell(z,zc,'#9aa0b4','#7c8296',.42); 
    for s in (-1,1): pass
    bricks(z,zc); box(0,DEP/2,z-.06,3.9,DEP,.12,M('#8d93a0',.9),0)
    for r_ in range(9):
        for c in range(9):
            x=-1.7+c*.42+(.21 if r_%2 else 0)
            if x<1.7: box(x,DEP-.004,z+.75+r_*.3,.2,.012,.018,M('#7a8094'),0)
    o_='#e2703f'; pipe([(-1.82,1.3,zc-.2),(1.82,1.3,zc-.2)],.05,o_); pipe([(.98,1.35,zc-.2),(.98,1.35,zc-1.46),(1.82,1.35,zc-1.46)],.05,o_); pipe([(-.98,1.55,zc-1.0),(-.98,1.55,zc-1.5),(-1.82,1.55,zc-1.5)],.05,o_)
    x,zz=-.98,zc-.98; cyl(x,1.5,zz,.27,.1,M(INK),'y',.01); cyl(x,1.44,zz,.24,.02,M('#ffffff'),'y',.003); text('HR',x,1.42,zz-.13,.09,M(INK))
    for k in range(-4,5): a=math.radians(90-k*30); box(x+math.cos(a)*.19,1.425,zz+math.sin(a)*.19,.05,.008,.014,M(INK),0,(0,-math.degrees(a),0))
    a=math.radians(48); box(x+math.cos(a)*.08,1.41,zz+math.sin(a)*.08,.19,.01,.028,M('#ff5a1f'),0,(0,-48,0)); cyl(x,1.4,zz,.03,.02,M(INK),'y',0)
    x,zz=.98,zc-1.12; rng(x,1.2,zz,.2,.028,M('#e23b2e')); box(x,1.2,zz,.38,.03,.035,M('#e23b2e'),0); box(x,1.2,zz,.035,.03,.38,M('#e23b2e'),0); cyl(x,1.17,zz,.05,.05,M(YE_),'y',.004)
    wt=M('#e8ecef')
    for k in range(4): box(.8+k*.07,DEP-.006,zc-1.98,.022,.012,.2,wt,0)
    box(.905,DEP-.012,zc-1.98,.34,.012,.022,wt,0,(0,26,0)); [box(1.16+k*.07,DEP-.006,zc-1.98,.022,.012,.2,wt,0) for k in (0,1)]
    frame(0,zc-.55,1.3,.3,'B  FORMER INTERNS','#ffffff',.1,DEP-.12)
    # regal z pudlami
    sh=M('#7f8b91',.4,metal=.3); y=1.42; Z0=zc-2.52
    for s in (-1,1):
        for q in (-.18,.18): box(s*.6,y+q,Z0+.82,.04,.04,1.6,sh,.004)
    for k,(a,b) in enumerate((('MOE II','KIP VII'),('KIP IV','DOT'),('KIP','MOE'))):
        zz=Z0+.12+k*.54; box(0,y,zz,1.24,.42,.045,sh,.006)
        for s,t in ((-1,a),(1,b)): box(s*.29,y,zz+.17,.5,.36,.29,M('#dca968',.8),.008); box(s*.29,y,zz+.335,.53,.39,.06,M('#e8bd80',.8),.006); box(s*.29,y-.185,zz+.15,.36,.01,.13,M('#ffffff'),.002); text(t,s*.29,y-.195,zz+.15,.082,M(INK))
    # materace
    for l in LN:
        blob(l,.55,z+.19,.98,.92,.34,M('#f4f1e6',.8),.2,n=4)
        for i in range(5): box(l-.36+i*.18,.088,z+.19,.03,.01,.26,M('#a7b6c9'),0); box(l-.36+i*.18,.55,z+.362,.03,.84,.008,M('#a7b6c9'),0)
    box(0,.42,z+.2,.86,.5,.4,M('#c9d2d6',.6),.012); text('LOST AND FOUND',0,.16,z+.25,.083,M(INK)); text('(mostly found)',0,.16,z+.12,.066,M(INK)); 
