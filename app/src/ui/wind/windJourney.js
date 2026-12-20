import * as T from 'three';
import {launch} from '../launch.js';
import {aeolian} from './course.ts';
import {layer} from '../lantern.ts';
import {sketch,paintedBow} from './sketch.js';
import {fabric} from './scenery.js';
import {buildPath,trackX,height} from './paths.js';
import {inlet,shore} from './quay.js';
import {sin,cos,PI,TAU,fade,clamp,beat,seed,light,gleam,local,leaf,reflections,windowed} from '../../../tools/landing/companions/paint.js';
const {max,min,abs}=Math;
const image=async src=>{const img=new Image();img.src=src;await img.decode();return img};
function paint(img){
 const map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
 return map;
}
// Analytic motion by elapsed seconds. The same path is used when rotating a
// device, when WebGL is interrupted mid-journey, and after pausing the game.
function path(leg,t,len,camera,aspect){
 const f=clamp(t/len),s=fade(0,1,f),u=.19*f+.81*s;
 const pace=.14+.86*sin(f*PI);
 const bank=.031*sin(t*1.71)+.013*sin(t*4.27);
 const drift=sin(t*.82),sway=sin(t*1.21);
 const boat=leg===0||leg===4;
 let x=0,y=0,z=0,tilt=0,yaw=0,roll=0;
 const portrait=aspect<1;
 const fov=portrait?min(82,67+(.88-aspect)*31):max(44,min(64,80/aspect));
 camera.fov=fov;camera.aspect=aspect;
 const half=Math.tan(fov*PI/360);
 if(boat){
  const s=leg===4?-1:1;
  z=39-39.6*u;
  x=(.83*sin(PI*u*2.2)-.32+.25*drift)*s;
  y=1.98+.103*sin(t*2.05)+.081*cos(t*1.41);
  yaw=s*(-.14*pace*cos(PI*u*2.2)-.035+.11*sin(PI*f*2));
  // Look up the return jetty toward the bell that greeted us on the first island.
  if(leg===4)yaw+=(portrait?.187:.038)*fade(.53,.91,f);
  roll=bank*.72;
  tilt=Math.atan(half*(.31+.05*u))+.017*sway;
 }else if(leg===1||leg===2){
  const horse=leg===1;
  const phase=t*(horse?9.99:5.78);
  z=horse?29-29.9*u:27.6-30.15*u;
  x=trackX(leg,z)+pace*(horse?.054:.03)*sin(phase);
  y=height(leg,z)+(horse?2.01:1.644)+pace*(horse?.047:.028)*cos(2*phase-.4);
  yaw=Math.atan2(x-trackX(leg,z-5.5),5.5)*.87+.053*sin(f*PI*2.42)-.025;
  roll=.012*pace*sin(phase-.19)+.007*drift;
  tilt=(horse?-.011:.041)+.045*sin(PI*2.63*u+.37)+.006*pace*cos(phase*2.04);
 }else{
  x=.06*sway;y=1.56+18.63*s+.067*cos(t*2.12);
  z=.394+.023*cos(t*2.1);
  yaw=.087*sin(t*.72)*pace+.017*cos(t*3.35);
  tilt=.03+.119*beat(f,.09,.78)-.038*fade(.7,.94,f);
  roll=.021*sway+bank*.48;
 }
 camera.position.set(x,y,z);camera.rotation.set(tilt,yaw,roll,'YXZ');
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const phase=boat?Math.atan((.18+f*.06)*half):0;
 const horizon=.5+Math.tan(tilt)/(half*2);
 return {x,y,z,u:leg===3?s:u,yaw,tilt,roll,half,horizon,pace,look:yaw*.35,bank,pitch:phase*.035+.017*drift,sway:sway*.082,hang:cos(t*1.86-.49)*.114+bank*.82};
}

function sky(g,img,w,h,p,leg,t){
 const sail=leg===0||leg===4;
 const mid=sail?(leg===4?.756:.705):leg===1?.62:.55;
 const aim=sail?.505:leg===1?.54:.5;
 const l=leg===3?.21*p.u-.089:0;
 const H=max(w*9/16*1.24,h*(leg===3?1.42:leg===1?1.12:1.16)),W=H*16/9;
 let x=w*.5-W*aim+p.yaw*h/(2*p.half)-p.x*W*.0024;
 let y=h*(p.horizon+l)-H*mid;
 x=min(-w*.027,max(w*1.027-W,x));y=min(-h*.04,max(h*1.04-H,y));
 g.save();g.translate(w*.5,h*.5);
 g.rotate(p.roll);g.drawImage(img,x-w*.5,y-h*.5,W,H);g.restore();
 if(leg===3){
  g.fillStyle='rgba(13,29,58,'+(.37-.19*p.u)+')';g.fillRect(0,0,w,h);
  const veil=g.createLinearGradient(0,0,0,h);
  veil.addColorStop(0,'#22324a18');veil.addColorStop(.33,'#c5d8f622');veil.addColorStop(.76,'#a6c1e6a8');veil.addColorStop(1,'#2436559c');
  g.fillStyle=veil;g.fillRect(0,0,w,h);
 }
 if(sail){
  reflections(g,t,0,h*.75,w,h*.27,129,'#ffe6ac');
  if(leg===4){
   const fire=x+W*.273;
   light(g,fire,y+H*.283,h*.065,.45+.12*sin(t*3));
  }
 }
}

function rain(g,w,h,t,leg,flash){
 const d=min(w,h),storm=leg===3;
 if(flash){
  g.fillStyle='rgba(211,226,255,'+flash*.21+')';g.fillRect(0,0,w,h);
 }
 for(let j=0;j<3;j++){
  g.beginPath();
  const wind=storm?.37+.13*sin(.74*t):.14;
  for(let i=0;i<(storm?131:62);i++){
    const v=seed(i*23+j*17.4);
    const p=(seed(189*i+j)+t*(.52+v*.62+j*.52))%1;
    const Y=(p*1.21-.12)*h;
    const X=((seed(33*i+j*162)+1.2-t*.13-wind*p)%1+1)%1*w;
    const dy=(h*(.008+j*.012)+d*v*.013)*(storm?1.6:.86);
    g.moveTo(X,Y);g.lineTo(X-dy*wind,Y+dy);
  }
  g.strokeStyle='rgba(203,229,255,'+(storm?.23+j*.086:.18+j*.067)+')';
  g.lineWidth=max(.64,.0011*d*(1+j*.39));g.stroke();
 }
}
function draught(g,w,h,t,some){
 for(let i=0;i<22;i++){
  const k=(seed(317*i)+t*(.14+.27*seed(27*i)))%1;
  const r=seed(427*i),x=w*(k*1.21-.12),y=h*(.21+.56*r-.19*sin(k*PI)+.07*sin(k*26+i*.24));
  windowed(g,sin(k*PI)*.91,()=>leaf(g,x,y,t*(3+4*r)+i,(.12+.41*r)*w/540,some?'#ffc257':'#f5ebc4'));
 }
}

function lantern(g,img,w,h,t,storm){
 const scale=min(h*.23,w*.33);
 const radius=scale*.61;
 const a=(.088*sin(t*2.11-.53)+.038*sin(t*4.74))*(storm?1.47:.72);
 local(g,w*.18,h*(storm?.01:.038),a,()=>{
   g.lineWidth=scale*.032;g.strokeStyle='#67442f';
   g.beginPath();g.moveTo(0,-scale*.32);g.lineTo(0,.187*scale);g.stroke();
   g.drawImage(img,-scale*.34,.131*scale,scale*.68,scale);
   light(g,-scale*.012,.79*scale,radius,.44+.11*sin(11.3*t)+.056*sin(17*t));
 });
}
const halfPi=PI*.5;
function mount(img){
 // Calibrated saddle camera. The neck is a convex surface, the ears
 // hinge about two different roots. The unlit paint retains its dry edges.
 const map=paint(img);
 const cloth=new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,alphaTest:.031,depthWrite:false});
 const mesh=new T.PlaneGeometry(1,1,60,48);
 const {position,uv}=mesh.attributes;
 const horse=new T.Mesh(mesh,cloth),scene=new T.Scene();scene.add(horse);
 const eye=new T.PerspectiveCamera(49,1,.1,8);horse.frustumCulled=false;
 function ride(r,t,w,h,pace){
   const phase=t*9.99,angle=sin(phase)*.039*pace;
   eye.aspect=w/h;eye.updateProjectionMatrix();
   const size=min(.39,eye.aspect*.67);
   const a=sin(t*1.91)*.034;
   for(let i=0;i<position.count;i++){
     const u=uv.getX(i),v=uv.getY(i);
     const side=u>.5?1:-1,basis=Math.max(0,v-.58);
     const turn=side*(.07*sin(t*2.67+side)+.41*beat((t+side*.34)%3.65,1.63,2.18));
     const edge=clamp((v-.58)*8)*clamp((abs(u-.48)-.057)*7);
     const dx=(u-.5)-side*.035;
     const X=dx+edge*(basis*sin(turn)-dx*(1-cos(turn))*.34)+a*v+angle*v;
     const Y=v+edge*basis*(cos(turn)-1)+pace*.032*v*cos(phase*2-.78);
     const Z=1+.32*v-.094*max(0,1-dx*dx*9)+edge*.058*side*sin(phase*.59+4*u);
     position.setXYZ(i,X*size,-.46*Z+size*(Y-.17)+.009*cos(phase)*pace,-Z);
   }
   position.needsUpdate=true;
   r.autoClear=false;r.clearDepth();r.render(scene,eye);r.autoClear=true;
 }
 return {ride,dispose(){cloth.dispose();mesh.dispose();map.dispose()}};
}

export async function prepare(screen,leg,poster,flashes,signal){
 const boat=leg===0||leg===4;
 const maps=window.isleMaps??['voyage/harbor/rough_wood.jpg','voyage/harbor/marble_cliff_02.jpg'];
 const [view,timber,stone,front]=await Promise.all([image(poster),...maps.map(image),image(boat?(window.paintURL||'voyage/harbor/morning.webp'):leg===1?aeolian('burro'):layer('lantern'))]);
 if(signal.aborted)return;
 const g=screen.getContext('2d',{alpha:false});
 const gpu=document.createElement('canvas');
 let r=null,backup=null,hand=null;
 const letters=paint(view),wood=paint(timber),marble=paint(stone);
 wood.colorSpace=marble.colorSpace=T.NoColorSpace;
 for(const m of [wood,marble]){m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=3}
 const ref=boat?paint(front):null;
 const bow=boat?launch(ref):null;
 const donkey=leg===1?mount(front):null;
 const cam=new T.PerspectiveCamera(65,1,.045,285);
 const cloth=fabric(wood,marble,leg);
 const world=new T.Scene();
 let sea,props;
 function releaseWorld(){
  sea?.dispose();sea=null;
  world.traverse(o=>{o.geometry?.dispose();if(o.material!==cloth.m)o.material?.dispose()});
  world.clear();
 }
 function make(cheap){
  props=boat?shore(world,cloth.m,leg===4,cheap):buildPath(world,cloth.m,leg,cheap);
  if(!cheap&&boat)sea=inlet(world,letters,leg===4);
 }
 function switchToPaper(){
  r?.dispose();r=null;
  releaseWorld();make(true);
  backup=sketch(world,cam,cloth.m);
  if(boat)hand=paintedBow(front);
  screen.dataset.mode='software';
 }
 try{
   const context=gpu.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
   if(!context)throw Error('soft');
   r=new T.WebGLRenderer({canvas:gpu,context,alpha:true,antialias:true});
   r.setClearColor(0x000000,0);make(false);
   screen.dataset.mode='webgl';
 }catch{switchToPaper()}
 const pos=new T.Vector3();
 function draw(t,duration,w,h){
  if(w<1||h<1)return;
  if(screen.width!==w||screen.height!==h){screen.width=w;screen.height=h}
  const p=path(leg,t,duration,cam,w/h);
  const flash=leg===3&&flashes?max(beat(t,2.41,2.89),.76*beat(t,6.21,6.91)):0;
  const rig={look:p.look,y:p.y-1.98,bank:p.bank,pitch:p.pitch,sway:p.sway,hang:p.hang,weather:leg===4?1:0};
  sky(g,view,w,h,p,leg,t);
  cloth.clock.value=t;cloth.flash.value=flash;
  props.tick(t,p.u);
  if(r){
   try{
    if(r.getContext().isContextLost())throw Error('lost');
    if(w!==gpu.width||h!==gpu.height)r.setSize(w,h,false);
    sea?.update(r,cam,t,w,h,p.pace);
    r.render(world,cam);
    bow?.draw(r,t,w/h,rig);
    donkey?.ride(r,t,w,h,p.pace);
    g.drawImage(gpu,0,0,w,h);
   }catch{switchToPaper();props.tick(t,p.u)}
  }
  if(backup){
   g.drawImage(backup(t,w,h),0,0,w,h);
   if(boat)g.drawImage(hand(bow,t,w,h,rig),0,0,w,h);
   if(leg===1){
    const d=min(w*.75,h*.37);
    local(g,w*.5,h,sin(9.99*t)*.042,()=>g.drawImage(front,-.5*d,-.77*d+.013*h*sin(t*19.97),d,d));
   }
  }
  for(const [x,y,z,s] of props.lights){
    pos.set(x,y,z).project(cam);
    if(pos.z>1||pos.z<0||abs(pos.x)>1.15||abs(pos.y)>1.15)continue;
    const d=cam.position.distanceTo({x,y,z});
    const r=min(.113*h,.57*s*h/(p.half*d));
    light(g,w*(.5+.5*pos.x),h*(.5-.5*pos.y),r,.54+.089*sin(9*t+x*33),'#ffad34');
    gleam(g,w*(.5+.5*pos.x),h*(.5-.5*pos.y),r*.087,.38,'#fff8cd');
  }
  if(leg===1)draught(g,w,h,t,true);
  if(leg===2||leg===3){rain(g,w,h,t,leg,flash);lantern(g,front,w,h,t,leg===3)}
  const vignette=g.createRadialGradient(w/2,h*.47,min(w,h)*.16,w/2,h*.5,Math.hypot(w,h)*.57);
  vignette.addColorStop(0,'#25182200');vignette.addColorStop(.6,'#442f2104');vignette.addColorStop(1,'#120e1844');
  g.fillStyle=vignette;g.fillRect(0,0,w,h);
  screen.dataset.progress=p.u.toFixed(3);
 }
 function dispose(){
  releaseWorld();donkey?.dispose();
  cloth.m.dispose();
  bow?.rig.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  for(const map of [ref,letters,marble,wood])map?.dispose();
  r?.dispose();r?.forceContextLoss();r=null;backup=null;hand=null;
 }
 return {draw,dispose};
}
