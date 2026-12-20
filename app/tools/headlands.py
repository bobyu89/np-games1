"""Landforms and Mediterranean planting, executed by sun-port.py in Blender."""
from math import floor,sqrt,atan2
strata=mat('Bedding','ab8460')
scree=mat('Shale','8a6b50')
grass=mat('Thyme','859146')
mist=mat('Distance','625e57')
masonry=mat('Masonry','bea07c')
slate=mat('Slate','87654e')
def n(x,y,k=0):
 return noise.noise(Vector((x,y,k)),noise_basis='PERLIN_NEW')
def ridge(x,z):
 return 1-abs(n(x,z,2.14))
def mountains(cx,cz,w,depth,height,phase,material):
 # A continuous ridge with incised drainage, subsidiary spurs and a broken skyline.
 nx,nz=152,52;v=[];f=[]
 for j in range(nz+1):
  b=2*j/nz-1
  for i in range(nx+1):
   a=i*2/nx-1;u=a*3+phase;d=b*2.4
   edge=max(0,min(1-abs(a)**2,1-abs(b)**2))
   path=d-.53*sin(u*1.52)-.2*cos(u*3)
   mass=exp(-path*path*.61)*(.6+.49*n(.78*u,.44*d)+.27*cos(2.2*u))
   ribs=sum((ridge(u*k+path*.37,d*k*.49)-.68)/k**.8 for k in [1,2,4,8,16,32])
   elev=height*(.28+.65*mass+.37*ribs)*edge**.6-3
   v.append((cx+a*w, elev,cz+b*depth))
   if i and j:
    t=j*(nx+1)+i
    f.extend([(t-nx-2,t-1,t),(t-nx-2,t,t-nx-1)])
 patch(material,v,f)
def outcrop(x,z,rx,rz,h,angle,tilt,material=strata,base=-.74,detail=1):
 # Extrude a fractured ledge from an irregular polygon. Beds dip in the same
 # direction across neighbouring blocks. Split bedding planes and undercut the toe.
 sides=9 if detail else 6
 start=R(0,1);facet=[]
 for i in range(sides):
  a=2*pi*(i+start+R(-.17,.17))/sides
  facet.append((cos(a)*R(.78,1.18),sin(a)*R(.83,1.17),R(-.18,.14)))
 rows=[]
 for level,scale in ([(0,1.14),(.25,.97),(.32,1.05),(.66,.89),(.7,.96),(.92,.86),(1,.68)] if detail else [(0,1.1),(.83,.95),(1,.64)]):
  row=[]
  for u,v,q in facet:
   l=scale*(1+.13*n(x+u*3,z+v*2,level*8))
   dx=rx*u*l;dz=rz*v*l
   X=x+dx*cos(angle)+dz*sin(angle)+tilt*h*level
   Z=z+dz*cos(angle)-dx*sin(angle)
   Y=base+(h-base)*level+(q*.62*(h-base)+.23*dx+.08*dz)*level
   row.append((X,Y,Z))
  rows.append(row)
 loft(material,rows)
def shore(x,z,r,h):
 # Coastal escarpment, exposed talus and low skerries. Leave the berth clear.
 for j in range(47):
  a=-1.78+3.56*j/46
  c=cos(a);s=sin(a)
  radius=r*(.946+.059*sin(5*a)+.064*cos(9*a)+.019*cos(17*a))
  A=x+radius*s;B=z+radius*c
  if abs(A-3)<5.1 and B>-107:continue
  if x<0 and A>-10 and B<1:continue
  size=R(1.76,3.95)
  y=1.45+3.85*(.5+.5*sin(5*a+.81))+.51*sin(11*a)+R(-.62,1.1)
  outcrop(A,B,size,size*.91,y,a,.17)
  for k in range(4):
   q=R(.53,1.94);d=R(.7,1.38)*size
   X=A+d*s+R(-1.9,1.9)*c;Z=B+d*c-R(-1,1)*s
   if abs(X-3)<4.2 and Z>-104:continue
   outcrop(X,Z,q,q*R(.42,1.07),R(.35,.79)*y,a+.1,.17,scree if k%2 else strata)
   for _ in range(4):
    e=R(.18,.69)
    outcrop(X+R(-2,2)+s*q,Z+R(-1,1)+c*q,e,e*.83,e*R(.37,1.25),a,.19,scree,-.19,0)

  if j%4!=0:
   bush(A+y*.17,y-.07,B,size*.51,leaf)
def card(m,x,y,z,w,h,a,lean=0):
 u=w*cos(a)*.5;v=w*sin(a)*.5
 patch(m,[(x-u,y,z-v),(x+u,y,z+v),(x+u+lean,y+h,z+v),(x-u+lean,y+h,z-v)],[(0,1,2,3)])
def bush(x,y,z,h,m):
 for i in range(4):
  a=R(0,.7)+i*.76
  card(m,x+R(-.19,.19)*h,y-.31*h,z+R(-.19,.19)*h,h*R(.9,1.54),h*R(.79,1.16),a,.16*h)
def planting(x,y,z,h,pine=False):
 pole(tar,x,y-.6,z,h*.032,h*.78,h*.013,7)
 if pine:
  for j in range(4):
   card(green,x,y+.11*h,z,h*R(.23,.34),h*R(.93,1.23),.72*j,.042*h)
 else:
  for j in range(6):
   a=j*2.4;d=R(.09,.32)*h
   X=x+cos(a)*d;Z=z+sin(a)*d;Y=y+h*(.84-d/h*.51)
   tube(tar,[(x,y+.26*h,z),(X,Y,Z)],h*.017,5)
   bush(X,Y,Z,h*R(.38,.63),[leaf,olive,leaf][j%3])
def vine(x,y,z,w):
 for i in range(8):
  s=R(-.51,.51)
  bush(x+w*s,y-R(0,.83)-abs(s)*.62,z+R(-.16,.16),R(.54,1.05),pink if i%3 else leaf)
def village(x,z,r,h):
 # Terraced settlement with a taller windward escarpment and a lower working harbour.
 def top(u,v):
  t=(u*u+v*v)**.5/r
  return (h+3)*sqrt(max(0,1-t*t))-2+1.83*sin(u*.24)*cos(v*.16)+.62*n(u*.33,v*.29)
 v=[];f=[];M=96
 for j in range(M+1):
  for i in range(M+1):
   U=(i/M*2-1)*r;Z=(j/M*2-1)*r
   v.append((x+U,top(U,Z),z+Z))
   if i and j:
    t=j*(M+1)+i;f.append((t-M-2,t-1,t,t-M-1))
 patch(rock,v,f)
 shore(x,z,r,h)
 for j in range(3):
  for k in range(7):
   u=(k-3)*r*.223+R(-1.02,1.02)
   b=(.78-j*.245)*r*sqrt(max(0,1-(u/r)**2))+R(-1,1)
   X=x+u;Z=z+b;Y=top(u,b)+.18
   if j==1 and k in (1,2,3) or j==0 and k in (2,5):continue
   w=R(3.38,5.1);height=R(3.1,5.37)
   box(masonry,X,Y-2.47,Z,w+1.67,4.9,w+1.26)
   for row in range(4):
    for col in range(7):
     box(masonry if (row+col)%4 else slate,X+(col-3+row%2*.35)*(w+1.6)/7,Y-row*.39-.21,Z+w*.5+.67,(w+1.6)/7-.017,.37,.14)
   house(X,Y,Z,w,height)
   if k%2==1:
    box(oak,X,Y+height-2.21,Z+w*.46,w*.83,.15,.93)
    box(sea,X,Y+height-1.51,Z+w*.46+.43,w*.84,.07,.07)
    for l in range(10):box(sea,X+(l-4.5)*.09*w,Y+height-1.88,Z+w*.46+.43,.044,.7,.044)
   for l in range(3):bush(X+R(-.59,.59)*w,Y,Z+w*.51,R(.78,1.45),olive)
 for i in range(149):
  a=R(0,6.28);d=R(.13,.97)*r;u,b=d*sin(a),d*cos(a)
  Y=top(u,b)
  if i%3==0:bush(x+u,Y,z+b,R(1.2,2.7),leaf)
  else:planting(x+u,Y,z+b,R(2.5,6.83),i%4==1)
 for i in range(175):
  u=R(-.85,.85)*r;b=R(.52,.97)*sqrt(r*r-u*u);Y=top(u,b)
  if Y>.75:bush(x+u,Y-.09,z+b,R(.42,1.72),leaf if i%3 else olive)
 X=x-r*.468;Z=z+r*.55;Y=h+1.3
 outcrop(X,Z,5.1,4.8,Y,.1,.06)
 pole(masonry,X,Y-4.3,Z,3.35,4.51,3.1,28)
 beacon(X,Y,Z)
 for i in range(25):
  a=-1.5+i*.095;bx=X+4.15*sin(a);bz=Z+4.25*cos(a)
  box(masonry,bx,Y-i*.225-2.42,bz,1.08,4.75,1.18)
  box(lime,bx,Y-i*.225,bz,1.13,.17,1.22)
