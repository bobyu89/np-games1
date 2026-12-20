import * as T from 'three';
import {cottage,rocks,market} from './masonry.js';
import {belfry,cargo,cask,glider} from './dockwork.js';
import {grove,vine} from './ornament.js';
import {stonework,rng,mill,pennant,lightStand,cypress} from './scenery.js';
const {PI,sin,cos,abs}=Math;
const timber=0x9c603a,ink=0x623824,bronze=0xd89549,linen=0xffecc1,marine=0x216273;

function skiff(root,mat,x,z,angle,scale,cheap,id){
 const hull=new T.Group();root.add(hull);
 const b=stonework(hull,mat,cheap),{tube,face,cube,cord}=b;
 const point=(u,t,side)=>[side*.89*sin(u*PI)**.62*(.41+.59*t),-.24+t*.91+.34*(2*u-1)**4,(u-.5)*6.3];
 for(const s of [-1,1]){
  for(let i=0;i<15;i++){
   const u=i/15,v=(i+1)/15;
   for(let j=0;j<4;j++){
    let a=j*.25,d=(j+1)*.25;
    face([point(u,a,s),point(v,a,s),point(v,d,s),point(u,d,s)],
      [ink,timber,id%2?marine:0xaf4f2d,0xd7a96b][j],1,null,.31,.21);
   }
   tube(point(u,1,s),point(v,1,s),.056,ink,1,5);
   face([point(u,1,s),point(v,1,s),point(v,1,0),point(u,1,0)],timber,1);
  }
 }
 tube([0,.58,0],[0,6.11,0],.087,ink,1,9,.035);
 tube([-1.62,5.53,0],[1.62,5.53,0],.048,0x774130,1,7);
 for(const s of [-1,1]){
  cord([0,5.97,0],[0,.81,s*3],.14,.021,ink);
  cord([s*1.59,5.5,0],[s*.8,.73,.77],.09,.017,0x723e22);
 }
 for(let i=0;i<4;i++)cube(.17,.65,-1.47+i*.76,1.15,.128,.17,bronze,1);
 const sail=(u,v)=>{
  const lift=sin(PI*v),belly=lift*sin(PI*u);
  return [(u-.5)*(2.85-.54*lift),5.5-3.49*v-.19*sin(PI*u),.08+.31*lift+.58*belly];
 };
 if(id!==3)for(let i=0;i<9;i++)for(let j=0;j<9;j++){
  const u=i/9,v=j/9;
  b.face([sail(u,v),sail(u+1/9,v),sail(u+1/9,v+1/9),sail(u,v+1/9)],j===7||i===1?0xd39d54:i%2?linen:0xeed8b6,3,[-v,-v,-v-.06,-v-.06]);
 }
 b.face([[0,6.09,.01],[1.07,6,.12],[.74,5.84,.09],[0,5.8,.01]],id%2?marine:0xd37132,3,[0,-1,-.9,0]);
 b.finish();
 hull.position.set(x,0,z);hull.scale.setScalar(scale);
 return t=>{
  hull.rotation.set(sin(id+1.67*t)*.027,angle+.052*sin(.65*t+id),.086*cos(t*1.36-id));
  hull.position.y=.084*sin(1.6*t+id);
 };
}

function pier(b,x,z,length,s,lights,evening){
 const {cube,tube,cord}=b;
 const R=rng(Math.round((z+49)*18));
 const planks=[0xaf7648,0xc58f56,0xaa7247,0xcc9658,0xb47952];
 for(let i=0;i<length;i++){
  const Z=z-i*.27;
  cube(x,.48+R()*.01,Z,2.6+.046*R(),.16,.261,planks[i%5],1,.01*sin(i));
 }
 cube(x+s*.94,.285,z-length*.135,.35,.25,length*.27,ink,1);
 let last;
 for(let i=0;i<length;i+=8){
  const X=x-s*1.19,Z=z-.27*i,H=1.02+.19*R();
  tube([X,-.68,Z],[X,H,Z],.175,timber,1,9,.152);
  for(let k=0;k<(b.cheap?1:4);k++)tube([X,H-.26+.039*k,Z],[X,H-.226+.039*k,Z],.169,k%2?bronze:0xd6a060,1,9);
  if(i%24===0){
   lightStand(b,X,H,Z,1.4);
   if(evening)lights.push([X,H+.37,Z,1.02]);
  }
  if(last&&i<length-1)cord([X,H-.19,Z],last,.296,.027,0xbf9253);
  last=[X,H-.19,Z];
  if(length>60&&Z< -8.16&&Z> -12.63)continue;
  if(i%16===0){
    cargo(b,x-.114*s,.572,Z+.132,evening,i/8);
    if(i%32===0&&i>0)cargo(b,x+.57*s,.577,Z-.728,evening,1+i/8);
  }else{
    cask(b,x,.57,Z,.17*i);
    if(i%24===0)cask(b,x+.48*s,.569,Z-.5,.193*i,.84);
  }
 }
}
function platform(root,b,mat,move,cheap,dusk){
 // The nearest headland has a separate silhouette from the distant sky.
 const R=rng(122);
 const sign=dusk?-1:1,X=sign*10.54,Z=-18.6;
 rocks(b,X,Z,dusk);
 for(const side of [-1,1])for(let i=0;i<5;i++){
   const x=X+side*(2.67+i*.538),z=Z-2.18+2.31*R();
   cypress(b,x,2.1,z,2.64+R()*3.16,R);
   grove(b,x,2.03,z+1,.83+R()*.65,R);
 }
 if(!dusk)move.push(mill(root,mat,X,2.45,Z,1.35,-.45,29,cheap));
 else move.push(belfry(root,mat,b,X+3.41,2.31,Z-2.06,R));
 const plan=[[-3.864,-.12,2.23,1.85,3.67],[-2.812,2.683,2.57,2.161,2.235],
  [0,3.566,2.93,2.6,2.851],[2.784,2.43,2.446,2.264,3.48],[4.219,.24,1.94,2.05,2.19]];
 for(const [i,[offset,z,w,d,h]] of plan.entries()){
   cottage(b,X+offset,2.46,Z+z,w,d,h,i,dusk,R);
   if(i%2)vine(b,X+offset-.83,2.66,Z+z+d*.585,1.71,.61,R,true);
 }
}
export function shore(scene,mat,dusk,cheap){
 const b=stonework(scene,mat,cheap),lights=[],movement=[];
 const sign=dusk?-1:1;
 pier(b,-3.51*sign,38,33,-sign,lights,dusk);
 pier(b,3.87*sign,9,88,sign,lights,dusk);
 market(b,3.87*sign,.56,-10.44,sign,dusk,lights);
 pier(b,-3.27*sign,.6,46,-sign,lights,dusk);
 for(const s of [-1,1]){
  const X=sign*(s>0?3.87:-3.27);
  for(let i=0;i<4;i++)b.cube(X,.271+i*.124,-11.8-i*.294,2.36,.274,.29,0x975931,1);
 }
 const x=sign*2.87,z=-3.386;
 b.tube([x,.28,z],[x,6.8,z],.081,ink,1,10,.055);
 pennant(b,x,6.32,z,1.14,2.63,dusk?0xa44438:marine);
 for(const s of [-1,1])b.cord([x,6.41,z],[x+1.5*sign,.74,z+s*3.08],.27,.022,0x98753c);
 platform(scene,b,mat,movement,cheap,dusk);
 b.finish();
 for(let i=0;i<(cheap?2:3);i++)movement.push(glider(scene,mat,cheap,sign,i));
 movement.push(skiff(scene,mat,-5.98*sign,9.1,.42,.81,cheap,1),
   skiff(scene,mat,6.8*sign,23,-.69,1.08,cheap,2),skiff(scene,mat,-8.5*sign,-2,.4,.59,cheap,4),
   skiff(scene,mat,-3.95*sign,18,.24,.85,cheap,3));
 return {lights,tick:t=>{for(const f of movement)f(t)}};
}

// The water mesh reflects the actual quay and passing boats. Distant water
// fades back to the hand-painted horizons, preserving the sunset colours.
export function inlet(world,image,home){
 const reflected=new T.WebGLRenderTarget(364,384);
 const mesh=new T.PlaneGeometry(179,170,126,160).rotateX(-PI/2).translate(0,0,-22);
 const uniforms={
  sky:{value:image},coast:{value:reflected.texture},clock:{value:0},boat:{value:new T.Vector2()},
  dusk:{value:+home},resolution:{value:new T.Vector2()},pace:{value:0}
 };
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,
 vertexShader:`
  varying vec3 point;uniform float clock;
  void main(){
    point=position;
    point.y=.058*sin(point.x*.68+clock*1.83+point.z*1.12)
      +.038*sin(point.z*1.68+point.x*.17-clock*1.43)+.025*sin(point.x*3.+clock*3.2);
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }`,
 fragmentShader:`
  uniform vec2 resolution,boat;
  uniform float clock,dusk,pace;
  uniform sampler2D sky,coast;
  varying vec3 point;
  float hash(vec2 p){
   vec3 s=fract(p.xyx*.1031);
   s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);
  }
  float rand(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  void main(){
   float d=distance(cameraPosition,point);
   vec2 q=point.xz;
   float a=rand(q*vec2(1.38,2.71)+vec2(.21,-.42)*clock)-.5;
   float b=rand(q*vec2(3.6,9.)+vec2(-.23,.91)*clock)-.5;
   float c=rand(q*vec2(11.,19.)+vec2(.62,.78)*clock)-.5;
   vec2 wobble=vec2(b+a,a+.43*b+.23*c);
   vec2 uv=vec2(.47+.39*sin(.19*q.x+.18*a),.119+.076*sin(.47*q.y+.11*a))+vec2(.04,.037)*wobble;
   vec3 lake=texture2D(sky,uv).rgb;
   vec4 refl=texture2D(coast,clamp(vec2(1.,1.)*gl_FragCoord.xy/resolution+vec2(.026,.09)*wobble,0.,1.));
   lake=mix(lake,mix(vec3(.018,.317,.39),vec3(.009,.115,.208),dusk),.19);
   lake=mix(lake,refl.xyz,.56*refl.w);
   vec2 h=q-boat;
   float crest=exp(-abs(abs(h.x)-.37*(h.y+5.9)+a*.26+b*.25)*3.8)*smoothstep(-6.1,-4.,h.y);
   lake=mix(lake,vec3(.96,.97,.9),(.16+.74*pace)*crest*smoothstep(-.28,.41,b+c));
   lake+=vec3(.98,.92,.753)*smoothstep(.53,.92,b+c)*.52;
   gl_FragColor=vec4(lake,1.-smoothstep(36.,91.,d));
   #include <colorspace_fragment>
  }`});
 const sea=new T.Mesh(mesh,mat);sea.frustumCulled=false;sea.renderOrder=12;
 world.add(sea);
 function update(renderer,cam,t,w,h,pace){
   uniforms.clock.value=t;uniforms.boat.value.set(cam.position.x,cam.position.z);
   uniforms.resolution.value.set(w,h);uniforms.pace.value=pace;
   reflected.setSize(Math.ceil(w*.47),Math.ceil(h*.47));
   sea.visible=false;world.scale.y=-1;
   renderer.setRenderTarget(reflected);renderer.render(world,cam);renderer.setRenderTarget(null);
   world.scale.y=1;sea.visible=true;
 }
 return {update,dispose(){reflected.dispose()}};
}
