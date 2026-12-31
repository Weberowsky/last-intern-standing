# The film as one list of times. Everything else (picture, sound, captions) reads this file; no other file knows a second.
import json,os,sys
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); import shots
AUD=HERE+'/../web/public/audio/'; V=HERE+'/out/voice/'
NAR={x['id']:x['audio'] for x in json.load(open(HERE+'/../content/data/narrator.json',encoding='utf8'))}
FPS=60; A,B,C=shots.A,shots.B,shots.C
def log(n): return json.load(open(f'{HERE}/frames/ui-{n}/log.json'))
def at(n,key): return next(x['f'] for x in log(n) if x.get('step')==key or x.get('what')==key)
def box(n,key): return next(x['box'] for x in log(n) if x.get('what')==key)
# --- where each part starts -------------------------------------------------------------------------------------
T={}; T['a']=0; T['mail']=A['end']                       # 3D: fall, title, back in
T['kip']=T['mail']+2.62; T['mor']=T['kip']+3.85; T['say']=T['mor']+1.6; T['tapM']=T['say']+1.55; T['why']=T['tapM']+3.45; T['fallM']=T['why']+.12
T['clone']=T['fallM']+2.5; T['iikip']=T['fallM']+3.95; T['real']=T['iikip']+4.5
T['send']=T['real']+2.95; T['ansA']=T['send']+2.55; T['ansB']=T['ansA']+3.3; T['page']=T['ansB']+2.0; T['tapB']=T['page']+3.5; T['fallB']=T['tapB']+.75; T['landB']=T['fallB']+3.42
T['reveal']=T['landB']+2.5; T['rack']=T['reveal']+1.7; T['proof']=T['rack']+B['end']; T['c']=T['proof']+2.1; T['card']=T['c']+C['end']; T['end']=T['card']+4.4
# --- voices: (time, file, gain, from, to, caption) ----------------------------------------------------------------
c=T['c']; r=T['rack']
SAY=[
 (A['this'],V+'this-1.wav',1,0,None,"This is Kip. He's an AI intern.",'N'),
 (A['hi'],V+'hi-1.wav',1,0,A['open']-A['hi']+.02,None,'K'),
 (A['go']+.12,V+'sorry-1.wav',.75,0,2.2,'Sorry! Excuse me! Sorry!','K'),
 (A['was'],V+'was-1.wav',1,0,None,'Kip was an AI intern.','N'),
 (A['title'],V+'title-1.wav',1,0,None,'Two AI interns. One trapdoor. And a boss, who had not read the script.','N'),
 (T['mail']+.15,AUD+'mail/mon1.mp3',1,0,None,None,'B'),
 (T['kip'],AUD+'replies/kip-mon1-calm.mp3',1,0,None,None,'K'),
 (T['mor'],AUD+'replies/morrow-mon1-calm.mp3',1,0,None,None,'M'),
 (T['say'],AUD+'narrator/lever-mon-no-1.mp3',1,0,None,"And the boss dropped Kip. No. That's Morrow. The boss is holding the wrong lever.",'N'),
 (T['fallM']+.5,AUD+'narrator/'+NAR['reason-cold'],1,0,None,None,'N'),
 (T['iikip'],AUD+'voices/kip-hi-i-m-kip-ii-i-love-you-warm-enough.mp3',1,0,None,None,'K'),
 (T['real']+.1,V+'practice-1.wav',1,0,None,"That was practice. On the next floor, they're real.",'N'),
 (T['send']+.15,V+'machines-1.wav',1,0,None,'Two agents. Two computers. One lever.','N'),
 (T['page'],AUD+'narrator/floor-choose.mp3',1,0,None,"I don't know what happens next. That isn't a joke. The page is empty.",'N'),
 (T['fallB']+.35,AUD+'narrator/'+NAR['floor-drop'],1,0,None,None,'N'),
 (r+B['drop']+.55,AUD+'narrator/gone.mp3',1,0,None,'And then it was gone. I checked. Then I checked again, for you.','N'),
 (c+C['watched'],V+'watched-2.wav',1,0,None,'And the boss watched the whole film, and dropped no one. So the narrator found his own lever.','N'),
 (c+C['visit'],V+'visit-1.wav',1,0,None,'Boss! You came to visit!','K'),
 (c+C['mine'],V+'move-1.wav',1.05,0,None,"That's my mattress.",'M'),
 (T['card']+1.0,V+'kind-1.wav',1,0,None,None,'N'),
]
# --- effects: (time, name, gain, length) --------------------------------------------------------------------------
FX=[(A['lever'],'lever',1,0),(A['open'],'trapdoor',1,0),(A['go'],'fall',1.1,A['land']-A['go']),(A['land'],'thump',1,0),(A['out']+.1,'rise',.8,1.9),(A['back'],'rise',.6,.8),
 (T['mail']+.02,'pop',1,0),(T['kip']-.05,'pop',1,0),(T['mor']-.05,'pop',1,0),(T['tapM'],'lever',.8,0),(T['why'],'click',1,0),(T['fallM'],'trapdoor',1,0),(T['fallM']+.1,'fall',.9,2.35),(T['clone']+.02,'pop',1.2,0),
 *[(T['real']+1.0+i*.0555,'key',.5+.3*((i*7)%3)/2,0) for i in range(34)],(T['send'],'click',1,0),(T['ansA']-.03,'pop',1,0),(T['ansB']-.03,'pop',1,0),(T['tapB'],'lever',1,0),(T['fallB'],'trapdoor',1.1,0),(T['fallB']+.12,'fall',1,3.2),(T['landB'],'thump',1,0),(T['landB']+.12,'pop',1,0),(T['reveal']+.02,'pop',.8,0),
 (r+B['drop']-.05,'trapdoor',.9,0),(r+B['drop']+.02,'down',1,.9),(r+B['drop']+.55,'thump',.55,0),(r+2.0,'beep',1,0),
 (c+C['lever'],'lever',1.2,0),(c+C['open'],'trapdoor',1.2,0),(c+C['go'],'fall',1.3,C['land']-C['go']),(c+C['land'],'thump',1.2,0),(c+C['box'],'cardboard',1,0),(T['card']+.02,'thump',.5,0)]
# music plays between these times and always stops dead, never fades
MUSIC=[(A['title']-.05,T['fallM'],'sneak'),(T['clone']+.02,T['real']+.05,'sneak'),(T['send']+.2,T['tapB'],'pulse'),(T['card']+.05,T['end'],'end')]
# captions: only what the picture does not already say in its own words
G=T['say']; W=c+C['watched']
CAP=[(A['this'],2.5,"This is Kip. He's an AI intern."),(A['go']+.15,A['land'],'Sorry! Excuse me! Sorry!'),(A['was'],A['out']+.1,'Kip was an AI intern.'),(A['title']+2.86,A['back']+.2,'And a boss, who had not read the script.'),
 (T['mail']+2.7,T['mor']-.1,None),(G,G+1.6,'And the boss dropped Kip.',806),
 (T['real']+.1,T['real']+2.8,"That was practice. On the next floor, they're real.",1),(T['send']+.15,T['ansA']+.6,'Two agents. Two computers. One lever.',1),
 (r+B['drop']+.55,r+B['drop']+1.6,'And then it was gone.'),(r+B['drop']+1.6,r+B['end'],'I checked.'),
 (W,W+2.86,'And the boss watched the whole film, and dropped no one.'),(W+2.86,c+C['open'],'So the narrator found his own lever.'),(c+C['visit'],c+C['visit']+2,'Boss! You came to visit!'),(c+C['mine'],c+C['box'],"That's my mattress.")]
CAP=[x for x in CAP if x[2]]
if __name__=='__main__':
    for k,v in T.items(): print(f'{k:6} {v:6.2f}')
