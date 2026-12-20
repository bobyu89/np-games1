import {morning} from './morning.js';
import {details} from './detail.js';
import * as T from 'three';
const {sin,cos,PI,pow}=Math;
const V=(...a)=>new T.Vector3(...a);
export async function buildTown(parent,paint,renderer,landing=false){
 const maps=window.isleMaps||['rough_wood','marble_cliff_02'].map(n=>'../sunrise/'+n+'_Diffuse.jpg');
 const [wood,rockMap]=await Promise.all(maps.map(async url=>{
  const map=await new T.TextureLoader().loadAsync(url);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
 }));
 const sun=new T.OrthographicCamera(-71,71,72,-72,.1,270);
 sun.position.set(-87,94,121);sun.lookAt(0,0,32);sun.updateMatrixWorld();
 const shadow=new T.WebGLRenderTarget(4096,4096,{depthTexture:new T.DepthTexture(4096,4096)});
 const sunlight=new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);

 let seed=342;
 const R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 // All buildings and both shores share an atlas of small material swatches.
 // Coordinates are in half-resolution design units, starting at top left.
 const stone=[562,245,581,273],chalk=[185,142,199,161],gold=[471,406,484,417],
 timber=[563,280,578,308],deck=[572,276,649,281],tile=[294,119,318,128],
 canvas=[431,164,484,183],shade=[356,134,368,154],leaves=[510,42,542,62],
 bloom=[223,156,269,181],rope=[756,274,761,281],slate=[651,197,669,208];
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{atlas:{value:paint},clock:{value:0},bark:{value:wood},limestone:{value:rockMap},shadowMap:{value:shadow.depthTexture},sun:{value:sunlight}},
 vertexShader:`
 attribute vec3 tint;
 attribute float gust,kind; varying float surface;
 varying vec3 light,wp;
 varying vec2 st;
 uniform float clock;
 void main(){
  vec3 p=position;
  if(gust<0.){
   float phase=floor(-gust)*.71;
   float weight=fract(-gust)*1.12;
   float nod=sin(phase+clock*1.86)+.48*sin(phase+clock*3.);
   p.z+=weight*.051*nod;
   p.y-=weight*.029*nod;
   p.x+=weight*.044*sin(phase+clock*1.45);
  }else{
   p.y+=gust*sin(clock*2.4+p.x*2.+p.z*.9);
  }
  surface=kind;wp=(modelMatrix*vec4(p,1.)).xyz;st=uv;light=tint;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
 fragmentShader:`
 uniform sampler2D atlas,bark,limestone,shadowMap;
 uniform mat4 sun;
 varying float surface;
 float shadeAt(vec3 p){
  vec3 q=(sun*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(q.xy-.5),vec2(.497))))return 1.;
  float vis=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
    vis+=step(q.z-.00042,texture2D(shadowMap,q.xy+vec2(i,j)*.00034).x);
  return vis/9.;
 }
 varying vec3 light,wp;
 varying vec2 st;
 void main(){
  vec3 col=texture2D(atlas,st).rgb*light;
  float h=abs(wp.y);
  float dist=length(wp-cameraPosition);
  float fleck=texture2D(atlas,vec2(.26,.42)+.038*fract(vec2(wp.x+wp.z,wp.y-wp.z*.32)*.61)).r;
  vec3 pos=vec3(wp.x,h,wp.z);
  vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
  vec3 N=abs(normal);N*=N;N/=max(.001,N.x+N.y+N.z);
  float sunlit=shadeAt(pos);
  vec2 uv=vec2(pos.x+pos.z,pos.y);
  vec2 face=N.y>.55?pos.xz:uv;
  vec3 dust=texture2D(limestone,face*.62).rgb;
  if(surface>.5&&surface<1.5){
    vec3 vein=texture2D(limestone,pos.yz*.183).rgb*N.x+texture2D(limestone,pos.xz*.183).rgb*N.y+texture2D(limestone,pos.xy*.183).rgb*N.z;
    float l=dot(col,vec3(.26,.55,.19));
    float slope=.72+.58*abs(dot(normal,normalize(vec3(-.75,1.,.46))));
    float bedding=pos.y*.92-pos.x*.48+pos.z*.19+vein.g*.71+.17*dust.g;
    float split=abs(fract(bedding)-.5);
    float layer=smoothstep(.02,.11,split);
    vec3 lime=mix(vec3(.317,.241,.198),vec3(.79,.625,.456),smoothstep(.27,.71,vein.r+.08*sin(pos.x*1.32)));
    col=mix(lime,col,.28)*pow(vein*1.95,vec3(2.15))*slope*(.54+.46*layer);
    col*=.52+.39*light;
    float patchiness=texture2D(limestone,pos.xz*.055).r;
    col*=mix(vec3(.53,.69,.74),vec3(1.31,1.26,1.16),smoothstep(.28,.67,patchiness));
    col=mix(col,vec3(.098,.137,.047)*dust.r, .71*smoothstep(.537,.65,patchiness+.161*(dust.r-.51))*N.y);
    col=mix(col,vec3(dot(col,vec3(.28,.57,.15))),.26);
    col=mix(col,vec3(.058,.105,.034),.58*(1.-smoothstep(.09,.69,h+dust.r*.67-.29)));
    col*=vec3(.69,.873,1.05)*(.57+.82*dust.r);
    col*=mix(vec3(.37,.43,.41),vec3(1.),smoothstep(.2,1.75,h+.75*(dust.r-.5)));
  }else if(surface>1.5&&surface<2.5){
    vec2 cell=face*vec2(1.46,2.68);
    cell.x+=.5*floor(cell.y)+.148*dust.b+.146*sin(floor(cell.y)*72.);
    cell.y+=.158*dust.r+.039*sin(face.x*3.4);
    vec2 edge=abs(fract(cell)-.5);
    float seam=smoothstep(.424,.495,max(edge.x,edge.y));
    float block=fract(sin(dot(floor(cell),vec2(5.1,27.1)))*831.);
    col=vec3(.88,.66,.435)*(.77+.33*block-.54*seam)*(.24+1.42*dust.r)*light;
    col+=vec3(.123,.11,.085)*smoothstep(.4,.485,fract(cell.y)-.5);
  }else if(surface>2.5&&surface<3.5){
    vec2 plan=N.y>.5?pos.zx:uv;
    vec3 grain=texture2D(bark,plan*vec2(.65,.31)).rgb;
    col=pow(grain,vec3(2.2))*vec3(1.63,1.17,.84)*light;
  }else if(surface>3.5&&surface<4.5){
    col=vec3(.19,.23,.065)*light*pow(1.95*dust.r,3.3);
  }else if(surface>4.5&&surface<5.5){
    col=vec3(.51,.041,.158)*light*pow(2.*dust.r,2.25);
  }else if(surface>6.5){
    col=light*(.73+.53*dust.r);
    if(surface>7.5){
     vec2 tip=(st-.5)*2.;
     float alpha=dot(tip,tip)+.63*sin(tip.x*16.)*sin(tip.y*19.);
     if(alpha>.76+.28*dust.r)discard;
     col*=.57+1.03*dust.r;
    }
  }else if(surface>5.5){
    vec3 stain=texture2D(limestone,face*.124).rgb;
    col=vec3(.934,.77,.573)*light*(.46+.84*dust.r+.27*stain.g);
    col*=mix(vec3(.58,.45,.38),vec3(1.),smoothstep(.21,.365,stain.g+.15*(dust.r-.52)));
  }
  col*=mix(vec3(.329,.382,.525),vec3(1.11,1.04,.97),sunlit);
  col*=.82+.52*fleck;
  col+=vec3(.016,.023,.042)*(.78-min(.78,col.r));
  col*=mix(vec3(.38,.61,.61),vec3(1.),smoothstep(0.,.88,h));
  if(surface>1.5&&surface<3.5){
    float wet=1.-smoothstep(.18,.87,h+(dust.r-.5)*.76);
    col=mix(col,vec3(.065,.095,.062)*(.41+dust.r),wet*.85);
  }
  col=mix(col,vec3(.525,.709,.888),1.-exp(-.00121*dist-.000026*dist*dist));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`});
 let points=[],uv=[],tints=[],gust=[],kinds=[],indices=[];
 function flush(){
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',points,3],['uv',uv,2],['tint',tints,3],['gust',gust,1],['kind',kinds,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(indices);const obj=new T.Mesh(g,mat);parent.add(obj);
  points=[];uv=[];tints=[];gust=[];kinds=[];indices=[];return obj;
 }
 const mul=(a,b)=>Array.isArray(a)?a.map(x=>x*b):a*b;
 let actor=null;
 function pose(y,index){actor=index?{y,index}:null}
 function patch(m,n,fn,tex,col=1){
  for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
   const u=i/m,v=j/n,k=points.length/3;
   const [x,y,z,s=u,t=v,b=1,w=0]=fn(u,v,i,j);
   kinds.push(tex===leaf?8:tex===pigment?7:rocks.includes(tex)?1:tex===stone?2:tex===timber||tex===deck?3:tex===leaves?4:tex===bloom?5:tex===chalk?6:0);points.push(x,y,z);gust.push(actor?-(actor.index+.87*T.MathUtils.smoothstep(y-actor.y,.64,1.68)):w);
   uv.push((tex[0]+(tex[2]-tex[0])*s)/836,1-(tex[1]+(tex[3]-tex[1])*t)/470.5);
   tints.push(...(Array.isArray(col)?col.map(a=>a*b):[col*b,col*b,col*b]));
   if(i&&j)indices.push(k-m-2,k-1,k,k,k-m-1,k-m-2);
  }
 }
 function quad(a,b,c,d,tex,col=1){
  patch(1,1,(u,v)=>v?u?c:d:u?b:a,tex,col);
 }
 function box(x,y,z,w,h,d,tex=chalk,c=1){
  const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,t=y+h;
  quad([l,t,f],[r,t,f],[r,y,f],[l,y,f],tex,c);
  quad([r,t,b],[l,t,b],[l,y,b],[r,y,b],tex,mul(c,.68));
  quad([l,t,b],[l,t,f],[l,y,f],[l,y,b],tex,mul(c,1.12));
  quad([r,t,f],[r,t,b],[r,y,b],[r,y,f],tex,mul(c,.56));
  quad([l,t,b],[r,t,b],[r,t,f],[l,t,f],tex,mul(c,1.3));
  quad([l,y,f],[r,y,f],[r,y,b],[l,y,b],tex,mul(c,.39));
 }
 function post(x,y,z,r,h,tex=timber,c=1,rt=r,n=10){
  patch(n,1,(u,v)=>{
   const a=u*PI*2,q=v?r:rt;
   return [x+q*sin(a),y+h*(1-v),z+q*cos(a),u,v,.81+.35*cos(a+.9)-.13*v];
  },tex,c);
  patch(n,1,(u,v)=>[x+rt*sin(2*PI*u)*v,y+h,z+rt*cos(2*PI*u)*v,.5+.48*sin(u*PI*2)*v,.5+.48*cos(u*PI*2)*v],tex,mul(c,1.29));
 }
 function cord(a,b,sag,r,tex=rope,c=1){
  const axis=V(...b).sub(V(...a)).normalize(),p=axis.clone().cross(V(0,1,0)).normalize(),q=p.clone().cross(axis);
  patch(sag?14:1,6,(u,v)=>{const f=V(...a).lerp(V(...b),u).addScaledVector(p,r*cos(v*2*PI)).addScaledVector(q,r*sin(v*2*PI));return [f.x,f.y-sag*4*u*(1-u),f.z,u,v,.85+.38*sin(v*PI*2)]},tex,c);
 }
 // Warped mesh clusters: limestone strata, crowns, shrubs and trailing flowers.
 function clump(x,y,z,w,h,d,tex,c,rough=.18,n=9){
  const phase=R()*40;
  patch(2*n,n,(u,v,i,j)=>{
   const a=2*PI*u,lat=PI*v,rad=pow(Math.max(0,sin(lat)),.74);
   const crag=1+rough*(.57*sin(5*a+lat*3+phase)+.58*cos(3*a-lat+phase)+.36*cos(a*13+lat*14));
   const dx=sin(a)*rad*crag,dz=cos(a)*rad*crag;
   return [x+w*(dx+.16*cos(lat)),y+h*(cos(lat)+.09*rad*sin(a*6+lat*5)),z+d*dz,.5+.35*dx,.5-.41*cos(lat)+.05*dz,
    (.85+.34*cos(lat)-.31*dx+.13*dz)*(.75+.4*R())];
  },tex,c);
 }
 const rocks=[[158,224,228,282],[124,208,163,271],[105,180,164,236],[176,209,227,250],[134,252,189,285]];
 function rock(x,y,z,w,h,d){
  clump(x,y,z,w,h,d,rocks[Math.floor(R()*rocks.length)],.86+.41*R(),.285,8);
 }
 const leaf=[0,0,836,470.5],pigment=[183,141,190,148];
 const {bush,tree,cypress,flowers,outcrop,house,linen}=details({patch,quad,box,post,cord,stone,chalk,deck,timber,canvas,tile,gold,pigment,rocks,shade,leaf});
function arch(x,y,z,r,h,d,tex=stone){
 // Wedge-shaped masonry with continuous soffit and open passage.
 for(let j=0;j<15;j++){
  const a=j*PI/15,b=(j+1)*PI/15;
  const pt=(a,f,l)=>[x+f*cos(a),y+h+f*sin(a),z-l];
  const p=pt(a,r,0),q=pt(b,r,0),s=pt(a,r,d),t=pt(b,r,d),thick=r+.43;
  const c=.83+.34*R();
  quad(p,q,pt(b,thick,0),pt(a,thick,0),tex,c*.67);
  const inset=.005, lip=j===7?.103:.047+.009*sin(j*31);
  const A=pt(a+inset,r+.016,-lip),B=pt(b-inset,r+.016,-lip);
  const C=pt(b-inset,thick-.017,-lip),D=pt(a+inset,thick-.017,-lip);
  quad(A,B,C,D,chalk,c*(j===7?1.16:.93));
  quad(A,B,q,p,chalk,c*.49);
  quad(D,C,pt(b,thick,0),pt(a,thick,0),tex,.87);
  quad(A,D,pt(a,thick,0),p,chalk,c*.74);
  quad(B,C,pt(b,thick,0),q,chalk,c*.57);
  quad(s,t,pt(b,thick,d),pt(a,thick,d),tex,c*.71);
  quad(p,q,t,s,tex,.44-.15*sin(a));
  quad(pt(a,thick,0),pt(b,thick,0),pt(b,thick,d),pt(a,thick,d),tex,1.04);
  const cap=(a,l)=>[x+thick*cos(a),y+h+thick+.16,z-l];
  for(const l of [.051,d-.051])quad(cap(a,l),cap(b,l),pt(b,thick,l),pt(a,thick,l),chalk,.93);
 }
 for(const s of [-1,1]){
  const k=x+s*(r+.22);
  box(k,y,z-d*.5,.44,h,d,tex,.94);
  for(const j of [0,h-.19])box(k,y+j,z-d*.5,.66,.21,d+.25,stone);
 }
 box(x,y+h+r+.54,z-d*.5,2*r+.85,.2,d+.29,tex);
}
function beacon(x,y,z,k){
 const layer=(h,r,d,t,c=1,top=r)=>post(x,y+h*k,z,r*k,d*k,t,c,top*k,32);
 layer(0,2.24,9.5,chalk,1,1.61);
 layer(0,2.38,.87,stone);layer(.87,2.39,.16,chalk);layer(8.85,1.74,.14,stone);
 for(let i=0;i<4;i++){
  const a=i*1.65;
  box(x+sin(a)*(2.14-i*.16)*k,y+(1+i*2.21)*k,z+cos(a)*(2.14-i*.16)*k,.46,1.19,.48,shade,.61);
 }
 layer(9,1.67,.6,stone,1,2.16);layer(9.6,2.28,.28,chalk);
 layer(9.88,1.36,2.24,[219,51,242,68],1.4);
 for(const j of [10.43,10.88]){
  for(let i=0;i<16;i++){
   const rail=a=>[x+2.04*k*sin(a),y+j*k,z+2.04*k*cos(a)];
   cord(rail(PI*i/8),rail(PI*(i+1)/8),0,.041,timber);
  }
 }layer(12.12,1.81,.26,timber);
 for(let i=0;i<16;i++){
  const a=i*PI/8;
  for(const r of [1.39,2.04])post(x+k*r*sin(a),y+9.88*k,z+k*r*cos(a),r>2?.045:.08,(r>2?1:2.24)*k,timber);
 }
 layer(12.38,2.09,1.24,[221,33,231,43],1.46,.26);
 layer(13.61,.136,1.55,gold);layer(13.71,.32,.44,gold,1.2,.09);
}
function dock(x,z,len,w){
 for(let a=0;a<len;a+=.31)box(x,.89+R()*.025,z+a,w,.21,.298,deck,.66+.47*R());
 for(const s of [-1,1]){
  const k=x+s*(w*.5-.1);
  box(k,.62,z+len*.5,.29,.29,len,timber);
  for(let i=0;i<=len;i+=3){
   const f=z+i;
   post(k,-.61,f,.19,2.54+R()*.18,timber);
   for(let j=0;j<5;j++)post(k,1.34+j*.06,f,.215+.008*sin(j),.058,rope,.73+.31*R());
   if(i< len-1){
    cord([k,1.53,f],[k,1.53,f+3],.325,.046);
    cord([k,.01,f],[k,.84,f+1.3],0,.11,timber);
   }
  }
 }
}
function crate(x,y,z,r){
 box(x,y,z,r,r,r,deck,1.76);
 for(let j=1;j<6;j++)box(x,y+r*j/6,z,r+.013,.019,r+.013,timber,.42);
 for(const s of [-1,1])box(x+s*r*.42,y,z,.096,r+.035,r+.052,timber);
 cord([x-r*.4,y+.08,z+r*.51],[x+r*.4,y+r-.08,z+r*.51],0,.054,timber);
}
function jar(x,y,z,r){
 post(x,y,z,r*.57,r*1.38,[614,235,622,245],1,r);
 post(x,y+1.38*r,z,r,.59*r,[614,235,622,245],.87,r*.54);
 post(x,y+1.94*r,z,r*.67,.17*r,tile);
 bush(x,y+2.55*r,z,r*1.21);
}
function canopy(x,y,z,w,d){
 patch(48,20,(u,v)=>[x+w*(u-.5),y-v*1.45-.38*sin(v*PI)+.048*cos(u*64),z+v*d,u,v,.93+.13*cos(u*64),.062*v],[428,162,500,184],[.83,1.15,1.18]);
 patch(48,2,(u,v)=>[x+w*(u-.5),y-1.45-v*(.19+.061*sin(u*64))+.048*cos(u*64),z+d,u,.75+.25*v,.69,.062],[424,171,491,184]);
 for(const s of [-1,1])cord([x+w*.5*s,y,z],[x+w*.5*s,y-1.52,z+d],0,.053,timber);
}
function stairs(x,y,z,w,n,dy=.18,dz=.36){
 for(let i=0;i<n;i++){
  const f=z-dz*i;
  const base=y+i*dy,tone=.84+R()*.23;
  // A dark joint below each course and five individually worn limestone treads.
  box(x,y-1.4,f-.016,w,1.383+(i+1)*dy,dz-.008,stone,.49);
  const edge=j=>x-w/2+w*(j/5+(j>0&&j<5?.032*sin(i*3.1+j*7.7):0));
  for(let j=0;j<5;j++){
   const l=edge(j)+.004,r=edge(j+1)-.004,seed=12.3*i+23.77*j;
   const front=f+dz/2+.019+.005*sin(seed);
   const tint=tone*(.93+.09*cos(seed));
   const profile=(u,k)=>{
    const X=l+(r-l)*u,wear=.014*sin(u*PI)**2+.01*pow(cos(seed+u*12),8);
    const top=base+dy+.012-wear*.57+.005*cos(seed);
    return [X,[base-.01,top-.077,top-.047,top-.024,top-.004,top,top+.003][k],
     [front-.022,front-.022,front+.009,front+.01-wear,front-.004-wear,front-.093,f-dz/2-.013][k],
     u,k/6,[.49,.65,.55,.88,1.28,1,.76][k]];
   };
   patch(9,6,(u,v,a,b)=>profile(u,b),chalk,tint);
   for(const end of [0,1])patch(1,6,(u,v,a,b)=>{
    const pt=profile(end,b);if(a)pt[2]=f-dz/2;return pt;
   },chalk,tint*.69);
  }
  for(const s of [-1,1])box(x+s*(w*.5+.23),y-.8,f,.49,1.24+i*dy,dz+.01,stone);
 }
}
// Outer coastline with a clear channel between the two islands.
for(let i=0;i<33;i++){
 const a=i*2.4;
 rock(177*sin(a),-11,39+174*cos(a),46,18+R()*17,41);
}
flush();
outcrop(-47,88,13,6,19);outcrop(-34,74,5,4.7,7);
for(let j=0;j<4;j++){
 box(-29,0,83+j*6,13,2.5,6.1,stone);
 house(-29,2.44,83+j*6,7,5+R()*3,5.7,j);
 tree(-24,2.47,82+j*6,4.6);
}
box(-28,-.51,75,5.3,4.22,5.3,stone);
box(-28,3.43,75,5.63,.28,5.66,chalk);
beacon(-28,3.7,75,.67);
flowers(-30.42,3.81,77.68,4.58);
for(let i=0;i<5;i++){
 const z=81.7+i*4.42;
 box(-25.47,2.61,z,.29,2.54,1.53,deck,.77);
 box(-25.27,5.12,z,.69,.19,1.86,stone,.96);
 jar(-24.91,2.54,z+.97,.31);
 bush(-25.33,5.31,z,.55,true);
}
for(let i=0;i<4;i++)linen([-24.68,6.01,81.85+i*4.39],[-24.56,6.13,86.24+i*4.39]);
for(let i=0;i<5;i++)post(-24.61,2.38,81.85+i*4.39,.055,3.82);

dock(-17,77,21,3.3);dock(-20.48,84,3,4.13);
for(let i=0;i<6;i++)box(-18.7-.712*i,1.12,85.44,.75,.23*(i+1),2.52,deck);
for(let i=0;i<6;i++)rock(-31,-.71,79+4.7*i,6,3.1,4);

for(const z of [80,85,90,91,94])crate(-17.4,1.12,z,1.21);
canopy(-17.24,5.2,86,3.4,3);
for(const x of [-18.94,-15.54]){
 post(x,1.09,86,.089,4.13);post(x,1.09,89,.074,2.7);
}
outcrop(1.2,66,8.5,7.4,8);outcrop(-4.3,60,2.9,2.6,4);
outcrop(-23,43,8,5.4,9);outcrop(-18,48,3.2,2.4,3);
outcrop(22,56,11,8,16);
flush();
// Terraces and the port's west headland.
outcrop(-29,-15,13,9,15);outcrop(-22.5,-6,4.73,5.3,7.6);
outcrop(28,-7,12,7,12);outcrop(39,-19,15,13,16);
for(let i=0;i<8;i++)bush(16.2+i*1.3,3.32+i*.13,-4.5,1.48,i===1);
tree(18.51,3.22,-6.93,6.11);
for(let j=0;j<3;j++){
 const x=21.6+j*4.68;
 box(x,.01,-9.81,4.71,5.46+j*.67,6.18,stone);
 house(x,5.45+j*.67,-9.87,4.38,4.3+j*.77,4.44,j+4);
 cypress(x-1.98,5.44+j*.67,-7.39,6.45+j*.7);
 flowers(x-2.2,5.51+j*.67,-6.7,3.6);
}
outcrop(2,-32,33,16,19);
box(-25,4,-10,6,4.3,6,stone);beacon(-25,8.27,-10,1);tree(-20.42,6.19,-7.12,6.57);tree(-29.21,6.72,-10,4.83);
for(let i=0;i<9;i++)cypress(-18.7+i*1.685,9.83,-16.15,4+6*R());
for(const [x,y,z,h] of [[-19.36,6,-8.67,7.54],[-18.46,6.12,-9.7,9.48],[-17.49,6.28,-10.63,7.98],[-10.9,10.51,-12.14,9.52],[-9.82,10.37,-11.83,7.77],[.91,13.02,-19.38,10.51],[1.94,13.08,-19.19,8.51],[12.28,6.28,-8.89,10.03],[13.31,6.28,-9,8.11],[16.39,6.28,-9.6,7.6]])cypress(x,y,z,h);
for(let i=0;i<10;i++)bush(-29+R()*12,6+R()*2,-7+R()*3,1.47,i%3===0);
for(let j=0;j<3;j++){
 const y=6.38+j*3.47,z=-12-j*7.8;
 if(j===0){
   box(-9.79,-1,z,16.03,y+1,8.2,stone);box(12.3,-1,z,18.52,y+1,8.2,stone);
  }else box(2,-1,z,39,y+1,8.2,stone);
 for(let i=-2;i<=2;i++){
  if(!j&&!i)continue;const k=2+i*7.6+j*1.5;
  house(k,y,z+1.67*R(),5+R()*2.1,3.58+R()*3.8+(j===2?1.82:0),4.85,5*j+i+2);
  cypress(k-3.51,y,z+R()*3,4+R()*5);
  if(R()<.58)tree(k+2,y,z+3,4);
  if(j||i<0)flowers(k-2,y,z+4.07,2.64);
 }
 flush();
}
// Waterfront arcade: the sea extends underneath the lower arches.
box(-8.51,-.7,-5.56,15,7.08,4.9,stone);
for(const x of [-13.52,-8.52,-3.52]){
 box(x,-.6,-3.05,4.26,3.78,.19,stone,.29);
 for(let j=0;j<10;j++)box(x-1.24+j*.278,-.49,-2.91,.26,2.58,.19,deck,.41);
 box(x,.59,-2.77,2.81,.17,.14,timber,.72);
}
for(let i=0;i<3;i++){
 const k=-13.52+5*i;
 arch(k,-.51,.48,2.075,1.19,3.64);
 arch(k,3.49,.48,2.075,2.46,3.64,chalk);
 box(k,3.32,-2,5,.25,5.95,stone);
 for(const m of [-1,1]){
  post(k+m*2.11,3.55,.6,.22,2.41,chalk,1.07,.167);
  post(k+m*2.11,5.87,.6,.26,.18,stone);
  post(k+m*2.11,3.53,.6,.29,.24,stone);
}
box(k,3.6,-2.98,4.84,4.89,.28,chalk,.59);
 for(let j=-4;j<=4;j++)box(k+j*.197,3.61,-2.78,.189,3.31,.27,timber,.62);
 for(const j of [3.96,6.21,6.58])box(k,j,-2.57,1.9,.15,.18,timber,1.65);
 for(const s of [-1,1]){
  box(k+s*1.63,4.6,-2.74,.81,1.65,.35,shade,.59);
  box(k+s*1.63,4.49,-2.57,1.06,.18,.48,deck);
 }
 if(i===0)crate(k-1.34,3.58,-.57,.76);
 if(i!==2)jar(k+.87,3.59,-1.14,.41);
 post(k,7.22,-.35,.031,.95);post(k,7.01,-.35,.23,.31,gold,2,.075);
 post(k,6.91,-.35,.092,.15,gold);
 box(k,8.58,-2,5,.23,5.85,stone);
 jar(k+1.74,3.61,.68,.39);
 flowers(k-2.38,8.98,.54,3.66);
}
house(-12.71,8.76,-3,5.89,3.76,4.25,3);linen([-10.11,11.64,-1.06],[-3.54,11.93,-4.2]);post(-3.54,6.22,-4.2,.055,5.81);
canopy(-6.8,8.62,.66,9.67,2.93);
box(9.4,-1,-4,13.5,6.31,9,stone);
box(9.4,5.14,-4,13.73,.25,9.29,chalk);
for(let i=0;i<7;i++){
 box(2.73+i*1.91,1.14,.44,.42,4.09,.54,stone);
 box(2.73+i*1.91,4.83,.44,.6,.24,.77,chalk);
}
for(let i=0;i<4;i++)jar(2.69,1.96+i*.72,-.29-i*1.54,.295);
flowers(2.85,5.32,.58,5);
for(let i=0;i<8;i++)bush(10+i,5.28,.28,.62,i%3===1);
house(9,5.24,-3.65,8.11,6.51,6.1,2);tree(4.07,5.31,-2.23,7.03);tree(14.66,5.32,-2.74,5.92);
stairs(.66,-.19,2.25,3.36,20,.181,.39);
box(.66,0,-6.8,4.34,3.44,3.2,stone);
for(const k of [-.21,1.53]){
  post(k,6.49,-14.83,.128,3.71,timber,1.34);
  jar(k+(k<0?-1:1)*(landing?1.1:.47),6.49,-14.53,landing?.37:.48);
}
for(const k of [-.06,1.34])box(k,7.91,-14.89,.12,.22,.16,gold);
box(.66,6.49,-15.56,5.36,5.3,.51,chalk);
for(let j=-6;j<=6;j++)box(.66+j*.191,6.49,-15.24,.184,3.64,.21,timber,.96);
for(let j of [6.81,9.14,9.77])box(.66,j,-15.02,2.67,.12,.22,timber);
canopy(.66,11.71,-15.25,3.95,2.31);
arch(.66,3.44,-5.55,1.81,2.47,1.61);
flowers(1.5,8.48,-5.27,2.9);
stairs(.66,3.44,-8.2,3.36,17,.19,.4);
dock(4.46,.21,15,3.68);
for(let i=0;i<9;i++) {
 const x=2.93+i*1.3;
 post(x,5.31,.45,.067,.88,timber);
 if(i<8)cord([x,6.17,.45],[x+1.3,6.17,.45],.13,.026,rope);
}
for(const z of [4.06,13.06]){
 post(5.96,1.07,z,.118,3.36,timber);
 cord([5.97,4.28,z],[4.94,4.28,z],0,.082,timber);
 cord([5.97,3.67,z],[5.48,4.28,z],0,.059,deck);
 post(5,3.84,z,.026,.45);post(5,3.69,z,.245,.24,gold,1.32,.04);
 post(5,3.31,z,.169,.394,[474,407,480,413],2.65);
 post(5,3.26,z,.21,.096,timber);
}
cord([2.96,5.99,.43],[-2.34,6.75,.73],.88,.021,timber);
for(let i=0;i<9;i++){
 const a=(i+1)/10;
 patch(7,5,(u,v)=>{
  const f=a+.066*(u-.5)*(1-v);
  return [2.96-5.3*f,5.99+.76*f-3.52*f*(1-f)-.47*v,.43+f*.3+.19*v,u,v,1,.11*v];
 },[canvas,tile,chalk][i%3]);
}
// Harbour bell, mooring lines and the worn stair-side posts.
box(-1.24,7.17,1.23,.136,.131,1.94,timber);
cord([-1.24,6.32,.56],[-1.24,7.2,2.02],0,.065,deck);
post(-1.24,6.83,2.08,.032,.41);
post(-1.24,6.21,2.08,.276,.68,pigment,[1.24,.573,.088],.128,22);
post(-1.24,6.16,2.08,.364,.171,pigment,[1.08,.469,.093],.239,22);
post(-1.24,6.04,2.08,.064,.18,timber);post(-1.24,6.34,2.08,.264,.034,pigment,[1.68,.86,.127],.264,22);
cord([-1.24,6.08,2.08],[-1.17,4.86,1.86],.06,.015,rope);
for(const [a,b] of [[[-10.75,.854,2.97],[-10.99,2.17,.91]],[[-5.91,.779,3.25],[-6.05,2.25,.87]],[[-11.31,.97,4.43],[-10.99,2.17,.91]]])cord(a,b,.53,.027,rope);
if(!landing)for(const x of [-1.17,2.51]){
 for(let i=0;i<=16;i+=4){
  const y=.421+i*.181,z=2.23-i*.39;
  post(x,y,z,.085,.85,timber);post(x,y+.79,z,.105,.104,gold);
  if(i<16)cord([x,y+.73,z],[x,y+1.454,z-1.56],.134,.029,rope);
 }
}
for(const a of [[5,1.11,3,1.1],[5.1,1.13,4.37,1.05],[5,2.24,3,.8],[4.9,1.14,12,.92]])crate(...a);
for(let i=0;i<4;i++)jar(3.3,1.13,1.17+i,.3);
if(landing){
 const {lane}=await import('../landing/lane.js');
 lane({patch,box,cord,post,stone,pigment,leaf,timber,deck});
}
morning({pose,box,cord,patch,post,pigment,deck,timber,rope,canvas});
flush();
// Sky from the unobstructed upper-left cloud bank of the artwork.
const sky=new T.Mesh(new T.SphereGeometry(357,64,32),new T.ShaderMaterial({
 side:T.DoubleSide,depthWrite:false,uniforms:{atlas:{value:paint},overcast:{value:0},clock:{value:0}},
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;uniform sampler2D atlas;uniform float overcast,clock;
 float key(vec2 p){vec3 k=fract(p.xyx*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
 float cloud(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(key(i),key(i+vec2(1,0)),f.x),mix(key(i+vec2(0,1)),key(i+1.),f.x),f.y);
 }
 float bank(vec2 p){
   float a=.52,v=0.;
   for(int i=0;i<7;i++){v+=a*cloud(p);p=mat2(1.79,.99,-.99,1.79)*p+3.;a*=.51;}
   return v;
 }
 void main(){
 vec3 n=normalize(ray);
 float altitude=abs(n.y);
 vec2 p=3.6*n.xz/(altitude+.26);
 p.x+=clock*.036*overcast;
 float f=bank(p),edge=bank(p+vec2(.105,.058));
 vec3 c=mix(vec3(.505,.74,.99),vec3(.039,.164,.529),smoothstep(.0,.596,altitude));
 float puff=smoothstep(.53,.651,f+.038-.268*altitude);
 vec3 vapour=mix(vec3(.62,.681,.818),vec3(1.,.936,.824),smoothstep(-.027,.068,f-edge));
 c=mix(c,vapour,puff);
 c=mix(c,vec3(.86,.867,.915),1.-smoothstep(.005,.185,altitude));
 if(overcast>0.){
   float layer=bank(p*.59+vec2(2.,f));
   float veils=smoothstep(.34,.59,.65*f+.35*layer+.12*overcast);
   vec3 fog=mix(vec3(.23,.32,.43),vec3(.91,.88,.76),smoothstep(.26,.71,layer-.62*(f-edge)));
   c=mix(c,fog,veils*(.7+.15*overcast));
 }
 c*=.98+.065*texture2D(atlas,vec2(.085,.66)+.032*fract(p*.8)).r;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));
const depth=new T.MeshDepthMaterial({side:T.DoubleSide});
 const stage=new T.Scene();stage.overrideMaterial=depth;
 const original=parent.parent;stage.add(parent);
 renderer.setRenderTarget(shadow);renderer.render(stage,sun);
 // Limit the orthographic pass to the tide line. The silhouette also captures
 // hidden recesses beneath docks and arches, without painting foam on the roofs.
 const bay=new T.OrthographicCamera(-64,64,64,-64,.01,1.5);
 bay.position.set(0,.21,43);bay.up.set(0,0,-1);bay.lookAt(0,0,43);
 const tide=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)});
 renderer.setRenderTarget(tide);renderer.render(stage,bay);renderer.setRenderTarget(null);

 original.add(parent);depth.dispose();
 sky.renderOrder=-100;parent.add(sky);
function skiff(x,z,heading,size,sail,launch=false){
 // Frames follow a curved keel; each plank narrows at both stems.
 for(const s of [-1,1]){
  const hull=(u,v)=>{
   const w=Math.pow(Math.max(.0001,sin(PI*u)),.72),l=(u-.5)*5.2;
   return [l,.82+.48*(1-w)-1.05*v,s*w*(1.09-.41*v*v),u,v,.75+.31*w];
  };
  for(let j=0;j<7;j++)patch(32,2,(u,v)=>hull(u,(j+v)/7),j<1?timber:j<3?chalk:canvas,j%2?.67:.91);
  patch(32,1,(u,v)=>{const p=hull(u,0);p[2]*=1-.136*v;return p},deck);
  for(let i=0;i<5;i++){
   const a=hull(.16+i*.17,.08),b=hull(.16+i*.17,.71);
   cord(a.slice(0,3),b.slice(0,3),0,.047,timber);
  }
 }
 patch(31,9,(u,v)=>[(u-.5)*5.2,.29+.04*cos(v*56),Math.pow(Math.max(.0001,sin(PI*u)),.72)*1.02*(v*2-1),u,v,.72],deck);
 for(let j=-1;j<=1;j++)box(j,.65,0,.42,.075,j?1.56:2,deck);
 if(sail){
  post(0,.1,0,.09,6.54,timber,1,.052);
  cord([-2.43,1.22,0],[0,6.56,0],.085,.024);cord([2.43,1.22,0],[0,6.56,0],.05,.024);
  patch(24,21,(u,v)=>[-1.97*u*v-.13,6.22-v*4.65,.53*sin(PI*u)*v,u,v,.89+.06*sin(u*28),.082*v],chalk);
  patch(24,21,(u,v)=>[2.24*u*v+.055,5.88-v*4.58,.55*sin(PI*u)*v,u,v,1.2-.17*u,.08*v],canvas);
  patch(10,1,(u,v)=>[u*1.38,6.57-v*.54*(1-u),.13*cos(u*7),u,v,1,.12*u],tile);
 }else if(launch){
  box(1.1,.73,-.22,.42,.39,.56,timber);
  post(1.09,.7,.45,.032,.95);post(1.09,1.15,.45,.127,.28,[471,401,479,414],2.82);
  post(1.09,1.43,.45,.156,.12,gold,1,.012);
  post(2.48,.96,0,.104,.36,gold);
 }else crate(.22,.69,0,.54);
 const o=flush();o.scale.setScalar(size);o.rotation.y=heading;o.position.set(x,0,z);
 return o;
}
const player=skiff(0,0,0,1.64,false,true);
const flotilla=[skiff(-8.57,3.17,.074,1.06,false),skiff(-13.68,3.82,-.29,.92,true),skiff(-14.42,30,.54,1.26,true)];
const gulls=[];
for(let j=0;j<5;j++){
 const wings=[];
 for(const s of [-1,1]){
  patch(8,2,(u,v)=>[u*s*.61,.125*sin(u*PI)-.052*v,(u*u*.24+v*.24*(1-u)),u,v,1],chalk);
  wings.push(flush());
 }
 gulls.push(wings);
}
return {coast:tide.depthTexture,update:(t,billow,pose,leg=0)=>{
 sky.material.uniforms.overcast.value=leg;sky.material.uniforms.clock.value=t;
 player.visible=!!pose;
 if(pose){
  player.position.set(pose.x,pose.y,pose.z);
  player.rotation.set(pose.bank,pose.yaw+PI*.5,pose.pitch,'YXZ');
 }
 mat.uniforms.clock.value=t;
 flotilla.forEach((o,i)=>{
  o.position.y=.073*sin(t*2+i);o.rotation.z=.049*cos(t*1.56+i);o.rotation.x=.05*sin(t*1.64+i);
  if(i===2)o.position.x=-16.75+.72*t;
 });
 gulls.forEach((wings,i)=>wings.forEach((o,j)=>{
  o.position.set(-29+3.81*t-i*1.57,8.15+.58*i+sin(t+i),25+2.4*i-2.66*t);
  o.rotation.z=(j?1:-1)*(.12+.42*cos(4.1*t+i));
 }));
}};
}
