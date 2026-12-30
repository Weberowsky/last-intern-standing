import bpy,bmesh,math,random,os
from mathutils import Vector,Matrix
S=bpy.context.scene
def reset():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
_m={}
def lin(h):
    h=h.lstrip('#'); r=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in r]+[1]
def M(h,rough=.55,coat=0,emit=0,sss=0,metal=0,bump=0):
    k=(h,rough,coat,emit,sss,metal,bump)
    if k in _m: return _m[k]
    m=bpy.data.materials.new(h); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Metallic'].default_value=metal
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.06
    if emit: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=emit
    if bump:
        nt=m.node_tree; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=38; n.inputs['Detail'].default_value=5; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02
        tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    _m[k]=m; return m
PAR=[None]
def link(name,me,mat,smooth=True):
    o=bpy.data.objects.new(name,me); S.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if smooth and hasattr(me,'polygons'):
        for p in me.polygons: p.use_smooth=True
    if PAR[0]: o.parent=PAR[0]
    return o
def grp(x=0,y=0,z=0):
    e=bpy.data.objects.new('g',None); S.collection.objects.link(e); e.location=(x,y,z); PAR[0]=e; return e
def box(x,y,z,sx,sy,sz,mat,bev=.015,rot=None,seg=3):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    b=min(bev,min(sx,sy,sz)*.49)
    if b>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=seg,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o=link('b',me,mat); o.location=(x,y,z)
    if rot: o.rotation_euler=[math.radians(a) for a in rot]
    if b<.08:
        w=o.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=False
    return o
def cyl(x,y,z,r,h,mat,axis='z',bev=.01,r2=None,seg=40):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if bev: 
        e=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)]
        bmesh.ops.bevel(bm,geom=e,offset=bev,segments=3,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o=link('c',me,mat); o.location=(x,y,z)
    if axis=='y': o.rotation_euler=(math.pi/2,0,0)
    if axis=='x': o.rotation_euler=(0,math.pi/2,0)
    o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def sph(x,y,z,rx,ry,rz,mat,rot=None):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=20,radius=1); bmesh.ops.scale(bm,vec=(rx,ry,rz),verts=bm.verts)
    me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o=link('s',me,mat); o.location=(x,y,z)
    if rot: o.rotation_euler=[math.radians(a) for a in rot]
    return o
def tube(pts,r,mat,radii=None,cyclic=False,res=10):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=6; cu.resolution_u=res; cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u=cyclic
    for i,p in enumerate(pts):
        b=sp.bezier_points[i]; b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
        if radii: b.radius=radii[i]
    cu.materials.append(mat); o=bpy.data.objects.new('t',cu); S.collection.objects.link(o)
    if PAR[0]: o.parent=PAR[0]
    for i in ((0,-1) if not cyclic else ()):
        k=(radii[i] if radii else 1)*r; sph(*pts[i],k,k,k,mat)
    return o
_f=[None]
def text(t,x,y,z,size,mat,ext=.004,align='CENTER',rot=(90,0,0),ls=1.0):
    if not _f[0]: _f[0]=bpy.data.fonts.load(os.path.abspath('b612b.ttf'))
    cu=bpy.data.curves.new('x','FONT'); cu.body=t; cu.size=size; cu.font=_f[0]; cu.align_x=align; cu.align_y='CENTER'; cu.extrude=ext; cu.space_line=ls; cu.materials.append(mat)
    o=bpy.data.objects.new('x',cu); S.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=[math.radians(a) for a in rot]
    if PAR[0]: o.parent=PAR[0]
    return o
def blob(x,y,z,sx,sy,sz,mat,rnd=.72,cut=None,solid=0,n=5):
    """zaokraglona kostka: rnd 0=kostka 1=kula; cut(v)->True usuwa"""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=2); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=2**n-1,use_grid_fill=True)
    for v in bm.verts:
        c=v.co.copy(); s=c.normalized(); p=4.0-2.0*rnd; q=(abs(c.x)**(2*p/2)+abs(c.y)**p+abs(c.z)**p)**(1/p); e=c/q
        e=e.lerp(s,rnd*.35); v.co=Vector((e.x*sx/2,e.y*sy/2,e.z*sz/2))
    if cut: bmesh.ops.delete(bm,geom=[v for v in bm.verts if cut(v.co)],context='VERTS')
    me=bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o=link('h',me,mat); o.location=(x,y,z)
    if solid:
        m=o.modifiers.new('s','SOLIDIFY'); m.thickness=solid; m.offset=1; b=o.modifiers.new('v','BEVEL'); b.width=solid*.35; b.segments=3; b.limit_method='ANGLE'
    return o
def area(x,y,z,sx,sy,power,col,target=None,rot=None):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=power; l.color=lin(col)[:3]; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=(x,y,z)
    if target: o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    o.visible_camera=False; return o
def setup(sky='#d4e6ee',amb=.55,samples=48):
    S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.max_bounces=5; S.cycles.diffuse_bounces=3; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=.03
    try: S.view_settings.view_transform='Khronos PBR Neutral'
    except Exception as e: print(e)
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; bg.inputs[0].default_value=lin('#e8f1f6'); bg.inputs[1].default_value=amb
    b2=nt.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value=lin(sky); b2.inputs[1].default_value=1; mx=nt.nodes.new('ShaderNodeMixShader'); lp=nt.nodes.new('ShaderNodeLightPath'); out=nt.nodes['World Output']
    nt.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); nt.links.new(bg.outputs[0],mx.inputs[1]); nt.links.new(b2.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs[0])
def cam(zc,ztop,zbot,path,D=8,W=3.9,xs=0,px=780,scale=1.0,alpha=False):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=(xs,-D,zc); o.rotation_euler=(math.pi/2,0,0); c.sensor_fit='HORIZONTAL'; c.sensor_width=36; c.lens=D/W*36; c.clip_end=100
    H=ztop-zbot; c.shift_y=((ztop+zbot)/2-zc)/W; S.camera=o; S.render.resolution_x=px; S.render.resolution_y=round(px*H/W); S.render.resolution_percentage=int(scale*100); S.render.film_transparent=alpha; S.render.filepath=os.path.abspath(path); S.render.image_settings.file_format='PNG'
    bpy.ops.render.render(write_still=True)
