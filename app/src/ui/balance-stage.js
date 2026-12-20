import * as T from 'three';
import {webglSurface} from './webglSurface.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import R from '@dimforge/rapier2d-compat';
let physics;

export async function createBalance(canvas,url,quiet,courtyard=false,useGPU=false,onFailure=()=>{}){
 const [gltf]=await Promise.all([new GLTFLoader().loadAsync(url),physics??=R.init()]);
 const gpu=useGPU?await import('./balance-gpu.js'):null;
 const target=gpu?null:webglSurface(canvas);
 const renderer=gpu?await gpu.init(canvas,onFailure):new T.WebGLRenderer({canvas:target.canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.91;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.6,3.6,1,-3.2,.1,60);
 canvas.dataset.backend=gpu?'webgpu':'webgl2';
 const pm=new (gpu?.PMREMGenerator??T.PMREMGenerator)(renderer),room=new RoomEnvironment();
 const env=pm.fromScene(room,.04);
 scene.environment=env.texture;scene.environmentIntensity=.79;
 room.dispose();pm.dispose();
 const beam=gltf.scene.getObjectByName('Beam'),pillar=gltf.scene.getObjectByName('Pillar'),left=gltf.scene.getObjectByName('Bowl'),right=left.clone();
 scene.add(beam,pillar,left,right);
 const materials=new Set(),geometries=new Set(),metals=new Map();
 scene.traverse(o=>{
   if(!o.isMesh)return;
   geometries.add(o.geometry);materials.add(o.material);
   o.material.side=T.DoubleSide;
   if(o.material.name==='Gold')o.material.color.set(0xefaa53);
   if(o.material.name==='Brass')o.material.color.set(0x995b24);
   if(o.material.name==='Verdigris')o.material.color.set(0x235452);
   if(gpu){
     if(!metals.has(o.material))metals.set(o.material,gpu.metal(o.material));
     o.material=metals.get(o.material);materials.add(o.material);
     return;
   }
   o.material.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec3 vPatina;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPatina=position;');
     shader.fragmentShader='varying vec3 vPatina;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       float stain=sin(vPatina.x*41.+sin(vPatina.y*25.))*cos(vPatina.z*50.+sin(vPatina.y*68.));
       float tooth=fract(sin(dot(floor(vPatina*210.),vec3(17.1,19.3,13.7)))*173.14);
       float fleck=sin(vPatina.z*83.+vPatina.x*60.+tooth*2.2)*cos(vPatina.y*90.-vPatina.x*18.);
       diffuseColor.rgb*=.87+.14*tooth+.17*stain;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.31,.079),smoothstep(.56,.92,stain*.62+fleck*.52)*.43);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.14,.112),smoothstep(.68,1.,stain)*.28);`);
   };
 });
 const key=new T.DirectionalLight(0xffebc8,3.2),rim=new T.DirectionalLight(0xffd69c,3);
 key.position.set(-3,6,5);rim.position.set(3,3,-4);
 scene.add(key,rim,new T.HemisphereLight(0xfff7e4,0xd8a473,.86));
 // Oak counter and contact shadow share the same world coordinates as the foot.
 const wood=gpu?gpu.oak():new T.ShaderMaterial({
   vertexShader:`varying vec3 local;
   void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 local;
   void main(){
     vec2 p=local.xy;
     float stripe=p.y*52.+sin(p.x*1.9+sin(p.y*3.))*1.1+sin(p.y*17.)*.9;
     float grain=sin(stripe)*.1+sin(stripe*3.5)*.06+sin(stripe*.28)*.11;
     vec3 oak=mix(vec3(.08,.032,.019),vec3(.36,.18,.089),.52+grain+.24*sin(.7*p.x+1.5));
     oak*=.38+.62*smoothstep(1.28,2.05,length(p*vec2(.96,1.)));
     oak*=.65+.35*smoothstep(0.,.025,abs(fract(p.y*.52)-.5));
     gl_FragColor=vec4(oak,1.);
     #include <colorspace_fragment>
   }`
 });
 const table=new T.Mesh(new T.PlaneGeometry(30,9),wood);
 table.rotation.x=-Math.PI/2; table.position.set(0,-3,.5);scene.add(table);
 materials.add(wood);geometries.add(table.geometry);
 if(courtyard){
   table.visible=false;
   const shadow=gpu?gpu.shadow():new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.15,.069,.036,(1.-smoothstep(.46,.99,length(v)))*.65);}`
   });
   const foot=new T.Mesh(new T.PlaneGeometry(4.45,3.95),shadow);
   foot.rotation.x=-Math.PI/2;foot.position.set(.18,-3.005,-.05);
   scene.add(foot);materials.add(shadow);geometries.add(foot.geometry);
 }
 const hits=canvas.parentElement?.querySelectorAll('.pan-hit')??[];
 const projected=new T.Vector3();
 const world=new R.World({x:0,y:-25});
 world.timestep=1/90;
 const bar=world.createRigidBody(R.RigidBodyDesc.dynamic().lockTranslations().setAdditionalMassProperties(1,{x:0,y:0},2).setAngularDamping(4.2).setCanSleep(false));
 const pans=[left,right].map((group,i)=>{
   const x=i?2.15:-2.15;
   const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,0).setAdditionalMassProperties(.32,{x:0,y:-1.5},.17).setAngularDamping(2.4).setCanSleep(false));
   world.createImpulseJoint(R.JointData.revolute({x,y:0},{x:0,y:0}),bar,body,true);
   const coins=new T.Group();group.add(coins);
   const geo=new T.BoxGeometry(1.06,.085,.74),mat=new T.MeshStandardMaterial({color:i?0x953e2c:0x216454,roughness:.62});
   const trim=new T.MeshStandardMaterial({color:0xffd687,metalness:.5});
   geometries.add(geo);materials.add(mat);materials.add(trim);
   for(let j=0;j<6;j++){
     const card=new T.Group(),paper=new T.Mesh(geo,mat),edge=new T.Mesh(geo,trim);
     edge.scale.set(1.025,.36,1.03);card.add(paper,edge);
     const inset=new T.Mesh(geo,trim);inset.scale.set(.86,.12,.82);inset.position.y=.04;
     const face=new T.Mesh(geo,mat);face.scale.set(.81,.09,.75);face.position.y=.047;
     const seal=new T.Mesh(geo,trim);seal.scale.set(.12,.11,.17);seal.position.y=.058;seal.rotation.y=Math.PI/4;
     card.add(inset,face,seal);
     card.rotation.y=(j%2?.13:-.08);card.visible=false;
     coins.add(card);
   }
   return {group,body,coins,count:0};
 });
 let raf=0,last=0,remainder=0,until=0,angle=0,frames=0,spent=0,gaveUp=false;
 function paint(now){
   raf=0;
   if(gaveUp)return;
   // Wall-clock frame rate while the scale is moving: a device drawing under
   // 6 frames a second over 2 s gets the engraved scale instead (Balance.tsx).
   if(last&&!quiet){
     frames++;spent+=Math.min(1,(now-last)/1000);
     if(spent>2){if(frames/spent<6){gaveUp=true;onFailure(new Error('balance too slow'));return}frames=spent=0}
   }
   remainder+=Math.min(.055,(now-last)/1000);last=now;
   while(remainder>=world.timestep){
     bar.resetTorques(true);bar.addTorque((angle-bar.rotation())*190,true);
     world.step();remainder-=world.timestep;
   }
   const a=quiet?angle:bar.rotation();
   beam.rotation.z=a;
   pans.forEach(({group,body,coins},i)=>{
     const x=i?2.15:-2.15;
     group.position.set(x*Math.cos(a),x*Math.sin(a),0);
     group.rotation.z=quiet?0:body.rotation();
     coins.children.forEach((card,j)=>{
       const t=quiet?1:Math.max(0,Math.min(1,(now-(card.userData.drop??0))/175));
       card.position.y=-1.66+j*.092+(1-t*t)*.39;
       card.rotation.z=(1-t)*.19;
     });
   });
   try{renderer.render(scene,camera);target?.present()}catch(error){onFailure(error);return}
   canvas.dataset.ready='yes';
   // Project each suspended dish, including its swing, onto the touch layer.
   pans.forEach(({group},i)=>{
     const hit=hits[i];
     if(!hit)return;
     group.localToWorld(projected.set(0,-1.65,0)).project(camera);
     hit.style.left=(50+projected.x*50)+'%';
     hit.style.top=(50-projected.y*50)+'%';
   });
   if(!quiet&&now<until)raf=requestAnimationFrame(paint);
 }
 function wake(){
   const now=performance.now();
   until=now+2900;
   if(!raf){last=now;raf=requestAnimationFrame(paint)}
 }
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;

   renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
   const half=courtyard?Math.max(2.58,4.92*h/w):Math.max(2.12,3.42*h/w);
   hits.forEach(hit=>{hit.style.width=Math.max(46,h/(2*half)*1.95)+'px'});
   camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;
   camera.position.set(.12,1.55,13);camera.lookAt(0,courtyard?-1.06:-1.16,0);camera.updateProjectionMatrix();wake();
 }
 const obs=new ResizeObserver(resize);obs.observe(canvas);resize();
 return {
   set(l,r){
     const next=.177*Math.tanh((l-r)*.65);
     if(!quiet)bar.applyTorqueImpulse((next-angle)*8,true);
     angle=next;
     pans.forEach((pan,i)=>{
       const count=i?r:l;
       if(count!==pan.count&&!quiet)pan.body.applyTorqueImpulse((i?1:-1)*.36,true);
       pan.coins.children.forEach((card,j)=>{
         if(j<count&&!card.visible)card.userData.drop=performance.now();
         card.visible=j<count;
       });
       pan.count=count;
     });
     wake();
   },
   dispose(){obs.disconnect();cancelAnimationFrame(raf);world.free();env.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose()}
 };
}
