import * as T from 'three';
const {PI,sin,cos,sqrt,min,max,hypot}=Math;
const TAU=PI*2;
export function rng(seed=438){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const V=(...a)=>new T.Vector3(...a);
export function fabric(timber,marble,leg){
 const clock={value:0},flash={value:0};
 const day=leg<2,wet=leg===2;
 const atmosphere=new T.Color(day?0xc9dfed:wet?0x9bafcc:leg===3?0x7186ae:0xe2b19b);
 const tint=new T.Color(day?0xfff8ee:wet?0xccdefa:leg===3?0x92a5ce:0xe0d8ff);
 // Keep the mineral veins and wood grain at a fixed real-world size. Soft
 // ambient occlusion below ledges and cool reflected sky in the shadows.
 const m=new T.ShaderMaterial({side:T.DoubleSide,
 uniforms:{clock,flash,climate:{value:leg},timber:{value:timber},marble:{value:marble},
    wash:{value:tint},sky:{value:atmosphere},decay:{value:[.013,.021,.025,.027,.014][leg]}},
 vertexShader:`
  uniform float clock;
  attribute vec3 pigment;
  attribute float wave,kind;
  varying vec3 paint,point,anchor;
  varying vec2 st;
  varying float medium;
  void main(){
    vec3 p=position;
    float w=wave;
    if(w>0.){
     p.x+=w*(.66*sin(p.z*.46-clock*2.6)+.23*sin(p.z*2.04+clock*4.))+.54*w;
     p.y+=w*(.13*cos(p.x*1.8+clock*2.52));
    }else if(w<0.){
     p.z-=w*.12*sin(2.9*clock-p.x*3.27+p.y*2.);
     p.x-=w*.16*sin(2.1*clock-p.y*4.);
    }
    anchor=position;paint=pigment;point=(modelMatrix*vec4(p,1.)).xyz;st=uv;medium=kind;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }`,
 fragmentShader:`
  varying vec3 paint,point,anchor;
  varying vec2 st;
  varying float medium;
  uniform vec3 wash,sky;
  uniform sampler2D timber,marble;
  uniform float decay,clock,flash,climate;
  float hash(vec2 p){
    vec3 s=fract(p.xyx*.1031);s+=dot(s,s.yzx+33.33);
    return fract((s.x+s.y)*s.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec3 n=normalize(cross(dFdx(point),dFdy(point)));
    float direct=max(0.,dot(n,normalize(vec3(-.63,.84,.27))));
    float ambient=.52+.126*n.y+.045*n.z;
    vec2 brush=vec2(anchor.x+.58*anchor.z,anchor.y-anchor.z*.64);
    float k=texture2D(marble,brush*.212+vec2(.255,.881)).g-.51;
    vec3 c=paint;
    // Material 4 is reserved for the warm glass of the lanterns.
    bool glass=medium>3.5&&medium<4.5;
    if(medium>.5&&medium<1.5){
      vec2 grain=vec2(st.y*2.,st.x*.81);
      float fibre=texture2D(timber,grain).g;
      float knots=texture2D(timber,grain*.53+brush*.064).g;
      c*=clamp(.094+1.43*fibre+.91*knots+.45*k,.37,1.594);
      c+=vec3(.037,.026,.021)*smoothstep(.51,.68,fibre);
    }else if(medium>=1.5&&medium<2.5){
      vec3 calcite=texture2D(marble,brush*.413).rgb;
      c*=.39+.93*calcite.g+.26*calcite.r+.54*k;
      c=mix(c,vec3(.63,.407,.25),smoothstep(.65,.83,calcite.r)*.23);
    }else if(medium>=2.5&&medium<3.5){
      c*=.88+.25*texture2D(timber,st*1.75).g+.29*k;
      direct=.56+.192*direct;
    }else if(medium>=4.5&&medium<6.5){
      vec2 q=point.xz;
      float d=abs(q.x-.98*sin(q.y*.177)-.41*sin(q.y*.241));
      float wash=texture2D(marble,q*.21).g-.45+.54*k;
      float mottle=noise(q*vec2(3.4,2.15));
      float tuft=noise(q*vec2(1.52,.77))-.5;
      float edge=smoothstep(1.05,1.68,d+.38*wash+.31*tuft);
      float track=1.-smoothstep(.048,.255,abs(d-.737-.093*tuft+.036*sin(q.y*.94))+.25*wash);
      float used=track*smoothstep(.14,.84,.51+.33*sin(q.y*1.53)+tuft+wash);
      c=mix(vec3(.71,.393,.18),vec3(.384,.211,.098),.19*track+.84*used);
      c=mix(c,vec3(.55,.298,.055),edge);
      c*=clamp(1.+wash*1.04+.41*tuft+.22*(mottle-.45),.48,1.5);
      c=mix(c,vec3(.35,.25,.083),smoothstep(.61,.93,edge)*.42);
      c*=1.-.21*edge;
      // The flour mill's shadow crosses the track in the same direction as its sails.
      float dx=(q.x+5.95)*.28+(q.y-21.)*.61;
      float dy=(q.x-6.3)*.34+(q.y-6.)*.52;
      c*=1.-.18*exp(-dx*dx*.94)-.192*exp(-dy*dy*.84);
    }else if(medium>=6.5&&medium<7.5){
      direct=.125+.59*abs(direct)+.49*max(0.,n.y);
      c*=max(.2,1.+1.11*k);
    }else if(medium>=7.5&&medium<8.5){
      vec2 fracture=vec2(anchor.x+anchor.z*.8,anchor.y*1.38);
      vec3 grains=texture2D(marble,fracture*.242).rgb;
      float moss=smoothstep(.69,.86,grains.r+.87*k);
      c=mix(c,vec3(.255,.284,.127),.63*moss);
      c*=clamp(.09+1.81*grains.g+k,.23,1.55);
      c=mix(c,vec3(.053,.118,.101),.78*(1.-smoothstep(-.1,.82,point.y+k*.52)));
    }else if(medium>9.5){
      // An embroidered eight-point rose. Coordinates stay on the cloth as
      // the stiff, stitched top and the loose hem catch the breeze.
      vec2 d=(st-vec2(.5,.39))*vec2(1.,2.38);
      float r=length(d),a=atan(d.y,d.x);
      float aa=clamp(fwidth(r)*.7,.002,.07);
      float dial=abs(r-.27)-.014;
      float thread=abs(r-.307)-.006;
      float fold=abs(mod(a+.392699,.785398)-.392699);
      float spike=r*(1.+2.95*fold)-(.208+.054*cos(4.*a));
      float cord=min(min(dial,thread),min(spike,abs(r-.087)-.014));
      float dyed=1.-smoothstep(-aa,aa,cord);
      vec3 gold=mix(vec3(.87,.442,.135),vec3(1.,.827,.471),.56+.43*sin(8.*a));
      c=mix(c,gold,dyed);
      c*=.93+.297*texture2D(timber,st*vec2(2.,6.)).g+.38*k;
      direct=.48+.28*direct;
    }else if(medium>=8.5){
      vec3 mixin=texture2D(marble,st*vec2(.43,.71)).rgb;
      c*=.446+mixin.g+.58*k;
      vec2 f=min(st,1.-st);
      c*=.86+.19*smoothstep(0.,.085,min(f.x,f.y));
      // Weak warm streaks sit on the rain-polished paving, tied to the
      // columns' world positions, rippled only by small changes in roughness.
      float track=point.x-.92*sin(.184*point.z);
      float wet=smoothstep(.032,.36,k+mixin.g-.37);
      float bay=mod(point.z+.15,6.72);
      float lamp=exp(-.89*bay)*exp(-6.2*abs(abs(track)-1.24+.17*k));
      c*=.837+.16*wet;
      c+=wet*vec3(.082,.096,.159);
      c+=vec3(.99,.486,.12)*lamp*(.54+wet);
    }
    if(abs(climate-1.)<.5){
      float shadow=.5+.5*sin(point.z*.37+point.x*.65-clock*.68+.24*sin(.91*point.z));
      c*=.79+.251*shadow;
    }
    vec3 sun=vec3(1.09,.928,.732);
    vec3 cool=vec3(.72,.87,1.22);
    vec3 bounced=mix(cool,vec3(1.),clamp(n.y*.69+.07,0.,1.));
    vec3 finalLight=(ambient*bounced+sun*direct*.77)*wash;
    if(glass){
      float fire=.93+.057*sin(7.91*clock+point.x*13.)+.038*cos(11.26*clock+point.z);
      float edge=abs(dot(n,normalize(cameraPosition-point)));
      finalLight=vec3(1.56,1.17,1.05)*fire*(.612+.49*edge);
      c+=vec3(.118,.164,.079)*pow(edge,5.);
    }
    c*=finalLight;
    if(!glass)c=c*.961+vec3(.021,.016,.015);
    float f=length(cameraPosition-point)*decay;
    c=mix(c,sky,1.-exp(-f*f*.58));
    c+=vec3(.55,.68,1.)*flash*(.14+.25*max(n.y,0.));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`});
 return {m,clock,flash};
}

const colors=new Map();
function rgb(key){
 if(!colors.has(key))colors.set(key,new T.Color(key));
 return colors.get(key);
}
// Local coordinates. The static scenery becomes one indexed mesh; only
// the rotor axles, boat, ropes and lift move in their own coordinate frames.
export function stonework(root,mat,cheap=false){
 const verts=[],uv=[],waves=[],kinds=[],tints=[],indices=[];
 const add=(p,color,kind,u,v,w,shade)=>{
  verts.push(...p);waves.push(w);kinds.push(kind);uv.push(u,v);
  tints.push(color.r*shade,color.g*shade,color.b*shade);
 };
 function face(pts,key,kind=0,bend=null,u=1,v=1,occlusion=1,originX=0,originY=0){
  const id=verts.length/3,col=rgb(key);
  for(let j=0;j<pts.length;j++){
   const p=pts[j],shade=Array.isArray(occlusion)?occlusion[j]:occlusion;
   add(p,col,kind,j===1||j===2?u:originX,j>1?v:originY,bend?.[j]||0,shade);
   if(j>=2)indices.push(id,id+j-1,id+j);
  }
 }
 function cube(x,y,z,w,h,d,col,kind=2,angle=0){
  const cs=cos(angle),sn=sin(angle);
  const at=(a,b,c)=>[x+cs*a*w+sn*c*d,y+b*h,z+cs*c*d-sn*a*w];
  const [a,b,c,e,f,g,k,l]=[[-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5],[-.5,0,-.5],[.5,0,-.5],[.5,1,-.5],[-.5,1,-.5]].map(p=>at(...p));
  const shade=[.79,.82,1,1];
  face([a,b,c,e],col,kind,null,w*.48,h*.48,shade);
  face([g,f,l,k],col,kind,null,w*.48,h*.48,shade);
  face([b,g,k,c],col,kind,null,d*.48,h*.48,shade);
  face([f,a,e,l],col,kind,null,d*.48,h*.48,shade);
  face([e,c,k,l],col,kind,null,w*.48,d*.48);
  if(!cheap)face([a,f,g,b],col,kind,null,d*.4,w*.4,.68);
 }
 function tube(a,b,r,col,kind=1,n=8,end=r){
  if(cheap)n=min(n,5);
  const d=V(...b).sub(V(...a)),len=d.length();if(len<.00001)return;
  d.normalize();
  const left=V(0,1,0);if(Math.abs(d.y)>.84)left.set(1,0,0);
  const normal=left.cross(d).normalize();
  const up=d.clone().cross(normal);
  const id=verts.length/3,color=rgb(col);
  for(let i=0;i<=n;i++){
   const angle=TAU*i/n;
   const s=normal.clone().multiplyScalar(cos(angle)).addScaledVector(up,sin(angle));
   const k=id+2*i;
   const tone=.96+.066*sin(angle*3.52);
   add([a[0]+s.x*r,a[1]+s.y*r,a[2]+s.z*r],color,kind,0,angle*.39*r,0,.86*tone);
   add([b[0]+s.x*end,b[1]+s.y*end,b[2]+s.z*end],color,kind,len*.45,angle*.39*r,0,tone);
   if(i>0)indices.push(k-2,k-1,k,k-1,k+1,k);
   if(i>1&&i<n)indices.push(id+1,k-1,k+1);
  }
 }
 function cord(a,b,fall,r,col,segments=9){
  let p=a;
  const count=cheap?4:segments;
  for(let i=1;i<=count;i++){
   const t=i/count,q=a.map((s,k)=>s+(b[k]-s)*t-(k===1?4*fall*t*(1-t):0));
   tube(p,q,r,col,1,5);p=q;
  }
 }
 function finish(){
  if(!verts.length)return;
  const g=new T.BufferGeometry();
  for(const [key,arr,n] of [['position',verts,3],['uv',uv,2],['pigment',tints,3],['kind',kinds,1],['wave',waves,1]]){
   g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
  }
  g.setIndex(indices);g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;
  root.add(mesh);return mesh;
 }
 return {face,cube,tube,cord,finish,cheap};
}

const pine=0x516945,brass=0xcb8537,ash=0xf8e6be,ochre=0xae7541,coal=0x603b2b;
export function lightStand(b,x,y,z,s=1){
 const {tube}=b;
 tube([x,y,z],[x,y+.16*s,z],.128*s,brass,1,9,.098*s);
 tube([x,y+.16*s,z],[x,y+.36*s,z],.09*s,0xffdf82,4,10,.10*s);
 tube([x,y+.36*s,z],[x,y+.43*s,z],.136*s,0x98531e,1,10,.058*s);
 tube([x,y+.43*s,z],[x,y+.47*s,z],.049*s,0xe7b158,1,8,.032*s);
 if(b.cheap)return;
 const line=(u,v,r,c,t=r)=>tube([x,y+u*s,z],[x,y+v*s,z],s*r,c,1,12,s*t);
 line(.017,.052,.137,coal,.129);
 line(.107,.133,.106,0xf6cb90,.117);
 line(.133,.165,.112,coal,.109);
 line(.343,.367,.114,coal,.116);
 line(.364,.38,.138,brass,.121);
 line(.423,.439,.063,coal,.049);
 for(let i=0;i<6;i++){
  const a=i*PI/3+.116;
  const p=(u,v,t)=>[x+s*u*cos(a+t),y+v*s,z+s*u*sin(a+t)];
  tube(p(.091,.153,0),p(.106,.369,0),s*.0093,coal,1,6);
  tube(p(.091,.154,0),p(.107,.365,PI/3),s*.004,brass,1,4);
  tube(p(.131,.379,0),p(.056,.431,0),s*.006,0xfac16e,1,4);
 }
}

export function pennant(b,x,y,z,w,h,col=0x326c7c){
 const {face,tube}=b;
 tube([x-w*.62,y,z],[x+w*.62,y,z],.036,ochre,1);
 const at=(i,j)=>[x+w*(i-.5)+j*j*w*.13,y-j*h-.037*cos(i*18),z+(.04+.08*j)*sin(i*12+3*j)+j*.26];
 const count=b.cheap?5:14,parts=b.cheap?[0,.034,.891,.937,.98,1]:[0,.034,.105,.22,.35,.48,.61,.72,.82,.891,.937,.98,1];
 for(let i=0;i<count;i++){
  const a=i/count,c=(i+1)/count;
  for(let j=0;j<parts.length-1;j++){
   const v=parts[j],t=parts[j+1];
   const trim=j===0||j===parts.length-4||j===parts.length-2||i===0||i===count-1;
   face([at(a,v),at(c,v),at(c,t),at(a,t)],trim?0xe1b866:col,trim?3:10,[-v,-v,-t,-t],c,t,1,a,v);
  }
 }
}
export function cypress(b,x,y,z,h,rng){
 const {tube,face}=b;
 tube([x,y,z],[x,y+h*.46,z],h*.025,coal);
 const sample=b.cheap?6:13,n=b.cheap?5:9;
 const axis=rng()*.052-.026,lean=rng()*.04-.02;
 const loc=(angle,u,rad)=>[x+h*(axis*u+cos(angle)*rad),y+h*u,z+h*(lean*u+sin(angle)*rad)];
 let last=null;
 for(let m=0;m<=sample;m++){
  const t=m/sample,u=.139+.864*t;
  const girth=m===0?.013:.106*(1-t)**.61*(.531+.429*min(1,t*5));
  const pts=[];
  for(let i=0;i<n;i++)pts.push(loc(i*TAU/n+.04*rng(),u+.041*rng(),girth*(.7+.58*rng())));
  if(last)for(let j=0;j<n;j++){
    const k=(j+1)%n;
    const s=cos(j*TAU/n);
    const c=s<-.29?(rng()>.39?0x708441:0x8d9440):s<.16?pine:rng()>.37?0x365638:0x405a40;
    const w=.033*u;
    face([last[j],last[k],pts[k],pts[j]],c,7,[w,w,w,w],1,1,[.87,.87,1.12,1.1]);
    if(!b.cheap&&m<sample){
     const a=(j+1.1)*TAU/n;
     face([last[j],last[k],loc(a,u+.075,girth*1.157)],c,7,[w,w,w+.021]);
    }
  }
  last=pts;
 }
}
export function islandPines(b,R,x,y,z,s){
 for(let j=0;j<6;j++)cypress(b,x+s*(j*.54+R()),y,z+R()*4-2,2.5+3.5*R(),R);
}
export function mill(root,mat,x,y,z,s,rotation,seed,cheap){
 const frame=new T.Group();root.add(frame);frame.position.set(x,y,z);frame.scale.setScalar(s);frame.rotation.y=rotation;
 const R=rng(seed),body=stonework(frame,mat,cheap);
 const {cube,tube,face}=body;
 tube([0,-1.21,0],[0,5.66,0],2.25,0xf3dfb6,2,24,1.68);
 tube([0,.03,0],[0,.45,0],2.2,0xad8e74,2,24,2.16);
 tube([0,5.41,0],[0,5.51,0],1.81,0x9e734e,2,24);
 tube([0,5.53,0],[0,5.74,0],1.804,0xffe4b5,2,24);
 tube([0,5.74,0],[0,7.22,0],1.93,0x8c5a3d,1,23,.037);
 tube([0,7.22,0],[0,7.51,0],.068,brass);
 for(let k=1;k<7;k++){
  const h=k/7,r=1.93*(1-h);
  tube([0,5.67+h*1.46,0],[0,5.76+h*1.46,0],r+.1,k%2?0x99785c:0xa78762,1,21,r+.034);
 }
 cube(0,.1,2.02,.82,1.68,.32,0x315967,1);
 cube(0,1.76,1.98,1.02,.14,.43,ash,2);
 for(let k=0;k<4;k++)cube(-.29+.19*k,.12,2.185,.028,1.53,.012,0x8c9276,1);
 for(let j=0;j<6;j++){
  const a=TAU*j/6+.55;
  cube(1.85*sin(a),3.46,1.85*cos(a),.44,.69,.15,0x352b25,1,a);
  cube(1.9*sin(a),3.38,1.9*cos(a),.51,.105,.24,ash,2,a);
 }
 if(!cheap)for(let i=0;i<101;i++){
  const a=TAU*R(),h=R()*4.76+.28,r=2.152-.083*h;
  const X=r*sin(a),Z=r*cos(a);
  const w=.036+.14*R(),c=i%4?0xd9c19e:0xb6a98b;
  face([[X-w*cos(a),h,Z+w*sin(a)],[X+w*cos(a),h+.03,Z-w*sin(a)],[X,h+.065+R()*.1,Z]],c,2);
 }
 tube([0,5.01,1.49],[0,5.01,2.68],.19,coal,1);
 body.finish();
 const vanes=new T.Group();frame.add(vanes);vanes.position.set(0,5.01,2.6);
 const rotor=stonework(vanes,mat,cheap);
 for(let j=0;j<8;j++){
  const a=TAU*j/8;
  const at=(v,r,h)=>[r*cos(a)-v*sin(a),r*sin(a)+v*cos(a),h];
  rotor.tube(at(0,.1,0),at(0,4.1,0),.049,coal,1,6,.029);
  rotor.tube(at(0,4.02,0),at(2.843,2.843,0),.012,ochre,1,3);
  const n=cheap?3:8;
  const sail=(t,u)=>at(u*(1-t)*1.52,3.76-t*2.79-u*(1-t)*.44,-u*.113-.21*sin(PI*u)*(1-t));
  for(let k=0;k<n;k++)for(let f=0;f<2;f++){
   const u=k/n,v=(k+1)/n,t=f/2;
   rotor.face([sail(t,u),sail(t,v),sail(t+.5,v),sail(t+.5,u)],k===n-1?0xc7a367:j%2?0xffedc5:0xf5d49a,3);
  }
 }
 rotor.tube([0,0,-.1],[0,0,.21],.279,0x785034,1,14,.201);
 rotor.tube([0,0,.17],[0,0,.25],.147,brass,0,12);
 rotor.finish();
 return t=>{vanes.rotation.z=(seed%2?1:-1)*(t*(.31+.063*(seed%5))+.064*sin(t*1.64+seed))+seed*.56};
}
