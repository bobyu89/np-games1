import * as T from 'three';

import {webglSurface} from './webglSurface.js';
export function arrivalScene(display,sea,quay,variant=null){
const {canvas,present}=webglSurface(display);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.setClearColor(0,0);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.04,210);
const boat=new T.Group();scene.add(boat);
const {sin,cos,PI,abs,pow,max,min}=Math, V=(...a)=>new T.Vector3(...a);
let seed=964;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const smooth=(a,b,t)=>{let x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)};
function texture(w,h,fn){
 const el=document.createElement('canvas');el.width=w;el.height=h;fn(el.getContext('2d'),w,h);
 return new T.CanvasTexture(el);
}
function mesh(geo,mat,parent=scene){
 let m=new T.Mesh(geo,mat);parent.add(m);return m;
}
function wood(color){
 const map=texture(512,512,(g,w,h)=>{
 g.fillStyle=color;g.fillRect(0,0,w,h);
 for(let j=0;j<2900;j++){
   g.beginPath();let x=rnd()*w,y=rnd()*h,a=rnd()*9;
   for(let k=-50;k<50;k++)g.lineTo(x+1.2*sin(.13*k+a)+.03*k,y+k*2);
   g.lineWidth=.2+rnd()*2;g.strokeStyle=rnd()>.42?'#13080621':'#f2cc8a17';g.stroke();
 }
 });
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,2);
 return new T.MeshStandardMaterial({map,roughness:.36,side:T.DoubleSide});
}
let cedar=wood('#754025'),oak=wood('#4c2c20'),trim=wood('#a26232');
function metal(color,m=.45){return new T.MeshStandardMaterial({color,metalness:m,roughness:.32})}
const brass=metal(0xcd8a39),iron=metal(0x2c2824),hemp=metal(0x996837,.03);
function tube(points,r,mat,parent=boat){
 return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),max(6,points.length*2),r,8,false),mat,parent);
}
function rod(a,b,r,mat,parent=boat,r2=r){
 const dir=b.clone().sub(a);
 let m=mesh(new T.CylinderGeometry(r2,r,dir.length(),16),mat,parent);
 m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return m;
}
const row=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const glowMap=texture(256,256,g=>{
 let r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'#fff');r.addColorStop(.14,'#ffffff7f');r.addColorStop(.5,'#ffffff1c');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,256,256);
});
function halo(color,size,parent,opacity=1){
 let m=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,opacity,depthWrite:false,blending:T.AdditiveBlending}));parent.add(m);m.scale.setScalar(size);return m;
}
const skyMap=new T.Texture(sea);skyMap.needsUpdate=true;
const paint=new T.Texture(quay);paint.colorSpace=T.SRGBColorSpace;paint.needsUpdate=true;paint.anisotropy=4;
const uniforms={sea:{value:skyMap},clock:{value:0},view:{value:new T.Vector2()},port:{value:0},horizon:{value:.55},ship:{value:new T.Matrix4()}};
const sky=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms,depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`uniform sampler2D sea;uniform vec2 view;uniform float port,horizon;
 void main(){
  vec2 p=gl_FragCoord.xy/view;
  float span=min(1.,view.x/view.y*.93);
  float x=p.x*span+(1.-span)*port;
  float y=.473+(p.y-horizon)*min(.88,.87*view.y/view.x);
  gl_FragColor=texture2D(sea,vec2(x,y));
 }`}));
sky.frustumCulled=false;sky.renderOrder=-9;
const waterGeo=new T.PlaneGeometry(2,2,210,210);waterGeo.rotateX(-PI/2);
const water=mesh(waterGeo,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`uniform float clock;varying vec3 world;
 void main(){
 vec2 p=position.xz*(7.+48.*dot(position.xz,position.xz));
 float h=.075*sin(p.x*1.6+p.y*.8-clock*2.3)+.061*sin(p.y*2.45+clock*2.8)+.028*sin(p.x*3.4-p.y*4.+clock*3.6);
 world=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:`uniform sampler2D sea; uniform vec2 view; uniform float clock,port,horizon; uniform mat4 ship;
 varying vec3 world;
 void main(){
 vec2 uv=gl_FragCoord.xy/view;
 float span=min(1.,view.x/view.y*.93);
 float x=uv.x*span+(1.-span)*port;
 vec2 p=world.xz;
 float t=clock;
 float chop=sin(p.x*6.+3.*p.y+t*3.)+.46*sin(17.*p.y-t*4.+p.x*4.)+.21*sin(p.x*28.+21.*p.y+t*5.);
 float crest=smoothstep(.035,.15,world.y+chop*.055);
 vec2 q=vec2(x+.007*chop,clamp(min(uv.y*1.05,.451)+.022*world.y+.005*chop,.001,.465));
 vec3 col=texture2D(sea,q).rgb;
 float nearWater=1.-smoothstep(10.,52.,length(p));
 vec3 b=(ship*vec4(world,1.)).xyz;
 float wake=abs(b.x)-(.8+.29*b.z);
 float wash=exp(-abs(wake)*2.3)*smoothstep(-2.8,0.,b.z)*(1.-smoothstep(2.,10.,b.z));
 float foam=smoothstep(.36,.96,wash*.64+.51*chop)*wash;
 col*=.92+.19*crest;
 col*=1.-.56*exp(-.34*b.x*b.x-.08*b.z*b.z);
 col+=vec3(.14,.36,.32)*crest*.47;
 col+=vec3(1.,.65,.22)*pow(max(0.,1.-abs(x-.15+.019*chop)),14.)*crest*.85;
 col=mix(col,vec3(1.,.94,.76),foam*.9);
 col=mix(texture2D(sea,vec2(x+.003*chop,.458-.08*abs(uv.y-horizon)-.006*chop)).rgb,col,nearWater*.94+.06);
 gl_FragColor=vec4(col,1.);
 }`}));
water.frustumCulled=false;
scene.add(new T.HemisphereLight(0xffedcd,0xc17656,2.05));
const sun=new T.DirectionalLight(0xffcb82,3);sun.position.set(-6,4,2);scene.add(sun);
const rim=new T.DirectionalLight(0xffeed1,2);rim.position.set(2,2,-4);scene.add(rim);
brass.color.set(0xf5b543);brass.metalness=.25;
const teal=metal(0x095253,.1),red=metal(0x932a11,.06);
function form(u,z){
 const tip=abs(z/3.4);
 return V(1.07*u*(1-pow(tip,2.45)), -.54+1.2*pow(abs(u),2.2)+.8*pow(tip,4),z);
}
for(let s of [-1,1]){
 for(let j=0;j<8;j++){
  let g=new T.PlaneGeometry(1,1,2,48),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   let q=form(s*(j+(i%3)*.5)/8,Math.floor(i/3)*6.8/48-3.4);
   pos.setXYZ(i,q.x,q.y,q.z);
  }
  g.computeVertexNormals();teal.side=T.DoubleSide;
  mesh(g,j===7?teal:j%2?cedar:oak,boat);
  tube(row(32,t=>form(s*(j+1)/8,t*6.8-3.4)),j>5?.035:.015,j>5?brass:trim);
 }
 for(let i=0;i<22;i++){
  let z=i*.26-2.75;
  let p=form(s,z);
  rod(V(p.x,p.y-.17,z),V(p.x+s*.015,p.y-.17,z),.034,brass);
 }
 for(let i=0;i<12;i++){
  let z=i*.48-2.65,p=form(s,z);
  rod(p,p.clone().add(V(0,.24,0)),.035,trim);
 }
 tube(row(36,t=>form(s,t*6.8-3.4).add(V(0,.24,0))),.045,trim);
 for(let z of [-1.8,1.65]){
  let a=form(s,z),b=V(0,4.51,0);rod(a,b,.014,hemp);
  rod(a,V(s*1.84,4.21,0),.011,hemp);
 }
}
for(let j=-11;j<=11;j++){
 let x=j*.074,z=2.53*pow(1-abs(x)/.95,1/2.45);
 let m=mesh(new T.BoxGeometry(.076,.073,z*2),j%3?trim:cedar,boat);
 m.position.set(x,.48,0);
}
for(let s of [-1,1]){
 tube([V(0,.25,3.32*s),V(0,1.52,3.46*s),V(0,1.79,3.32*s),V(0,1.76,3.17*s)],.083,trim);
 let cap=mesh(new T.SphereGeometry(.118),brass,boat);cap.position.set(0,1.75,3.17*s);
 rod(V(0,4.7,0),V(0,1.69,s*3.28),.014,hemp);
}
rod(V(0,.46,0),V(0,5.06,0),.084,trim,boat,.045);
rod(V(-2.08,4.39,0),V(2.08,4.39,0),.059,trim);
for(let i=0;i<13;i++){
 let x=-2+i/3;rod(V(x-.031,4.39,0),V(x+.031,4.39,0),.068,i%12?hemp:brass);
}
for(let y of [.6,.73,1.48,3.6,4.32,4.74,5])rod(V(0,y,0),V(0,y+.06,0),.092,brass);
for(let i=0;i<6;i++)tube(row(28,t=>V(.56+.205*cos(2*PI*t),.55+i*.027,1.27+.205*sin(2*PI*t))),.018,hemp);
for(let z of [.56,1.3]){
 let m=mesh(new T.LatheGeometry([new T.Vector2(.14,0),new T.Vector2(.245,.27),new T.Vector2(.214,.39),new T.Vector2(.096,.5),new T.Vector2(.13,.59)],24),metal(0xbd6333,.03),boat);
 m.position.set(-.53,.52,z);rod(V(-.53,.8,z),V(-.53,.85,z),.244,brass);
}
const linen=texture(768,600,(g,w,h)=>{
 g.fillStyle='#ffe7bc';g.fillRect(0,0,w,h);
 g.fillStyle='#a9632e';
 for(let i=0;i<9;i++)g.fillRect(i*96,0,1,h);
 for(let i=0;i<65000;i++){g.fillStyle=rnd()>.5?'#bc733219':'#fff6df42';g.fillRect(rnd()*w,rnd()*h,1,rnd()*16)}
 g.lineWidth=6;g.strokeStyle='#b77535';g.strokeRect(10,9,w-20,h-18);
 for(let d of [-1,1]){
  g.save();g.translate(384,451);g.scale(d,1);
  g.strokeStyle='#255c54';g.beginPath();g.moveTo(-29,16);g.bezierCurveTo(150,-30,199,-168,113,-320);g.stroke();
  for(let k=0;k<10;k++)for(let side of [-1,1]){
   const t=k/10+.035,x=-29*pow(1-t,3)+450*t*(1-t)**2+597*t*t*(1-t)+113*t*t*t,y=16*(1-t)**3-90*t*(1-t)**2-504*t*t*(1-t)-320*t*t*t;
   g.save();g.translate(x,y);g.rotate(-.25-t*1.82+side*.67);g.fillStyle=side===1?'#235b53':'#367367';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(27,-25,61,0);g.quadraticCurveTo(30,22,0,0);g.fill();g.restore();
  }
  g.restore();
 }
});
linen.colorSpace=T.SRGBColorSpace;
const sail=mesh(new T.PlaneGeometry(1,1,46,32),new T.MeshStandardMaterial({map:linen,side:T.DoubleSide,roughness:1}),boat);
const pennant=mesh(new T.PlaneGeometry(1,1,28,3),red,boat);red.side=T.DoubleSide;
function blow(t){
 for(const item of [sail,pennant]){
  const g=item.geometry,p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=uv.getX(i),y=uv.getY(i),a=sin(y*PI);
    if(item===sail)p.setXYZ(i,(x-.5)*(3.88-.48*a-.64*(1-y)),1.54+2.84*y-.12*sin(PI*x)*(1-y),-.055-a*(.59+.12*sin(t*3+x*4)+.028*sin(56*x))-.34*(1-y));
    else p.setXYZ(i,x*1.48,4.82+(y-.5)*.33+.086*x*sin(8*x-t*5),x*(.68+.17*cos(x*11-t*6)));
  }
  p.needsUpdate=true;g.computeVertexNormals();
 }
}
if(variant?.voyage)return variant.voyage({renderer,cam,scene,boat,halo,sun,rim,sky,water});
// The foreground piling crosses the lens as the camera steps off the boat.
const post=new T.Group(),overlay=new T.Scene();
overlay.add(new T.HemisphereLight(0xefbd89,0x38251a,1.05),post);
scene.add(cam);
rod(V(0,-3,0),V(0,3,0),.47,oak,post);
for(let i=-3;i<=3;i++){
 const ring=mesh(new T.TorusGeometry(.476,.029,8,40),hemp,post);
 ring.rotation.x=1.53;ring.position.y=-.14+i*.049;
}
const dock=new T.Scene(),eye=new T.PerspectiveCamera(50,1,.15,1800);
const flat=()=>new T.MeshBasicMaterial({map:paint,side:T.DoubleSide});
function patch(x0,y0,x1,y1,ground=false,hinge=0){
 const g=new T.PlaneGeometry(1,1,1,ground?80:1),p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=x0+(x1-x0)*uv.getX(i),y=y1+(y0-y1)*uv.getY(i);
  const f=ground?100/(y-295):1;
  p.setXYZ(i,(x-199.5)*f-hinge,(295-y)*f,310*(1-f));uv.setXY(i,x/400,1-y/600);
 }
 const m=mesh(g,flat(),dock);m.position.x=hinge;return m;
}
// Reproject the original painted pier onto a walkable horizontal plane.
patch(0,0,400,195);patch(0,195,146,395);patch(253,195,400,395);patch(0,395,400,600,true);
const doors=[patch(145.8,194.8,199.6,395.1,false,-53.5),patch(199.4,194.8,253.2,395.1,false,53.5)];
const wick=halo(0xffaf45,69,dock);wick.position.set(85,89,1);
const light=halo(0xffbf58,97,dock,.33);light.position.set(-171,202,1);
const petals=row(36,i=>{
 const petal=mesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:[0xf64968,0xff8a99,0xf02d65,0xffc8ad][Math.floor(rnd()*4)]}),dock);
 petal.scale.set(1.9,.33,.97);return petal;
});
const gulls=row(7,()=>{
 const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(18),3));
 const g=mesh(shape,new T.MeshBasicMaterial({color:0x583734,side:T.DoubleSide}),scene);g.frustumCulled=false;return g;
});
const alternate=variant?.({boat,cam,scene,water,sky,gulls,rim,sun,uniforms,halo}) ?? null;
let w=0,h=0;
function draw(t,width,height){
 if(width!==w||height!==h){
  w=width;h=height;const d=min(devicePixelRatio||1,1.85,1500/max(w,h));
  renderer.setSize(Math.floor(w*d),Math.floor(h*d),false);renderer.getDrawingBufferSize(uniforms.view.value);
 }
 const ratio=w/h;
 const docked=t>=5.1 && !variant?.atSea;
 if(!docked){
  cam.aspect=ratio;cam.updateProjectionMatrix();
  blow(t);alternate(t);
 }else{
  const walk=smooth(5.1,9.35,t),pass=smooth(8.8,11.65,t),stride=sin(walk*PI);
  const focal=max(1/1.31,ratio/1.27);
  eye.aspect=ratio;eye.fov=2*Math.atan(.5/focal)*180/PI;
  eye.position.set(1.45*stride*sin(t*6),1.04*stride*sin(12*t),310-179*walk-116*pass);
  eye.updateProjectionMatrix();
  const offset=(1-smooth(5.12,8.2,t))*min(92,ratio*68);
  eye.setViewOffset(w,h,0,offset*focal*h/eye.position.z,w,h);
  doors.forEach((m,i)=>{
   const f=smooth(8.75+i*.14,10.88+i*.14,t);
   m.rotation.y=(i?-1:1)*f*PI*.52;
   m.material.color.setScalar(1-.86*f);
  });
  wick.material.opacity=.77+.09*sin(17*t)+.1*sin(6*t);
  petals.forEach((m,i)=>{
   let a=(i*.413+t*.16)%1;
   m.position.set(163-a*280+64*sin(i*4)+sin(t*2+i)*22,176-334*a,10+152*((i*.671)%1));
   m.rotation.set(t*3+i,i+t*2,t*4-i);
   m.visible=t<10.7&&m.position.z<eye.position.z-36;
  });
 }
 if(variant?.atSea||t<4.54||t>5.66)post.visible=false;
 else{
  post.visible=true;
  const side=(5.1-t)*4.1;
  post.position.set(side,.09,-.89);post.rotation.z=.055;
 }
 renderer.render(docked?dock:scene,docked?eye:cam);
 if(!docked)variant?.over?.(renderer,t);
 if(post.visible){
  overlayCamera.aspect=min(1.9,ratio);overlayCamera.updateProjectionMatrix();
  renderer.autoClear=false;renderer.clearDepth();renderer.render(overlay,overlayCamera);renderer.autoClear=true;
 }
 present();
}
const overlayCamera=new T.PerspectiveCamera(49,1,.04,9);
function dispose(){
 const resources=new Set();
 for(const root of [scene,dock,overlay,...(variant?.layers??[])])root.traverse(m=>{
  if(m.geometry)resources.add(m.geometry);
  if(m.material){resources.add(m.material);if(m.material.map)resources.add(m.material.map)}
 });
 for(const u of Object.values(uniforms))if(u.value?.isTexture)resources.add(u.value);
 resources.add(skyMap);resources.add(paint);
 resources.forEach(x=>x.dispose());renderer.dispose();
}
return {draw,dispose};
}
