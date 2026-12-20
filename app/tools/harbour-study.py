"""Standalone harbour study for UE import, metre units, Blender Z up and Y inland."""
import bpy,math,random,sys
from math import pi,sin,cos
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path('E:/IthacaUE/SourceArt');out.mkdir(parents=True,exist_ok=True)
R=random.uniform; random.seed(329)
data={};materials={}
def paint(key,hexcode,metal=0):
 m=bpy.data.materials.new(key);m.use_nodes=True
 shader=m.node_tree.nodes.get('Principled BSDF')
 shader.inputs['Base Color'].default_value=tuple((k/255)**2.2 for k in bytes.fromhex(hexcode))+(1,)
 shader.inputs['Metallic'].default_value=metal
 shader.inputs['Roughness'].default_value=.72 if not metal else .37
 materials[key]=m
 return key
lime=paint('Chalk','fff4d9');ochre=paint('Ocher','dbb386');cream=paint('Plaster','f4dcb4')
blocks=[paint('Stone'+str(i),h) for i,h in enumerate(['bc936e','e3c39e','dbb68d','e5c59d','caac92','d1ac88'])]
clay=paint('Roof','b85732');sea=paint('Indigo','176375');blue=paint('Canvas','339ba0');gold=paint('Brass','da9146',.6)
timber=paint('Beam','814925');dark=paint('Cedar','512e1d');glass=paint('Interior','162d35');rope=paint('Flax','d1ac78')
bark=paint('Branch','513f27');rock=[paint('Cliff'+str(i),h) for i,h in enumerate(['966c50','ac7953','bd9262','8f745b','c8a27a'])]
leaf=[paint('Leaf'+str(i),h) for i,h in enumerate(['3b5023','7c872e','59702e','9d9c4f','264325'])]
rose=[paint('Bloom'+str(i),h) for i,h in enumerate(['ca2063','ef4496','9c214f'])]
def add(m,v,f):
 a,b=data.setdefault(m,([],[]));k=len(a);a.extend(v);b.extend([tuple(i+k for i in face) for face in f])
def solid(m,start,end):
 n=len(start);add(m,start+end,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
def box(m,x,y,z,w,d,h):
 solid(m,*[[(x+w*a/2,y+d*b/2,z+s*h/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for s in [-1,1]])
def rod(m,p,q,r,b=None,N=10):
 axis=(Vector(q)-Vector(p)).normalized()
 u=axis.cross(Vector((1,0,0)) if abs(axis.x)<.8 else Vector((0,1,0))).normalized()
 v=axis.cross(u)
 solid(m,*[[Vector(pos)+rad*(u*cos(i*2*pi/N)+v*sin(i*2*pi/N)) for i in range(N)] for pos,rad in [(p,r),(q,b if b!=None else r)]])
def column(x,y,z,h,r,m):
 rod(m,(x,y,z),(x,y,z+h),r,r*.86,20)
 for f,k in [(0,1.48),(.06,1.22),(.91,1.1),(.96,1.44)]:
  box(cream,x,y,z+f*h+.07,k*r*2,k*r*2,.14)
def arch(x,y,z,r,d,t,top,n=13):
 # voussoirs and rising spandrels, each arch has an open passage
 for i in range(n):
  a=pi*i/n+.002;b=pi*(i+1)/n-.002
  def xy(q,angle):return (x+q*cos(angle),z+q*sin(angle))
  def extrude(m,poly,y0,y1):solid(m,*[[(X,Y,Z) for X,Z in poly] for Y in [y1,y0]])
  extrude(random.choice(blocks),[xy(r,a),xy(r+t,a),xy(r+t,b),xy(r,b)],y-R(.03,.066),y+d)
  p,q=xy(r+t,a-.002),xy(r+t,b+.002)
  extrude(cream,[p,(p[0],top),(q[0],top),q],y+.045,y+d)
 for s in [-1,1]:box(ochre,x+s*(r+t*.5),y+d*.5,z-.075,t*1.34,d+.16,.15)
def windows(x,y,z,w):
 box(glass,x,y-.048,z,w,.125,1.36)
 for s in [-1,1]:
  box(cream,x+s*w*.54,y-.08,z,.084,.18,1.45)
  box(sea,x+s*w*.765,y-.11,z,w*.36,.078,1.32)
  for i in range(8):box(dark,x+s*w*.765,y-.162,z-.57+.16*i,w*.32,.04,.035)
 box(ochre,x,y-.15,z-.72,w+.35,.43,.106)
 for k in [0,.41,-.41]:box(timber,x,y-.134,z+k,w,.064,.045)
 box(timber,x,y-.134,z,.056,.065,1.34)
def balcony(x,y,z,w):
 box(timber,x,y-.55,z,w,1.18,.16)
 for i in range(12):
  X=x-w*.48+w*.96*i/11
  box(dark,X,y-1.08,z+.44,.056,.066,.86)
  if i%4==1:rod(timber,(X,y,z-.72),(X,y-1.02,z),.083)
 box(timber,x,y-1.08,z+.89,w,.11,.11)
def house(x,y,z,w,d,h):
 box(random.choice([lime,cream,lime]),x,y+d*.5,z+h*.5-1.36,w,d,h+2.72)
 Z=z+h
 box(cream,x,y+d*.5,Z,w+.21,d+.26,.23)
 box(clay,x,y+d*.5,Z+.16,w+.44,d+.46,.14)
 for j in range(int(w/.178)+1):
  X=x-w*.5+.178*j
  rod(clay,(X,y-.29,Z+.23),(X,y+.48,Z+.28),.083,None,7)
 for j in range(max(1,int(h/2.75))):
  for k in range(2):windows(x+(k-.5)*w*.46,y,Z-1.43-j*2.65,.84)
 if R(0,1)>.4:balcony(x,y,Z-2.42,w*.85)
 box(lime,x+.28*w,y+.57*d,Z+.68,.56,.61,1.23)
 box(clay,x+.28*w,y+.57*d,Z+1.29,.75,.78,.18)
def foliage(x,y,z,r,pal):
 for j in range(395):
  a=R(0,6.28);q=R(0,1)**.4*r;b=R(-1.5,1.5);s=R(.043,.135)*r
  p=Vector((x+q*cos(a)*cos(b),y+q*sin(a)*cos(b),z+q*.79*sin(b)))
  u=Vector((s,0,R(-.6,.6)*s));v=Vector((0,s,R(-.8,.8)*s))
  m=random.choice(pal);add(m,[p-u,p-v,p+u,p+v,p+Vector((0,0,s*.62)),p-Vector((0,0,s*.48))],[(j,(j+1)%4,4) for j in range(4)]+[((j+1)%4,j,5) for j in range(4)])
def vine(x,y,z):
 for j in range(8):
  X=x+R(-1.15,1.15);Z=z+R(-.42,.52)
  foliage(X,y,Z,.53,leaf);foliage(X,y-.26,Z+.08,.42,rose)
 for j in range(6):foliage(x-.64+.1*sin(j),y-.18,z-j*.32,.35-j*.026,rose)
def cypress(x,y,z,h):
 rod(bark,(x,y,z-1),(x,y,z+h),.16,.048)
 for j in range(9):foliage(x+.05*j,y,z+.24*h+.083*j*h,h*(.083-.00097*(j-2)**2),[leaf[0],leaf[4]])
def cliff(x,y,z,w,d,h):
 a=R(-.24,.24);p=[]
 for i in range(9):
  f=i*pi*2/9
  p.append((w*R(.73,1.17)*cos(f),d*R(.76,1.09)*sin(f)))
 for lo,hi in [(0,.35),(.36,.69),(.7,1)]:
  solid(random.choice(rock),*[[(x+u-l*h*.18,y+v+.1*sin(u),z+h*l+u*.31+v*.074+R(-.24,.24)) for u,v in p] for l in [lo,hi]])
# Three vaulted moorings under a waterfront trading arcade
for i in range(3):
 x=-7.6+4.1*i
 arch(x,0,1.06,1.67,3.9,.38,3.46)
 box(glass,x,3.95,1,4.12,.25,4.9)
for i in range(4):
 x=-9.65+i*4.1
 for j in range(6):box(random.choice(blocks),x,1.84,-.89+j*.35,.78,3.83,.34)
box(cream,-3.48,2.6,3.47,12.6,5.81,.23)
box(ochre,-3.48,2.6,3.62,12.63,5.9,.12)
for i in range(5):
 x=-8.43+i*2.49
 arch(x,1.09,5.68,.989,.67,.257,7.18,11)
for i in range(6):column(-9.675+i*2.49,1.4,3.67,2.02,.216,lime)
box(cream,-3.5,3.4,7.24,12.8,5.25,.29)
box(ochre,-3.5,5.39,5.37,12.8,.4,3.73)
for i in range(6):windows(-8.75+i*2.08,5.15,5.09,.99)
for i in range(41):
 x=-2.53+i*.124
 rod(blue if i%10 else rope,(x,1.2,7.35),(x,-.79,6.19),.087,None,8)
 box(blue,x,-.77,6.07,.126,.11,.24)
for x in [-2.6,2.5]:rod(timber,(x,1.12,5.34),(x,-.85,6.14),.071)
rod(timber,(2.77,.87,7.19),(2.77,-1.97,7.19),.085)
for i in range(9):
 r=.18+.22*(i/8)**3
 rod(gold,(2.77,-1.71,7.06-i*.079),(2.77,-1.71,6.98-i*.079),r,r+.025,24)
# Landing stairs and gate
for k in range(24):
 Z=1.13+k*.182;Y=-4.12+k*.374
 box(cream,5.11,Y,Z*.5,4.46,.381,Z)
 box(lime,5.11,Y-.052,Z,4.5,.405,.073)
 for s in [-1,1]:
  box(random.choice(blocks),5.11+2.29*s,Y,Z*.5+.38,.45,.38,Z+.86)
  box(lime,5.11+2.29*s,Y,Z+.85,.53,.41,.13)
for s in [-1,1]:box(ochre,5.11+s*2.12,5.29,4.18,1,1.28,7.94)
arch(5.11,4.63,8.12,1.66,1.33,.55,10.95)
box(lime,5.11,5.28,11.04,5.49,1.57,.22)
for i in range(36):
 X=5.11+2.45*(1-cos(i*.132))
 Z=5.45+i*.193
 box(cream,X,5.02+i*.355,Z/2,3.95,.372,Z)
 box(ochre,X,4.96+i*.355,Z-.059,3.93,.07,.119)
 for side in [-1,1]:
  box(ochre,X+side*1.85,5.02+i*.355,Z+.28,.28,.42,.61)
  box(lime,X+side*1.85,5.02+i*.355,Z+.63,.35,.43,.115)

# Wooden pier
for j in range(41):
 X=3.02+j*.31
 box(random.choice([timber,timber,dark]),X,-5.53,1.01,.302,2.68,.2)
for j in range(6):
 X=3+j*2.43
 rod(dark,(X,-6.79,-1.6),(X,-6.79,1.59),.156,None,16)
 for k in range(5):rod(rope,(X,-6.79,1.15+k*.043),(X,-6.79,1.19+k*.043),.178)
 rod(timber,(X,-6.61,-.16),(X+1.58,-6.61,.93),.12)
box(dark,9.19,-6.66,.79,12.83,.21,.32)
for j in range(11):cliff(-17+j*.92,5.8+1.8*sin(j*.65),-2,3,3.35,R(6.58,9.81))
for j in range(14):cliff(11.63+j*.94,3.25+sin(j),-2.55,3.16,4.6,R(7.4,10.4))
for j in range(52):
 x=random.choice([R(-20,-10),R(10.3,22)])
 cliff(x,R(-2.68,.62),-1.13,R(.32,1.47),R(.45,1.56),R(1.4,3.43))
for x,y,z,w,h in [(-9,6,7.33,4.2,4.25),(-4.2,6.6,7.4,5.25,3.48),(.11,7,7.34,3.4,4.84),(10.86,4.9,6,5.17,6.4),(14,2.96,6.09,3.58,4.31)]:
 house(x,y,z,w,5.3,h)
for j in range(9):
 x=-15+j*4.4
 if 3<x<11:continue
 house(x,13+R(-1,2),8.6+R(0,2),R(3.9,5.6),6,R(3,5.44))
 cypress(x+2,12.4,8.64,R(4,7.3))
for j in range(8):
 x=-12+j*5
 house(x,19,11.88,4.8,5,R(3.6,6))
for i in [-8,-4.5,2.68,8.57,12.88]:vine(i,1 if i<3 else 2.7,7.6+R(-.32,.31))
# Beacon
X=-13.66;Y=4.5
rod(random.choice(blocks),(X,Y,-.8),(X,Y,7.85),2.53,2.29,44)
rod(lime,(X,Y,7.85),(X,Y,16.23),1.48,.975,48)
for Z,r in [(8.14,1.72),(15.81,1.3),(16.07,1.55),(18.0,1.51)]:rod(ochre,(X,Y,Z),(X,Y,Z+.173),r,None,40)
for i in range(14):
 a=i*pi/7;u=X+1.12*cos(a);v=Y+1.12*sin(a)
 rod(dark,(u,v,16.12),(u,v,18.11),.041)
rod(gold,(X,Y,18.1),(X,Y,19.04),1.5,.075,40)
for j in range(3):box(glass,X,Y-1.43+.127*j,9.56+j*2.24,.32,.16,.83)
def flush():
 for m,(v,f) in data.items():
  mesh=bpy.data.meshes.new(m);mesh.from_pydata(v,[],f);mesh.update()
  o=bpy.data.objects.new(m,mesh);bpy.context.collection.objects.link(o);mesh.materials.append(materials[m])
  if m in [lime,ochre,cream,timber,dark,sea,*blocks]:
   b=o.modifiers.new('Rim','BEVEL');b.width=.017;b.segments=1
exec(Path('tools/quay-detail.py').read_text(encoding='utf8'))
decorate()
flush()
rock_relief()
bpy.ops.export_scene.gltf(filepath=str(out/'Quay.glb'),export_format='GLB',export_apply=True)

scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Sky')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.29,.57,.91,1);bg.inputs[1].default_value=.75
surfaces()
atmosphere(scene.world)
bpy.ops.object.light_add(type='SUN',location=(-12,-8,16))
sun=bpy.context.object;sun.data.energy=7.9;sun.data.angle=.074;sun.data.color=(1,.784,.59)
sun.rotation_euler=Vector((.92,.305,-.69)).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=800)
water=bpy.context.object
mat=bpy.data.materials.new('Aegean');mat.use_nodes=True;water.data.materials.append(mat)
nodes=mat.node_tree.nodes;links=mat.node_tree.links;p=nodes.get('Principled BSDF')
p.inputs['Base Color'].default_value=(.014,.23,.253,1)
p.inputs['Roughness'].default_value=.131
p.inputs['Metallic'].default_value=.49
co=nodes.new('ShaderNodeTexCoord')
n=nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=.83;n.inputs['Detail'].default_value=4.1
b=nodes.new('ShaderNodeBump');b.inputs['Distance'].default_value=.138;b.inputs['Strength'].default_value=.74
links.new(co.outputs['Object'],n.inputs['Vector']);links.new(n.outputs['Fac'],b.inputs['Height']);links.new(b.outputs['Normal'],p.inputs['Normal'])
for xx in [-7.6,-3.5,.6]:
 bpy.ops.object.light_add(type='AREA',location=(xx,1.24,.21))
 ob=bpy.context.object;ob.rotation_euler=(pi,0,0);ob.data.energy=86;ob.data.color=(.18,.8,.7);ob.data.shape='DISK';ob.data.size=1.82
bpy.ops.object.camera_add(location=(-1.4,-25.1,2.02))
cam=bpy.context.object;scene.camera=cam
cam.rotation_euler=Vector((-.042,1,.162)).to_track_quat('-Z','Y').to_euler()
cam.data.lens=23.1
scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=True
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='CUDA';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='CUDA'
if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
scene.render.resolution_x=1600;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.filepath=str(out/'Quay.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Quay.blend'),compress=True)
bpy.ops.render.render(write_still=True)
