"""Fetches everything the ad borrows, all of it CC0: furniture and surfaces from Poly Haven, orchestra samples from VSCO 2 CE.
About 1 GB into film/out/ad/assets/. Files that are already there are kept.   python film/ad/assets.py"""
import json,os,urllib.parse,urllib.request,concurrent.futures as cf
OUT=os.path.dirname(os.path.abspath(__file__))+'/../out/ad/assets/'
MODELS='''CoffeeCart_01 GreenChair_01 SchoolChair_01 Television_01 binder_notebook book_encyclopedia_set_01 caged_hanging_light cardboard_box_01 classic_laptop clipboard desk_lamp_arm_01 drawer_cabinet electric_stove fire_alarm hanging_industrial_lamp hanging_picture_frame_01 industrial_storage_cart korean_fire_extinguisher_01 metal_office_desk modular_industrial_pipes_01 mounted_fluorescent_lights office_notepads potted_plant_01 potted_plant_02 potted_plant_04 security_camera_01 small_wooden_table_01 sofa_02 stationery_supplies steel_frame_shelves_03 television_02 throw_pillows_01 utility_box_01 vintage_microwave wall_clock wooden_bookshelf_worn'''.split()
SURFACES='''beige_wall_001 black_walnut_veneer_01 brick_wall_10 brown_leather brushed_concrete concrete_floor_02 cotton_jersey denim_fabric dirty_carpet herringbone_parquet metal_plate_02 painted_plaster_wall plastered_wall poly_wool_herringbone red_brick_03 rough_linen scuba_suede velour_velvet wool_boucle'''.split()
VSCO='52ceb8232052f43e60090dbdccc6eff7d0252ac2'      # the exact version of the samples
D=['Strings/Cello Section/pizzT','Strings/Viola Section/pizz','Strings/Violin Section/Pizz','Strings/Solo Contrabass/Pizz','Strings/Violin Section/Trem','Strings/Cello Section/susvib','Strings/Violin Section/susVib','Strings/Viola Section/susvib','Strings/Cello Section/spic','Strings/Violin Section/Spic','Strings/Viola Section/spic','Woodwinds/Bassoon/stac','Woodwinds/Clarinet/stac','Percussion/Glock','Percussion/Timpani','Percussion/Timpani/Rolls','Percussion/Marimba','Strings/Harp','Brass/Tuba/stac','Brass/F Horn/sus','Brass/F Horn/stac','Brass/Tenor Trombone/stac','Brass/Trumpet/stac','Strings/Solo Contrabass/SusVib','Percussion']
def get(u,tries=4):
    for i in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'film-assets-fetch/1.0'}),timeout=60).read()
        except Exception as e: err=e
    raise err
def save(u,p):
    p=OUT+p
    if os.path.exists(p) and os.path.getsize(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True); b=get(u); open(p+'.part','wb').write(b); os.replace(p+'.part',p)
def model(n):
    g=json.loads(get(f'https://api.polyhaven.com/files/{n}'))['gltf']['1k']['gltf']
    return [(g['url'],f'models/{n}/{n}.gltf')]+[(v['url'],f'models/{n}/{p}') for p,v in g['include'].items()]
def surface(n):
    f=json.loads(get(f'https://api.polyhaven.com/files/{n}'))
    return [(f[m]['2k']['jpg']['url'],f'tex/{n}/{s}.jpg') for m,s in(('Diffuse','diff'),('Rough','rough'),('nor_gl','nor'),('Displacement','disp')) if m in f]
def samples():
    t=json.loads(get(f'https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/{VSCO}?recursive=1'))['tree']
    f=[x['path'] for x in t if x['path'].lower().endswith('.wav') and os.path.dirname(x['path']) in D and not any(w in x['path'] for w in('Conga','Quinto','Tumba','alien'))]
    return [(f'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/{VSCO}/'+urllib.parse.quote(p),'vsco/'+p) for p in f]
if __name__=='__main__':
    with cf.ThreadPoolExecutor(12) as ex:
        jobs=[j for r in ex.map(model,MODELS) for j in r]+[j for r in ex.map(surface,SURFACES) for j in r]+samples()
        new=[j for j in jobs if not os.path.exists(OUT+j[1])]; print(len(jobs),'files,',len(new),'to fetch'); list(ex.map(lambda j: save(*j),new))
