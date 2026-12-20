import * as T from 'three';

// Use the coordinates of the painted window, even when the shot crops it.
// The birds, sails and leaves sit behind the real pendulum and below the sill.
const glide=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
function silhouette(vertices,colour){
 const path=new T.Shape(vertices.map(([x,y])=>new T.Vector2(x,y)));
 return new T.Mesh(new T.ShapeGeometry(path),new T.MeshBasicMaterial({
  color:colour,transparent:true,depthWrite:false,side:T.DoubleSide
 }));
}

function harbourFlight(root,region){
 const flock=[];
 for(let i=0;i<4;i++){
  const gull=new T.Group(),pair=[];
  const shade=['jian','bird'].includes(region)?0x393745:0x714632;
  for(const s of [-1,1]){
   const wing=silhouette([[0,1],[4,-4],[8,-6],[14,-5],[19,-1],[13,-2],[7,-1],[1,4]],shade);
   wing.scale.x=s;gull.add(wing);pair.push(wing);
  }
  const body=silhouette([[-5,1],[0,-1],[4,0],[6,2],[3,2],[1,5],[-2,4]],shade);
  gull.add(body);root.add(gull);
  flock.push({gull,pair,body});
 }
 return t=>{
  for(let i=0;i<flock.length;i++){
   const {gull,pair,body}=flock[i],phase=t+.52*i;
   const u=((t+3.75)%16)/10-i*.076;
   const opacity=.78*glide(.05,.28,u)*(1-glide(.78,.97,u));
   gull.visible=opacity>0;
   if(!gull.visible)continue;
   const bank=.11*Math.sin(.95*phase)+.06;
   const pulse=Math.max(0,Math.sin(phase*1.13));
   const flap=.11+.47*pulse*Math.sin(phase*9.4);
   gull.position.set(386+u*782,246-i*11+(i%2)*47+Math.sin(phase*1.5)*11+Math.cos(.64*phase)*23,0);
   gull.rotation.z=bank;
   gull.scale.setScalar(1.01-.116*i+.13*Math.sin(phase*.45));
   body.material.opacity=opacity;
   pair.forEach((w,j)=>{w.rotation.z=flap*(j?-1:1);w.material.opacity=opacity});
  }
 };
}

function sail(root,region){
 const boat=new T.Group();
 const hull=silhouette([[-36,-4],[13,-1],[37,-8],[27,3],[-23,4]],0x493336);
 const mast=silhouette([[-5,0],[-6,-57],[-4,-58],[-2,0]],0x674635);
 const canvas=silhouette([[-2,-55],[6,-48],[16,-34],[24,-11],[13,-14],[0,-11]],0xffecbf);
 const aft=silhouette([[-7,-43],[-9,-15],[-27,-13],[-15,-28]],0xce935d);
 boat.add(hull,mast,canvas,aft);root.add(boat);
 const reflection=silhouette([[-61,0],[-30,-2],[19,1],[8,2],[-13,3],[10,5],[-18,5]],0xfef2c4);
 root.add(reflection);
 const water={lin:475,jian:493,crab:452,bird:494}[region]??474;
 return t=>{
  const u=((t+8.2)%33)/33;
  const opacity=.84*glide(.01,.18,u)*(1-glide(.74,.97,u));
  const x=479+u*633,y=water+1.7*Math.sin(t*2.9)+6*Math.cos(.45*t);
  boat.position.set(x,y,0);boat.rotation.z=.028*Math.sin(t*1.7);
  boat.scale.setScalar(.71+.07*Math.sin(.2*t));
  canvas.scale.x=1+.046*Math.sin(t*2.6);
  reflection.position.set(x-14,y+5,0);
  reflection.scale.x=1+.17*Math.sin(t*4.2);
  reflection.material.opacity=opacity*.69;
  for(const piece of boat.children)piece.material.opacity=opacity;
 };
}

const maple=[[0,10],[-2,5],[-10,4],[-8,2],[-13,-3],[-6,-2],[-6,-6],[-2,-4],[0,-13],[3,-5],[7,-8],[7,-2],[12,-3],[9,3],[11,5],[3,5]];
const petal=[[-8,-3],[-4,-6],[1,-5],[6,-2],[10,5],[6,7],[1,7],[-4,4],[-7,0]];
const straw=[[-11,-1],[2,-3],[12,1],[-1,2]];
const foliage={
 heron:[maple,0xbb3521,0xea6826],otter:[petal,0xffc9d7,0xea8eac],
 frog:[straw,0xffefa3,0xeee6bc],zhang:[straw,0xf6bf51,0xffedaf],newt:[straw,0xffcc61,0xfff7bc],
 tortoise:[straw,0xe7b264,0xffe5a7],squid:[petal,0xc4bd48,0xfbf177]
};
function leaves(root,region){
 const [shape,base,rim]=foliage[region],items=[];
 const quick=shape===straw;
 for(let i=0;i<(quick?10:6);i++){
  const leaf=silhouette(shape,i%2?base:rim);
  root.add(leaf);items.push(leaf);
 }
 return t=>items.forEach((obj,i)=>{
  const u=(t/(quick?3.8+i*.28:6.2+i*.47)+.32+i*.382)%1;
  const twist=i*27+(3.6-i*.106)*t;
  const x=quick?392+768*u:593+178*Math.cos(i*2.7)+310*u+54*Math.sin(twist*.51);
  const y=quick?345+117*Math.sin(i*31)+21*Math.cos(twist*.68):103+445*u+11*Math.cos(twist*1.4);
  obj.position.set(x,y,0);
  obj.rotation.z=quick?.024+Math.sin(twist)*.2:twist*.5;
  obj.rotation.x=twist;
  obj.scale.setScalar((quick?.32:.52)+.074*i);
  obj.material.opacity=.85*glide(.12,.29,u)*(1-glide(.77,.98,u));
 });
}

function wisps(root,region,texture){
 const points=[],sea=region==='mouse'||region==='moth';
 for(let i=0;i<10;i++){
  const p=new T.Sprite(new T.SpriteMaterial({map:texture,color:sea?0xbffbff:0xffbc54,
   blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
  root.add(p);points.push(p);
 }
 return t=>points.forEach((p,i)=>{
  const phase=t*(1.3+i*.09)+i*5.4;
  const x=784+Math.cos(2.9*i)*258+21*Math.sin(.55*phase);
  const y=sea?459+27*Math.cos(i*47)+5*Math.sin(phase):442-218*((t*.073+i*.37)%1);
  p.position.set(x,y,3);
  const flash=Math.pow(.5+.5*Math.cos(phase),2);
  p.material.opacity=.83*flash*(sea?1:Math.sin(((t*.073+i*.37)%1)*Math.PI));
  p.scale.set(32+flash*23,sea?12:46,1);
 });
}

export function windowLife(scene,region,texture){
 const root=new T.Group(),motions=[];
 if(['lin','jian','crab','bird'].includes(region)){
  motions.push(harbourFlight(root,region),sail(root,region));
 }
 if(foliage[region])motions.push(leaves(root,region));
 if(['mouse','eel','squid','moth','tong'].includes(region))motions.push(wisps(root,region,texture));
 scene.add(root);
 return (t,bounds,height)=>{
  const scale=bounds.z/1536;
  root.scale.set(scale,-scale,1);
  root.position.set(bounds.x,height-bounds.y,-90);
  for(const move of motions)move(t);
 };
}
