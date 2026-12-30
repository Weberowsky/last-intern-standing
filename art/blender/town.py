from lib import *
INK='#1b2a38'
X=lambda p:(p-640)/100
Z=lambda p:(820-p)/100
ITEMS=[]
def house(x,y,w,col,cols,rows,seed,trim,yd,dep=2.2):
    top=Z(y); W=w/100; cx=X(x+w/2); body=M(col,.9); box(cx,yd+dep/2,top/2,W,dep,top,body,0); t=M(trim,.7); box(cx,yd+dep/2-.04,top+.07,W+.14,dep+.14,.14,t,0); box(cx,yd+dep/2-.02,top-.1,W+.04,dep+.04,.05,t,0)
    if seed%2: box(cx-W*.22,yd+1.0,top+.34,.34,.4,.5,M('#b9654a'),0); box(cx-W*.22,yd+1.0,top+.62,.4,.46,.07,t,0)
    else: cyl(cx+W*.2,yd+1.1,top+.62,.3,.56,M('#b98255'),bev=0); cyl(cx+W*.2,yd+1.1,top+1.0,.34,.26,M('#8a5a36'),bev=0,r2=.02); [box(cx+W*.2+s*.2,yd+1.1,top+.22,.05,.05,.3,M(INK),0) for s in (-1,1)]
    cw=(w-24)/cols; gl=M('#d4e6ee'); wa=M('#ffe9a8'); fr=M('#ffffff')
    for r in range(rows):
        for c in range(cols):
            wx=x+16+c*cw; wy=y+30+r*92; k=(r*7+c*5+seed)%9; ww=(cw-14)/100; a=X(wx+(cw-14)/2); b=Z(wy+29)
            box(a,yd-.005,b,ww+.08,.05,.66,fr,0); box(a,yd-.02,b,ww,.05,.58,wa if k in (2,5) else gl,0); box(a,yd-.045,b,.03,.03,.58,fr,0); box(a,yd-.045,b+.05,ww,.03,.03,fr,0); box(a,yd-.12,b-.33,ww+.16,.24,.06,fr,0)
            if k in (0,2,5): ITEMS.append((k,a,yd-.1,b-.29,(r+c)%5,c%3))
            if k==7:
                for s in (-1,1): box(a+s*ww*.34,yd-.035,b+.06,ww*.3,.03,.44,t,0)
def town():
    house(-20,520,200,'#a3c4de',3,3,1,'#5a7fa8',1.2); house(1130,470,190,'#d2ccec',3,4,4,'#7a5aa0',1.2); house(150,452,226,'#f6c0a5',3,4,0,'#c4603f',0); house(904,560,240,'#f5da8d',4,3,3,'#c9962b',0)
    box(0,1.6,-.06,14,3.6,.12,M('#6fb27e'),0)
