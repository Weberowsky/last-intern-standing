# The whole set as one 3D scene: the tower from the game, the town behind it, the ground under it.
# Everything is seen through one render per frame that carries colour, depth, normals, object id, shade and sun.
#   cd art/blender && .venv/Scripts/python ../../film/set.py SHOT [first last step]     -> film/frames/SHOT/NNNN.exr
import sys,os,json,math,time
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.getcwd()]
from full import *
import town as tw
import shots,zlib; pz=r.pz
GZ=-11.89; TS=2.9; TY=2.7          # street level, size and depth of the town
def town_to_world(x,y,z): return (x*TS,y*TS+TY,z*TS+GZ)
def flat():
    """every material becomes plain paint, so that the passes are clean"""
    for i,m in enumerate(bpy.data.materials):
        if not m.node_tree: continue
        nt=m.node_tree; b=nt.nodes.get('Principled BSDF'); m.pass_index=1+(zlib.crc32(FLATID.get(m.name[:7],m.name[:7]).encode())%9973)
        if not b: continue
        col=tuple(b.inputs['Base Color'].default_value); nt.nodes.clear(); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=col; o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(d.outputs[0],o.inputs[0])
def weld(D):
    """everything that never moves becomes one mesh: a frame then takes a fraction of the time"""
    kids=lambda o: [o]+[x for c in o.children for x in kids(c)]
    moving={x.name for g in D['flaps'] for o in g for x in kids(o)}|{x.name for v in D['mat'].values() for o in v for x in kids(o)}|{x.name for v in D['racks'] for o in v for x in kids(o)}
    bpy.context.view_layer.update(); still=[o for o in S.objects if o.type in ('MESH','CURVE','FONT') and o.name not in moving and o.name!='earth']
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in still]; bpy.context.view_layer.objects.active=next(o for o in still if o.type=='MESH' and o.parent is None)
    bpy.ops.object.convert(target='MESH'); [o.select_set(False) for o in S.objects if o.type!='MESH']; bpy.ops.object.join()
def build_set():
    reset(); setup(amb=0,samples=4); S.world.node_tree.nodes['Background'].inputs[1].default_value=0
    for k,f in (('f5',r.room5),('f4',r.room4),('f3',fl.room3),('f2',fl.room2),('f1',fl.room1),('fB',fl.roomB)): build(k,f)
    D={'flaps':[],'mat':fl.SPR,'racks':[]}
    for l in (-.97,.97):
        a=set(S.objects); r.flap(l,.0,0); g=[o for o in S.objects if o not in a and o.type=='EMPTY']; D['flaps'].append(g)
    D['racks']=[[o for o in S.objects if ROOM.get(o.name)=='f2' and o.parent is None and abs(o.location.x-x)<.17 and 1.0<o.location.y<1.42 and pz(1522)<o.location.z<pz(1522)+1.62] for x in (-.36,0,.36)]
    b=set(S.objects); tw.ITEMS.clear(); tw.town(); T=[o for o in S.objects if o not in b]
    e=bpy.data.objects.new('town',None); S.collection.objects.link(e); e.scale=(TS,)*3; e.location=(0,TY,GZ)
    for o in T:
        if o.parent is None: o.parent=e
    flat()
    me=bpy.data.meshes.new('earth'); w,h=12.8*TS/2*1.5,8.84*TS; y=TY-.62; me.from_pydata([(-w,y,GZ-h),(w,y,GZ-h),(w,y,GZ),(-w,y,GZ)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); 
    for i,c in enumerate(((-.25,0),(1.25,0),(1.25,1),(-.25,1))): uv.data[i].uv=c
    m=bpy.data.materials.new('earth'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); i=nt.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(os.path.abspath('o/earth.png')); i.extension='EXTEND'; o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(i.outputs[0],d.inputs[0]); nt.links.new(d.outputs[0],o.inputs[0]); m.pass_index=20000
    me.materials.append(m); o=bpy.data.objects.new('earth',me); S.collection.objects.link(o); o.visible_shadow=False
    sun=bpy.data.lights.new('sun','SUN'); sun.energy=math.pi; sun.angle=.004; so=bpy.data.objects.new('sun',sun); S.collection.objects.link(so); so.rotation_euler=(Vector((.5,1.5,-.36))).to_track_quat('-Z','Y').to_euler()
    weld(D)
    json.dump([(k,*town_to_world(x,y,z),a,b,yd) for k,x,y,z,a,b,yd in tw.ITEMS],open(HERE+'/out/items.json','w'))
    return D
def settings(w,h):
    c=S.cycles; c.samples=int(os.environ.get('SPP','4')); c.use_adaptive_sampling=False; c.use_denoising=False; c.filter_width=.01; c.max_bounces=0; c.pixel_filter_type='BOX'; S.render.use_persistent_data=True; S.world.light_settings.distance=1.6
    v=S.view_layers[0]; v.use_pass_z=v.use_pass_normal=v.use_pass_diffuse_color=v.use_pass_diffuse_direct=v.use_pass_material_index=v.use_pass_ambient_occlusion=True; v.use_pass_combined=False
    i=S.render.image_settings
    try: i.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    i.file_format='OPEN_EXR_MULTILAYER'; i.color_depth='16'; i.exr_codec='NONE'; S.render.resolution_x=w; S.render.resolution_y=h; S.render.resolution_percentage=100; S.render.film_transparent=True
def main():
    name=sys.argv[1]; f0,f1,st=(int(x) for x in (sys.argv[2:5] if len(sys.argv)>4 else (0,shots.length(name),1)))
    out=f'{HERE}/frames/{name}'; os.makedirs(out,exist_ok=True); os.makedirs(HERE+'/out',exist_ok=True); t=time.time(); D=build_set(); settings(shots.W,shots.H); print('set',round(time.time()-t),'s',len(S.objects),'objects',flush=True)
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; c.sensor_width=36; c.clip_end=400; c.clip_start=.02; co.rotation_mode='QUATERNION'
    for m in ('L','R'):
        for o in D['mat']['mattress_'+m]: o['z0']=o.location.z
    base={o.name:o.location.z for rk in D['racks'] for o in rk}
    for f in range(f0,f1,st):
        done=f'{out}/{f:04d}.exr'
        if os.path.exists(done) or os.path.exists(f'{out}/{f:04d}.png'): continue
        while len([x for x in os.listdir(out) if x.endswith('.exr')])>14: time.sleep(.2)   # the painters are behind
        q=shots.state(name,f/shots.FPS); p,look,roll,lens=q['cam']; co.location=p; co.rotation_quaternion=(Vector(look)-Vector(p)).to_track_quat('-Z','Y')@__import__('mathutils').Quaternion((0,0,1),math.radians(roll)); c.lens=lens
        for k,g in enumerate(D['flaps']):
            for i,o in enumerate(g): o.rotation_euler=(0,math.radians((-1 if i==0 else 1)*-abs(q['flap'][k])*(1 if True else 1)),0)
        for k,m in enumerate('LR'):
            for o in D['mat']['mattress_'+m]: o.scale=(1,1,q['squash'][k])
        for k,rk in enumerate(D['racks']):
            for o in rk: o.location.z=base[o.name]+q['rack'][k]
        t=time.time(); S.render.filepath=done[:-4]+'.part'; bpy.ops.render.render(write_still=True); got=[x for x in os.listdir(out) if x.startswith(f'{f:04d}.part')][0]; os.replace(f'{out}/{got}',done)
        if f%20==0 or st>1: print(f,round(time.time()-t,2),flush=True)
    open(f'{out}/{f0}-{f1}.done','w').write('')
if __name__=='__main__': main()
