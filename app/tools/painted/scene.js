import * as T from 'three';
import {motion} from '../swell.js';
const W=1672,H=941,F=1100,horizon=535,eye=2.6;
const {sin,cos,PI}=Math,V=(...p)=>new T.Vector3(...p);
const world=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.06,460);
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const picture=await new T.TextureLoader().loadAsync(window.paintURL||'./original.png');
picture.colorSpace=T.SRGBColorSpace;picture.anisotropy=8;
const cove=new T.Group(),bow=new T.Group();world.add(cove,bow);
const shared=new T.MeshBasicMaterial({map:picture,side:T.DoubleSide});
// Divide by capture depth after rasterisation to retain straight brush strokes
// across surfaces which recede from the original camera.
shared.onBeforeCompile=s=>{
 s.vertexShader='attribute float captureDepth; varying vec3 projected;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n projected=vec3(uv,1.)*captureDepth;');
 s.fragmentShader='varying vec3 projected;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor *= texture2D(map,projected.xy/projected.z);');
};
const pos=(x,y,d)=>V((x-W/2)*d/F,eye+(horizon-y)*d/F,-d);
function mesh(points,indices,parent=cove,mat=shared){
 const p=[],a=[];
 for(const [x,y,d,u=x,v=y] of points){
  p.push(...pos(x,y,d).toArray());a.push(u/W,1-v/H);
 }
 const g=new T.BufferGeometry();
 g.setAttribute("captureDepth",new T.Float32BufferAttribute(points.map(x=>x[2]),1));g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(a,2));g.setIndex(indices);
 const o=new T.Mesh(g,mat);parent.add(o);return o;
}
function grid(nx,ny,fn,parent,mat){
 const verts=[],faces=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const k=verts.length;verts.push(fn(i/nx,j/ny));
  if(i&&j)faces.push(k-nx-2,k-1,k,k,k-nx-1,k-nx-2);
 }
 return mesh(verts,faces,parent,mat);
}
function panel(arr,d,parent=cove,mat=shared){
 const points=arr.map(([x,y,z=d])=>[x,y,z]);
 return mesh(points,T.ShapeUtils.triangulateShape(points.map(p=>new T.Vector2(...p)),[]).flat(),parent,mat);
}
function rect(x,y,w,h,d,parent,mat){return panel([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],d,parent,mat)}
function anchor(obj,point){obj.position.copy(point);obj.children.forEach(m=>m.geometry.translate(-point.x,-point.y,-point.z));return obj}
const clamp=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
function profile(arr,x){
 for(let i=1;i<arr.length;i++){
  const [a,b]=arr[i-1],[c,d]=arr[i];
  if(x<=c)return T.MathUtils.lerp(b,d,clamp(a,c,x));
 }
 return arr.at(-1)[1];
}
const base=[[94,575],[252,583],[399,600],[522,605],[686,612],[830,618],[969,626],[1135,632],[1428,652],[1672,670]];
const front=[[94,71],[220,58],[399,44],[540,40.3],[716,37.1],[900,33.5],[1107,29.9],[1402,24.55],[1672,21.25]];
// One continuous background surface avoids any gaps around fine rigging and tree silhouettes.
grid(490,164,(u,v)=>{
 const x=-450+2122*u,s=Math.abs(x),low=x<94?536:profile(base,s),y=-145+(Math.max(low+9,589)+145)*v;
 const land=profile(front,s);
 const sky=49+6*clamp(526,710,s)+44*(1-clamp(92,385,s));
 const relief=s<560?1.3*sin(s*.054+y*.022)*cos(.025*y-s*.019)+.42*sin(y*.117+s*.07):.5*cos(s*.037)*sin(y*.033);
 const grade=clamp(250,low,y);
 const depth=T.MathUtils.lerp(sky,land,grade)+relief*grade*(1-grade)*2;
 return [x,y,depth,x<0?Math.abs(86-Math.abs((s+86)%172)):s,Math.min(x<94?575:low-1,Math.max(0,y))];
});
const tower=[[23,1],[57,3],[62,18],[77,28],[89,42],[98,42],[100,36],[131,36],[137,45],[153,47],[162,38],[277,47]];
grid(52,108,(u,v)=>{
 const y=23+253*v,r=profile(tower,y),s=sin((u-.5)*PI);
 return [460+r*s,y,49-r*.044*cos((u-.5)*PI)];
});
for(const [l,yl,m,ym,r,yr,b,d] of [[590,277,675,243,787,266,386,45.8],[685,213,770,179,829,210,313,51.4],[792,169,849,147,901,161,259,53.2],[942,216,1061,166,1117,208,307,46.4],[1218,144,1323,81,1388,103,240,44.3],[1373,133,1486,81,1560,137,321,36.2]]){
 panel([[l,yl,d+1],[m,ym,d],[m,b,d],[l,b,d+1]]);
 panel([[m,ym,d],[r,yr,d+2.6],[r,b,d+2.6],[m,b,d]]);
}
function vault(x,y,w,h,baseY,depth,thick){
 grid(32,9,(u,v)=>[x+w*cos(PI*u)*v,y-h*sin(PI*u)*v,depth+1.02]);
 rect(x-w,y,2*w,baseY-y,depth+1.02);
 grid(40,5,(u,v)=>[x+(w-4*v)*cos(PI*u),y-(h-5*v)*sin(PI*u),depth+1.02*v]);
 grid(40,5,(u,v)=>[x+(w+thick*v)*cos(PI*u),y-(h+thick*v)*sin(PI*u),depth-.054*sin(v*PI)]);
 for(const k of [-1,1]){
  grid(2,8,(u,v)=>[x+k*(w+u*thick*.89),y+(baseY-y)*v,depth-.045]);
  grid(3,8,(u,v)=>[x+k*(w-4*u),y+(baseY-y)*v,depth+1.02*u]);
 }
}
for(const v of [[619,566,68,54,604,38,14],[776,566,78,54,609,35.3,15],[973,550,37,33,618,32,13],[647,436,29,29,488,42,9],[729,431,34,35,489,40.7,9],[806,433,26,31,488,39.6,10],[899,421,44,41,488,37.3,11],[1017,414,49,43,484,35.9,13],[1283,313,69,69,423,33.7,21]])vault(...v);
for(let j=0;j<16;j++){
 const t=j/16,y=566-149*t,d=28.6+4.9*t;
 const left=1104+113*t,right=1271+30*t;
 panel([[left,y,d],[right,y,d],[right,y-5.1,d],[left,y-5.1,d]]);
 panel([[left,y-5,d],[right,y-5,d],[right+2,y-9.4,d+.307],[left+7,y-9.4,d+.307]]);
}
const awning=grid(36,18,(u,v)=>[824+199*u-v*(46-5*u),327-33*u+(65+12*u)*v+2*sin(u*64)*v,36.05-1.6*u-2.33*v]);
const awningRest=awning.geometry.attributes.position.array.slice();
grid(60,5,(u,v)=>[1154+518*u,557-13*u+v*(19+35*u),28.8-8.5*u-.3*v]);
for(const [x,y,r,b,d] of [[1182,535,11,635,28.2],[1268,528,13,640,26],[1429,478,17,657,22.9],[1590,453,23,685,18.9],[1643,467,16,653,21.8]]){
 grid(22,14,(u,v)=>[x+sin(PI*(u-.5))*r,y+(b-y)*v,d-r*d/F*sin(u*PI)]);
}
const boats=[];
for(const [outline,x,y,d] of [
 [[[479,570],[539,582],[582,571],[622,585],[657,578],[645,607],[614,619],[491,625]],563,613,31.6],
 [[[725,572],[770,577],[822,566],[854,582],[843,615],[743,619]],787,607,33.1]
]){
 const group=new T.Group();cove.add(group);
 panel(outline,d,group);boats.push(anchor(group,pos(x,y,d)));
}


// A depth mesh for the launch: near deck, converging gunwales, equipment and gimbal.
const zBow=y=>Math.min(6.65,6.25*185/Math.max(145,y-horizon));
grid(38,52,(u,v)=>{
 const y=713+v*245,half=12+v*395;
 return [1014+half*(u*2-1),y,zBow(y)+.09*sin(u*PI)];
},bow);
for(const side of [-1,1]){
 grid(12,67,(u,v)=>{
  const y=712+v*248;
  const x=1014+side*(9+v*(405-61*u));
  return [x,y,zBow(y)-.13*sin(u*PI)-.16*u];
 },bow);
}
grid(28,22,(u,v)=>[1015+profile([[0,2],[.12,6],[.21,4],[.39,17],[.59,21],[.68,20],[.72,13],[1,18]],v)*(2*u-1),668+55*v,6.23-.07*sin(PI*u)],bow);
function bowPanel(outline,fn=d=>zBow(d)){
 panel(outline.map(([x,y])=>[x,y,fn(y)]),0,bow);
}
bowPanel([[1176,782],[1201,777],[1229,785],[1227,935],[1190,911],[1188,797],[1176,795]],y=>4.16-(y-777)*.003);
bowPanel([[752,933],[777,915],[840,919],[892,945],[734,945]]);
// Projected tubing, including the backpack handle and curved lamp hook.
function curved(parent,points,r,d){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>V(x,y,0)));
 grid(7,62,(u,v)=>{
  const p=path.getPoint(v),t=path.getTangent(v),w=(u*2-1)*r;
  return [p.x-t.y*w,p.y+t.x*w,d-.012*sin(PI*u)];
 },parent);
}
curved(bow,[[865,799],[876,782],[902,777],[926,782],[935,799]],3.6,3.23);
rect(1153,709,8,143,4.07,bow);
curved(bow,[[1157,711],[1150,696],[1135,689],[1123,692],[1115,703],[1116,716]],3.37,4.07);
const packRows=[[795,858,941],[804,840,965],[829,827,976],[879,819,986],[911,826,991],[926,843,957],[930,875,922]];
grid(46,50,(u,v)=>{
 const y=795+135*v,l=profile(packRows,y),r=profile(packRows.map(([y,a,b])=>[y,b]),y);
 return [l+(r-l)*u,y,3.18-.21*Math.pow(sin(PI*u)*sin(PI*v),.46)-.238*v];
},bow);
const lamp=new T.Group();bow.add(lamp);
const shade=[[716,5],[725,7],[734,14],[745,11],[752,24],[761,34],[766,29],[773,24],[813,25],[821,31],[831,27],[841,31],[846,27]];
grid(46,56,(u,v)=>{
 const y=716+130*v,r=profile(shade,y);
 return [1114+r*sin(PI*(u-.5)),y,3.98-r*.0036*sin(u*PI)];
},lamp);
const wick=rect(1102,780,24,35,3.855,lamp,new T.MeshBasicMaterial({map:picture,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
anchor(lamp,pos(1115,716,3.98));
// Water occupies the sea plane, with the reflected harbour rendered every frame.
const reflected=new T.WebGLRenderTarget(768,512,{type:T.HalfFloatType});
const seaG=new T.PlaneGeometry(1,1,208,166);
const coords=seaG.attributes.position;
for(let i=0;i<coords.count;i++){
 const v=coords.getY(i)+.5,d=-8+42*v+117*v**9;
 coords.setXYZ(i,coords.getX(i)*(18+2.65*d),0,-d);
}
const uniforms={paint:{value:picture},mirror:{value:reflected.texture},time:{value:0},pace:{value:0},ship:{value:V()},resolution:{value:new T.Vector2()}};
const seaMat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
 varying vec3 p;
 uniform float time;
 uniform vec3 ship;
 void main(){
  p=position;
  vec2 q=position.xz;
  p.y=.055*sin(dot(q,vec2(.87,.49))+time*1.76)+.035*sin(q.y*1.32+q.x*.45+time*2.37)+.021*sin(q.y*2.64-q.x*1.31+time*2.83);
  p.y*=1.-smoothstep(28.,90.,-p.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 uniform sampler2D paint,mirror;
 uniform float time,pace;
 uniform vec3 ship;
 uniform vec2 resolution;
 varying vec3 p;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 vec3 sampleSea(vec2 xy){
  float x=abs(mod(xy.x+1672.,3344.)-1672.);
  float y=xy.y;
  float edge=clamp(573.+x*.079,577.,697.);
  y=edge+max(0.,y-edge)*.91;
  // Reproject two unobstructed swaths of the illustrated sea onto the wave mesh.
  vec2 clear=vec2(455.+173.*sin(x*.0051+y*.001),751.+54.*sin(y*.014+x*.0013));
  vec3 clean=texture2D(paint,vec2(clear.x/1672.,1.-clear.y/941.)).rgb;
  float side=abs(x-1030.)-max(172.,(y-630.)*1.93);
  float cover=smoothstep(600.,664.,y)*(1.-smoothstep(-62.,73.,side));
  cover=max(cover,smoothstep(834.,939.,y));
  vec3 mainSea=texture2D(paint,vec2(x/1672.,1.-min(y,930.)/941.)).rgb;
  return mix(mainSea,clean,cover);
 }
 void main(){
  vec2 q=p.xz;
  float a=noise(q*vec2(.86,2.32)+time*vec2(.21,.51))-.5;
  float b=noise(q*vec2(2.6,7.7)+time*vec2(-.69,.8))-.5;
  float c=noise(q*vec2(8.,23.)-time*vec2(.6,1.9))-.5;
  vec2 wobble=vec2(.42*b+a,.76*b+1.34*a+.24*c);
  vec2 base=vec2(836.,535.)+vec2(1100.*(p.x-.56*ship.x),2600.)/max(6.6,-p.z+.76*ship.z);
  vec3 art=sampleSea(base+vec2(11.,13.)*wobble);
  vec3 reflection=texture2D(mirror,gl_FragCoord.xy/resolution+wobble*vec2(.026,.071)).rgb;
  float distanceZ=length(cameraPosition-p);
  vec3 water=mix(art,reflection, .21+.39*smoothstep(8.,46.,distanceZ));
  water=mix(water,vec3(.01,.39,.39),.12+.065*b);
  vec2 local=q-ship.xz;
  float side=abs(local.x)-.46*(local.y+6.2);
  float froth=exp(-abs(side+.22*b+.09*a)*3.9)*smoothstep(-6.55,-4.68,local.y);
  water=mix(water,vec3(.97,.97,.87),(.24+.74*pace)*froth*smoothstep(-.29,.4,b+c));
  float glitter=smoothstep(.49,.87,b+a+.31*c);
  water+=vec3(1.,.84,.49)*glitter*.69;
  gl_FragColor=vec4(water,1.);
  #include <colorspace_fragment>
 }`});
const sea=new T.Mesh(seaG,seaMat);sea.frustumCulled=false;world.add(sea);
const response=motion();
// Compensate for the off-axis lens while retaining true camera parallax on the near rig.
bow.matrixAutoUpdate=false;
const lean=new T.Matrix4(),view=new T.Matrix4();

export function draw(t,w,h,dragX=0,dragY=0){
 if(canvas.width!==w||canvas.height!==h){
  renderer.setSize(w,h,false);uniforms.resolution.value.set(w,h);
  reflected.setSize(Math.round(w*.64),Math.round(h*.64));
 }
 const {progress:u,bank,pitch,y,hang,sway,speed,billow}=response(t);
 const aspect=w/h,vertical=aspect<1;
 // Reserve an overscan margin when leaning beyond the painted frame.
 const inset=vertical?.05*Math.abs(dragY):.12*Math.max(Math.abs(dragX),Math.abs(dragY));
 const width=Math.min(1672,941*aspect)*(vertical?1.14:1)/1.075*(1-inset);
 const height=width/aspect;
 const aim=vertical?642+483*u:749+256*u;
 const top=vertical?406+u*42:413+u*30;
 const x=-.92+3.32*u,z=4.2-13.55*u;
 camera.position.set(x+dragX*.16,eye+y*.46+dragY*.05,z);
 camera.rotation.set(pitch*.19+dragY*.022,-dragX*(vertical?.083:.024+u*.004),bank*.31,'YXZ');
 camera.fov=2*Math.atan(.5*H/F)*180/PI;
 camera.setViewOffset(W,H,aim-width/2,top-height/2,width,height);
 camera.updateProjectionMatrix();
 const scale=vertical?1.23:1.085;
 const skew=(aim-W/2-(1015-W/2)*scale)/F;
 // Keep the charted position of the prow as the ship changes heading.
 const shear=(14-(668-horizon)*(scale-1))/F;
 view.set(scale,0,-skew,0,0,scale,-shear,eye*(1-scale),0,0,1,0,0,0,0,1);
 lean.makeRotationFromEuler(new T.Euler(pitch*.29,0,bank*.58,'YXZ'));
 bow.matrix.copy(lean).multiply(view).setPosition(x,eye*(1-scale)+y*.62,z);
 bow.matrixWorldNeedsUpdate=true;
 lamp.rotation.set(sway*.68,0,hang*.98);
 wick.material.opacity=.12+.044*sin(t*10)+.025*cos(t*7);
 boats.forEach((b,i)=>{b.position.y=pos(0,i?607:613,i?33.1:31.6).y+.032*sin(t*2.1+i*2);b.rotation.z=.012*sin(i+t*1.92)});
 const a=awning.geometry.attributes.position;
 for(let i=0;i<a.count;i++){
  const k=Math.floor(i/37)/18;
  a.setY(i,awningRest[3*i+1]+k*k*(.025+.048*billow)*sin(t*3.1+i%37*.37));
 }
 a.needsUpdate=true;
 uniforms.ship.value.set(x,(aim-W/2)/F,z);uniforms.time.value=t;uniforms.pace.value=speed;
 sea.visible=bow.visible=false;cove.scale.y=-1;
 renderer.setRenderTarget(reflected);renderer.render(world,camera);
 renderer.setRenderTarget(null);cove.scale.y=1;sea.visible=bow.visible=true;
 renderer.render(world,camera);
}
