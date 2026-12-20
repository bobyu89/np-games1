import * as T from 'three';
import {paperStage} from '../mothCanvas.js';
const {sin,cos,PI,max,min,hypot,sqrt}=Math;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const focus=1620;
const CHIN=224;
// A physical relief, in the original 634 × 512 design coordinates. Cast the
// painted UVs onto the ribbed throat, brow, haunches and two ocular domes from
// the resting camera. Toe pads stay on the platform through the pressure cycle.
function shape(u,v){
 const dx=(u-364)/191;
 const rim=Math.min(1,Math.abs(dx));
 const q=v-49*dx*dx+11*dx;
 const muscle=smooth(64,176,q)*(1-smooth(334,445,q))*(1-smooth(.66,1.12,rim));
 const bands=(q-202)*PI*2/98;
 const dome=sqrt(max(0,1-dx*dx-((q-241)/249)**2));
 const brow=sqrt(max(0,1-((u-337)/200)**2-((v-166)/153)**2));
 const knee=Math.max(0,1-Math.min(((u-70)/110)**2+((v-357)/108)**2,((u-570)/98)**2+((v-354)/112)**2));
 const feet=1-smooth(380,471,v);
 const arch=1-smooth(161,423,v);
 const z=feet*max(knee*79,brow*106,dome*(133+19*muscle*cos(bands)));
 return {u,v,z,arch,knee,feet,muscle,dome,bands};
}
function plane(root,canvas,columns,rows,ratio,rank,box){
 const tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;
 if(rank){tex.generateMipmaps=false;tex.minFilter=T.LinearFilter}
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,vertexColors:!rank,forceSinglePass:true});
 const geometry=new T.PlaneGeometry(1,1,columns,rows);
 const p=geometry.attributes.position;
 const uv=geometry.attributes.uv;
 let colors=null;
 if(!rank){
  colors=new T.BufferAttribute(new Float32Array(p.count*3).fill(1),3);
  geometry.setAttribute('color',colors);
 }
 const points=[];
 for(let i=0;i<p.count;i++){
  const u=uv.getX(i),v=1-uv.getY(i);
  const pt=shape(box[0]+box[2]*u,box[1]+box[3]*v);
  if(rank)pt.z+=ratio*sqrt(max(0,1-((u-.5)*2)**2-((v-.5)*2)**2));
  points.push(pt);
 }
 const obj=new T.Mesh(geometry,m);
 obj.renderOrder=rank;obj.frustumCulled=false;
 root.add(obj);
 return {points,p,colors,tex,rank};
}

function eye(canvas,open,gaze,far){
 const c=canvas.getContext('2d');
 c.clearRect(0,0,canvas.width,canvas.height);
 c.save();c.translate(72,72);c.rotate(far?.79:-.51);
 c.beginPath();c.ellipse(0,0,58,46,0,0,2*PI);c.clip();
 const eyelid=c.createLinearGradient(0,-45,0,47);
 eyelid.addColorStop(0,'#494d31');eyelid.addColorStop(.55,'#7f8654');eyelid.addColorStop(1,'#bda05a');
 c.fillStyle=eyelid;c.fillRect(-72,-72,144,144);
 for(let i=0;i<55;i++){
  c.fillStyle=i%2?'#ae934f':'#73734a';
  c.beginPath();c.arc(sin(76*i)*58,cos(i*42)*43,1.4+sin(i*82),0,2*PI);c.fill();
 }
 const width=45*open;
 c.beginPath();c.ellipse(0,0,59,.34+width,0,0,2*PI);
 c.lineWidth=3.1;c.strokeStyle='#523014';c.stroke();c.clip();
 const shell=c.createRadialGradient(12,-12,1,0,0,60);
 shell.addColorStop(0,'#fff4cd');shell.addColorStop(.7,'#f2d59d');shell.addColorStop(1,'#ae6832');
 c.fillStyle=shell;c.fillRect(-70,-70,140,140);
 c.rotate(far?-.79:.51);c.translate(-13+gaze*(far?15:24),7);
 const iris=c.createRadialGradient(-6,12,0,-2,0,26);
 iris.addColorStop(0,'#673e1d');iris.addColorStop(.8,'#20150f');iris.addColorStop(1,'#120e0b');
 c.fillStyle=iris;c.beginPath();c.arc(0,0,22.5,0,2*PI);c.fill();
 c.fillStyle='#fff5cc';c.beginPath();c.arc(7,-11,4.8,0,2*PI);c.fill();
 c.fillStyle='#b4875e';c.beginPath();c.arc(-7,11,1.9,0,2*PI);c.fill();c.restore();
}
const sheet=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el};
export function bellows(image){
 const canvas=sheet(1,1),scene=new T.Scene(),root=new T.Group();
 const camera=new T.PerspectiveCamera(360/PI*Math.atan(337.5/focus),1200/675,1,5000);
 camera.position.z=focus;scene.add(root);
 const painting=sheet(634,512);
 painting.getContext('2d').drawImage(image,0,0,634,512);
 const parts=[plane(root,painting,82,72,0,0,[0,0,634,512]),
   plane(root,sheet(144,144),14,14,12,1,[216,9,88,91]),
   plane(root,sheet(144,144),14,14,9,2,[391,5,62,72])];
 let renderer,software;
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(context)try{renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})}catch{}
 function draw(g,width,height,pose){
  const {t,x,bottom,scale,twist,turn,charge,compression,shudder,closed,shade}=pose;
  const originX=786-600;
  const originY=337.5-493;
  const d=1/scale;
  root.position.set((x-600)*d,(337.5-bottom)*d,focus*(1-d));
  root.rotation.set(.037*compression,turn,twist);
  for(const part of parts){
   const {points,p,colors,rank,tex}=part;
   if(rank){
    eye(tex.image,1-closed,.22*sin(1.48*t)+.34*sin(t*.26+.36)+shudder*.7,rank===2);tex.needsUpdate=true;
   }
   let i=0;
   for(const {u,v,z,arch,knee,feet,muscle,dome,bands} of points){
    const q=1-z/focus;
    const pressure=dome*muscle;
    const rib=cos(bands)*pressure;
    // Inhalation opens the ribs, shifts the head back and loads the knees.
    // Air leaves from the upper lips first. The lowest rib is the last to settle.
    const air=charge+.067*shudder*sin(t*32+v*.026);
    const spread=feet*(air*muscle*9+compression*knee*12);
    const X=(u-317)*q-originX*z/focus+spread*(u-333)/202+arch*shudder*11;
    const Y=(480-v)*q-originY*z/focus+(21*air-67*compression)*arch+
      (CHIN-v)*pressure*(air*.057-.091*compression)+sin(bands)*pressure*air*3.7-knee*compression*14;
    const Z=z+pressure*air*(58+20*rimLight(bands))+knee*compression*8-arch*air*22;
    p.setXYZ(i,X,Y,Z);
    if(colors){
     const light=shade*(1+rib*(.092+air*.18)+arch*.035)+.10*shudder;
     colors.setXYZ(i,light*1.028,light,light*.972);
    }
    i++;
   }
   p.needsUpdate=true;if(colors)colors.needsUpdate=true;
  }
  if(renderer&&!context?.isContextLost()){
   try{
    if(width!==canvas.width||height!==canvas.height)renderer.setSize(width,height,false);
    renderer.render(scene,camera);g.drawImage(canvas,0,0,1200,675);
    return 'webgl';
   }catch{renderer.dispose();renderer=null}
  }
  software??=paperStage(root,camera);
  g.drawImage(software.draw(width,height),0,0,1200,675);
  return 'software';
 }
 return {draw,dispose(){
  for(const obj of root.children){obj.geometry.dispose();obj.material.map.dispose();obj.material.dispose()}
  renderer?.dispose();software=null;
 }};
}
function rimLight(radians){return .5+.5*cos(radians)}
