// Rig in the pixel coordinates of the original 701 x 512 transparent painting.
// A perspective camera sees the same shoulders throughout the stroke. The outer
// vanes trail their roots in depth and the two hindwings beat independently.
import * as T from 'three';
import {paperStage} from './mothCanvas.js';
const {cos,sin,max,min,PI}=Math;
const chest='M235 0H470V144L481 180L434 179L412 213L432 273L450 315L440 342L449 367L431 390L439 411L425 427L434 512H267L279 420L250 386L263 359L254 336L273 305L270 273L285 218L265 180L220 187L231 143Z';
const head='M219 181L226 108L257 80H300L324 97L354 80L397 94L411 80L451 98L488 175L475 192L422 222L349 278L271 207Z';
const fore='M0 121H276L292 190L300 218L277 272Q261 308 231 351Q218 372 185 365Q168 366 140 359Q118 361 87 344Q60 335 41 311L29 304L22 267L14 230L0 227Z';
const hind='M45 284L275 222L292 380L246 477H53Z';
const feeler='M118 0H338V119L266 87L143 75Z';

function patch(image,path,side=1){
 const c=document.createElement('canvas');c.width=701;c.height=512;
 const ctx=c.getContext('2d');
 if(side<0){ctx.translate(701,0);ctx.scale(-1,1)}
 ctx.clip(new Path2D(path));
 if(side<0){ctx.translate(701,0);ctx.scale(-1,1)}
 // The outline and all UVs refer to the design sheet. A smaller packed
 // bitmap must still fill it, even when a browser downsamples the source.
 ctx.drawImage(image,0,0,c.width,c.height);
 const tex=new T.CanvasTexture(c);
 tex.colorSpace=T.SRGBColorSpace;
 return tex;
}
function material(tex){
 return new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,vertexColors:true,forceSinglePass:true});
}
function surface(parent,map,x0,y0,x1,y1,z,n,m,rank){
 const g=new T.PlaneGeometry(x1-x0,y1-y0,n,m);
 const {position:p,uv}=g.attributes;
 const colors=new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3);
 g.setAttribute('color',colors);
 g.translate((x0+x1)*.5-350.5,166-(y0+y1)*.5,z);
 const coords=p.array.slice();
 for(let j=0;j<p.count;j++)uv.setXY(j,(coords[j*3]+350.5)/701,1-(166-coords[j*3+1])/512);
 const obj=new T.Mesh(g,material(map));
 obj.renderOrder=rank;obj.frustumCulled=false;
 parent.add(obj);
 return {obj,p,colors,coords};
}
function eyeTexture(parent){
 const paper=document.createElement('canvas');paper.width=216;paper.height=184;
 const c=paper.getContext('2d'),tex=new T.CanvasTexture(paper);
 tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 const mesh=new T.Mesh(new T.PlaneGeometry(108,92),new T.MeshBasicMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false}));
 mesh.position.set(9,3,10);mesh.renderOrder=9;parent.add(mesh);
 const sphere=c.createRadialGradient(100,105,10,108,90,90);
 sphere.addColorStop(0,'#fff1b5');sphere.addColorStop(.6,'#efb657');sphere.addColorStop(.9,'#aa5821');sphere.addColorStop(1,'#5a291b');
 return (open,look,energy,free)=>{
  c.clearRect(0,0,216,184);
  c.save();c.translate(108,92);c.rotate(-.04);
  c.beginPath();c.ellipse(0,0,85,71,0,0,6.284);c.clip();
  const lid=c.createLinearGradient(0,-70,0,70);
  lid.addColorStop(0,'#603316');lid.addColorStop(.41,'#ac692a');lid.addColorStop(.61,'#432217');lid.addColorStop(1,'#995229');
  c.fillStyle=lid;c.fillRect(-95,-78,190,156);
  c.beginPath();c.moveTo(-85,7);c.bezierCurveTo(-76,5-105*open,76,5-105*open,85,5);c.bezierCurveTo(68,8+92*open,-68,8+92*open,-85,7);
  c.save();c.clip();c.translate(-108,-92);c.fillStyle=sphere;c.fillRect(0,0,216,184);c.restore();
  c.lineWidth=7;c.strokeStyle='#3e1e13';c.stroke();c.clip();
  c.translate(look,-3+free*8);
  const size=33+energy*10+free*6;
  c.beginPath();c.arc(0,0,size+7,0,2*PI);c.fillStyle='#88471d';c.fill();
  for(let i=0;i<52;i++){
   const a=i*2*PI/52;
   c.strokeStyle=i%2?'#dcac53':'#9d5729';c.lineWidth=1.45;
   c.beginPath();c.moveTo(cos(a)*(size-1),sin(a)*(size-1));c.lineTo(cos(a)*(size+8),sin(a)*(size+8+3*sin(i*11)));c.stroke();
  }
  const pupil=c.createRadialGradient(0,-6,3,0,1,size);
  pupil.addColorStop(0,'#110f1b');pupil.addColorStop(.73,'#27131b');pupil.addColorStop(1,'#5a3019');
  c.fillStyle=pupil;c.beginPath();c.arc(0,0,size,0,2*PI);c.fill();
  c.strokeStyle='#ffeab655';c.lineWidth=2;c.beginPath();c.arc(0,0,size-4,.74,1.85);c.stroke();
  c.fillStyle='#fff5d2';c.beginPath();c.arc(-13,-15,9,0,2*PI);c.fill();
  c.fillStyle='#fcd892';c.beginPath();c.arc(14,17,3.8,0,2*PI);c.fill();
  c.restore();tex.needsUpdate=true;
 };
}
export function mothRig(canvas,image){
 let renderer=null,ink=null,width=800,height=450;
 try{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(context){
   renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
   renderer.setClearColor(0,0);renderer.autoClear=true;
  }
 }catch{renderer=null}
 const scene=new T.Scene(),root=new T.Group(),focal=1270;
 const camera=new T.PerspectiveCamera(30,1,10,19000);camera.position.z=focal;
 scene.add(root);
 const parts=[];
 for(const s of [-1,1]){
  // s is the side in camera space, while patch() mirrors the traced contour.
  const range=(a,b)=>s<0?[a,b]:[701-b,701-a];
  const part=(path,a,b,y0,y1,depth,rank)=>{
   const [x0,x1]=range(a,b);
   return surface(root,patch(image,path,-s),x0,y0,x1,y1,depth,20,10,rank);
  };
  parts.push({...part(hind,40,300,212,481,-14,1),s,back:true});
  parts.push({...part(fore,0,310,113,376,-6,2),s,back:false});
  parts.push({...part(feeler,104,342,0,122,2,5),s,antenna:true});
 }
 surface(root,patch(image,chest),218,125,488,512,0,6,9,4);
 surface(root,patch(image,head),208,75,493,280,6,6,4,6);
 const eye=eyeTexture(root);
 function draw(pose){
  const {x,y,h,scale,roll,yaw,fold,beat,phase,open,gaze,force,friend,shade,lag}=pose;
  const d=1/scale;
  root.position.set((x-400)*d,(h/2-y)*d,focal*(1-d));
  root.rotation.set(-.045+beat*.048,yaw,roll);
  for(const {s,p,back,coords,colors,antenna} of parts){
   const shoulder=antenna?34:76;
   const offset=back?.48:0;
   for(let i=0;i<p.count;i++){
    const x0=coords[3*i],y0=coords[3*i+1],z0=coords[3*i+2];
    const span=max(0,s*x0-shoulder),u=span/(antenna?185:274);
    const bend=sin(phase-u*.85-offset+s*.035);
    let light;
    if(antenna){
     p.setXYZ(i,x0+s*(.08*beat-.18*fold)*span,y0+u*(bend*7+lag*26-fold*28),z0+u*(bend*14+lag*21));
     light=1.06;
    }else{
     const angle=fold*(1.24-.13*u)+.12+beat*.28+bend*.215-lag*u*.39;
     const lift=.065+.13*bend+.13*beat-.52*fold+(back?-.065:.08)+.22*lag*(1-u);
     const sweep=span*sin(angle);
     const bow=u*(1-u)*max(0,56+49*beat);
     p.setXYZ(i,x0+s*span*(cos(angle)*cos(lift)-1),
      y0+span*sin(lift)-u*(back?27:10)*fold+bow*.24,
      z0-sweep+bow+u*(y0+105)*.18*bend);
     const glint=1-min(1,Math.abs(u-.58-.48*sin(phase*.67))/.19);
     light=(back?.67:1.05)-.44*fold+(.17+.09*beat)*cos(u*4+phase-offset)+.28*force*(1-u)+glint*glint*.25;
    }
    const v=max(.17,min(1.5,light));
    const rim=(antenna?.16:max(0,(y0+66)/125)*.32+max(0,u-.77)*.66);
    colors.setXYZ(i,v*(1.06+rim),v*(1+.42*rim),v*.98);
   }
   p.needsUpdate=colors.needsUpdate=true;
  }
  for(const obj of root.children)obj.material.color.setRGB(shade*1.08,shade,shade*.95);
  eye(open,gaze,force,friend);
  if(renderer&&!renderer.getContext().isContextLost()){
   try{renderer.render(scene,camera);return null}
   catch{renderer.dispose();renderer=null}
  }
  ink??=paperStage(root,camera);
  return ink.draw(width,height);
 }
 return {
  draw,
  size(w,h,units){
   width=w;height=h;
   renderer?.setSize(w,h,false);camera.aspect=800/units;
   camera.fov=360/PI*Math.atan(units*.5/focal);camera.updateProjectionMatrix();
  },
  dispose(){
   for(const mesh of root.children){mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose()}
   renderer?.dispose();ink=null;
  }
 };
}
