import * as T from 'three';

// Single illustrated mesh rig for all legs, including the swinging lamp and leather pack.
export function launch(picture,leg=0){
const W=1672,H=941,F=1100,horizon=535,eye=2.6;
const {sin,cos,PI}=Math,V=(...p)=>new T.Vector3(...p);
const bow=new T.Group();
const shared=new T.MeshBasicMaterial({map:picture,side:T.DoubleSide});
// Divide by capture depth after rasterisation to retain straight brush strokes
// across surfaces which recede from the original camera.
shared.onBeforeCompile=s=>{
 s.vertexShader='attribute float captureDepth; varying vec3 projected;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n projected=vec3(uv,1.)*captureDepth;');
 s.fragmentShader='varying vec3 projected;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor *= texture2D(map,projected.xy/projected.z);');
};
const pos=(x,y,d)=>V((x-W/2)*d/F,eye+(horizon-y)*d/F,-d);
function mesh(points,indices,parent=bow,mat=shared){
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
function panel(arr,d,parent=bow,mat=shared){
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
const rig=new T.Scene(),cab=new T.PerspectiveCamera(48,1,.06,20);
rig.add(bow);bow.matrixAutoUpdate=false;
const lean=new T.Matrix4(),view=new T.Matrix4();

const tint=[0xffffff,0xe5edf4,0xb2c8e1,0x697ba4].map(x=>new T.Color(x));
return {rig,draw(renderer,t,aspect,{look=0,y=0,bank=0,pitch=0,sway=0,hang=0,dragX=0,dragY=0,flash=0,weather=leg}){
 const vertical=aspect<1;
 shared.color.copy(tint[weather]).multiplyScalar(1+flash*2);
 const height=vertical?1020:Math.min(980,1610/aspect),width=height*aspect;
 const scale=vertical?1.24:1.17;
 const aim=836+width*(-(vertical?1.03:.61)*look+(vertical?2.27:1.21)*dragX),top=Math.min(931-height/2,683-height*.222)-Math.max(0,dragY)*220;
 cab.fov=2*Math.atan(.5*H/F)*180/PI;cab.setViewOffset(W,H,aim-width/2,top-height/2,width,height);
 cab.position.set(0,eye+y*.25,0);
 const skew=-(1015-W/2)*scale/F,shear=(14-(668-horizon)*(scale-1))/F;
 view.set(scale,0,-skew,0,0,scale,-shear,eye*(1-scale),0,0,1,0,0,0,0,1);
 lean.makeRotationFromEuler(new T.Euler(pitch*.33,0,bank*.66,'YXZ'));
 bow.matrix.copy(lean).multiply(view).setPosition(0,eye*(1-scale)+y*.62,0);
 bow.matrixWorldNeedsUpdate=true;
 lamp.rotation.set(sway*.73,0,hang*1.2);
 wick.material.opacity=.12+weather*.092+.044*sin(t*10)+.025*cos(t*7);
 renderer.autoClear=false;renderer.clearDepth();renderer.render(rig,cab);renderer.autoClear=true;
}};
}
