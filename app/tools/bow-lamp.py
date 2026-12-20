# blender --background --factory-startup --python tools/bow-lamp.py
from pathlib import Path
import bpy,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,color,metal=0,emission=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=.36
    p.inputs['Emission Color'].default_value=(*color,1)
    p.inputs['Emission Strength'].default_value=emission
    return m
copper=material('Weathered brass',(.52,.18,.031),.64)
bronze=material('Marine bronze',(.058,.098,.089),.63)
gold=material('Polished rim',(.89,.46,.095),.45)
amber=material('Lamplight',(1,.48,.076),0,3)
def finish(m,b=.004):
    o=bpy.context.object
    o.data.materials.append(m)
    if b:
        mod=o.modifiers.new('Rolled edge','BEVEL')
        mod.width=b;mod.segments=3
    return o
def ring(z,r,t,m):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,location=(0,0,z),major_segments=48,minor_segments=8)
    return finish(m,0)
def cone(z,h,a,b,m,n=32):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=a,radius2=b,depth=h,location=(0,0,z))
    return finish(m)
def bar(p,q,r,m):
    d=Vector(q)-Vector(p)
    o=cone(0,d.length,r,r,m,10)
    o.location=(Vector(p)+Vector(q))/2
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
cone(.049,.098,.149,.122,bronze)
cone(.12,.07,.126,.153,copper)
for z,r in [(.02,.15),(.085,.131),(.15,.15),(.441,.15),(.482,.18),(.56,.081)]:ring(z,r,.009,gold)
cone(.295,.28,.119,.119,amber,8)
cone(.455,.036,.152,.163,bronze)
cone(.519,.08,.192,.072,copper)
cone(.59,.052,.078,.052,bronze)
cone(.623,.026,.074,.03,gold)
for i in range(8):
    a=i*math.pi/4;x,y=.143*math.cos(a),.143*math.sin(a)
    bar((x,y,.145),(x,y,.453),.010,bronze)
    bar((x*1.27,y*1.27,.483),(x*.5,y*.5,.562),.005,gold)
    for j in [-1,1]:
        b=a+j*math.pi/8
        bar((x,y,.219),(.144*math.cos(b),.144*math.sin(b),.149),.005,copper)
        bar((x,y,.367),(.144*math.cos(b),.144*math.sin(b),.441),.005,copper)
hook=ring(.69,.065,.009,copper)
hook.rotation_euler.x=math.pi/2
for o in list(bpy.context.scene.objects):
    bpy.context.view_layer.objects.active=o
    for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
bpy.context.active_object.name='Fogport lantern'
bpy.context.scene.cursor.location=(0,0,0)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'public/voyage/fogport.glb'),export_format='GLB')
