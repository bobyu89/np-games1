import * as T from 'three';
import {motion} from '../swell.js';
const W=1672,H=941,F=1100,horizon=535,eye=2.6;
const {sin,cos,PI}=Math,V=(...p)=>new T.Vector3(...p);
const world=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.06,460);
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const picture=await new T.TextureLoader().loadAsync(window.paintURL||'../painted/original.png');
picture.colorSpace=T.SRGBColorSpace;picture.anisotropy=8;
import {buildTown} from './town.js';
const cove=new T.Group(),bow=new T.Group();world.add(cove,bow);
const shared=new T.MeshBasicMaterial({map:picture,side:T.DoubleSide});
// Divide by capture depth after rasterisation to retain straight brush strokes
// across surfaces which recede from the original camera.
shared.onBeforeCompile=s=>{
 s.vertexShader='attribute float captureDepth; varying vec3 projected;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n projected=vec3(uv,1.)*captureDepth;');
 s.fragmentShader='varying vec3 projected;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor *= texture2D(map,projected.xy/projected.z);');
};
const pos=(x,y,d)=>V((x-W/2)*d/F,eye+(horizon-y)*d/F,-d);
function mesh(points,indices,parent=cove,mat=shared){
 const p=[],a=[];
 for(const [x,y,d,u=x,v=y] of points){
  p.push(...pos(x,y,d).toArray());a.push(u/W,1-v/H);
 }
 const g=new T.BufferGeometry();
 g.setAttribute("captureDepth",new T.Float32BufferAttribute(points.map(x=>x[2]),1));g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(a,2));g.setIndex(indices);
 const o=new T.Mesh(g,mat);parent.add(o);return o;
}
function grid(nx,ny,fn,parent,mat){
 const verts=[],faces=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const k=verts.length;verts.push(fn(i/nx,j/ny));
  if(i&&j)faces.push(k-nx-2,k-1,k,k,k-nx-1,k-nx-2);
 }
 return mesh(verts,faces,parent,mat);
}
function panel(arr,d,parent=cove,mat=shared){
 const points=arr.map(([x,y,z=d])=>[x,y,z]);
 return mesh(points,T.ShapeUtils.triangulateShape(points.map(p=>new T.Vector2(...p)),[]).flat(),parent,mat);
}
function rect(x,y,w,h,d,parent,mat){return panel([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],d,parent,mat)}
function anchor(obj,point){obj.position.copy(point);obj.children.forEach(m=>m.geometry.translate(-point.x,-point.y,-point.z));return obj}
const clamp=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
function profile(arr,x){
 for(let i=1;i<arr.length;i++){
  const [a,b]=arr[i-1],[c,d]=arr[i];
  if(x<=c)return T.MathUtils.lerp(b,d,clamp(a,c,x));
 }
 return arr.at(-1)[1];
}
// A depth mesh for the launch: near deck, converging gunwales, equipment and gimbal.
const zBow=y=>Math.min(6.65,6.25*185/Math.max(145,y-horizon));
grid(38,52,(u,v)=>{
 const y=713+v*245,half=12+v*395;
 return [1014+half*(u*2-1),y,zBow(y)+.09*sin(u*PI)];
},bow);
for(const side of [-1,1]){
 grid(12,67,(u,v)=>{
  const y=712+v*248;
  const x=1014+side*(9+v*(405-61*u));
  return [x,y,zBow(y)-.13*sin(u*PI)-.16*u];
 },bow);
}
grid(28,22,(u,v)=>[1015+profile([[0,2],[.12,6],[.21,4],[.39,17],[.59,21],[.68,20],[.72,13],[1,18]],v)*(2*u-1),668+55*v,6.23-.07*sin(PI*u)],bow);
function bowPanel(outline,fn=d=>zBow(d)){
 panel(outline.map(([x,y])=>[x,y,fn(y)]),0,bow);
}
bowPanel([[1176,782],[1201,777],[1229,785],[1227,935],[1190,911],[1188,797],[1176,795]],y=>4.16-(y-777)*.003);
bowPanel([[752,933],[777,915],[840,919],[892,945],[734,945]]);
// Projected tubing, including the backpack handle and curved lamp hook.
function curved(parent,points,r,d){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>V(x,y,0)));
 grid(7,62,(u,v)=>{
  const p=path.getPoint(v),t=path.getTangent(v),w=(u*2-1)*r;
  return [p.x-t.y*w,p.y+t.x*w,d-.012*sin(PI*u)];
 },parent);
}
curved(bow,[[865,799],[876,782],[902,777],[926,782],[935,799]],3.6,3.23);
rect(1153,709,8,143,4.07,bow);
curved(bow,[[1157,711],[1150,696],[1135,689],[1123,692],[1115,703],[1116,716]],3.37,4.07);
const packRows=[[795,858,941],[804,840,965],[829,827,976],[879,819,986],[911,826,991],[926,843,957],[930,875,922]];
grid(46,50,(u,v)=>{
 const y=795+135*v,l=profile(packRows,y),r=profile(packRows.map(([y,a,b])=>[y,b]),y);
 return [l+(r-l)*u,y,3.18-.21*Math.pow(sin(PI*u)*sin(PI*v),.46)-.238*v];
},bow);
const lamp=new T.Group();bow.add(lamp);
const shade=[[716,5],[725,7],[734,14],[745,11],[752,24],[761,34],[766,29],[773,24],[813,25],[821,31],[831,27],[841,31],[846,27]];
grid(46,56,(u,v)=>{
 const y=716+130*v,r=profile(shade,y);
 return [1114+r*sin(PI*(u-.5)),y,3.98-r*.0036*sin(u*PI)];
},lamp);
const wick=rect(1102,780,24,35,3.855,lamp,new T.MeshBasicMaterial({map:picture,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
anchor(lamp,pos(1115,716,3.98));
// Water occupies the sea plane, with the reflected harbour rendered every frame.
const reflected=new T.WebGLRenderTarget(768,512,{type:T.HalfFloatType});
const {coast,update:updateTown}=await buildTown(cove,picture,renderer);
const seaG=new T.PlaneGeometry(540,540,330,330).rotateX(-PI/2);
const coords=seaG.attributes.position;
for(let i=0;i<coords.count;i++){
 const warp=x=>x*.19+200*(x/270)**5;
 coords.setXYZ(i,warp(coords.getX(i)),0,44+coords.getZ(i)*.4+175*(coords.getZ(i)/270)**5);
}
const uniforms={coast:{value:coast},paint:{value:picture},mirror:{value:reflected.texture},time:{value:0},pace:{value:0},ship:{value:V()},resolution:{value:new T.Vector2()}};
const seaMat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
 varying vec3 p;
 uniform float time;
 uniform vec3 ship;
 void main(){
  p=position;
  vec2 q=position.xz;
  p.y=.055*sin(dot(q,vec2(.87,.49))+time*1.76)+.035*sin(q.y*1.32+q.x*.45+time*2.37)+.021*sin(q.y*2.64-q.x*1.31+time*2.83);
  p.y*=1.-smoothstep(27.,100.,distance(p.xz,ship.xz));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 uniform sampler2D paint,mirror,coast;
 uniform float time,pace;
 uniform vec3 ship;
 uniform vec2 resolution;
 varying vec3 p;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 vec3 sampleSea(vec2 xy){
  float x=abs(mod(xy.x+1672.,3344.)-1672.);
  float y=xy.y;
  float edge=clamp(573.+x*.079,577.,697.);
  y=edge+max(0.,y-edge)*.91;
  // Reproject two unobstructed swaths of the illustrated sea onto the wave mesh.
  vec2 clear=vec2(455.+173.*sin(x*.0051+y*.001),751.+54.*sin(y*.014+x*.0013));
  vec3 clean=texture2D(paint,vec2(clear.x/1672.,1.-clear.y/941.)).rgb;
  float side=abs(x-1030.)-max(172.,(y-630.)*1.93);
  float cover=smoothstep(600.,664.,y)*(1.-smoothstep(-62.,73.,side));
  cover=max(cover,smoothstep(834.,939.,y));
  vec3 mainSea=texture2D(paint,vec2(x/1672.,1.-min(y,930.)/941.)).rgb;
  return mix(mainSea,clean,cover);
 }
 void main(){
  vec2 q=p.xz;
  float a=noise(q*vec2(.86,2.32)+time*vec2(.21,.51))-.5;
  float b=noise(q*vec2(2.6,7.7)+time*vec2(-.69,.8))-.5;
  float c=noise(q*vec2(8.,23.)-time*vec2(.6,1.9))-.5;
  vec2 wobble=vec2(.42*b+a,.76*b+1.34*a+.24*c);
  float distanceZ=length(cameraPosition-p);
  vec2 base=vec2(393.+287.*sin(q.x*.19+a*.23),730.+52.*sin(q.y*.66+b*.21));
  vec3 art=sampleSea(base+vec2(11.,13.)*wobble);
  vec3 reflection=texture2D(mirror,clamp(gl_FragCoord.xy/resolution+wobble*vec2(.031,.083),0.,1.)).rgb;
  vec3 water=mix(art,reflection, .19+.53*smoothstep(1.,48.,distanceZ));
  water=mix(water,vec3(.009,.34,.39),.18+.065*b);
  water=mix(water,vec3(.55,.71,.82),smoothstep(53.,189.,distanceZ)*.68);
  vec2 local=q-ship.xz;
  local=mat2(cos(ship.y),sin(ship.y),-sin(ship.y),cos(ship.y))*local;
  float side=abs(local.x)-.46*(local.y+6.2);
  float froth=exp(-abs(side+.22*b+.09*a)*3.9)*smoothstep(-6.55,-4.68,local.y);
  water=mix(water,vec3(.97,.97,.87),(.24+.74*pace)*froth*smoothstep(-.29,.4,b+c));
  vec2 tideUV=(q-vec2(0.,43.))*vec2(1.,-1.)/128.+.5;
  float fringe=0.;
  vec2 spoke=vec2(.7071,.7071);
  for(int i=0;i<8;i++){
    vec2 reach=spoke*(.54+.22*sin(time*1.81+a)+.19*b+.16*c);
    float level=texture2D(coast,tideUV+reach/128.).r;
    fringe+=1.-smoothstep(.28,.9,level);
    spoke=mat2(.7071,.7071,-.7071,.7071)*spoke;
  }
  float surf=smoothstep(.01,3.4,fringe)*smoothstep(-.24,.36,c+.62*b+.29*a);
  water=mix(water,vec3(.74,.902,.837),.68*surf);
  float glitter=smoothstep(.49,.87,b+a+.31*c);
  water+=vec3(1.,.84,.49)*glitter*.69;
  gl_FragColor=vec4(water,1.);
  #include <colorspace_fragment>
 }`});
const sea=new T.Mesh(seaG,seaMat);sea.frustumCulled=false;world.add(sea);
const response=motion();
// The launch remains in its own local coordinate system, with a matching horizon.
import {finish} from './finish.js';
const wash=finish(renderer);
const rig=new T.Scene(),cab=new T.PerspectiveCamera(48,1,.06,20);
rig.add(bow);bow.matrixAutoUpdate=false;
const lean=new T.Matrix4(),view=new T.Matrix4();
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export function track(u){
 const a=PI*u;
 return V(-12-5.7*sin(a)*(1-u)**2+12*smooth(u),0,92.2-83.45*u);
}
export function draw(t,w,h,dragX=0,dragY=0,aerial=false){
 if(canvas.width!==w||canvas.height!==h){
  renderer.setSize(w,h,false);uniforms.resolution.value.set(w,h);
  reflected.setSize(Math.round(w*.62),Math.round(h*.62));
 }
 const {progress:u,bank,pitch,y,hang,sway,speed,billow}=response(t);
 const aspect=w/h,vertical=aspect<1;
 const {x,z}=track(u),dir=track(u+.003).sub(track(u-.003));
 const yaw=Math.atan2(-dir.x,-dir.z)*(1-smooth((u-.83)/.17));
 const look=.38*(1-smooth(u/.13))+.135*sin(u*PI)+.18*Math.exp(-((u-.61)**2)/.017)+.021*smooth((u-.79)/.21);
 camera.position.set(x,2.43+y*.66,z);
 camera.rotation.set(.072+.074*u+pitch*.36+dragY*.39,yaw+look-dragX*1.45,bank*.49,'YXZ');
 camera.aspect=aspect;camera.fov=Math.max(42,Math.min(78,2*Math.atan(.796/aspect)*180/PI));camera.updateProjectionMatrix();
 if(aerial){
  const angle=.64*Math.cos(u*PI)+dragX*PI;
  const radius=vertical?29:24;
  camera.position.set(x+radius*sin(angle),18+dragY*6+17*Math.abs(dragX),z+radius*cos(angle));
  camera.lookAt(x-3,1.4,z-11);
  camera.fov=vertical?78:58;camera.updateProjectionMatrix();
 }
 updateTown(t,billow,aerial?{x:x-sin(yaw)*2.15,z:z-cos(yaw)*2.15,y,yaw,bank,pitch}:null);
 uniforms.ship.value.set(x,yaw,z);uniforms.time.value=t;uniforms.pace.value=speed;
 sea.visible=false;cove.scale.y=-1;
 renderer.setRenderTarget(reflected);renderer.render(world,camera);
 wash.begin(w,h);cove.scale.y=1;sea.visible=true;
 renderer.render(world,camera);wash.end();if(aerial)return;
 const height=vertical?1020:Math.min(980,1610/aspect),width=height*aspect;
 const scale=vertical?1.24:1.17;
 const aim=836+width*(-(vertical?1.03:.61)*look+(vertical?2.27:1.21)*dragX),top=Math.min(931-height/2,683-height*.222)-Math.max(0,dragY)*220;
 cab.fov=2*Math.atan(.5*H/F)*180/PI;cab.setViewOffset(W,H,aim-width/2,top-height/2,width,height);
 cab.position.set(0,eye+y*.25,0);
 const skew=-(1015-W/2)*scale/F,shear=(14-(668-horizon)*(scale-1))/F;
 view.set(scale,0,-skew,0,0,scale,-shear,eye*(1-scale),0,0,1,0,0,0,0,1);
 lean.makeRotationFromEuler(new T.Euler(pitch*.33,0,bank*.66,'YXZ'));
 bow.matrix.copy(lean).multiply(view).setPosition(0,eye*(1-scale)+y*.62,0);
 bow.matrixWorldNeedsUpdate=true;
 lamp.rotation.set(sway*.73,0,hang*1.2);
 wick.material.opacity=.12+.044*sin(t*10)+.025*cos(t*7);
 renderer.autoClear=false;renderer.clearDepth();renderer.render(rig,cab);renderer.autoClear=true;
}
