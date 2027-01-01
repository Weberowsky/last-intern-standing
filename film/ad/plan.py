# The whole ad as one list. Every program reads its times from here.
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ears import V, W, A, env, load, SR
FPS=24
# shot: seconds, and who speaks: (when, file, from, to, who, caption)
S=[
 ('mail',4.6,[(.12,V+'unwanted-3.wav',0,None,'N',"Here's an email you don't want to answer."),(2.15,A+'mail/mon1.mp3',0,None,'B','')]),
 ('intro',3.35,[(.35,V+'love-1.wav',0,1.85,'N','This is Kip, an AI agent.'),(2.2,V+'love-1.wav',1.85,2.97,'N','Kip would love to.')]),
 ('kip',4.15,[(.12,A+'replies/kip-mon1-calm.mp3',0,None,'K',"Absolutely! So sorry I didn't offer first. I can also do Sunday. Sorry!")]),
 ('lever',1.9,[(.35,V+'lever-3.wav',0,None,'N','This is a lever.')]),
 ('glance',2.8,[(1.2,V+'forme-3.wav',0,None,'K','Oh! Is that for me?')]),
 ('pull',1.0,[]),
 ('open',1.9,[(.52,V+'thanks-1.wav',0,None,'K','Thank you!')]),
 ('fall',4.2,[(.08,W+'sorry-2.wav',0,None,'K','Sorry! Excuse me! Sorry! Coming through!')]),
 ('land',1.6,[]),
 ('title',5.0,[(1.2,V+'title-1.wav',0,1.86,'N',''),(3.15,V+'fornow-2.wav',0,1.0,'N',"You're the boss."),(4.33,V+'fornow-2.wav',1.18,None,'N','For now.')]),
 ('back',3.6,[(.25,V+'back-2.wav',0,1.,'N','Kip is back.'),(1.3,V+'back-2.wav',1.,2.,'N','Same email.'),(2.4,V+'back-2.wav',2.,None,'N','Second opinion.')]),
 ('morrow',4.8,[(.15,V+'morrow-1.wav',0,1.04,'N','This is Morrow.'),(1.25,V+'morrow-1.wav',1.06,None,'N','Also an AI agent.'),(2.95,A+'replies/morrow-mon1-calm.mp3',0,None,'M','No. Best, M.')]),
 ('phone',7.9,[(.10,V+'reply-3.wav',2.36,None,'N','You drop the worse one.'),(2.15,V+'why-1.wav',0,None,'N','And you say why.'),(3.27,V+'toocold-2.wav',0,None,'N','')]),
 ('clone',11.4,[(.15,V+'learns-2.wav',0,1.60,'N','The survivor is copied.'),(1.88,V+'warm-2.wav',1.62,3.12,'N','Morrow was too cold.'),(3.42,V+'warm-2.wav',3.12,None,'N','So the copy is extra warm.'),(5.55,V+'kip2-2.wav',0,None,'C',"Hi! I'm Kip II! I love you. Warm enough?"),(9.35,V+'rule-2.wav',0,None,'N','Every complaint becomes a rule.')]),
 ('thursday',6.2,[(.45,V+'dayfour-2.wav',0,2.24,'N','On day four, the AI is real.'),(2.95,V+'boxes-1.wav',0,None,'N',"They wear boxes, so you can't have a favourite.")]),
 ('machine',2.5,[(.35,V+'each-1.wav',0,None,'N','Each has its own computer.')]),
 ('play',10.0,[(.15,V+'message-2.wav',0,2.20,'N',"Give them a message you don't want to answer."),(2.50,V+'message-2.wav',2.30,None,'N','They both reply.')]),
 ('drop',5.7,[(.25,V+'drop-2.wav',0,None,'N','Drop one, and its computer is deleted.')]),
 ('gone',4.5,[(.15,V+'looked-2.wav',0,1.20,'N','This part is real.'),(1.50,V+'looked-2.wav',1.20,2.06,'N','We looked for it.'),(2.70,V+'looked-2.wav',2.08,None,'N',"It's gone.")]),
 ('proof',2.0,[]),
 ('keep',9.1,[(.30,V+'keep-1.wav',0,None,'N','You keep the better reply.'),(3.35,V+'send-2.wav',0,None,'N','You press send.'),(5.00,V+'style-1.wav',0,1.75,'N','And everything you complained about'),(7.00,V+'style-1.wav',2.08,None,'N','becomes your style.')]),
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
