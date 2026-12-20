"""Blender 5.2 — sunny passage, coordinate convention matches Three.js."""
import bpy,random,math,os
from pathlib import Path
from math import sin,cos,pi,exp
from mathutils import Vector, noise
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0;random.seed(199); R=random.uniform
out=Path('tools/sunrise').resolve()
mats={}; parts={}
def mat(name,h,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=tuple((v/255)**2.2 for v in bytes.fromhex(h))+(1,)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.46 if metal else .8
 mats[name]=m;return name
rock=mat('Basalt','ac8363');lime=mat('Limestone','ffe5c4');white=mat('Chalk','fff8e2')
roof=mat('Clay','bc502c');sea=mat('Shutters','17626f');shade=mat('Door','392825')
gold=mat('Bronze','dfa051',.47);oak=mat('Pier','9c683f'); tar=mat('Tar','573925')
hemp=mat('Cord','dbb97e');green=mat('Pine','36532b');olive=mat('Olive','77803a')
leaf=mat('Laurel','55682f');pink=mat('Vine','d02c58');leather=mat('Hide','a05628')
edge=mat('Trim','502718');strap=mat('Belt','743618');ink=mat('Stitches','edbd7f')
def patch(m,verts,faces):
 v,f=parts.setdefault(m,([],[])); offset=len(v)
 v.extend((x,-z,y) for x,y,z in verts);f.extend(tuple(i+offset for i in face) for face in faces)
def box(m,x,y,z,a,b,c):
 patch(m,[(x+i*a/2,y+j*b/2,z+k*c/2) for k in [-1,1] for j in [-1,1] for i in [-1,1]],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
def loft(m,rows,cap=True):
 n=len(rows[0]);f=[(a+i,a+n+i,a+n+(i+1)%n,a+(i+1)%n) for a in range(0,(len(rows)-1)*n,n) for i in range(n)]
 if cap:f+=[tuple(range(n)),tuple(reversed(range(n*(len(rows)-1),n*len(rows))))]
 patch(m,sum(rows,[]),f)
def pole(m,x,y,z,r,h,b=None,n=12):
 loft(m,[[(x+q*cos(i*2*pi/n),Y,z+q*sin(i*2*pi/n)) for i in range(n)] for Y,q in [(y,r),(y+h,b if b!=None else r)]])
def tube(m,pts,r,n=7):
 rows=[]
 for j,p in enumerate(pts):
  t=(Vector(pts[min(j+1,len(pts)-1)])-Vector(pts[max(0,j-1)])).normalized()
  u=t.cross(Vector((0,1,0) if abs(t.y)<.92 else (1,0,0))).normalized()
  v=u.cross(t);rows.append([Vector(p)+r*(cos(i*2*pi/n)*u+sin(i*2*pi/n)*v) for i in range(n)])
 loft(m,rows)
def blob(m,x,y,z,a,b,c,n=8,h=5,d=.12):
 rows=[]
 for j in range(h+1):
  e=pi*(j/h-.5)*.996;row=[]
  for i in range(n):
   q=i*2*pi/n;u,v,w=cos(q)*cos(e),sin(e),sin(q)*cos(e)
   f=1+d*(noise.noise(Vector((u*2+x,v*2+y,w*2+z)))+.36*noise.noise(Vector((u*6,v*6,w*6))))
   row.append((x+u*a*f,y+v*b*f,z+w*c*f))
  rows.append(row)
 loft(m,rows)
def flush():
 # Cut a level foundation into the headland for the starting wharf.
 for key in (rock,strata,scree):
  if key not in parts:continue
  v,f=parts[key]
  for i,(x,z,y) in enumerate(v):
   if -11.4<x<-3.4 and -1.1<z<10.6:
    v[i]=(min(x,-10.42),z,y)

 from mathutils.bvhtree import BVHTree
 # Bake diffuse contact shading into the shoreline, independent of time of day.
 geometry=[(key,v,f) for key,(v,f) in parts.items() if key in [rock,strata,scree,masonry,slate,white,lime,roof]]
 verts=[];faces=[]
 for key,v,f in geometry:
  offset=len(verts);verts.extend(v);faces.extend(tuple(j+offset for j in face) for face in f)
 tree=BVHTree.FromPolygons(verts,faces) if faces else None
 rays=[Vector((cos(i*2.4),sin(i*2.4),.21+.22*(i%4))).normalized() for i in range(8)]

 for key,(v,f) in parts.items():
  me=bpy.data.meshes.new(key);me.from_pydata(v,[],f);me.update()
  obj=bpy.data.objects.new(key,me);bpy.context.collection.objects.link(obj);me.materials.append(mats[key])
  if key in [rock,mist,leather,edge,strap,hemp,scree]:
   me.polygons.foreach_set('use_smooth',[True]*len(f))
  if key in [oak,lime,roof,white]:
   mod=obj.modifiers.new('Worn arris','BEVEL');mod.width=.013 if key in [oak,tar] else .045;mod.segments=1
  if key in [strata,scree,masonry,slate,rock,lime,white,roof]:
   data=me.color_attributes.new(name='SoftShade',type='FLOAT_COLOR',domain='POINT').data
   colors=[]
   for i,pt in enumerate(v):
    val=1.
    if -157<pt[1]<-86 and pt[2]>-.7:
     origin=Vector(pt)+Vector((0,0,.085))+me.vertices[i].normal*.064
     for ray in rays:
      d=tree.ray_cast(origin,ray,5.4)[3]
      if d!=None:val-=.081*(1-d/6)
    colors.extend((val,val,val**.84,1))
   data.foreach_set('color',colors)
  uv=me.uv_layers.new()
  for p in me.polygons:
   axis=max(range(3),key=lambda k:abs(p.normal[k]))
   for i in p.loop_indices:
    x,z,y=me.vertices[me.loops[i].vertex_index].co
    if key in [green,leaf,olive,pink,grass]:st=[(0,0),(1,0),(1,1),(0,1)][i%4]
    elif key in [strata,scree,rock,mist,masonry,slate]:
     st=[(z*.197,y*.212),(x*.197,y*.212),(x*.197,z*.212)][axis]
    elif key in [oak,tar]:st=(x+z*.22,y+z) if axis==2 else (x+z,y)
    elif key in [leather,strap,edge]:st=(x+z*.32,y+z*.22)
    else:st=((x+z*.43)*.18,(y+z*.31)*.18)
    uv.data[i].uv=st
 parts.clear()
def save(name):
 bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_apply=True,export_yup=True,export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True)
 if '--save-blend' in os.sys.argv:bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
exec(Path('tools/headlands.py').read_text(encoding='utf8'))
tree=planting
def house(x,y,z,w,h):
 box(random.choice([white,lime]),x,y+h*.5-1,z,w,h+2,w*.85)
 box(lime,x,y+h-.1,z,w+.22,.23,w*.85+.21)
 if R(0,1)<.78:
  box(roof,x,y+h+.08,z,w+.36,.2,w*.85+.32)
  box(white,x+w*.26,y+h+.36,z,.45,.88,.51)
 else:blob(sea,x,y+h,z,w*.34,w*.3,w*.34,22,12,.01)
 for s in [-1,1]:
  for f in range(max(1,int(h/2.6))):
   Y=y+h-1.37-f*2.5
   for a in [-.25,.25]:
    box(sea,x+a*w,Y,z+s*.43*w,.75,1.25,.12)
    box(white,x+a*w,Y-.68,z+s*.44*w,.92,.12,.25)
    box(shade,x+a*w,Y,z+s*.45*w,.46,1.14,.06)
    for q in [-1,1]:box(sea,x+a*w+q*.36,Y,z+s*.452*w,.18,1.21,.08)
    box(hemp,x+a*w,Y,z+s*.463*w,.034,1.17,.054)
    for q in [-1,0,1]:box(hemp,x+a*w,Y+q*.34,z+s*.463*w,.45,.035,.05)
   box(sea,x+s*w*.5,Y,z,.16,1.22,.82)
  box(shade,x,y+.95,z+s*.43*w,.9,2,.16)
 vine(x-w*.41,y+h-.14,z+.46*w,w*.43)
def beacon(x,y,z):
 pole(white,x,y-2,z,2.23,11,1.32,32)
 for h,r in [(1,2.08),(6,1.68),(8.8,1.93),(11.7,1.61)]:pole(roof,x,y+h,z,r,.37,n=32)
 pole(sea,x,y+9,z,1.23,2.8,n=24)
 for i in range(14):
  a=2*pi*i/14;pole(gold,x+1.24*sin(a),y+9,z+1.24*cos(a),.055,2.7)
  pole(tar,x+1.8*sin(a),y+9,z+1.8*cos(a),.04,1.17)
 tube(tar,[(x+1.8*sin(a*.1),y+10,z+1.8*cos(a*.1)) for a in range(64)],.05)
 pole(roof,x,y+12,z,1.57,1.74,.06,24);pole(gold,x,y+13.6,z,.084,1.42)
 for h in [1,4,7]:box(sea,x,y+h,z+2-h*.08,.48,1.07,.16)
def dock(x,z,n):
 for i in range(n):
  box(oak if i%5 else tar,x,.87+R(-.012,.012),z-i*.31,3.52,.18,.298)
 for s in [-1,1]:
  X=x+s*1.55
  box(tar,X,.579,z-n*.155,.24,.36,n*.31)
  for j in range(n//9+1):
   Z=z-j*2.79
   pole(oak,X,-1,Z,.158,2.68,n=18)
   pole(sea,X,1.45,Z,.163,.235,n=18)
   pole(gold,X,1.69,Z,.164,.028,n=18)
   tube(hemp,[(X+.168*cos(i*.31),1.12+i*.002,Z+.168*sin(i*.31)) for i in range(87)],.021)
   if j and not (x>0 and s==-1 and j in [2,3]):tube(hemp,[(X,1.29-.31*sin(i*pi/16),Z+i*2.79/16) for i in range(17)],.026)
 for j in range(4):
  X=x+(.93 if x>0 else -.94);Z=z-3.55-j*2.52;pole(oak,X,.98,Z,.39,1.1,.36,18)
  for y in [1.08,1.83,2]:pole(tar,X,y,Z,.401,.059,n=18)
village(-31,2,22,8);village(6,-126,27,10)
random.seed(79)
for sign in [-1,1]:
 mountains(sign*122,-192,83,42,31,1.24*sign,mist)
 mountains(sign*109,-162,55,25,19,sign*3.2,rock)
 for i in range(35):
  X=sign*(47+i*2.3);Z=-147+R(-6,5)+8*sin(i*.31)+sign*7
  size=R(1.7,5.8);height=R(1.1,5.2)+2.7*sin(i*.37)
  outcrop(X,Z,size,size*.88,max(.78,height),R(-.47,.54),-.23)
  if height>3.7:planting(X,height-.75,Z-1.2,R(1.7,4.3),i%4==2)
  for j in range(3):outcrop(X+R(-2,2),Z+R(3,7),R(.5,2.9),R(.6,2.9),R(.24,1.7),.3,-.19,scree)
mountains(-56,-229,103,37,24,.83,mist)
random.seed(135)
for j in range(2):
 for i in range(12):
  X=(-12 if j==0 else 23)+R(-2.4,2.4);Z=(-94 if j==0 else -103)+R(-1.6,1.7)
  size=R(.43,2.48)
  outcrop(X,Z,size,size*.72,.68*size,R(-.4,.4),.24,scree)
dock(-2.98,5,44);dock(3.03,-80,68)
for j in range(2):
 x,z=(-7.52,-5) if not j else (4,-100)
 box(masonry,x,.19,z,7,1.47,7)
 box(lime,x,.911,z,7.11,.128,7.1)
 if not j:
  for q in range(5):box(masonry,-4.5,.71,-5.2+q*.78,1.49,.43,.76)

 house(x,.94,z,4.8,3.47)
 for s in [-1,1]:tree(x+s*2.8,1,z+1,4.2,s<0 or j==0)
 for k in range(4):box(lime,x,1.0+.11*k,z+3.42-k*.32,2.17-.18*k,.26,.36)
 for k in range(8):
  box(oak,x-.394+.112*k,2.25,z+2.152,.102,1.78,.057)
 for dy in [1.56,2.86]:box(oak,x,dy,z+2.213,.86,.114,.074)
 for s in [-1,1]:
  pole(roof,x+s*1.31,.96,z+2.76,.22,.68,.39,24)
  pole(roof,x+s*1.31,1.55,z+2.76,.417,.126,.417,24)
  pole(lime,x+s*1.31,1.48,z+2.76,.371,.042,.379,24)
  bush(x+s*1.31,1.76,z+2.76,.88,pink)
  for q in range(5):
   a=q*1.256
   bush(x+s*1.31+.238*cos(a),1.76,z+2.76+.24*sin(a),.54,leaf if q%2==0 else pink)
  for q in range(3):
   box(tar,x+s*1.31,2.6+.19*q,z+2.15,.68,.04,.044)
  box(oak,x+s*1.27,2.17,z+2.27,1.04,.27,.34)
  for q in range(6):bush(x+s*1.27-.47+.18*q,2.31,z+2.38,.39,leaf if q%2 else pink)
 pole(gold,x+.27,1.98,z+2.149,.065,.12)
 box(oak,x,3.37,z+2.27,1.43,.17,.59)
 for q in range(11):box(roof,x-.661+.132*q,3.49,z+2.27,.125,.084,.61)

for j in range(4):
 box(oak,2.74,.24+j*.187,-85.25-j*.39,2.09,.185,.415)
for i in range(9):
 box(tar,2.78,.945,-85.4-i*.31,2.41,.051,.29)
flush();save('harbours')

# Slouchy leather satchel with rolled flap, gussets and shoulder loops
def signpow(v,p):return math.copysign(abs(v)**p,v)
rows=[]
for j in range(41):
 t=j/40; y=.01+.522*t;row=[]
 for i in range(72):
  a=i*2*pi/72;u=signpow(cos(a),.54);v=signpow(sin(a),.55)
  k=(.91+.12*sin(t*pi)-.17*t**6)*(.84+.16*min(1,t*13))
  fold=.011*sin(t*26+u*4)*(.13+abs(u)**4)+.005*cos(t*19+u*8)
  row.append((.291*k*u+fold,y+.014*sin(3*u+1)*t*t,.149*v*k+fold))
 rows.append(row)
loft(leather,rows)
for s in [-1,1]:
 tube(strap,[(.177*s,.456,-.098),(.27*s,.404,-.202),(.352*s,.246,-.184),(.368*s,.072,-.091),(.245*s,.05,-.018)],.024,12)
 tube(edge,[(row[6 if s==1 else 30][0],row[6][1],row[6][2]+.004) for row in rows],.006)
 blob(strap,.279*s,.151,.009,.057,.126,.103,16,10,.03)
tube(edge,[(.108*cos(i*pi/32),.508+.108*sin(i*pi/32),-.04) for i in range(33)],.017,12)
flap=[]
for j in range(41):
 t=j/40;row=[]
 for i in range(49):
  u=i/24-1
  if t<.52:
   y=.46+.089*sin(t/.52*pi);z=.036-.142*cos(pi*t/.52)
  else:y=.46-(t-.52)*(.385-.106*u*u);z=.178+.015*sin(t*7)
  row.append((u*.263,y+.008*sin(4*u+.3),z-.047*u**4))
 flap.append(row)
loft(strap,flap,False)
tube(edge,flap[-1],.009);tube(ink,flap[-3],.0016)
for s in [-1,1]:
 tube(edge,[row[0 if s==-1 else -1] for row in flap],.007)
 x=s*.158
 for j in range(2):
  X=x+(.027 if j else -.027)
  tube(gold,[(X,.218,.188),(X,.282,.188)],.005)
  Y=.218+.064*j;tube(gold,[(x-.027,Y,.188),(x+.027,Y,.188)],.005)
 box(edge,x,.265,.167,.039,.27,.021)
 for i in range(4):blob(gold,x,.166+.05*i,.18,.005,.005,.006)
 for i in range(14):
  for k in [-1,1]:box(ink,x+k*.016,.15+i*.018,.179,.002,.008,.0015)
blob(gold,0,.361,.178,.049,.049,.011,24,14,0)
blob(sea,0,.361,.186,.041,.041,.008,24,14,0)
for i in range(8):
 a=i*pi/4;r=.039 if i%2==0 else .025
 tube(gold,[(0,.361,.195),(r*sin(a),.361+r*cos(a),.195)],.003)
flush();save('satchel')
