import sys; sys.path.insert(0,__file__.rsplit('test.py',1)[0]); from people import *; import time
reset(); t=time.time(); who=sys.argv[1]; p=Person(who); print('built',round(time.time()-t,1))
if who=='kip': p.pose(mouth='grin',brow=(.25,-.12),hR='open',aR=((.36,-.08,.62),(.6,.1,-.3),(.15,-.05,1),float(sys.argv[2]) if len(sys.argv)>2 else 0),hL='grip',aL=((-.17,-.20,.13),(-.6,.2,-.2),(.55,-.15,.75),float(sys.argv[3]) if len(sys.argv)>3 else 0),drop=1,head=(0,.05,.05))
else: p.pose(mouth='flat',lid=.55,brow=(-.45,.0),low=.2,hR='grip',aR=((.20,-.24,.30),(.5,.2,-.6),(-.1,-.5,.8),0),aL=((-.30,-.02,.04),(-.5,.3,0),(.1,-.1,-1),0))
w=mat('bg',rgb('2F6F68'),.8,tex='painted_plaster_wall',scale=.5,bump=.5,tint=.2); cube('floor',(0,0,-.05),(3,3,.05),mat('fl',rgb('B98B5A'),.4,tex='herringbone_parquet',scale=.8,bump=.4,tint=9)); cube('wall',(0,1.2,1.5),(3,.05,1.6),w)
world(strength=.6); area('key',(-1.6,-2.2,2.6),(0,0,1),.9,90,(1,.86,.7)); area('rim',(1.5,1.0,2.2),(0,0,1.1),.5,60,(.65,.8,1)); area('fill',(2.4,-2,1.2),(0,0,.9),1.6,18,(.7,.85,1))
c=camera(); setup(900,900,48)
for i,(pos,to,ln) in enumerate((((0,-3.6,1.05),(0,0,.86),58),((-.15,-1.75,1.4),(0,0,1.33),75))):
    look(c,pos,to,lens=ln,focus=(0,-.2,1.3),fstop=2.8); t=time.time(); shoot(f'{OUT}/test-{who}-{i}.jpg'); print('frame',round(time.time()-t,1))
