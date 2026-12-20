import * as T from 'three';
const {sin,cos,PI}=Math;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);

// Both the front and the panel seen through the opening belong to the actual
// first ward. The back plate sits just beyond the swing of the doors.
export function guildGate(cove){
 const root=new T.Group();root.position.set(.66,6.67,-14.72);cove.add(root);
 const loader=new T.TextureLoader();
 function painted(name){
  const path='voyage/lantern/'+name+'.webp';
  const map=loader.load(window.ithacaImages?.[path]||path);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=6;return map;
 }
 const room=painted('room-lin'),face=painted('gate');
 const res=new T.Vector2(1,1),clock={value:0},opening={value:0};
 const warm=new T.ShaderMaterial({
  uniforms:{room:{value:room},res:{value:res},opening,clock},
  vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   uniform sampler2D room;uniform vec2 res;uniform float opening,clock;
   void main(){
    vec2 uv=gl_FragCoord.xy/res;
    float ratio=res.x/res.y;
    float h=min(1.,1.5/ratio)*(.94+.06*opening);
    uv=(uv-.5)*vec2(h*ratio/1.5,h)+vec2(.5,.5);
    float sea=smoothstep(.475,.489,uv.y)*(1.-smoothstep(.552,.568,uv.y))*smoothstep(.33,.43,uv.x)*(1.-smoothstep(.67,.74,uv.x));
    vec3 light=texture2D(room,uv+vec2(0.,sea*.00135*cos(clock*2.+uv.y*249.))).rgb;
    vec2 beam=(uv-vec2(.525,.742))*vec2(1.5,1.);
    light+=vec3(1.,.63,.224)*(exp(-14.*length(beam))*.46+.069*sea*max(0.,sin(clock*2.+433.*uv.y)));
    gl_FragColor=vec4(light*(.82+.23*opening),1.);
    #include <colorspace_fragment>
   }`
 });
 function add(p,geom,material,x,y,z){
  const mesh=new T.Mesh(geom,material);
  mesh.position.set(x,y,z);p.add(mesh);return mesh;
 }
 const light=add(root,new T.PlaneGeometry(2.62,3.56),warm,0,1.716,-.067);
 light.onBeforeRender=renderer=>renderer.getDrawingBufferSize(res);
 const sun=new T.DirectionalLight(0xfff5e9,2.12);sun.position.set(-4,6,3);
 const bounce=new T.DirectionalLight(0xffe1b9,.87);bounce.position.set(3,-2,5);
 const sky=new T.HemisphereLight(0xffedd9,0xc08667,1.39);
 root.add(sun,bounce,sky);sun.target=root;bounce.target=root;
 const timber=new T.MeshStandardMaterial({map:face,roughness:.83,color:0xb9f9fc,emissiveMap:face,emissive:0x416469});
 const brass=new T.MeshStandardMaterial({color:0xe5ae5b,roughness:.39,metalness:.33});
 const gold=new T.MeshStandardMaterial({color:0xffdf8a,roughness:.28,metalness:.29});
 const enamel=new T.MeshStandardMaterial({color:0x2d5752,roughness:.38});
 const bronze=new T.MeshStandardMaterial({color:0x7a4f2c,roughness:.56,metalness:.27});
 const seam=new T.MeshStandardMaterial({color:0x412817});
 const shaded=new T.MeshBasicMaterial({color:0x301405,transparent:true,opacity:.44,depthWrite:false});
 const cube=new T.BoxGeometry(),bead=new T.SphereGeometry(.0065,9,6);
 function box(p,x,y,z,w,h,d,mat){
  const mesh=add(p,cube,mat,x,y,z);mesh.scale.set(w,h,d);return mesh;
 }
 function disk(p,r,x,y,z,mat){
  return add(p,new T.CylinderGeometry(r,r*.974,.012,40).rotateX(PI*.5),mat,x,y,z);
 }
 const hinge=[],pull=[];
 const loop=new T.TorusGeometry(.103,.017,14,46);
 const trim=new T.TorusGeometry(.103,.0024,8,46);
 for(const s of [-1,1]){
  const leaf=new T.Group();hinge.push(leaf);leaf.position.x=s*1.295;root.add(leaf);
  const X=-s*.647;
  box(leaf,X,1.726,.002,1.292,3.49,.109,seam);
  // UVs in coordinates of the artist's elevation, from the bottom up.
  function panel(u,v,U,V,z){
   const w=1.292*(U-u),h=3.49*(V-v);
   const piece=new T.PlaneGeometry(w,h);
   const uv=piece.attributes.uv;
   for(let i=0;i<uv.count;i++){
    uv.setXY(i,(s>0?.5:0)+.5*(s>0?1-U:u)+uv.getX(i)*(U-u)*.5,v+uv.getY(i)*(V-v));
   }
   const x=-s*1.292*(u+U)*.5,y=-.019+3.49*(v+V)*.5;
   if(z>.065)box(leaf,x,y,(z+.057)*.5,w,h,z-.058,bronze);
   add(leaf,piece,timber,x,y,z);
  }
  panel(0,0,1,1,.059);
  panel(0,0,.1535,1,.091);
  for(const [v,V] of [[.006,.078],[.589,.638],[.947,.999]])panel(.1535,v,1,V,.095);
  const x=-s*.997;
  // Pin through a repoussé rosette, a recessed enamel dial and scalloped rim.
  disk(leaf,.134,x+.009,1.526,.064,shaded);
  disk(leaf,.123,x,1.538,.077,bronze);
  disk(leaf,.112,x,1.538,.091,brass);
  disk(leaf,.094,x,1.538,.101,enamel);
  add(leaf,new T.TorusGeometry(.095,.004,7,42),gold,x,1.538,.111);
  for(let j=0;j<16;j++){
    const h=j*PI/8;
    const seed=add(leaf,bead,j%2?gold:brass,x+.072*cos(h),1.538+.072*sin(h),.112);
    seed.rotation.z=h;seed.scale.set(j%2?1.36:2.45,1.15,1);
  }
  disk(leaf,.048,x,1.538,.116,brass);
  disk(leaf,.034,x,1.538,.127,bronze);
  const peg=box(leaf,x,1.534,.159,.045,.055,.072,brass);
  peg.rotation.z=PI/4;
  const ring=new T.Group();ring.position.set(x,1.514,.191);leaf.add(ring);
  const shadow=add(leaf,loop,shaded,x+.02,1.38,.08);
  pull.push({ring,shadow});
  add(ring,loop,brass,0,-.103,0);
  add(ring,trim,gold,0,-.103,.016);
  for(const n of [-2,-1,0,1,2]){
   const a=n*.089;
   const rib=add(ring,new T.TorusGeometry(.0178,.0028,7,20),n===0?gold:bronze,.103*sin(a),-.103-.103*cos(a),0);
   rib.rotation.set(0,PI/2,a+.0001,'ZXY');
  }
  const hook=add(leaf,new T.TorusGeometry(.029,.009,10,21),gold,x,1.526,.184);
  hook.rotation.y=PI*.5;
 }
 box(root,0,3.55,.049,2.96,.166,.24,enamel);
 box(root,0,3.635,.136,2.99,.039,.128,brass);
 for(const s of [-1,1])box(root,s*1.379,1.71,0,.147,3.52,.194,enamel);
 return t=>{
  clock.value=t;opening.value=ease((t-8.62)/1.77);
  hinge.forEach((leaf,i)=>{
   const phase=t-(i?8.59:8.48);
   leaf.rotation.y=(i?1:-1)*1.52*ease(phase/(i?1.54:1.64));
   const knock=Math.max(0,phase+(i?.09:.29)),strike=Math.max(0,phase);
   const tilt=Math.exp(-2.7*knock)*sin(knock*13.28)*(i?.23:.79);
   const arc=.077+.61*Math.abs(tilt)+.34*Math.exp(-1.58*strike)*Math.abs(sin(strike*9.4));
   const {ring,shadow}=pull[i];
   ring.rotation.x=-arc;
   ring.rotation.z=.017*sin(2.1*t+i)+.14*(i?-1:1)*Math.exp(-1.3*strike)*sin(strike*8.3);
   shadow.position.y=1.38+.102*(1-cos(arc))-.061*arc;
   shadow.scale.y=cos(arc);
  });
 };
}
