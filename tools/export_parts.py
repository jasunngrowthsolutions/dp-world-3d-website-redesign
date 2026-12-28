# Exports ship, quay crane and truck for the live 3D journey, plus every container position.
# python tools/export_parts.py x --out <folder>   (run from the film folder on the path)
import sys,os,json
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../film'))
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../film/film.py')).read().split("if shot=='hero':")[0]
exec(src)
import film_lib
OUT=A.out; os.makedirs(OUT,exist_ok=True)
slots=[]
_real=film_lib.cont
def rec(x,y,z,c=None,rz=0,loc=None):
    slots.append([round(x,2),round(y,2),round(z,2),c or random.choice(MUT),1 if c else 0]); return bpy.data.objects.new('none',None)
def part(name,fn,center=(0,0,0)):
    before=set(bpy.data.objects); fn(); bpy.context.view_layer.update()
    new=[o for o in bpy.data.objects if o not in before]
    dg=bpy.context.evaluated_depsgraph_get(); bm=[]
    import bmesh
    me=bpy.data.meshes.new(name); B=bmesh.new(); mats=[]
    for o in new:
        if o.type!='MESH' or o.name not in col.objects: continue
        e=o.evaluated_get(dg); m=e.to_mesh(); m.transform(o.matrix_world)
        if o.matrix_world.determinant()<0: m.flip_normals()
        names=[x.name.split('.')[0] if x else 'steel' for x in m.materials] or ['steel']; k0=len(B.faces); B.from_mesh(m); B.faces.ensure_lookup_table()
        for f in B.faces[k0:]:
            n=names[min(f.material_index,len(names)-1)]
            if n not in mats: mats.append(n)
            f.material_index=mats.index(n)
        e.to_mesh_clear()
    B.to_mesh(me); B.free()
    for n in mats: me.materials.append(MM(n))
    for o in new: bpy.data.objects.remove(o)
    r=bpy.data.objects.new(name,me); parts.append(r); return r
cache={}
def MM(n):
    if n not in cache: m=bpy.data.materials.new('m_'+n); m.use_nodes=True; cache[n]=m
    return cache[n]
parts=[]
film_lib.cont=rec
SLOT.clear()
random.seed(11)
hero=[]
part('ship',lambda: hero.append(ship(0,0,hero=(13,7,-1))) if False else ship(0,0,hero=(99,0,0)))
ship_slots=list(slots); slots.clear()
# crane split into static, trolley and spreader
def crane_all(): sts(0,0)
b=set(bpy.data.objects); 
def grab(root):
    def f():
        sts(0,0); bpy.context.view_layer.update()
        T=bpy.data.objects['trolley']; K=bpy.data.objects['spreader']
        for o in list(col.objects):
            if o in keep or o in(T,K): continue
            own='trolley' if o.parent==T else 'spreader' if o.parent==K else 'static'
            if o.type=='MESH' and o.scale.z>5 and own=='static': own='cable'
            if own!=root: bpy.data.objects.remove(o)
            elif o.parent: o.parent=None
    return f
for r in('static','trolley','spreader'):
    keep=set(bpy.data.objects); p=part('crane' if r=='static' else r,grab(r))
part('truck',lambda: rig_hd())
for p in parts:
    col.objects.link(p); print('PART',p.name,len(p.data.polygons),[m.name for m in p.data.materials],[round(v,1) for v in p.dimensions])
for o in list(col.objects):
    if o not in parts: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=OUT+'/parts.glb',export_format='GLB',export_yup=True,export_apply=False,export_materials='EXPORT',export_texcoords=False,export_animations=False)
json.dump(ship_slots,open(OUT+'/ship.json','w'))
print('SLOTS',len(ship_slots),os.path.getsize(OUT+'/parts.glb'))
