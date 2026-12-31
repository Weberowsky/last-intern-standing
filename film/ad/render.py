# render.py SHOT first last step [WIDTH SPP]     (frames that exist are kept) ; render.py SHOT at 1.2 3.4 ... [draft]  -> stills
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from shots import *
def main():
    n=sys.argv[1]; reset(); world((.012,.017,.030),1.); t0=time.time(); up=SHOTS[n](); s=bpy.context.scene; blur=getattr(up,'blur',None); still=sys.argv[2]=='at'
    if still: draft=True; W,spp=960,24; F=[round(float(x)*24) for x in sys.argv[3:]]; d=OUT+'/still'
    else: a,b,st=map(int,sys.argv[2:5]); W=int(sys.argv[5]) if len(sys.argv)>5 else 1600; spp=int(sys.argv[6]) if len(sys.argv)>6 else 32; F=list(range(a,min(b,plan.N[n]),st)); d=ROOT+f"/film/frames/{os.environ.get('SET','ad')}/{n}"
    os.makedirs(d,exist_ok=True); setup(W,W*9//16,spp,EXPO.get(n,-.05),blur=bool(blur) and not still); s.render.motion_blur_shutter=.5
    if blur and not still:
        for f in range(max(0,F[0]-1),min(plan.N[n]+1,F[-1]+2)):
            up(f/24)
            for o in blur: o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f)
        for o in blur:
            for l in o.animation_data.action.layers:
                for sp in l.strips:
                    for bag in sp.channelbags:
                        for fc in bag.fcurves:
                            for k in fc.keyframe_points: k.interpolation='LINEAR'
                            fc.extrapolation='LINEAR'
    print('built',round(time.time()-t0,1),flush=True)
    for f in F:
        p=f'{d}/{n}-{f:04d}.jpg' if still else f'{d}/{f:04d}.jpg'
        if os.path.exists(p) and not still: continue
        t=time.time(); s.frame_set(f); up(f/24); shoot(p+'.tmp.jpg'); os.replace(p+'.tmp.jpg',p); print('frame',f,round(time.time()-t,1),flush=True)
EXPO=dict(title=.5,fall=.3,plunge=.3,thursday=.0,machine=.05,drop=.05,gone=.2,end=.3,land=.1,job=.1)
if __name__=='__main__': main()
