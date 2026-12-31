# When does each recording start and stop speaking, and how loud is it over time?
import subprocess, numpy as np, os
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(os.path.dirname(H)); V=R+'/film/out/ad/voice/'; W=R+'/film/out/voice/'; A=R+'/web/public/audio/'; SR=48000
_c={}
def load(p):
    if p not in _c: _c[p]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32)
    return _c[p]
def env(p,fps=24):
    x=load(p); n=SR//fps; k=len(x)//n; return np.sqrt((x[:k*n].reshape(k,n)**2).mean(1))
def spans(p,gap=.18):
    e=env(p,50); t=e>max(.012,e.max()*.06); o=[]; s=None; q=0
    for i,b in enumerate(t):
        if b: s=i if s is None else s; q=0
        elif s is not None:
            q+=1
            if q>gap*50: o.append((s/50,(i-q+1)/50)); s=None
    if s is not None: o.append((s/50,len(t)/50))
    return o
if __name__=='__main__':
    import glob
    for p in sorted(glob.glob(V+'*.wav'))+[W+'sorry-1.wav',W+'sorry-2.wav',W+'visit-1.wav',W+'visit-2.wav',W+'no-1.wav',A+'mail/mon1.mp3',A+'replies/kip-mon1-calm.mp3',A+'replies/morrow-mon1-calm.mp3']: print(os.path.basename(p),' '.join(f'{a:.2f}-{b:.2f}' for a,b in spans(p)))
