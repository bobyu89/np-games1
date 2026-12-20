import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V=(...p)=>new T.Vector3(...p);
const {sin,cos,PI}=Math;
// One continuous wear atlas in boat coordinates. Concentrate damage by seams and screw holes.
function wearMap(random,nails){
 const c=document.createElement('canvas');c.width=1536;c.height=2304;
 const g=c.getContext('2d');
 g.scale(768,768);g.translate(1,-.45);
 g.fillStyle='#888';g.fillRect(-1,.45,2,3);
 const stroke=(x,z,w,len,color,lean=0)=>{
  g.beginPath();g.moveTo(x,z);g.quadraticCurveTo(x+lean*.58+.002,z+len*.48,x+lean,z+len);
  g.strokeStyle=color;g.lineWidth=w;g.stroke();
 };
 for(let i=-6;i<=6;i++){
  const x=i*.142;
  stroke(x+.071,.45,.012,3,'#160c06aa');
  for(let j=0;j<180;j++){
   const side=random()<.5?-1:1,X=x+side*(.067-random()**3*.067),z=.53+random()*2.5;
   stroke(X,z,.0008+random()*.002,random()**2*.21,j%4?'#f3e3b54d':'#160b06a0',random()*.005);
  }
  for(let k=0;k<4;k++){
   let X=x+(random()-.5)*.122,Z=.78+random()*2.1;
   for(let j=0;j<9;j++){
    const dx=(random()-.5)*.008,dz=.008+random()*.034;
    stroke(X,Z,.003*(1-j/10),dz,'#1c1008bd',dx);
    stroke(X+.002,Z,.0012,dz,'#ffe3ab75',dx);X+=dx;Z+=dz;
   }
  }
 }
 for(const [x,z] of nails){
  const patina=g.createRadialGradient(x,z,.004,x,z,.012+.01*random());
  patina.addColorStop(0,'#19120b');patina.addColorStop(.4,'#30160986');patina.addColorStop(1,'#24110700');
  g.fillStyle=patina;g.fillRect(x-.036,z-.036,.072,.072);
  if(random()<.58)stroke(x,z,.002,.016+random()*.044,'#36180759');
 }
 for(let i=0;i<72;i++){
  const x=random()*1.46-.73,z=1.07+random();
  stroke(x,z,.001+random()*.0025,random()*.09,'#ffffd080',-.045*random());
 }
 const tex=new T.CanvasTexture(c);tex.flipY=false;tex.anisotropy=8;return tex;
}
export function dress(boat,wood,old,rand){
 const nails=[],planks=[],brass=new T.MeshStandardMaterial({color:0xc99550,metalness:.66,roughness:.36,roughnessMap:wood.roughnessMap});
 const rope=new T.MeshStandardMaterial({color:0xe8c187,map:wood.map,roughness:.88});
 const rib=new T.MeshStandardMaterial({...old,color:0xc49269,roughness:.83});
 const stuff=new Map();
 function add(m,g,x=0,y=0,z=0,angle=0){
  g.rotateY(angle);g.translate(x,y,z);
  if(!stuff.has(m))stuff.set(m,[]);
  stuff.get(m).push(g.index?g.toNonIndexed():g);
 }
 const tube=(m,points,r,n=56)=>add(m,new T.TubeGeometry(new T.CatmullRomCurve3(points),n,r,8));
 const sides=[-1,1];
 boat.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material,g=o.geometry;
  if(o.position.y===.532&&o.parent===boat)planks.push(o);
  if(m.color?.getHex()===0xad682e&&o.parent===boat){
   const p=g.attributes.position,seen=new Set();
   for(let j=0;j<p.count;j++){
    if(Math.abs(p.getY(j)-.558)>.0001)continue;
    const x=p.getX(j),z=-p.getZ(j),center=Math.round(x/.142)*.142;
    if(Math.abs(Math.abs(x-center)-.043)<.0001&&!seen.has(z.toFixed(3)+x.toFixed(3))){
     seen.add(z.toFixed(3)+x.toFixed(3));nails.push([x,z]);
    }
   }
   m.color.set(0x825638);
  }
  if(m.color?.getHex()===0xf5b543)o.material=brass;
  if(g.type==='SphereGeometry'&&o.position.z< -3){
   o.scale.set(.9,1.04,.9);o.material=brass;
   for(let j=-1;j<=1;j++)add(brass,new T.TorusGeometry(.108-.012*Math.abs(j),.007,9,44).rotateX(PI/2),0,1.75+j*.048,-3.17);
  }
  if(g.type==='CylinderGeometry'&&o.parent===boat&&g.parameters.height===.24)o.material=rib;
  if(g.type==='CylinderGeometry'&&o.parent===boat&&g.parameters.radiusTop<.02&&g.parameters.height>2)o.material=rope;
  if(g.type==='TubeGeometry'&&g.parameters.radius>.031&&o.parent===boat){
   const uv=g.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j)*.24,uv.getX(j)*4.1);
  }
 });
 const wear=wearMap(rand,nails);
 // Scuffed paint follows the inner rail. Exposed timber is strongest at the top edge.
 const enamel=new T.MeshStandardMaterial({...wood,color:0x56bcb4,roughness:.75,side:T.DoubleSide});
 enamel.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float damage=texture2D(map,vMapUv*vec2(4.,2.)).r;
   float lip=smoothstep(.19,.264,vMapUv.y);
   float loss=smoothstep(.42,.53,damage+lip*.31);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.148,.052),loss);
  `);
 };
 // Protect the end grain with a slightly proud brass rubbing strip.
 for(let j=0;j<4;j++){
  add(rib,new RoundedBoxGeometry(.679,.026,.109,2,.006),0,.868,-2.39-j*.113);
 }
 for(const side of sides){
  add(brass,new RoundedBoxGeometry(.028,.02,.472,2,.004),side*.232,.887,-2.559);
  add(brass,new RoundedBoxGeometry(.028,.295,.014,2,.004),side*.232,.744,-2.313);
  for(let i=0;i<4;i++)add(brass,new T.SphereGeometry(.009,10,7),side*.232,.636+.072*i,-2.303);
 }
 add(brass,new RoundedBoxGeometry(.076,.082,.019,2,.009),0,.808,-2.308);
 add(brass,new T.TorusGeometry(.03,.006,8,24),0,.771,-2.29);

 for(const o of planks){
  const m=o.material=o.material.clone();
  const offset=o.position, tint=rand()*.26+.74;
  m.color.setRGB(tint,tint*.59,tint*.34);
  m.normalScale.set(1.12,1.12);
  m.onBeforeCompile=s=>{
   s.uniforms.wear={value:wear};s.uniforms.board={value:offset};
   s.vertexShader='varying vec3 timber;uniform vec3 board;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=position+board;');
   s.fragmentShader='varying vec3 timber;uniform sampler2D wear;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvw=vec2(.5+.5*timber.x,(-timber.z-.45)/3.);
    float w=texture2D(wear,uvw).r;
    float seam=abs(fract(timber.x/.142+.5)-.5)*2.;
    float travel=texture2D(map,vMapUv*.39).r;
    float edge=smoothstep(.71,.96,seam);
    diffuseColor.rgb*=clamp(.94+2.4*(w-.53),.19,1.45);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.32,.172),clamp(.51*edge*travel+max(0.,w-.58),0.,.56));
    diffuseColor.rgb*=1.-.75*smoothstep(.92,.989,seam);
    diffuseColor.rgb*=1.-.4*smoothstep(.45,.84,abs(timber.x));
   `);
  };
 }
 for(const s of sides){
  // Continuous inboard ceiling hides the open gap between the planking and coaming.
  for(let j=0;j<2;j++){
   const g=new T.PlaneGeometry(1,1,48,1),p=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<p.count;i++){
    const z=.57+2.61*(i%49)/48,u=z/3.4,h=i<49?1:0;
    p.setXYZ(i,s*(1.048*(1-u**2.45)-.024),.458+(.199+.81*u**4)*(j+h)/2,-z);
    uv.setXY(i,z*.33,h*.132+.35*j);
   }
   g.computeVertexNormals();
   const side=new T.MeshStandardMaterial({...wood,color:j?0x499b96:0x996439,roughness:.8,side:T.DoubleSide});
   add(j?enamel:side,g);
  }
  for(let i=0;i<6;i++){
   const z=.98+.36*i,u=z/3.4,y=.72+.79*u**4,x=s*(1.044*(1-u**2.45)-.053),a=s*Math.atan(.76*u**1.45);
   add(rib,new RoundedBoxGeometry(.065,y-.462,.074,2,.009),x,(y+.462)/2,-z,a);
   for(let k of [0,.079])add(brass,new T.SphereGeometry(.012,10,7),x-s*.034,y-.05-k,-z-.01);
  }
  const curve=Array.from({length:63},(_,i)=>{
   const z=.61+i*.043,u=z/3.4;
   return [s*1.07*(1-u**2.45),.9+.8*u**4,-z];
  });
  tube(brass,curve.map(([x,y,z])=>V(x-.04*s,y+.016,z)),.006,85);
  // Lash each stay to the timber rail.

  for(let i=0;i<6;i++){
   const z=1.685+i*.023,u=z/3.4;
   add(rope,new T.TorusGeometry(.053,.011,7,22),s*1.07*(1-u**2.45),.9+.8*u**4,-z,.27*s);
  }
 }
 // A length of three-strand rope coiled clear of the lamp.
 for(let k=0;k<3;k++){
  const pts=[];
  for(let i=0;i<=770;i++){
   const f=i/770,a=PI*9*f,r=.058+.108*f,twist=2.094*k+238*f;
   pts.push(V(.396+(r+.005*cos(twist))*cos(a),.576+.005*sin(twist)+.002*sin(a*2),-1.393+(r+.005*cos(twist))*sin(a)));
  }
  tube(rope,pts,.0063,720);
 }
 tube(rope,[V(.23,.577,-1.393),V(.227,.577,-1.286),V(.324,.577,-1.188),V(.571,.577,-1.194),V(.716,.578,-1.358),V(.746,.64,-1.53)],.011);


 for(const [m,geos] of stuff){
  const obj=new T.Mesh(mergeGeometries(geos),m);obj.castShadow=obj.receiveShadow=true;boat.add(obj);
  geos.forEach(g=>g.dispose());
 }
}
