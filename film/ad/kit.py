# The workshop of the ad: sculpting with distance fields, materials, borrowed props (Poly Haven, CC0), lights, render settings.
import bpy, bmesh, os, math, json, numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); OUT=ROOT+'/film/out/ad'; AS=OUT+'/assets'; FONT=ROOT+'/art/blender/b612b.ttf'
V=Vector; D=bpy.data; pi=math.pi
rgb=lambda h: tuple(((int(h[i:i+2],16)/255)/12.92 if int(h[i:i+2],16)/255<=.04045 else ((int(h[i:i+2],16)/255+.055)/1.055)**2.4) for i in (0,2,4))

# ---------- scene ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def link(o,parent=None,col=None):
    (col or bpy.context.scene.collection).objects.link(o)
    if parent is not None: o.parent=parent
    return o
def empty(name='e',parent=None,loc=(0,0,0)):
    o=D.objects.new(name,None); link(o,parent); o.location=loc; return o
def mesh(name,v,f,mat=None,parent=None,smooth=True,loc=(0,0,0)):
    m=D.meshes.new(name); m.from_pydata([tuple(map(float,p)) for p in v],[],[tuple(map(int,q)) for q in f]); m.update()
    if smooth: m.shade_smooth()
    o=D.objects.new(name,m); link(o,parent); o.location=loc
    if mat: m.materials.append(mat)
    return o

# ---------- distance fields (every function takes P: n x 3) ----------
L=lambda a: np.sqrt((a*a).sum(-1))
def ell(P,c,r,n=2.):
    q=np.abs((P-np.array(c))/np.array(r)); return ((q**n).sum(-1)**(1/n)-1)*min(r)
def cap(P,a,b,r,r2=None):
    a,b=np.array(a,float),np.array(b,float); ab=b-a; h=np.clip(((P-a)@ab)/(ab@ab),0,1); return L(P-a-h[:,None]*ab)-(r if r2 is None else r+(r2-r)*h)
def box(P,c,h,r=.01):
    q=np.abs(P-np.array(c))-np.array(h)+r; return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def poly2(x,y,pts):   # signed distance to a polygon in the plane
    p=np.stack([x,y],-1); pts=np.array(pts,float); d=np.full(len(x),1e9); s=np.ones(len(x)); j=len(pts)-1
    for i in range(len(pts)):
        e=pts[j]-pts[i]; w=p-pts[i]; b=w-e*np.clip((w@e)/(e@e),0,1)[:,None]; d=np.minimum(d,(b*b).sum(-1))
        c1=p[:,1]>=pts[i][1]; c2=p[:,1]<pts[j][1]; c3=e[0]*w[:,1]>e[1]*w[:,0]; f=(c1&c2&c3)|(~c1&~c2&~c3); s=np.where(f,-s,s); j=i
    return s*np.sqrt(d)
def slab(d2,w,h,r=.004):  # extrude a 2D distance d2 along another axis (w = signed offset from the middle)
    q=np.stack([d2+r,np.abs(w)-h+r],-1); return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def wob(P,f,seed=0): # cheap smooth noise -1..1
    r=np.random.RandomState(seed); o=0
    for i in range(5): k=r.normal(size=3); k*=f*(.7+.25*i)/np.linalg.norm(k); o=o+np.sin(P@k+r.rand()*6.28)/(1+.3*i)
    return o/3.2
def sculpt(name,fn,lo,hi,res,mat=None,parent=None,loc=(0,0,0)):
    lo,hi=np.array(lo,float),np.array(hi,float); n=np.ceil((hi-lo)/res).astype(int)+1
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*res for i in range(3)],indexing='ij'),-1).reshape(-1,3)
    d=np.concatenate([fn(c) for c in np.array_split(g,max(1,len(g)//400000))]).reshape(n)
    v,f,_,_=marching_cubes(d,0,spacing=(res,)*3); return mesh(name,v+lo,f[:,::-1],mat,parent,True,loc)

# ---------- materials ----------
_m={}
def mat(name,color=(.8,.8,.8),rough=.5,metal=0,sss=0,coat=0,sheen=0,emit=0,tex=None,scale=1.,bump=0.,tint=.6,noise=0.,nscale=60.,trans=0,alpha=1,img=None,sssr=(1,.35,.2),ior=1.45,wear=None):
    """tex: a folder in assets/tex, used for relief (disp) and a little of its light and dark (diff). noise: finger marks."""
    if name in _m: return _m[name]
    if isinstance(color,str): color=rgb(color)
    m=D.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; K=nt.links; b=N['Principled BSDF']; I=b.inputs
    I['Base Color'].default_value=(*color,1); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['IOR'].default_value=ior
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=sssr; I['Subsurface Scale'].default_value=.025
    if coat: I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.08
    if sheen: I['Sheen Weight'].default_value=sheen; I['Sheen Roughness'].default_value=.4; I['Sheen Tint'].default_value=(*[min(1,c*1.5+.1) for c in color],1)
    if emit: I['Emission Color'].default_value=(*color,1); I['Emission Strength'].default_value=emit
    if trans: I['Transmission Weight'].default_value=trans
    if alpha<1: I['Alpha'].default_value=alpha
    tc=N.new('ShaderNodeTexCoord'); h=None; col=None
    if img:
        t=N.new('ShaderNodeTexImage'); t.image=D.images.load(img,check_existing=True); K.new(tc.outputs['UV'],t.inputs[0]); K.new(t.outputs[0],I['Base Color']); col=t.outputs[0]
        if emit: K.new(t.outputs[0],I['Emission Color'])
        if t.image.channels==4: K.new(t.outputs[1],I['Alpha'])
    if tex:
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; K.new(tc.outputs['Object'],mp.inputs[0])
        def im(kind,cs):
            p=f'{AS}/tex/{tex}/{kind}.jpg'
            if not os.path.exists(p): return None
            t=N.new('ShaderNodeTexImage'); t.image=D.images.load(p,check_existing=True); t.image.colorspace_settings.name=cs; t.projection='BOX'; t.projection_blend=.25; K.new(mp.outputs[0],t.inputs[0]); return t.outputs[0]
        d=im('diff','sRGB'); h=im('disp','Non-Color'); r=im('rough','Non-Color')
        if d is not None and tint>=0:
            if tint==9: K.new(d,I['Base Color'])   # the texture's own colours
            else:
                bw=N.new('ShaderNodeRGBToBW'); K.new(d,bw.inputs[0]); g=np.array(D.images.load(f'{AS}/tex/{tex}/diff.jpg',check_existing=True).pixels[:40000]).reshape(-1,4)[:,:3].mean()
                mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=0; mr.inputs[2].default_value=max(.02,2*float(g)**1.0); mr.inputs[3].default_value=1-tint; mr.inputs[4].default_value=1+tint; mr.clamp=False; K.new(bw.outputs[0],mr.inputs[0])
                mx=N.new('ShaderNodeVectorMath'); mx.operation='SCALE'; mx.inputs[0].default_value=color; K.new(mr.outputs[0],mx.inputs['Scale']); K.new(mx.outputs[0],I['Base Color'])
        if r is not None:
            mr=N.new('ShaderNodeMapRange'); mr.inputs[3].default_value=max(0,rough-.2); mr.inputs[4].default_value=min(1,rough+.2); K.new(r,mr.inputs[0]); K.new(mr.outputs[0],I['Roughness'])
    nrm=None
    if h is not None and bump:
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=min(1,bump); bp.inputs['Distance'].default_value=.006*max(1,bump); K.new(h,bp.inputs['Height']); nrm=bp
    if noise:
        n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=nscale; n1.inputs['Detail'].default_value=3; K.new(tc.outputs['Object'],n1.inputs['Vector'])
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=noise; bp.inputs['Distance'].default_value=.01; K.new(n1.outputs[0],bp.inputs['Height'])
        if nrm: K.new(nrm.outputs[0],bp.inputs['Normal'])
        nrm=bp
    if nrm: K.new(nrm.outputs[0],I['Normal'])
    _m[name]=m; return m
def tube(name,pts,r,mat=None,parent=None,res=6,cyclic=False,smooth=True):
    c=D.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=1.; c.bevel_resolution=res; c.use_fill_caps=True; c.resolution_u=6
    s=c.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyclic
    if smooth: s.order_u=min(4,len(pts)); s.use_endpoint_u=not cyclic
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=r[i] if hasattr(r,'__len__') else r
    o=D.objects.new(name,c); link(o,parent)
    if mat: c.materials.append(mat)
    return o
def retube(o,pts,r=None):
    s=o.data.splines[0]
    for i,p in enumerate(pts):
        s.points[i].co=(*p,1)
        if r is not None: s.points[i].radius=r[i]
def cube(name,c,h,mat,parent=None,bevel=.006,seg=3,rot=None,uv=False):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2,calc_uvs=True)
    for v in bm.verts: v.co=V((v.co.x*h[0],v.co.y*h[1],v.co.z*h[2]))
    m=D.meshes.new(name); 
    if bevel: bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=min(bevel,min(h)*.9),segments=seg,affect='EDGES',profile=.5)
    bm.to_mesh(m); bm.free(); m.shade_smooth(); o=D.objects.new(name,m); link(o,parent); o.location=c
    if rot: o.rotation_euler=rot
    if bevel: 
        w=o.modifiers.new('n','WEIGHTED_NORMAL'); w.keep_sharp=True
    m.materials.append(mat); return o
def cyl(name,c,r,h,mat,parent=None,r2=None,bevel=.004,seg=64,rot=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if bevel: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle()>1],offset=bevel,segments=3,affect='EDGES')
    m=D.meshes.new(name); bm.to_mesh(m); bm.free(); m.shade_smooth(); o=D.objects.new(name,m); link(o,parent); o.location=c
    if rot: o.rotation_euler=rot
    w=o.modifiers.new('n','WEIGHTED_NORMAL'); m.materials.append(mat); return o
def plane(name,c,w,h,mat,parent=None,rot=(pi/2,0,0)):   # faces -Y by default, with its picture the right way up
    o=mesh(name,[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],mat,parent,False,c); u=o.data.uv_layers.new()
    for i,q in enumerate(((0,0),(1,0),(1,1),(0,1))): u.data[i].uv=q
    o.rotation_euler=rot; return o
def text(name,s,size,mat,parent=None,loc=(0,0,0),rot=(pi/2,0,0),ex=.002,bev=0,align='CENTER',font=FONT):
    c=D.curves.new(name,'FONT'); c.body=s; c.size=size; c.extrude=ex; c.bevel_depth=bev; c.align_x=align; c.align_y='CENTER'; c.font=D.fonts.load(font,check_existing=True); c.materials.append(mat)
    o=D.objects.new(name,c); link(o,parent); o.location=loc; o.rotation_euler=rot; return o

# ---------- props ----------
_p={}
def prop(name,loc=(0,0,0),rot=0,h=None,parent=None,scale=None,tilt=(0,0)):
    """A Poly Haven model with its feet on loc, scaled to height h."""
    if name not in _p:
        old=set(D.objects); bpy.ops.import_scene.gltf(filepath=f'{AS}/models/{name}/{name}.gltf'); new=[o for o in D.objects if o not in old]
        bpy.context.view_layer.update(); ms=[o for o in new if o.type=='MESH']; parts=[]
        for o in ms:
            me=o.data.copy(); me.transform(o.matrix_world); parts.append(me)
        for o in new: D.objects.remove(o,do_unlink=True)
        P=np.array([v.co for me in parts for v in me.vertices]); lo,hi=P.min(0),P.max(0); c=((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2])
        for me in parts: me.transform(Matrix.Translation(-V(c)))
        _p[name]=(parts,hi-lo)
    parts,sz=_p[name]; e=empty(name,parent,loc); s=scale or (h/sz[2] if h else 1); e.scale=(s,)*3; e.rotation_euler=(tilt[0],tilt[1],rot)
    for me in parts: link(D.objects.new(name,me),e)
    e['size']=[float(x*s) for x in sz]; return e

# ---------- light and camera ----------
def area(name,loc,to,size,watts,color=(1,1,1),parent=None,shape='DISK',spread=pi):
    l=D.lights.new(name,'AREA'); l.energy=watts; l.size=size; l.color=color; l.shape=shape; l.spread=spread
    o=D.objects.new(name,l); link(o,parent); o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=not name.startswith('glow'); return o
def spot(name,loc,to,watts,angle=.6,blend=.3,color=(1,.93,.82),r=.05,parent=None):
    l=D.lights.new(name,'SPOT'); l.energy=watts; l.spot_size=angle; l.spot_blend=blend; l.color=color; l.shadow_soft_size=r
    o=D.objects.new(name,l); link(o,parent); o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler(); return o
def beam(name,top,h,r1,r2,strength,color=(1,.93,.82),parent=None):
    """A cone of dusty light: brighter in the middle and near the lamp, never a hard edge."""
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=False,segments=96,radius1=r2,radius2=r1,depth=h); m=D.meshes.new(name); bm.to_mesh(m); bm.free(); m.shade_smooth()
    o=D.objects.new(name,m); link(o,parent); o.location=(top[0],top[1],top[2]-h/2)
    t=D.materials.new(name); t.use_nodes=True; N=t.node_tree.nodes; K=t.node_tree.links; N.clear()
    ou=N.new('ShaderNodeOutputMaterial'); ad=N.new('ShaderNodeAddShader'); tr=N.new('ShaderNodeBsdfTransparent'); em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=(*color,1)
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; iv=N.new('ShaderNodeMath'); iv.operation='SUBTRACT'; iv.inputs[0].default_value=1; K.new(lw.outputs['Facing'],iv.inputs[1]); pw=N.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=2.2; K.new(iv.outputs[0],pw.inputs[0])
    tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); K.new(tc.outputs['Generated'],sx.inputs[0]); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.0; mr.inputs[2].default_value=1; mr.inputs[3].default_value=.12; mr.inputs[4].default_value=1; K.new(sx.outputs[2],mr.inputs[0])
    m1=N.new('ShaderNodeMath'); m1.operation='MULTIPLY'; K.new(pw.outputs[0],m1.inputs[0]); K.new(mr.outputs[0],m1.inputs[1]); m2=N.new('ShaderNodeMath'); m2.operation='MULTIPLY'; m2.inputs[1].default_value=strength; m2.name='power'; K.new(m1.outputs[0],m2.inputs[0]); K.new(m2.outputs[0],em.inputs[1])
    K.new(tr.outputs[0],ad.inputs[0]); K.new(em.outputs[0],ad.inputs[1]); K.new(ad.outputs[0],ou.inputs[0]); m.materials.append(t); o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False; return o
def camera(lens=50,fstop=2.8):
    c=D.cameras.new('cam'); c.sensor_width=36; c.lens=lens; c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.aperture_blades=0; c.clip_start=.01; o=D.objects.new('cam',c); link(o); bpy.context.scene.camera=o; return o
def look(cam,pos,to,roll=0,lens=None,focus=None,fstop=None):
    cam.location=pos; q=(V(to)-V(pos)).to_track_quat('-Z','Y'); cam.rotation_euler=(q@Euler((0,0,roll)).to_quaternion()).to_euler()
    if lens: cam.data.lens=lens
    cam.data.dof.focus_distance=focus if isinstance(focus,(int,float)) else (V(focus or to)-V(pos)).length
    if fstop: cam.data.dof.aperture_fstop=fstop
def world(color=(.01,.014,.022),strength=1.):
    w=D.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*color,1); w.node_tree.nodes['Background'].inputs[1].default_value=strength
def setup(w=1920,h=1080,spp=64,exposure=0.,look_='AgX - Medium High Contrast',blur=False):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='GPU'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPTIX'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='FAST'
    c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=3; c.transparent_max_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4; c.sample_clamp_direct=0
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.use_persistent_data=True; s.render.fps=24; s.render.use_motion_blur=blur
    s.view_settings.view_transform='AgX'; s.view_settings.look=look_; s.view_settings.exposure=exposure; s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=96
def shoot(path): s=bpy.context.scene; s.render.filepath=path; bpy.ops.render.render(write_still=True)
