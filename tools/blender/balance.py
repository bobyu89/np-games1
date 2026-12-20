"""Build from app/ with blender -b -t 4 -P ../tools/blender/balance.py"""
import bpy, math
from math import sin,cos,pi,tau
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[2]/'app'/'public'/'voyage'
colors=['b47b35','ffcc69','20524f','452e23','f2dcae','327c79','763929']
mats=[]
for i,color in enumerate(colors):
    m=bpy.data.materials.new(['Brass','Gold','Verdigris','Bronze','Travertine','Jade','Garnet'][i])
    m.diffuse_color=tuple((v/255)**2.2 for v in bytes.fromhex(color))+(1,)
    m.metallic=.68 if i<4 else .08
    m.roughness=.32 if i!=4 else .8
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=m.diffuse_color
    shader.inputs['Metallic'].default_value=m.metallic
    shader.inputs['Roughness'].default_value=m.roughness
    mats.append(m)
verts=[]; faces=[]; ids=[]
def grid(n,k,fn,mat,closed=False):
    base=len(verts)
    for j in range(k):
        for i in range(n):
            verts.append(fn(i,j))
            if j or closed:
                a=base+((j-1)%k)*n
                b=base+j*n
                h=(i+1)%n
                faces.append((a+i,a+h,b+h,b+i))
                ids.append(mat)
def lathe(profile,mat,x=0,y=0,n=64,flute=0):
    def point(i,j):
        r,z=profile[j];t=i*tau/n
        r+=flute*cos(t*16)
        return x+r*cos(t),y+r*sin(t),z
    grid(n,len(profile),point,mat)
def tube(points,r,mat,n=8,loop=False):
    pts=list(map(Vector,points)); axes=[]
    for j,p in enumerate(pts):
        d=(pts[(j+1)%len(pts) if loop else min(len(pts)-1,j+1)]-pts[j-1 if loop or j else 0]).normalized()
        a=d.cross(Vector((0,1,0) if abs(d.y)<.91 else (1,0,0))).normalized()
        axes.append((a,d.cross(a)))
    def point(i,j):
        a,b=axes[j]; t=tau*i/n
        return pts[j]+r*(a*cos(t)+b*sin(t))
    grid(n,len(pts),point,mat,loop)
def ring(x,y,z,r,w,mat):
    tube([(x+r*cos(t*tau/48),y,z+r*sin(t*tau/48)) for t in range(48)],w,mat,8,True)
def oval(x,y,z,a,b,c,mat,angle=0,n=14):
    def point(i,j):
        t=tau*i/n;v=pi*(j/8-.5)
        dx=a*cos(t)*cos(v); dz=c*sin(v)
        return x+dx*cos(angle)-dz*sin(angle),y+b*sin(t)*cos(v),z+dx*sin(angle)+dz*cos(angle)
    grid(n,9,point,mat)
def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    for m in mats:mesh.materials.append(m)
    for f,i in zip(mesh.polygons,ids): f.material_index=i;f.use_smooth=True
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    verts.clear();faces.clear();ids.clear()
# Turned foot, fluted stem, climbing laurel, fixed sun dial
lathe([(0,-2.73),(.94,-2.73),(.95,-2.63),(.91,-2.59),(.75,-2.55),(.71,-2.42),(.54,-2.35),(.38,-2.24),(.31,-2.08),(.21,-2),(.19,-.33),(.31,-.17),(.2,0),(0,0)],2)
for z,r in [(-2.68,.96),(-2.56,.86),(-2.41,.73),(-2.32,.54),(-2.12,.39),(-2.03,.3),(-1.93,.25),(-.44,.25),(-.34,.32)]:
    lathe([(r*.75,z-.06),(r,z-.03),(r,z+.015),(r*.7,z+.06)],1)
lathe([(.19,-1.94),(.175,-.36)],0,n=96,flute=.018)
for s in [-1,1]:
    tube([(s*(.19+.135*sin(pi*i/20)),-.12,-2.02+i*.069) for i in range(21)],.016,1)
    for j in range(8):
        oval(s*(.29+.135*sin(pi*j/8)),-.14,-1.92+j*.17,.059,.038,.159,1,-s*.74)
for i in range(48):
    t=i*tau/48;oval(.79*cos(t),.79*sin(t),-2.55,.033,.033,.044,0)
oval(0,0,.13,.15,.15,.43,0)
oval(0,0,.55,.09,.09,.13,1)
ring(0,-.24,0,.34,.034,1)
oval(0,-.245,0,.32,.08,.32,2)
for i in range(12):
    t=i*tau/12;oval(.221*sin(t),-.332,.221*cos(t),.021,.028,.072,1,-t)
# Raised gilt profile on a recessed enamel boss
oval(0,-.336,0,.197,.044,.2,3)
oval(-.028,-.39,.052,.111,.044,.128,0,-.22)
oval(.037,-.421,.022,.083,.033,.105,1,.24)
oval(.108,-.439,.018,.019,.016,.044,1,.51)
oval(-.022,-.399,-.085,.06,.03,.086,1,.25)
oval(0,-.414,-.131,.108,.028,.031,0,-.23)
for i in range(9):
    t=.47+i*.36
    oval(-.025-.111*sin(t),-.432,.043-.12*cos(t),.031,.019,.037,1,t)
oval(.074,-.452,.045,.014,.01,.009,3)
ring(0,-.34,0,.318,.013,0)
for i in range(2):
    for j in range(8):
        t=(1 if i else -1)*(.32+j*.32)
        oval(.264*sin(t),-.36,-.264*cos(t),.021,.018,.044,1,t+.6)

lathe([(0,-3),(1.49,-3),(1.49,-2.86),(1.44,-2.79),(1.3,-2.73),(0,-2.73)],3)
for r in [1.1,1.34]:
    lathe([(r-.014,-2.728),(r+.014,-2.728)],1)
for j in range(36):
    t=j*tau/36
    oval(1.21*sin(t),1.21*cos(t),-2.73,.028,.028,.012,1)
finish('Pillar')
for s in [-1,1]:
    p=[]
    for i in range(41):
        k=i/40
        p.append((s*k*2.15,0,.11*sin(k*tau)+.065*sin(k*pi)))
    tube(p,.104,2,16)
    for h in [-1,1]:tube([(x,-.065,z+h*.086) for x,y,z in p],.029,1)
    ring(s*2.15,0,0,.118,.045,0)
    oval(s*2.15,-.055,0,.079,.058,.079,1)
    for j in range(9):
        k=.19+.075*j
        oval(s*k*2.15,-.109,.11*sin(k*tau)+.065*sin(k*pi),.017,.015,.032,1)
    tube([(s*(1.65+.19*cos(i*.23)),0,-.22+.18*sin(i*.23)) for i in range(27)],.024,0)
tube([(0,-.10,0),(0,-.10,-.74)],.032,1)
oval(0,-.10,-.72,.095,.05,.17,1)
# Small owl, perched at the right suspension point
oval(2.13,0,.328,.154,.114,.218,3,-.16)
oval(2.15,-.08,.338,.117,.058,.162,0)
oval(2.16,0,.533,.166,.139,.142,0)
for sign in (-1,1):
    x=2.16+sign*.073
    oval(x,-.115,.548,.078,.048,.08,4)
    ring(x,-.15,.548,.064,.01,1)
    oval(x-.012,-.159,.55,.036,.017,.048,3)
    oval(x-.021,-.176,.572,.011,.006,.012,4)
    oval(x,-.045,.153,.058,.065,.031,1)
    oval(2.145+sign*.12,-.078,.31,.05,.045,.146,0,sign*-.21)
oval(2.158,-.172,.49,.026,.021,.051,1)
for row in range(3):
    for j in range(3):
        oval(2.15+(j-1)*.048,-.138,.385-row*.046,.012,.009,.021,1)
finish('Beam')
# Suspended dishes. Origin at hook. Elliptical chain links alternate orientation.
lathe([(0,-1.99),(.24,-1.97),(.55,-1.89),(.78,-1.76),(.91,-1.62),(.89,-1.58),(.74,-1.72),(.53,-1.81),(0,-1.87)],0)
for z,r in [(-1.61,.93),(-1.73,.84),(-1.945,.36)]:
    lathe([(r-.05,z-.034),(r,z-.025),(r,z+.018),(r-.05,z+.038)],1)
oval(0,0,-2,.14,.14,.078,1)
for i in range(24):
    t=tau*i/24
    oval(.771*cos(t),.771*sin(t),-1.76,.037,.037,.045,2)
for t in (pi/6,5*pi/6,3*pi/2):
    end=Vector((.87*cos(t),.87*sin(t),-1.58))
    tangent=Vector((-sin(t),cos(t),0))
    for i in range(16):
        axis=tangent if i%2 else end.normalized().cross(tangent)
        p=end*((i+.5)/16)
        tube([p+end.normalized()*.074*cos(j*tau/12)+axis*.038*sin(j*tau/12) for j in range(12)],.014,1 if i%2 else 0,6,True)
    oval(*end,.074,.074,.074,1)
# Embossed laurel on the front lip
for sign in [-1,1]:
    for j in range(5):
        x=sign*(.085+j*.095)
        oval(x,-math.sqrt(.812**2-x*x),-1.773,.028,.024,.087,1,-sign*(.44+j*.14))
for i in range(42):
    t=tau*i/42
    oval(.907*cos(t),.907*sin(t),-1.67,.017,.018,.021,3,n=8)
finish('Bowl')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_name('balance.blend')))
bpy.ops.export_scene.gltf(filepath=str(out/'balance.glb'),export_format='GLB',export_cameras=False,export_lights=False)
