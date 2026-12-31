# The whole ad as one list. Every program reads its times from here.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ears import V, W, A, env, load, SR
FPS=24
# shot: seconds, and who speaks: (when, file, from, to, who, caption)
S=[
 ('intro',6.2,[(1.0,V+'kip-2.wav',0,.80,'N','This is Kip.'),(1.92,V+'kip-2.wav',.86,None,'N','Kip is an AI agent.'),(3.3,V+'hi-2.wav',0,None,'K',"Hi! I'm so happy to be here!")]),
 ('lever',1.9,[(.35,V+'lever-3.wav',0,None,'N','This is a lever.')]),
 ('glance',2.8,[(1.2,V+'forme-3.wav',0,None,'K','Oh! Is that for me?')]),
 ('pull',1.0,[]),
 ('open',1.9,[(.52,V+'thanks-1.wav',0,None,'K','Thank you!')]),
 ('fall',4.2,[(.08,W+'sorry-2.wav',0,None,'K','Sorry! Excuse me! Sorry! Coming through!')]),
 ('land',1.6,[]),
 ('title',4.2,[(2.0,V+'title-1.wav',0,None,'N',''),(3.28,V+'youboss-2.wav',0,None,'N',"You're the boss.")]),
 ('mail',4.5,[(.40,V+'yours-2.wav',0,None,'N','And this is from yours.'),(1.95,A+'mail/mon1.mp3',0,None,'B','')]),
 ('kip',4.15,[(.12,A+'replies/kip-mon1-calm.mp3',0,None,'K',"Absolutely! So sorry I didn't offer first. I can also do Sunday. Sorry!")]),
 ('morrow',4.8,[(.15,V+'morrow-1.wav',0,1.04,'N','This is Morrow.'),(1.25,V+'morrow-1.wav',1.06,None,'N','Also an AI agent.'),(2.95,A+'replies/morrow-mon1-calm.mp3',0,None,'M','No. Best, M.')]),
 ('phone',6.0,[(.10,V+'reply-3.wav',2.36,None,'N','You drop the worse one.'),(2.15,V+'why-1.wav',0,None,'N','And you say why.')]),
 ('clone',9.9,[(.15,V+'learns-2.wav',0,1.60,'N','The survivor is copied.'),(1.95,V+'learns-2.wav',1.78,None,'N','The copy learns from her mistake.'),(4.05,V+'kip2-2.wav',0,None,'C',"Hi! I'm Kip II! I love you. Warm enough?"),(7.85,V+'scripted-2.wav',0,None,'N','The first three days are scripted.')]),
 ('thursday',3.6,[(.45,V+'dayfour-2.wav',0,2.24,'N','On day four, the AI is real.'),(2.72,V+'dayfour-2.wav',2.38,3.32,'N','Two agents.')]),
 ('machine',2.5,[(.35,V+'dayfour-2.wav',3.44,None,'N','Each on its own computer.')]),
 ('play',10.4,[(.15,V+'message-2.wav',0,2.20,'N',"Give them a message you don't want to answer."),(2.50,V+'message-2.wav',2.30,None,'N','They both reply.'),(4.75,V+'fair-1.wav',0,None,'N','The boxes keep it fair.')]),
 ('drop',6.0,[(.25,V+'drop-2.wav',0,None,'N','Drop one, and its computer is deleted.'),(5.0,V+'notyours-2.wav',0,None,'N','Not yours.')]),
 ('gone',4.5,[(.80,V+'forreal-2.wav',0,None,'N','For real.'),(2.05,V+'checked-1.wav',0,None,'N','We checked.'),(3.55,V+'twice-1.wav',0,None,'N','Twice.')]),
 ('proof',2.0,[]),
 ('job',5.2,[(.35,V+'email2-1.wav',0,2.02,'N','The last one standing gets the job.'),(2.50,V+'email2-1.wav',2.10,None,'N','Answering email.'),(3.75,V+'no-2.wav',0,None,'M','No.')]),
 ('boss',4.3,[(.45,V+'boss-1.wav',0,.60,'N','So.'),(1.25,V+'boss-1.wav',.70,None,'N','What kind of boss are you?')]),
 ('plunge',1.5,[]),
 ('end',8.4,[(.9,W+'visit-2.wav',0,None,'K','Boss! You came to visit!')]),
]
D={n:d for n,d,_ in S}; N={n:round(d*FPS) for n,d,_ in S}; T={}; _t=0
for n,_,_ in S: T[n]=_t; _t+=N[n]/FPS
END=_t
def cutpoint(f):   # the quietest moment in the middle of a line
    import numpy as np; e=env(f,50); a,b=int(len(e)*.25),int(len(e)*.70); k=np.convolve(e,np.ones(5)/5,'same'); return (a+int(k[a:b].argmin()))/50
def bounds(f,a,b): return (cutpoint(f) if a=='gap' else a),(cutpoint(f) if b=='gap' else (b if b is not None else len(load(f))/SR))
def loud(shot,who,t):   # how loudly WHO speaks t seconds into the shot, 0..1
    v=0
    for at,f,a,b,w,_ in dict((n,s) for n,_,s in S)[shot]:
        if w==who:
            a,b=bounds(f,a,b); u=t-at+a
            if a<=u<b: e=env(f,24); v=max(v,e[min(len(e)-1,int(u*24))]/(e.max()+1e-9))
    return v
if __name__=='__main__':
    for n in T: print(f'{T[n]:6.2f} {N[n]:4d} {n}')
    print(round(END,2),'s',sum(N.values()),'frames')
