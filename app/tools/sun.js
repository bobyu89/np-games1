import {coastMaterial,finish,coastMask} from './coastalLight.js';
import {dress} from './shipwright.js';
import {motion,waterHeight} from './swell.js';
import * as T from 'three';
import {Water} from 'three/examples/jsm/objects/Water.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {arrivalScene} from '../src/ui/harbor3d.js';
import {outfit} from '../src/ui/crossing.js';
import {rig} from '../src/ui/voyageDetail.js';
const {sin,cos,PI}=Math, V=(...p)=>new T.Vector3(...p);
let seed=918;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const asset=url=>window.sunLocal?.[url]??url;
const gltf=new GLTFLoader(),tex=new T.TextureLoader();
async function surface(id){
 const [map,normalMap,roughnessMap]=await Promise.all(['Diffuse','nor_gl','Rough'].map(async name=>{
  const m=await tex.loadAsync(asset('/tools/sunrise/'+id+'_'+name+'.jpg'));
  m.wrapS=m.wrapT=T.RepeatWrapping;m.flipY=false;m.anisotropy=8;return m;
 }));
 map.colorSpace=T.SRGBColorSpace;return {map,normalMap,roughnessMap};
}
const [port,pack,lamp,wood,leather,rock,old]=await Promise.all([
 ...['tools/sunrise/harbours','tools/sunrise/satchel','voyage/fogport'].map(async path=>(await gltf.loadAsync(asset('/'+path+'.glb'))).scene),
 ...['rough_wood','brown_leather','marble_cliff_02','wood_table_worn'].map(surface)
]);
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const sunDir=V(-.86,.92,.45).normalize();
function ocean(scene){
 const noise=new T.DataTexture(new Uint8Array(256*256*4).map(()=>rand()*256),256,256);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
 const dome=new T.Mesh(new T.SphereGeometry(480,48,28),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{grain:{value:noise},sun:{value:sunDir}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform sampler2D grain;uniform vec3 sun;
 float fb(vec2 p){float a=.5,n=0.;for(int i=0;i<7;i++){n+=a*texture2D(grain,p/256.).r;p=mat2(1.62,1.22,-1.22,1.62)*p+11.;a*=.5;}return n;}
 void main(){
 vec3 d=normalize(ray);float v=max(d.y,0.);
 float s=max(0.,dot(d,sun));
 vec3 c=mix(vec3(.85,.92,.95),vec3(.045,.36,.73),1.-exp(-v*5.));
 c=mix(c,vec3(.035,.16,.54),smoothstep(.2,1.,v));
 vec2 p=d.xz*3.5/(.055+v);
 float f=fb(p+fb(p*.55)*1.85);
 c=mix(c,mix(vec3(.73,.81,.91),vec3(1.25,1.15,.98),smoothstep(.57,.72,f)),smoothstep(.52,.675,f)*smoothstep(.035,.22,v));
 gl_FragColor=vec4(c+vec3(1.,.85,.55)*(.37*pow(s,7.)+1.6*pow(s,230.)),1.);
 #include <colorspace_fragment>
 }`}));
 scene.add(dome);
 const mesh=new T.PlaneGeometry(1,1,168,248),verts=mesh.attributes.position;
 for(let i=0;i<verts.count;i++){
  const x=2*verts.getX(i),z=2*verts.getY(i);
  verts.setXYZ(i,x*(14+386*x**6),z*(66+334*z**8)+42,0);
 }
 const sea=new Water(mesh,{textureWidth:1024,textureHeight:768,waterNormals:noise,sunDirection:sunDir,waterColor:0x007982,distortionScale:1.2,fog:true});
 sea.rotation.x=-PI/2;scene.add(sea);
 const m=sea.material;
 m.uniforms.tide={value:coastMask(port)};
 m.uniforms.hull={value:new T.Vector3()};m.uniforms.speed={value:0};
 m.vertexShader=m.vertexShader.replace('void main() {',`void main() {
  vec2 waterXZ=vec2(position.x,-position.y);
  vec3 lifted=position+vec3(0.,0.,${waterHeight});
 `).replaceAll('vec4( position, 1.0 )','vec4( lifted, 1.0 )');
 m.fragmentShader='uniform sampler2D tide;uniform vec3 hull;uniform float speed;\n'+m.fragmentShader.replace('vec4 noise = getNoise( worldPosition.xz * size );',`
 vec2 q=worldPosition.xz;
 vec2 uv=q*vec2(.019,.036);
 vec2 r=texture2D(normalSampler,uv+time*vec2(.009,-.022)).rg-.5;
 vec2 b=texture2D(normalSampler,uv*.31+time*.007).rg-.5;
 vec2 a=texture2D(normalSampler,uv*.083+vec2(.001,.004)*time).rg-.5;
 vec4 noise=vec4((r*.064+b*.134+a*.15)*vec2(.59,1.),1.,1.);
 `).replace('float rf0 = 0.3;', 'float rf0=.114;').replace('vec3 outgoingLight = albedo;',`
 float shoal=exp(-distance*.044);
 vec3 outgoingLight=mix(vec3(.008,.203,.285),vec3(.01,.525,.425),shoal)*(.64+.43*b.y)
  +vec3(.016,.055,.061)*(r.x+.55);
 outgoingLight=mix(outgoingLight,reflectionSample,reflectance*.94)+specularLight*.94;
 vec2 st=(q+vec2(96.,170.)+.44*b+.26*r)/vec2(192.,128.);
 float line=texture2D(tide,st).r;
 float surf=smoothstep(.55,.94,line+.49*r.y+.16*b.x+.084*sin(time*2.9+q.x));
 outgoingLight=mix(outgoingLight,vec3(.021,.47,.381),.51*line);
 outgoingLight=mix(outgoingLight,vec3(.86,.94,.88),.87*surf);
 vec2 local=q-hull.xz;
 float edge=abs(local.x)-1.16-.245*local.y;
 float comb=abs(edge-.28+.13*b.y);
 float bow=exp(-abs(edge+.07*r.y)*9.)*smoothstep(-3.4,-1.6,local.y);
 outgoingLight=mix(outgoingLight,vec3(.78,.96,.94),speed*clamp((bow+.43*exp(-comb*7.))*smoothstep(-.31,.38,r.y+b.x),0.,.91));
 float wake=exp(-abs(edge+.12*r.y)*5.2)*smoothstep(-2.5,-.7,local.y);
 outgoingLight=mix(outgoingLight,vec3(.81,.94,.92),speed*wake*smoothstep(-.35,.31,r.x+b.x));
 outgoingLight+=vec3(1.,.94,.77)*pow(max(0.,dot(eyeDirection,reflect(normalize(vec3(.44,-.26,1.)),surfaceNormal))),152.)*smoothstep(.24,.6,r.x+b.y)*1.05;
 outgoingLight*=1.-.34*exp(-max(0.,abs(local.x)-.82)*2.)*exp(-abs(local.y)*.31);
 `);
 return (t,boat,speed)=>{dome.position.copy(boat.position);m.uniforms.time.value=t;m.uniforms.hull.value.copy(boat.position);m.uniforms.speed.value=speed};
}
function voyage({renderer,scene,cam,boat,halo,sun,rim,sky,water}){
 scene.remove(sky,water);scene.add(port);
 scene.fog=new T.FogExp2(0xabcde0,.0067);
 // Sky above, turquoise water below, and the darker boat reflected at grazing angles.
 const horizon=document.createElement('canvas');horizon.width=256;horizon.height=128;
 const h=horizon.getContext('2d'),g=h.createLinearGradient(0,0,0,128);
 for(const [v,col] of [[0,'#5d94d9'],[.41,'#d1ecff'],[.49,'#fff6d5'],[.51,'#22474f'],[.62,'#268588'],[.69,'#50311f'],[1,'#170e09']])g.addColorStop(v,col);
 h.fillStyle=g;h.fillRect(0,0,256,128);
 h.fillStyle='#fff7da';h.fillRect(28,18,13,35);
 scene.environment=new T.CanvasTexture(horizon);scene.environment.mapping=T.EquirectangularReflectionMapping;
 scene.environment.colorSpace=T.SRGBColorSpace;scene.environmentIntensity=.41;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;sun.shadow.bias=-.00022;
 Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:58});sun.shadow.camera.updateProjectionMatrix();
 scene.add(sun.target);sun.color.set(0xffe2b0);sun.intensity=2.82;rim.intensity=.37;
 scene.children.filter(a=>a.isHemisphereLight).forEach(a=>{a.intensity=1.68;a.color.set(0xe0eeff);a.groundColor.set(0xb7a584)});
 const detail=outfit(boat,scene,rand,.24,wood.map);
 scene.children.filter(a=>a.isDirectionalLight&&a!==sun&&a!==rim).forEach(a=>a.intensity=.15);
 const point=new T.PointLight(0xff9729,.17,2.3),shine=halo(0xffb958,.66,boat,.042);
 lamp.traverse(o=>{if(o.material?.emissive)o.material.emissiveIntensity*=.08});
 const swing=rig(boat,scene,wood.map,rand,lamp,shine,point,.25,0,pack);
 function coat(obj,pbr,color,k=.65){
  const m=obj.material;Object.assign(m,pbr);m.color.set(color);m.normalScale.set(k,k);m.roughness=.91;m.bumpMap=null;
  m.onBeforeCompile=()=>{};
 }
 boat.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.receiveShadow=true;
  const m=o.material;
  if(m.color?.getHex()===0x095253){coat(o,wood,0x54a8a0,.8);m.side=T.DoubleSide}
  if(m.map===wood.map&&m.color.getHex()!==0x54a8a0){
   const plank=o.geometry.parameters?.width===.139||o.geometry.attributes.position.count>140&&o.position.y===.532;
   if(plank||o.position.y===.532){
    const {position:p,uv}=o.geometry.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.88+.61+o.position.x*1.7,p.getZ(i)*.54+o.position.x*.83);
    coat(o,wood,0xf6b68a,.91);
   }else coat(o,old,0xd8af8c,.75);
  }
 });
 for(const root of [pack,port])root.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.receiveShadow=true;
  const m=o.material;
  coastMaterial(o,rock);
  if(m.name==='Cord')coat(o,wood,0xffe5bb,.65);
  if(m.name==='Shutters'||m.name==='Clay'){
   const tile=m.name==='Clay';
   m.onBeforeCompile=s=>{
    s.uniforms.stain={value:wood.map};
    s.vertexShader='varying vec3 blockPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nblockPos=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='uniform sampler2D stain;varying vec3 blockPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 plankUV=vec2(blockPos.x+blockPos.z,blockPos.y);
     float chip=texture2D(stain,plankUV*vec2(.94,.42)).r;
     float exposed=1.-smoothstep(.025,.088,abs(blockPos.y-1.667));
     diffuseColor.rgb*=.68+chip*1.53;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.205,.081),smoothstep(.338,.45,chip+exposed*.162)*${tile?'.15':'.76'});
    `);
   };
   m.customProgramCacheKey=()=>tile?'roof':'paint';
  }
  if(['Chalk','Limestone'].includes(m.name)){
   m.onBeforeCompile=s=>{
    s.uniforms.oxide={value:rock.map};
    s.vertexShader='varying vec3 world;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworld=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='uniform sampler2D oxide; varying vec3 world;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float lime=texture2D(oxide,vec2(world.x+world.z,world.y)*.24).r;
     diffuseColor.rgb*=.82+lime*.41;
    `);
   };
  }
  if(m.name==='Pier'||m.name==='Tar')coat(o,wood,m.name==='Pier'?0xedc097:0x885a42);
  if(['Hide','Trim','Belt'].includes(m.name))coat(o,leather,m.name==='Hide'?0xffe3c2:m.name==='Trim'?0xae7751:0xffc58b,.82);
  if(m.name==='Belt'||m.name==='Hide')m.side=T.DoubleSide;
  if(m.name==="Hide"||m.name==="Belt"){
   m.color.multiplyScalar(1.68);
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float scuff=texture2D(map,vMapUv*2.31).r;
     float lip=smoothstep(.176,.24,abs(vMapUv.x));
     outgoingLight*=.82+.28*lip+scuff*4.;
     #include <opaque_fragment>`)};
  }
 });
 dress(boat,wood,old,rand);
 pack.scale.setScalar(.91);
 const oceanFrame=ocean(scene);
 const sample=motion(),resolve=finish(renderer);
 cam.far=650;
 function frame(t,width,height){
  if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
  const response=sample(t),{x,y,z,turn,bank,pitch,speed,progress,head,billow}=response;
  boat.position.set(x,y,z);
  boat.rotation.set(pitch,turn,bank,'YXZ');
  sun.target.position.set(x,0,z-3);sun.position.copy(sun.target.position).addScaledVector(sunDir,29);
  cam.aspect=width/height;const tall=cam.aspect<1;
  cam.fov=(tall?94:70)+4*speed;cam.updateProjectionMatrix();
  const depart=1-smooth(.1,3.15,t),arrive=smooth(9,12.65,t),glance=smooth(2,4.15,t)*(1-smooth(4.15,6.54,t));
  cam.position.set(.032*sin(t*1.3)-.11*depart+.21*arrive,1.63+.055*speed-.11*glance,-.60-.09*speed);
  cam.position.applyEuler(boat.rotation).add(boat.position);
  cam.rotation.set(-.12-.171*glance+.096*depart-.046*arrive+boat.rotation.x*.62,turn+.71*depart-.54*arrive+.02*sin(t*.82)-.077*smooth(3,5.8,t)*(1-smooth(7,9,t)),head,'YXZ');
  detail(t,cam.aspect,billow);swing(t,cam.aspect,progress,null,response);oceanFrame(t,boat,speed);
  resolve(scene,cam,width,height);
 }
 return frame;
}
const canvas=document.querySelector('canvas');
const draw=arrivalScene(canvas,null,null,{voyage});
window.renderGale=t=>draw(t,innerWidth,innerHeight);
window.renderGale(0);
if(!location.search){
 const audio=new Audio(asset('/tools/sunrise/breeze.mp3'));
 const play=document.createElement('button');
 play.style.cssText='position:fixed;bottom:6vh;left:50%;transform:translateX(-50%);padding:12px 28px;background:#132d2af2;color:#ffe9b7;font:18px serif;border:1px solid #e1b261;border-radius:7px;cursor:pointer';
 play.textContent='解纜出航';document.body.append(play);
 function tick(){
  window.renderGale(audio.currentTime);
  if(!audio.paused)requestAnimationFrame(tick);
 }
 play.onclick=()=>audio.play();
 audio.onplay=()=>{play.hidden=true;requestAnimationFrame(tick)};
 audio.onpause=()=>{play.hidden=false;play.textContent=audio.ended?'再次出航':'繼續航行'};
 canvas.onclick=()=>audio.paused?audio.play():audio.pause();
 window.onresize=()=>window.renderGale(audio.currentTime);
 document.onvisibilitychange=()=>{if(document.hidden)audio.pause()};
}
