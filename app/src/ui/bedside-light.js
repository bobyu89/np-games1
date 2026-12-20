import * as T from 'three';
import {windowLife} from './window-life.js';
import {webglSurface} from './webglSurface.js';

// One arch, multiple ports and times of day. Light and rain are confined to the window in
// the plate's own coordinates. Always position the lamp in front of timber.
// Keep one bedside drawing surface between appointments. In particular,
// WebKit can keep detached contexts in its active budget for several turns.
let spare;
export function bedsideLight(holder,art,port,mode,wet=false){
 const canvas=spare||document.createElement('canvas');
 spare=undefined;
 canvas.style.opacity='0';delete canvas.dataset.lit;
 holder.appendChild(canvas);
 const shore={lin:.437,jian:.454,tong:.454,moth:.427,crab:.416,bird:.461,puffer:.4,otter:.465,mouse:.48,eel:.457};
 const study=mode==='talk'||mode==='hand';
 const wind=['frog','puffer','pu','zhang'].includes(port);
 const overcast=['puffer','moth','mouse','eel'].includes(port);
 const device=matchMedia('(prefers-reduced-motion: reduce)');
 const target=webglSurface(canvas);
 const context=target.canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'});
 if(!context||context.isContextLost())return ()=>canvas.remove();
 // Reused surfaces keep the previous chart's image upload flags. Reset
 // them before Three creates its empty volume textures.
 context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL,false);
 context.pixelStorei(context.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 context.pixelStorei(context.UNPACK_ALIGNMENT,4);
 const renderer=new T.WebGLRenderer({canvas:target.canvas,context,antialias:true,alpha:true,powerPreference:'low-power'});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,1,0,.1,1600);
 camera.position.z=850;
 const size=new T.Vector2(),bounds=new T.Vector3();
 let closed=false,frame=0,elapsed=0,last=0,width=0,height=0,ready=false;
 const app=canvas.closest('#app');
 const tex=new T.TextureLoader().load(art,()=>{if(!closed){ready=true;resize()}});
 tex.colorSpace=T.SRGBColorSpace;
 const clock={value:0};
 const paint=new T.ShaderMaterial({depthWrite:false,depthTest:false,
 uniforms:{art:{value:tex},size:{value:size},bounds:{value:bounds},clock,
  rain:{value:wet?1:overcast ? .78 : (port==='jian'||port==='zhang') ? .36 : 0},
  study:{value:study?1:0},
  current:{value:port==='puffer'?1:port==='mouse'?2:port==='heron'?3:0},
  sea:{value:shore[port]??1},wind:{value:wind?1:0}},
 vertexShader:`varying vec2 pt;
 void main(){pt=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D art;
 uniform float clock,rain,sea,wind,current,study;
 uniform vec2 size;
 uniform vec3 bounds;
 varying vec2 pt;
 float hash(vec2 p){return fract(sin(dot(p,vec2(24.42,62.29)))*3952.76);}
 float shower(vec2 p, float speed) {
   vec2 cell=vec2((p.x+p.y*.136)*109.,p.y*12.-clock*speed);
   vec2 id=floor(cell);
   float phase=hash(id),x=fract(cell.x)-.15-.71*phase;
   return step(.52,phase)*(1.-smoothstep(.0,.07,abs(x)))*smoothstep(.67,.98,fract(cell.y))*phase;
 }
 void main(){
  vec2 p=(pt*size-bounds.xy)/vec2(bounds.z,bounds.z*2./3.);
  float x=p.x,y=p.y;
  float inside=smoothstep(.265,.337,x)*(1.-smoothstep(.69,.76,x));
  inside*=smoothstep(.11,.17,y-.93*pow(abs(x-.52),2.))*(1.-smoothstep(.496,.522,y));
  float water=inside*smoothstep(sea-.013,sea+.008,y);
  float r=sin(107.*y+1.35*clock+sin(47.*x+clock*.59));
  vec2 fleck=vec2(sin(clock*1.6+315.*y),cos(389.*y+x*39.+clock*1.7));
  vec2 uv=vec2(p.x,1.-p.y)+water*fleck*.00105;
  vec3 c=texture2D(art,uv).rgb;
  // Only distant architecture loses fine contrast in a close shot. The
  // near jamb, book, faces, tools and the pendulum keep their brush edges.
  if(study>.5&&inside>.0){
   vec2 d=vec2(.0022,.0033);
   vec3 harbour=(texture2D(art,uv+d).rgb+texture2D(art,uv-d).rgb+
    texture2D(art,uv+vec2(d.x,-d.y)).rgb+texture2D(art,uv+vec2(-d.x,d.y)).rgb)*.25;
   c=mix(c,harbour,.51*inside);
   vec3 air=mix(vec3(.57,.38,.24),vec3(.145,.185,.248),min(1.,rain*1.69));
   c=mix(c,air,.115*inside*(1.-water*.43));
  }
  float sun=exp(-pow(abs(x-.53)*15.,2.));
  float streaks=pow(max(0.,r*.5+.5),8.)*max(0.,fleck.x);
  c+=mix(vec3(1.,.83,.54),vec3(.64,.77,.87),rain)*(.07+.21*sun)*(1.-rain*.54)*water*streaks;
  if(current>.5&&current<1.5){
   // Draw bands of whitecaps on the tidal island around the same vanishing point.
   vec2 foam=(p-vec2(.623,.453))*vec2(1.,2.48);
   float rad=length(foam);
   float angle=atan(foam.y,foam.x+.00001);
   float spray=cos(52.*rad+3.*angle-clock*2.9+sin(103.*y+clock*1.4)*.8);
   c+=vec3(.15,.27,.27)*pow(max(0.,spray),5.)*smoothstep(.031,.084,rad)*(1.-smoothstep(.105,.158,rad))*inside;
  }
  if(current>1.5){
   bool moon=current<2.5;
   vec2 ax=moon ? vec2(.638,.353) : vec2(.354,.308);
   vec2 span=moon ? vec2(.064,.102) : vec2(.026,.081);
   float field=(1.-smoothstep(.4,1.,abs(y-ax.y)/span.y))*(1.-smoothstep(.54,1.,abs(x-ax.x)/span.x));
   float thread=sin(x*899.+sin(clock*1.6+227.*x))+cos(x*448.+29.);
   float sheen=max(0.,sin(y*85.-clock*13.2+thread*3.2)+.5*thread);
   c+=field*vec3(.088,.133,.149)*sheen*inside;
  }
  if(wind>.5){
   float mist=sin(x*23.+y*7.-clock*1.3)+.82*sin(15.*y+9.*x-clock);
   c+=vec3(.057,.075,.085)*inside*pow(max(0.,mist*.5),2.);
  }
  if(rain>.9&&inside>0.){
   c*=mix(vec3(1.),vec3(.56,.69,.81),.64*inside);
   c+=inside*(.19*shower(p,6.4)+.1*shower(p*1.3+.3,5.1))*vec3(.58,.78,.94);
   float g=exp(-pow(length((p-vec2(.91,.339))*vec2(1.4,1.))*8.,2.));
   c+=vec3(.12,.043,.009)*g*(.68+.21*sin(clock*4.3)+.11*cos(clock*11.));
  }
  if(rain<.7){
   float ray=exp(-pow(abs(x+.49*y-.671)*9.,2.))+.38*exp(-pow(abs(x+.49*y-.599)*38.,2.));
   c+=vec3(.044,.029,.012)*ray*(.87+.13*sin(clock*.67))*inside*max(0.,1.-rain*2.);
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
 const artBoard=new T.Mesh(new T.PlaneGeometry(2,2),paint);
 artBoard.frustumCulled=false;artBoard.renderOrder=-5;scene.add(artBoard);
 const metal=new T.MeshStandardMaterial({color:0x996236,metalness:.24,roughness:.48});
 const rim=new T.MeshStandardMaterial({color:0xe7b15c,metalness:.26,roughness:.36});
const amber=new T.MeshPhysicalMaterial({color:0xffb562,emissive:0xff982b,emissiveIntensity:1.18,roughness:.36,transparent:true,opacity:.83});
 const flame=new T.MeshBasicMaterial({color:0xffffd3});
 const lamp=new T.Group();scene.add(lamp);
 function piece(geo,material,x,y,z){
  const m=new T.Mesh(geo,material);m.position.set(x,y,z);lamp.add(m);return m;
 }
 function drum(rt,rb,h,y,mat){piece(new T.CylinderGeometry(rt,rb,h,16),mat,0,y,0)}
 // Patinated cap, pierced rim, link chain and a small lower bead.
 for(let i=0;i<24;i++){
  const link=piece(new T.TorusGeometry(3.6,.79,6,10),metal,0,12.5+i*7.5,0);
  link.scale.set(.73,1.45,1);link.rotation.y=i%2===0?.11:1.4;
 }
 for(const y of [-14,-32])piece(new T.TorusGeometry(y===-14?12.3:11.65,.65,6,24),rim,0,y,0).rotation.x=Math.PI/2;
 piece(new T.SphereGeometry(2.7,10,8),rim,0,-47,0);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  piece(new T.SphereGeometry(.88,8,6),rim,11*Math.cos(a),-8,11*Math.sin(a));
 }
 piece(new T.TorusGeometry(5,1,8,22),rim,0,6,0);
 drum(3,4,4,0,metal);drum(4,16,10,-6,metal);drum(16,16,1.45,-11,rim);
 drum(12.1,10.8,23,-23,amber);drum(13.5,13.5,1.9,-35,rim);
 drum(14,5,6,-39,metal);drum(3.2,1.1,5,-44,rim);
 piece(new T.SphereGeometry(4.7,12,8),flame,0,-25,10).scale.y=1.75;
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  piece(new T.CylinderGeometry(.86,1.14,24,6),metal,12.3*Math.cos(a),-23,12.3*Math.sin(a));
 }
 scene.add(new T.HemisphereLight(0xffebc3,0x926744,1.48));
 const sun=new T.DirectionalLight(0xffebc6,2.34);sun.position.set(-2,4,3);scene.add(sun);
 const glow=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 const pix=new Uint8Array(64*64*4);
 for(let j=0;j<4096;j++){
  const r=Math.hypot(j%64-31.5,Math.floor(j/64)-31.5)/32;
  pix.set([255,131,37,Math.round(130*Math.max(0,1-r)**2.2)],j*4);
 }
 const corona=new T.DataTexture(pix,64,64);corona.magFilter=T.LinearFilter;corona.needsUpdate=true;
 glow.material.map=corona;glow.position.set(0,-24,20);glow.scale.set(144,144,1);lamp.add(glow);
 const dots=new T.BufferGeometry();
 dots.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:42},(_,i)=>.5+.5*Math.sin(i*37.2+Math.cos(i*1.37)*5)),3));
 const specks=new T.Points(dots,new T.ShaderMaterial({uniforms:{clock,size:{value:size}},transparent:true,depthWrite:false,
 vertexShader:`uniform float clock;uniform vec2 size;varying float alpha;
 void main(){
  float u=position.z,phase=clock*(.36+.32*u)+u*41.;
  vec2 p=vec2(.57+.31*(position.x-.5)+.046*sin(phase),.51+.37*position.y+.055*cos(phase));
  alpha=(.125+.11*sin(phase*1.8))*sin(position.y*3.14);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p*size,u*60.,1.);
  gl_PointSize=1.7+u*2.4;
 }`,
 fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(1.,.84,.52,alpha*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));}`}));
 specks.frustumCulled=false;specks.visible=!wet&&!overcast&&port!=='jian';scene.add(specks);
 const life=windowLife(scene,port,corona);
 function render(){
  life(elapsed,bounds,height);
  clock.value=elapsed;const swing=(wind ? .083 : .046)*Math.sin(elapsed*1.45)+.012*Math.sin(elapsed*2.4);
  lamp.rotation.z=swing;lamp.rotation.y=.13*Math.cos(.71*elapsed);
  const anchor=mode==='entry'?(width>height?(height<490?.386:.744):width/height>.68?.595:.704):(port==='lin'?.43:port==='jian'?.56:.48);
  lamp.position.x=width*anchor+Math.sin(swing)*height*.179;
  const lit=wet||overcast?1:.72;
  amber.emissiveIntensity=lit*(.84+.105*Math.sin(elapsed*4.6)+.049*Math.cos(elapsed*9.4));
  glow.material.opacity=lit*(.61+.095*Math.sin(elapsed*3.4)+.047*Math.cos(elapsed*7.2));
  renderer.render(scene,camera);target.present();
 }
 function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight;if(!ready||!width||!height||closed)return;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,1800/Math.max(width,height)));
  renderer.setSize(width,height,false);size.set(width,height);
  camera.right=width;camera.top=height;camera.updateProjectionMatrix();

  const span=Math.max(width,height*1.5);
  bounds.set((width-span)*.5,(height-span/1.5)*(mode==='entry'?.94:.5),span);
  lamp.visible=mode==='entry'||mode==='talk';
  lamp.scale.setScalar(Math.min(1.86,width/490,height/380)*(mode==='entry'?1.22:.82));
  lamp.position.set(width*.55,height*(mode==='entry' ? .808 : .821),96);
  render();canvas.style.opacity='1';canvas.dataset.lit='true';
 }
 function tick(now){
  if(closed||document.hidden)return;
  if(ready&&!app?.hasAttribute('inert')&&now-last>=1000/30-.5){
    elapsed+=last?Math.min(.085,(now-last)/1000):0;last=now;render();
  }
  frame=requestAnimationFrame(tick);
 }
 function visibility(){
  cancelAnimationFrame(frame);last=0;
  if(!device.matches&&!document.hidden&&!closed)frame=requestAnimationFrame(tick);
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 document.addEventListener('visibilitychange',visibility);device.addEventListener('change',visibility);visibility();
 const lose=()=>{canvas.style.opacity='0';cancelAnimationFrame(frame)};
 canvas.addEventListener('webglcontextlost',lose);
 return ()=>{
  closed=true;cancelAnimationFrame(frame);observer.disconnect();
  document.removeEventListener('visibilitychange',visibility);device.removeEventListener('change',visibility);
  canvas.removeEventListener('webglcontextlost',lose);
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  corona.dispose();tex.dispose();
  const lost=context.isContextLost();
  if(!lost)renderer.resetState();
  renderer.dispose();canvas.remove();
  if(!lost&&!spare)spare=canvas;
 };
}
