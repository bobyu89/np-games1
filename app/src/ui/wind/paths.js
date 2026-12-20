import * as T from 'three';
import {arcade,medallion,vine,grove} from './ornament.js';
import {rng,stonework,mill,lightStand,pennant,islandPines} from './scenery.js';
const {sin,cos,PI,abs,max,min,sqrt}=Math;
const TAU=PI*2;
export const trackX=(leg,z)=>leg===1?.98*sin(z*.177)+.41*sin(z*.241):leg===2?.92*sin(z*.184):0;
export const height=(leg,z)=>leg===1?.39*cos(z*.23)+.24*sin(z*.33):leg===2?.75-.52*sin(z*.132):0;
const ash=0xf3e0be,slate=0xa8a3a2,earth=0xb48b62,wood=0x805334,bronze=0xca8d40,cream=0xfff0cb;
function pasture(b,motion,scene,material,cheap){
 const {face,cube,tube,cord}=b;
 const R=rng(165);
 const x0=z=>trackX(1,z);
 const bed=(x,z)=>{
  const d=abs(x-x0(z));
  return height(1,z)+min(1,max(0,(d-1.25)*.48))*(.28+.27*cos(x*.95-z*.46)+.32*sin(z*.41))-.0015*x*x;
 };
 const pick=(u,z)=>[x0(z)+u,bed(x0(z)+u,z),z];
 const at=[-23,-14,-7,-4,-2.4,-1.72,-1.36,-1,-.54,0,.6,1,1.36,1.72,2.4,4,7,14,23];
 for(let j=-40;j<48;j++){
  for(let i=1;i<at.length;i++){
   const u=at[i-1],v=at[i],z=j;
   const path=abs((u+v)/2);
   const rut=.32*R()+.29*cos(.86*z+.84*u);
   const col=path<1.4?(path>.6&&path<1.04?(rut>.31?0xac815e:0xbf9367):rut>.26?0xd4ad79:0xcba16b):
     path<1.7?0xb68848:0xcf9b51;
   face([pick(u,z),pick(v,z),pick(v,z+1),pick(u,z+1)],col,path<1.4?5:6);
  }
 }
 // Wind runs through the field in coherent bands. Each head is attached to
 // its own stalk, whose root stays put as the gust passes.
 const n=cheap?780:27800;
 for(let i=0;i<n;i++){
  const z=R()*63-24,side=i%2?1:-1;
  const x=x0(z)+side*(1.24+R()**1.55*11.2);
  const y=bed(x,z)-.036;
  const h=(.31+R()*.45+.073*sin(2*z+x*3))*min(1,(abs(x-x0(z))-.99)*1.21);
  const lean=R()*.27-.05+.067*cos(z);
  const w=(cheap?.138:.018)+.014*R();
  const ink=[0xf5cb70,0xffdc8e,0xffbc5f,0xe29a3b,0xe2ae53,0xd58b3c][i%6];
  face([[x-w,y,z],[x+w,y,z],[x+lean+w*.4,y+h*.82,z],[x+lean-w*.4,y+h*.82,z]],ink,3,[0,0,.105,.105],.15,.46,[.38,.42,.91,1]);
  if(!cheap){
   const tip=x+lean+.035+.053*sin(i*5.18);
   face([[x+lean-w*.8,y+h*.77,z],[x+lean+w*.89,y+h*.78,z],[tip+w*.39,y+h*.925,z],[tip,y+h,z]],i%3?0xf4d477:0xf8dc9c,3,[.101,.101,.139,.15]);
   if(i%5===0)face([[x+.01,y+h*.29,z],[x-.11,y+h*.67,z],[x+.03,y+h*.42,z]],i%2?0x9e9841:0xc7a043,3,[.06,.13,.058]);
  }
 }
 for(let i=0;i<(cheap?188:1330);i++){
  const z=R()*54-17,d=R()*1.62,x=x0(z)+d*(i%2?1:-1);
  const r=.009+R()**3*(d>1?.12:.054),y=bed(x,z)+.015;
  face([[x-r,y,z-r],[x+r,y,z-.5*r],[x+.55*r,y+r*.44,z+r],[x-r,y,z+.22*r]],i%3?0x986948:0xf3ce8a,2);
  if(d>1.28&&i%3===0){
   const h=.33+R()*.38;
   face([[x,y,z],[x+.018,y,z],[x+.08,y+h,z]],0x556a34,3,[0,0,.11]);
   const color=i%2?0xe04323:cream;
   face([[x+.025,y+h-.031,z],[x+.15,y+h-.046,z],[x+.065,y+h+.067,z]],color,3,[.11,.11,.11]);
  }
 }
 for(const [x,z,s,yaw,id] of [[-5.95,21,1,.36,17],[6.3,6,.96,-.65,68],[-11,-3,.69,.36,39],[9.4,-17,.77,.67,180],[-4.1,-19,.6,.55,852]]){
  motion.push(mill(scene,material,x,bed(x,z),z,s,yaw,id,cheap));
  islandPines(b,R,x*1.42,bed(x,z)-.65,z-2,Math.sign(x));
 }
 for(const side of [-1,1]){
  let last=null;
  for(let i=0;i<=25;i++){
   const z=36-2.12*i;
   if((side<0&&i>=6&&i<=13)||(side>0&&i>=4&&i<=9)){last=null;continue}
   const x=x0(z)+side*(1.72+R()*.26),y=bed(x,z);
   const a=[x+R()*.08,y+1.07,z];
   tube([x,y-.22,z],a,.071,wood,1,6,.062);
   const head=[x,y+.86,z];
   if(last){
    cord(head,last,.21,.021,0xbc8240);
    if(i%3!==0)tube([x,y+.48,z],[last[0],last[1]-.38,last[2]],.033,wood);
   }
   last=head;
  }
 }
 // A working farm entrance along the last bend, with weathered wheel ruts.
 const gate=x0(-4);
 if(!cheap){
  for(let i=0;i<2084;i++){
   const z=R()*42-7,d=.87+R()**.77*.76,x=x0(z)+d*(i%2?1:-1);
   const y=bed(x,z)+.018,r=.015+.055*R(),ink=[0xd4aa61,0xe3b83e,0x8d7831,0xd3a151,0x757440][i%5];
   const dx=R()*.14-.05;
   face([[x-r,y,z],[x+r,y,z],[x+r+dx,y+.008,z+.023],[x+dx,y+.104*R(),z+.068]],ink,7,[0,0,0,.041]);
  }
  for(let j=0;j<75;j++){
    const z=-3+R()*32,s=j%2?1:-1;
    grove(b,x0(z)+s*(1.64+R()*.64),bed(x0(z)+s*1.7,z),z,.14+R()*.25,R,true);
  }
 }
 for(const s of [-1,1]){
  const x=gate+s*1.61;
  cube(x,-.78,-4,.55,2.37,.55,0xdbc590);
  cube(x-.012,1.57,-4,.72,.17,.72,ash);
  cube(x,1.74,-4,.59,.12,.6,0xb47c58);
  lightStand(b,x,1.86,-4);
  medallion(b,x,1.21,-3.711,.167);
  vine(b,x-.34,1.727,-3.62,.737,.61,R);
 }
}

function arches(b,lights){
 const {face,cube,tube,cord,cheap}=b;
 const R=rng(78),x=z=>trackX(2,z),h=z=>height(2,z);
 const pick=(side,z,y)=>[x(z)+side,h(z)+y,z];
 // Perspective stone joints, worn outside corners and low parapets on
 // either side of a winding aqueduct. Lanterns cast local gold on blue stone.
 for(let j=-43;j<35;j++){
  const z=j*1.12;
  for(let i=0;i<3;i++){
   const shift=j%2?.16:0;
   const u=-1.56+i*1.04+(i?shift:0),v=-1.56+(i+1)*1.04+(i<2?shift:0);
   const color=[0x9796a5,0xb6b2b6,0xaca9ae,0x928d98,0xbcb0a9][Math.floor(R()*5)];
   face([pick(u,z,.003),pick(v-.019,z,.003),pick(v-.019,z+1.106,.003),pick(u,z+1.106,.003)],color,9,null,1,1,[.93,1,.91,1]);
  }
  face([pick(-1.6,z,-.028),pick(1.6,z,-.028),pick(1.6,z+1.12,-.028),pick(-1.6,z+1.12,-.028)],0x48475b,2);
  for(const s of [-1,1]){
   const a=s*1.48,c=s*1.71;
   face([pick(a,z,.018),pick(c,z,.018),pick(c,z+1.12,.018),pick(a,z+1.12,.018)],ash,2);
   face([pick(a,z,.06),pick(a,z,.42),pick(a,z+1.116,.42),pick(a,z+1.116,.06)],0xd4c5a7,2);
   face([pick(a,z,.42),pick(c,z,.42),pick(c,z+1.116,.42),pick(a,z+1.116,.42)],0xf3debd,2);
   face([pick(c,z,.42),pick(c,z,-2),pick(c,z+1.12,-2),pick(c,z+1.12,.42)],0x9996a3,2);
   if(j%3===0){
     const X=x(z)+1.53*s,Y=h(z);
     cube(X,Y-.17,z,.43,1.28,.43,0xc4b8a9);cube(X,Y+1.08,z,.54,.103,.54,ash);
     cube(X,Y+.88,z,.48,.071,.48,0xb07537);
     if(j%6===0){lightStand(b,X,Y+1.18,z,1.16);lights.push([X,Y+1.46,z,.59])}
     if(j<28)cord([X,Y+.91,z],pick(s*1.53,z+3.36,.91),.187,.027,earth);
   }
  }
 }
 // Free-standing paired portals cross the optical axis one at a time.
 for(const z of [21,8.3,-5.4,-19.6,-34.8]){
  const X=x(z),Y=h(z);
  for(const s of [-1,1]){
   const center=X+s*1.84;
   tube([center,Y-15,z],[center,Y+2.86,z],.41,0xd2c9c2,2,12,.28);
   for(const [w,y] of [[.77,2.84],[.89,2.97],[1.02,3.11],[.87,.98]]){
    cube(center,Y+y,z,w,.133,w,y===2.97?bronze:ash);
   }
   tube([center,Y+3.18,z],[center,Y+5.83,z],.27,0xebd8b4,2,12,.21);
   pennant(b,center-s*.16,Y+3.22,z+.4,.62,1.52,0x26738a);
   if(!cheap)for(let j=0;j<11;j++){
    const a=j*TAU/11;
    tube([center+.289*sin(a),Y+1.15,z+.289*cos(a)],[center+.248*sin(a),Y+2.79,z+.248*cos(a)],.024,0xcebb99,2,4);
   }
  }
  arcade(b,X,Y+3.17,z,1.56,.55,.74);
  if(!cheap){
   for(const side of [-1,1]){
    const offset=side*1.78;
    vine(b,X+offset-.46,Y+3.23,z+.5,.92,.45,R,false);
    vine(b,X+offset-.45,Y+1.04,z+.45,.8,.45,R,z===8.3);
    medallion(b,X+side*1.48,Y+.71,z+.4,.11);
   }
  }
  cube(X,Y+5.266,z,4.52,.081,.87,0x977955);
  cube(X,Y+5.347,z,4.63,.16,.94,ash);
  for(const side of [-1,1])grove(b,X+side*1.75,Y+5.47,z,.52,R);
  vine(b,X-2.15,Y+5.49,z+.51,4.32,.89,R,true);
 }
}

function basket(group,mat,scene,cheap,lights){
 const basket=new T.Group();scene.add(basket);
 const strings=new T.Group();scene.add(strings);
 const b=stonework(basket,mat,cheap);
 const {tube,cube}=b;
 // The eye and basket share a carriage; the four corner stays pull
 // against an axle above the frame. Posts and platforms stay in world space.
 for(let j=0;j<12;j++)cube(-.99+.18*j,0,0,.175,.12,1.9,j%2?wood:earth,1);
 for(const s of [-1,1]){
  for(const f of [-1,1]){
   cube(.93*s,.1,f*.91,.12,1.03,.126,wood,1);
   tube([.928*s,.98,f*.91],[.49*s,3.85,f*.47],.032,0xb99052,1,9);
   for(let i=0;i<5;i++)tube([.93*s,.83+.02*i,f*.91],[.93*s,.85+.02*i,f*.91],.089,i%2?bronze:0xc09552,1);
  }
  for(let i=0;i<4;i++)cube(s*.93,.16+i*.213,0,.091,.186,1.82,i%2?wood:earth,1);
  cube(.93*s,1,0,.14,.113,1.96,0xc88a45,1);
 }
 // A woven willow guard and an oiled brass compass are always in the
 // same moving frame as the passenger. The lift ropes cross in front.
 cube(0,.26,-1.07,1.9,.28,.1,earth,1);
 cube(0,.866,-1.062,1.95,.104,.144,0x98552d,1);
 cube(0,.942,-1.039,1.96,.035,.11,0xde9d4a,1);
 for(let i=0;i<27;i++){
  const t=i*.069-.902;
  tube([t,.48,-1.064],[t-.016,.88,-1.07],.019,0x714122,1,5);
 }
 if(!cheap)for(let k=0;k<7;k++){
  const P=i=>[i*.069-.89,.495+.049*k,-1.063+.027*cos((i+k)*PI)];
  for(let i=0;i<26;i++)tube(P(i),P(i+1),.028,k%2?0xc58144:0x9e6130,1,6);
 }
 medallion(b,0,.834,-.98,.143);
 for(const s of [-1,1]){
   cube(s*.557,.69,-1.049,.106,.3,.11,wood,1);
   const start=[s*.57,.875,-1.114],end=[s*.258,3.55,-1.31];
   tube(start,end,.022,0xcd9449,1,9);
   for(let i=0;i<7;i++){
     const t=i*.009;
     const p=u=>[s*(.57-.312*u),.875+2.675*u,-1.114-.196*u];
     tube(p(t),p(t+.008),.034,i%2?0x754122:0xb67b42,1,8);
   }
   for(let i=0;i<6;i++)cube(s*(.498+.021*i),.857,-1.067,.018,.133,.181,i%2?0xc58546:0x76472f,1);
 }
 b.finish();
 const ropework=stonework(strings,mat,cheap);
 for(const s of [-1,1]){
  ropework.tube([.53*s,3.75,0],[.57*s,36,0],.032,0x885431);
  group.tube([2.74*s,-2,-2.2],[2.74*s,24,-2.2],.34,slate,2,16,.256);
  for(let j=-1;j<=12;j++){
   const y=j*2;
   group.cube(2.7*s,y,-2.19,.84,.18,.79,j%3?0xe2cba7:bronze);
   if(j%2)lightStand(group,2.56*s,y+.18,-1.94,1.15);
  }
  for(const y of [4.7,10.4,16.3,22.4]){
   const x=1.18*s;
   group.tube([.77*s,y+1,-2.08],[2.7*s,y+1,-2.2],.066,wood);
   pennant(group,x,y+.92,-2.02,.86,2.47);
  }
 }
 ropework.finish();
 // The carriage rises inside three open aqueduct spans. Keep sight of
 // the distant hilltop even when the lip of the stop passes the camera.
 const R=rng(7320);
 for(const side of [-1,1]){
   const x=side*4.18;
   group.tube([x,-11,-10.9],[x,14.05,-10.9],.758,0xb9b3ad,2,18,.54);
   for(let k=0;k<3;k++){
    const y=13.25+k*.234;
    group.cube(x,y,-10.9,1.39+k*.28,.235,1.66+k*.29,k%2?bronze:ash);
   }
   group.tube([x,13.95,-10.94],[x,18.38,-10.94],.28,0xcbb798,2,14);
   for(const h of [4.5,10.1,14.09])pennant(group,x*.85,h,-10.1,.83,2.73);
 }
 arcade(group,0,13.93,-10.94,3.68,.698,1.28,25,true);
 for(let i=0;i<20;i++){
   const x=(i-9.5)*.62,z=-10.9;
   group.cube(x,18.285,z,.61,.19,3.76,i%2?0xd6b894:ash);
   group.cube(x,18.462,z+.15,.626,.185,3.95,0xe2dcca);
   if(i%3===0){
    group.cube(x,18.61,-9.232,.37,.69,.35,ash);
    lightStand(group,x,19.3,-9.232,1.33);
    lights.push([x,19.64,-9.041,.58]);
    grove(group,x-.4,18.61,-9.6,.48,R);
   }
 }
 for(const s of [-1,1]){
   const x=s*2.82;
   group.tube([x,18.53,-11.13],[x,22.45,-11.13],.49,ash,2,15,.337);
   for(let j=0;j<4;j++)group.cube(x,22.16+j*.105,-11.13,.96+.084*j,.106,1.14+.07*j,j%2?ash:bronze);
   pennant(group,x*.79,22.41,-10.48,1.04,2.62);
   medallion(group,x,21.21,-10.72,.268);
   if(!cheap)vine(group,x-.66,22.61,-10.43,1.37,1.15,R,false);
 }
 arcade(group,0,22.54,-11.13,2.43,.741,1.29,19,true);
 vine(group,-5.9,18.64,-8.802,11.64,.99,R,false);
 return (t,u)=>{
  basket.position.y=18.63*u;
  const gust=.16+.84*sin(u*PI);
  basket.rotation.z=gust*(sin(t*1.72)*.06+sin(t*4.53)*.017);
  basket.rotation.x=sin(t*2.67)*.024;
  strings.position.y=basket.position.y;
 };
}

export function buildPath(scene,material,leg,cheap){
 const b=stonework(scene,material,cheap);
 const lights=[],motion=[];
 if(leg===1)pasture(b,motion,scene,material,cheap);
 if(leg===2)arches(b,lights);
 if(leg===3)motion.push(basket(b,material,scene,cheap,lights));
 b.finish();
 return {lights,tick:(t,u)=>{for(const f of motion)f(t,u)}};
}
