# Detail pass for the harbour composition, executed in the harbour-study context.
from mathutils import noise
def decorate():
 # shaded vegetation carved around the stone shoulders rather than uniform planter boxes
 for x,z in [(-16,6.4),(-11,7.51),(10.6,6.62),(14.43,8.14),(-3,12.3)]:
  for i in range(6):
   foliage(x+R(-1,1),3+R(-1,1),z+R(-.55,.8),R(.7,1.38),leaf)
 for x,y,z,h in [(-10.4,5,7.64,5.17),(-11.6,6,7.36,4.66),(6.3,9,10.6,6.4),(6.9,10,11,6.15),(13.9,5.4,8.96,5.2),(-2.4,10.5,10.5,5.4)]:
  cypress(x,y,z,h)
 for x,y,z in [(9.4,4.5,8.3),(-16.4,5.5,6.44)]:
  rod(bark,(x,y,z-.93),(x-.4,y,z+2.26),.27,.19)
  for i in range(15):
   a=R(0,6.28);d=R(.41,2.98);end=(x+d*cos(a),y+d*sin(a),z+4.24-.31*d)
   rod(bark,(x-.4,y,z+1.82),end,.105,.04,7)
   foliage(*end,R(.73,1.41),leaf)
 for x,y,z in [(-10.56,1.46,6.66),(-12.35,1.1,7.62),(9.33,.89,8.2),(10.98,1.42,7.96),(-6.5,5.7,10.78)]:
  vine(x,y,z)
 for j in range(13):
  box(random.choice(blocks),-16+.47*j,2.35,7.54,.462,1.35,.39)
 for i in range(32):
  a=2*pi*i/32
  x=X+1.37*cos(a);y=Y+1.37*sin(a)
  rod(dark,(x,y,16.21),(x,y,16.97),.031)
  for h in [16.65,16.97]:
   rod(dark,(x,y,h),(X+1.37*cos(a+.2),Y+1.37*sin(a+.2),h),.027)
 rod(gold,(X,Y,16.39),(X,Y,17.66),.39,None,22)
 rod(gold,(X,Y,18.92),(X,Y,19.81),.062)
 for x in [-17,-5,6,15,20]:
  for j in range(3):
   house(x+4.24*j,25,13.46+R(-1.6,1),4.23,6,R(4.6,7.22))
 # Stone buttresses and mooring steps
 for i in range(4):
  x=-9.65+i*4.1
  for j in range(8):
   box(random.choice(blocks),x,-.26+.034*j,.17+.306*j,.93-.045*j,.64,.29)
  box(cream,x,.03,2.61,.76,.79,.186)
 for j in range(16):
  box(random.choice(blocks),2.11,-5.44+j*.328,.106+j*.215,1.46,.35,.215)
  box(lime,2.11,-5.47+j*.328,.203+j*.215,1.49,.38,.056)
 def pot(x,y,z,r):
  for j,(w,h) in enumerate([(.62,.85),(.85,1),(1,.92),(.92,.6),(.6,.64),(.72,.72)]):
   rod(clay,(x,y,z+.28*r*j),(x,y,z+.28*r*(j+1)),r*w,r*h,18)
  foliage(x,y,z+1.96*r,r*1.36,leaf)
 for i in [0,1,3,7,8,10]:
  x=-9.5+1.12*i;pot(x,.34,3.72,R(.15,.34))
 for j in [2,3,12,18,23]:
  pot(6.92,-4.12+j*.374,1.23+j*.182,R(.24,.38))
 for i in range(28):
  x=R(-17.9,-12.05);y=R(.54,1.98)
  cliff(x,y,-.95,R(.63,1.43),1.11,R(3.6,6.83))
 for i in range(12):
  x=R(-14.5,-10.9);foliage(x,1.17,R(4.78,6.74),.66,leaf)
 for i in [0,1,2]:
  x=-7.6+4.1*i
  for j in range(5):box(timber,x+1.44,1,.16+j*.31,.16,1.74,.284)
  rod(timber,(x+1.27,.2,.18),(x+1.27,.2,1.49),.097)
 for i in range(3):
  z=3.69
  x=-7.96+i*3
  for q in range(5):
   box(dark,x+q*.22,2.04,z+.73,.212,1.03,.12)
  for q in [-.38,.38]:
   box(dark,x+.45+q,2.04,z+.33,.08,.71,.66)
 for i in range(9):
  x=8.21+R(0,5.65);y=R(-6.14,-5.11);z=1.13
  r=R(.25,.38)
  rod(timber,(x,y,z),(x,y,z+.9),r,r*.95,20)
  for k in [.11,.68,.84]:rod(dark,(x,y,z+k),(x,y,z+k+.05),r+.014,None,20)
 for j in range(4):
  x=3.05+j*2.43
  for i in range(24):
   def pt(t):return (x+2.43*t,-6.8,1.42-.39*sin(t*pi))
   rod(rope,pt(i/24),pt((i+1)/24),.034,None,6)
 # Down to the tide line
 for i in range(4):
  x=-9.65+4.1*i
  for k in range(10):
   box(random.choice(blocks),x,-.048,k*.346+.15,.68,.24,.33)
  for j in range(8):
   foliage(x+R(-.36,.36),-.29,R(.01,.19),R(.14,.36),[leaf[0],leaf[1]])
 for x in [-7.6,-3.5,.6]:
  for k in range(15):
   box(timber,x-1.52+k*.217,3.66,1.34,.19,.34,2.76)
  rod(timber,(x-1.64,3.32,.58),(x+1.64,3.32,2.36),.095)
 for x in [-16.7,-15.63,-14.58,-13.68]:
  cliff(x,2.81,1.2,1.32,1.81,6.47)
 for j in range(14):
  x=R(-19,-11)
  cliff(x,R(-1.88,.28),-.5,R(.23,.98),R(.41,.96),R(.61,1.83))
 for j in range(17):
  X1=7.58+.05*sin(j);Z=1.05+j*.21
  box(random.choice(blocks),X1,-4.03+j*.412,Z*.5,.55,.44,Z+.74)
  box(cream,X1,-4.03+j*.412,Z+.43,.62,.452,.17)
 for j in range(18):
  X1=-9.5+.65*j
  box(random.choice(blocks),X1,-.063,3.23,.625,.19,.34)
 for j in range(3):
  X1=-8.33+2.47*j
  rod(dark,(X1,1,6.67),(X1,1,5.76),.021)
  rod(gold,(X1,1,5.78),(X1,1,5.34),.125,.178,8)
 for j in range(3):
  x=-1.4+1.21*j
  box(timber,x,-.88,6.16,.081,.19,.185)
 # Rescue skiffs and painted sheer strakes
 def skiff(x,y,size,theta):
  def xyz(a,b,z):return (x+size*(a*cos(theta)-b*sin(theta)),y+size*(a*sin(theta)+b*cos(theta)),size*z)
  for side in [-1,1]:
   def P(t,k):
    u=(t-.5)*2
    return xyz(u*2.18,side*(1-.97*u*u)*(.21+.112*k),-.29+.152*k+.245*u*u)
   for k in range(6):
    for j in range(24):
     t=j/24;s=(j+1)/24
     add([dark,sea,sea,lime,lime,sea][k],[P(t,k),P(s,k),P(s,k+1),P(t,k+1)],[(0,1,2,3)])
     if k==5:rod(timber,P(t,6),P(s,6),.044)
   for j in [5,11,16,20]:
    t=j/24;rod(dark,P(t,1),P(t,6),.043)
    rod(timber,P(t,4),xyz((t-.5)*4.36,0,.36),.096)
  for i in [-1,1]:rod(dark,xyz(i*2.16,0,0),xyz(i*2.21,0,1.07),.084)
  rod(oak if 'oak' in globals() else timber,xyz(.6,0,.42),xyz(-1.53,.99,.67),.036)
 skiff(-8.37,-2.46,1.04,-.19);skiff(-3.5,-1.79,.79,.25)
 # Linen suspended between roofs
 for j in range(24):
  def pt(t):return (-6.9+t*7.43,5.5,12.78-.81*sin(t*pi))
  rod(dark,pt(j/24),pt((j+1)/24),.021)
  if j in [3,6,10,15,18]:
   x,y,z=pt(j/24);box(random.choice([cream,ochre,blue,lime]),x,y,z-.47,.62,.031,.92)
def rock_relief():
 for o in list(bpy.context.scene.objects):
  if o.name not in rock:continue
  sub=o.modifiers.new('Strata','SUBSURF');sub.subdivision_type='SIMPLE';sub.levels=3;sub.render_levels=3
  bpy.context.view_layer.objects.active=o
  bpy.ops.object.modifier_apply(modifier=sub.name)
  for v in o.data.vertices:
   p=v.co.copy()
   a=noise.noise_vector(p*.61);b=noise.noise_vector(p*2.89);c=noise.noise_vector(p*7.6)
   v.co+=.62*a+.221*b+.092*c
  o.data.update()
def surfaces():
 directory=Path('tools/sunrise').resolve()
 maps={}
 for id in ['marble_cliff_02','rough_wood','wood_table_worn']:
  maps[id]=bpy.data.images.load(str(directory/(id+'_Diffuse.jpg')))
 for key,m in materials.items():
  if key in leaf+rose:continue
  nodes=m.node_tree.nodes;ln=m.node_tree.links;shader=nodes.get('Principled BSDF')
  p=nodes.new('ShaderNodeTexCoord')
  isrock=key in rock
  iswood=key in [timber,dark,bark]
  noiseTex=nodes.new('ShaderNodeTexNoise');noiseTex.inputs['Scale'].default_value=2.6 if isrock else 5.4
  noiseTex.inputs['Detail'].default_value=6
  ln.new(p.outputs['Object'],noiseTex.inputs['Vector'])
  tex=nodes.new('ShaderNodeTexImage');tex.projection='BOX';tex.projection_blend=.28
  tex.image=maps['marble_cliff_02' if not iswood else 'rough_wood']
  scale=nodes.new('ShaderNodeVectorMath');scale.operation='SCALE';scale.inputs['Scale'].default_value=.23 if isrock else .51
  ln.new(p.outputs['Object'],scale.inputs[0]);ln.new(scale.outputs[0],tex.inputs['Vector'])
  tint=nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY';tint.inputs[0].default_value=.74 if isrock else .54 if iswood else .16
  tint.inputs[1].default_value=shader.inputs['Base Color'].default_value
  ln.new(tex.outputs['Color'],tint.inputs[2]);ln.new(tint.outputs[0],shader.inputs['Base Color'])
  b=nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.59 if isrock else .36
  b.inputs['Distance'].default_value=.167 if isrock else .037 if iswood else .018
  ln.new(tex.outputs['Color'] if isrock or iswood else noiseTex.outputs['Fac'],b.inputs['Height']);ln.new(b.outputs[0],shader.inputs['Normal'])
def atmosphere(world):
 nodes=world.node_tree.nodes;links=world.node_tree.links;sky=nodes.new('ShaderNodeTexSky')
 sky.sky_type='MULTIPLE_SCATTERING';sky.sun_elevation=.55;sky.sun_rotation=2.47;sky.sun_disc=False;sky.altitude=220
 bg=nodes.get('Background')
 coord=nodes.new('ShaderNodeTexCoord')
 uv=nodes.new('ShaderNodeVectorMath');uv.operation='MULTIPLY';uv.inputs[1].default_value=(4,4,9)
 links.new(coord.outputs['Normal'],uv.inputs[0])
 clouds=nodes.new('ShaderNodeTexNoise');clouds.inputs['Scale'].default_value=1.66;clouds.inputs['Detail'].default_value=7
 links.new(uv.outputs[0],clouds.inputs['Vector'])
 ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.48;ramp.color_ramp.elements[1].position=.645
 links.new(clouds.outputs['Fac'],ramp.inputs[0])
 mix=nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.112,.392,.892,1);mix.inputs[2].default_value=(1.91,1.66,1.41,1)
 links.new(ramp.outputs['Color'],mix.inputs[0])
 ray=nodes.new('ShaderNodeLightPath');switch=nodes.new('ShaderNodeMixRGB')
 links.new(ray.outputs['Is Camera Ray'],switch.inputs[0]);links.new(sky.outputs[0],switch.inputs[1])
 mult=nodes.new('ShaderNodeVectorMath');mult.operation='SCALE';mult.inputs['Scale'].default_value=6.1
 links.new(mix.outputs[0],mult.inputs[0]);links.new(mult.outputs[0],switch.inputs[2])
 links.new(switch.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.154
