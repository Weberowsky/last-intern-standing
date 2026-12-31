"""When every word of the characters is spoken: film/ad/words.json, for the mouths. python film/ad/words.py"""
import json,os,sys; sys.path.insert(0,os.path.dirname(__file__)); import plan
from faster_whisper import WhisperModel
m=WhisperModel('small',local_files_only=True,device='cpu',compute_type='int8',cpu_threads=8); out={}
for n,_,l in plan.S:
    for at,f,a,b,w,c in l:
        if w in 'KCM': out[os.path.basename(f)]=[[x.word.strip(),round(x.start,2),round(x.end,2)] for s in m.transcribe(f,language='en',word_timestamps=True,initial_prompt=c)[0] for x in s.words]
json.dump(out,open(os.path.dirname(os.path.abspath(__file__))+'/words.json','w'),indent=0)
for k,v in out.items(): print(k,' '.join(f'{a}:{b:.2f}-{c:.2f}' for a,b,c in v))
