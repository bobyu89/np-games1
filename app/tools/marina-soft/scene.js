import * as T from 'three';
import {motion} from '../swell.js';
const {sin,cos,PI}=Math,V=(...p)=>new T.Vector3(...p);
const world=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.06,460);
import {webglSurface} from '../../src/ui/webglSurface.js';
const display=document.querySelector('#landing-camera')||document.querySelector('canvas');
const {canvas,present}=webglSurface(display);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const picture=await new T.TextureLoader().loadAsync(window.paintURL||'../painted/original.png');
picture.colorSpace=T.SRGBColorSpace;picture.anisotropy=8;
import {buildTown} from './town.js';
const cove=new T.Group();world.add(cove);
import {launch} from '../../src/ui/launch.js';
const prow=launch(picture);
// Water occupies the sea plane, with the reflected harbour rendered every frame.
const reflected=new T.WebGLRenderTarget(768,512,{type:T.HalfFloatType});
const {coast,update:updateTown}=await buildTown(cove,picture,renderer,display.id==='landing-camera');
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
const tower=V(-25,19.25,-10),projected=V(0,0,0);
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
export function track(u){
 const a=PI*u;
 return V(-12-5.7*sin(a)*(1-u)**2+12*smooth(u),0,92.2-83.45*u);
}
export function draw(t,w,h,dragX=0,dragY=0,aerial=false,walk=null,leg=0){
 if(canvas.width!==w||canvas.height!==h){
  renderer.setSize(w,h,false);uniforms.resolution.value.set(w,h);
  reflected.setSize(Math.round(w*.62),Math.round(h*.62));
 }
 // Return from open water. Hold the tower in view while the boat turns
 // into the channel. Leg 3 here is the return, not the storm in Arrival.
 const returning=leg===3;
 const weather=returning?0:leg;
 const {progress:u,bank,pitch,y,hang,sway,speed,billow}=response(returning?3.42+t*.885:t);
 const aspect=w/h,vertical=aspect<1;
 const pos=track(u),dir=track(u+.003).sub(track(u-.003));
 const x=pos.x-(leg===1?4.4:leg===2?1.75:0)*smooth((u-.66)/.34);
 const z=pos.z+(leg===1?3.1:leg===2?1.6:0)*smooth((u-.72)/.28);
 const yaw=Math.atan2(-dir.x,-dir.z)*(1-smooth((u-.83)/.17));
 const outwardLook=(leg===1?.122:leg===2?-.185:0)*smooth((u-.7)/.3)+.38*(1-smooth(u/.13))+.135*sin(u*PI)+.18*Math.exp(-((u-.61)**2)/.017)+.021*smooth((u-.79)/.21);
 const bearing=Math.atan2(x-tower.x,z-tower.z);
 const turn=returning?smooth((t-4.25)/5.5):0;
 const look=returning?(bearing-yaw-.065-.11*Math.sin(.54*t))*(1-turn)+.018*turn:outwardLook;
 const tilt=returning?(.125+.16*smooth(t/4.8))*(1-turn)+.139*turn:.072+.074*u;
 camera.position.set(x,2.43+y*(.66+.14*weather),z);
 camera.rotation.set(tilt+pitch*.36+dragY*.39,yaw+look-dragX*1.45,bank*(.49+.09*weather),'YXZ');
 camera.aspect=aspect;camera.fov=Math.max(42,Math.min(78,2*Math.atan(.796/aspect)*180/PI));camera.updateProjectionMatrix();
 if(aerial){
  const angle=.64*Math.cos(u*PI)+dragX*PI;
  const radius=vertical?29:24;
  camera.position.set(x+radius*sin(angle),18+dragY*6+17*Math.abs(dragX),z+radius*cos(angle));
  camera.lookAt(x-3,1.4,z-11);
  camera.fov=vertical?78:58;camera.updateProjectionMatrix();
 }
 if(walk)walk(camera,cove);else cove.userData.portico?.(t);
 if(returning){
  camera.updateMatrixWorld();
  projected.copy(tower).project(camera);
  wash.light(.5+.5*projected.x,.5+.5*projected.y,projected.z<1?camera.position.distanceTo(tower):0);
 }else wash.light(0,0,0);
 updateTown(t,billow,aerial?{x:x-sin(yaw)*2.15,z:z-cos(yaw)*2.15,y,yaw,bank,pitch}:null,weather);
 uniforms.ship.value.set(x,yaw,z);uniforms.time.value=t;uniforms.pace.value=speed;
 sea.visible=false;cove.scale.y=-1;
 renderer.setRenderTarget(reflected);renderer.render(world,camera);
 wash.begin(w,h,t,weather);cove.scale.y=1;sea.visible=true;
 renderer.render(world,camera);wash.end();
 if(!aerial&&!walk)prow.draw(renderer,t,aspect,{look,y,bank,pitch,sway,hang,dragX,dragY,weather});
 wash.present();present();
}
