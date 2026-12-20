import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const {sin,cos,PI,abs,exp}=Math;
const V=(...xyz)=>new T.Vector3(...xyz);
const finish=(color,metalness=0,roughness=.54)=>new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(parent,g,m,x,y,z){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;
}
function slab(p,m,x,y,z,w,h,d,r=.008){
 return mesh(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
}
function line(p,m,r,points,n=32){
 const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)));
 return mesh(p,new T.TubeGeometry(curve,n,r,9),m,0,0,0);
}
function peg(p,m,x,y,z,r,h){
 return mesh(p,new T.CylinderGeometry(r,r,h,24),m,x,y,z);
}

// Build the colour and relief from the same growth rings. Fibres curve around knots.
export function cedar(rand){
 const c=document.createElement('canvas');c.width=1024;c.height=1024;
 const g=c.getContext('2d'),im=g.createImageData(1024,1024);
 for(let x=0;x<1024;x++){
  const k=sin(x*.032)*9+sin(x*.011)*13;
  for(let y=0;y<1024;y++){
   const dx=(x-610)/2.65,dy=y-490,d=Math.sqrt(dx*dx+dy*dy);
   const t=y+k+sin(y*.057+x*.014)*2.5+dy*exp(-d*d/5300)*1.7;
   const f=.22*t+1.2*sin(.028*t)+.47*sin(.052*t+x*.028);
   const ring=sin(f)+.38*sin(f*2.03)+.2*cos(f*6);
   const tone=139+ring*20+11*sin(.058*t)+21*(rand()-.5)+9*sin(t*2.67+x*.074)
    +exp(-d*d/1900)*(31*cos(d*.78)-37)-65*exp(-d*d/86);
   const i=(y*1024+x)*4;
   im.data[i]=tone*1.12;im.data[i+1]=tone*.81;im.data[i+2]=tone*.53;im.data[i+3]=255;
  }
 }
 g.putImageData(im,0,0);
 for(let i=0;i<5100;i++){
  const x=rand()*1024,y=rand()*1024,l=3+rand()**4*150;
  g.strokeStyle=i%3?'#38160550':'#fff4c687';g.lineWidth=.4+rand()*1.4;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.63,y+rand()*4,x+l,y+rand()*6-3);g.stroke();
 }
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
 return map;
}

// Combine fixed geometry in its local frame. Articulated parts remain independent.
function batch(parent,materials){
 for(const m of materials){
  const parts=parent.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.material===m);
  if(parts.length<2)continue;
  const buffers=parts.map(o=>{
   o.updateMatrix();
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
   return g.applyMatrix4(o.matrix);
  });
  const merged=mergeGeometries(buffers);
  for(const o of parts){parent.remove(o);o.geometry.dispose()}
  buffers.forEach(b=>b.dispose());
  mesh(parent,merged,m,0,0,0);
 }
}
function clinic(parent,brass){
 const leather=finish(0x7c361f),edge=finish(0x361c18),wax=finish(0xf0bb79),tube=finish(0x092f38,.08,.31);
 const chrome=finish(0xe5ede9,.44,.23),black=finish(0x17191b),red=finish(0x972e1b);
 const kit=new T.Group();parent.add(kit);
 kit.rotation.order='YXZ';kit.rotation.x=-1.06;kit.rotation.y=-.105;
 const panel=(m,x,y,z,w,h,d,r)=>slab(kit,m,x,y,z,w,h,d,r);
 panel(edge,0,0,0,.79,.51,.05,.024);
 panel(leather,0,0,.028,.769,.491,.027,.013);
 const liner=finish(0x3a5651);
 panel(liner,0,0,.043,.708,.43,.012);
 const face=(x,y,z,r,h,m)=>{const a=peg(kit,m,x,y,z,r,h);a.rotation.x=PI/2;return a};
 const stitches=new T.InstancedMesh(new T.BoxGeometry(.012,.0028,.002),wax,144);
 kit.add(stitches);let index=0;
 for(const s of [-1,1]){
  for(let j=-22;j<=22;j++)stitches.setMatrixAt(index++,new T.Matrix4().makeTranslation(j*.016,s*.229,.043));
  for(let j=-13;j<=13;j++)stitches.setMatrixAt(index++,new T.Matrix4().makeRotationZ(PI/2).setPosition(s*.368,j*.016,.043));
  for(const a of [-1,1])face(s*.365,a*.226,.044,.011,.006,brass);
 }
 const path=(mat,r,...pts)=>line(kit,mat,r,pts.map(([x,y,h=.068])=>[x,y,h]));
 // Stethoscope, with folded earpieces, Y junction and raised diaphragm.
 for(const s of [-1,1]){
  const x=-.213;
  path(chrome,.009,[x+s*.048,.154],[x+s*.095,.163],[x+s*.103,.109],[x+s*.082,.025],[x+s*.036,-.017]);
  path(tube,.014,[x+s*.068,.009],[x+s*.018,-.034],[x,-.068]);
  panel(black,x+s*.043,.155,.069,.045,.032,.031,.014).rotation.z=s*.28;
 }
 path(tube,.016,[-.213,-.06],[-.212,-.122],[-.161,-.163],[-.065,-.161],[-.008,-.117],[-.012,-.04],[-.053,.018]);
 for(const [r,z,m] of [[.061,.072,black],[.056,.087,chrome],[.048,.094,brass],[.042,.101,chrome],[.018,.11,tube]])
  face(-.058,.039,z,r,.014,m);
 // Taylor hammer and pocket light in separate saddle loops.
 peg(kit,chrome,.117,-.038,.069,.011,.31);
 peg(kit,brass,.117,-.126,.069,.016,.117);
 const shape=new T.Shape();shape.moveTo(-.067,-.039);shape.lineTo(-.067,.039);shape.lineTo(.078,0);shape.closePath();
 mesh(kit,new T.ExtrudeGeometry(shape,{depth:.024,bevelSegments:3,bevelSize:.008,bevelThickness:.007}),red,.12,.135,.059);
 panel(chrome,.115,.13,.075,.032,.083,.054);
 peg(kit,brass,.267,-.006,.077,.026,.319);
 for(const [y,r,h,m] of [[.152,.034,.072,chrome],[.19,.029,.008,wax],[-.17,.027,.022,black],[-.188,.016,.014,brass],[.105,.027,.014,tube]])
  peg(kit,m,.267,y,.076,r,h);
 panel(chrome,.269,-.095,.107,.009,.131,.008);
 for(const x of [.117,.267]){
  panel(leather,x,-.027,.095,.113,.067,.028,.012);
  for(const s of [-1,1])face(x+s*.042,-.027,.11,.008,.005,brass);
 }
 panel(edge,-.212,-.086,.088,.088,.032,.012);
 batch(kit,[chrome,tube,black,brass,leather,edge]);
 return kit;
}

export function rig(boat,scene,grain,rand,lamp,shine,point,strength,leg,pack=null){
 const bronze=finish(0xad682e,.38,.32),gold=finish(0xe5a64f,.36,.28),tar=finish(0x291d18),rope=finish(0xb18d5e);
 const timber=color=>new T.MeshStandardMaterial({color,map:grain,bumpMap:grain,bumpScale:.012,roughness:.66-strength*.31});
 const cedar=timber(0x99623d),edge=timber(0x75462b);
 const boards=[0x9e6945,0x76462f,0x885533,0x9e6035].map(c=>{
  const mat=timber(c);
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 plank;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplank=position;');
   shader.fragmentShader='varying vec3 plank;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float worn=smoothstep(.054,.07,abs(plank.x));
    float grain=texture2D(map,vMapUv*vec2(2.,1.8)).r;
    outgoingLight*=.66+.56*grain;
    outgoingLight+=worn*grain*(.11+.52*outgoingLight)*vec3(.72,.49,.24);
    #include <opaque_fragment>
   `);
  };return mat;
 });
 const grainUV=(mesh,i)=>{
  const {position:p,uv}=mesh.geometry.attributes;
  for(let j=0;j<p.count;j++)uv.setXY(j,p.getZ(j)*.46+.38+i*.315,p.getX(j)*1.7+i*.381+.5);
 };
 for(let i=-6;i<=6;i++){
  const x=i*.142,end=3.33*(1-(abs(x)+.065)/1.02)**.408;
  const plank=slab(boat,boards[(i+6)%4],x,.532,-end/2,.139,.047,end,.007);
  grainUV(plank,i);
  for(let z=1.38+rand()*.18;z<end-.04;z+=.73){
   for(const s of [-1,1]){
    peg(boat,tar,x+s*.043,.556,-z,.009,.002);
    peg(boat,bronze,x+s*.043,.557,-z,.006,.002);
   }
  }
  for(let j=0;j<6;j++){
   const z=-1-rand()*(end-1.12);
   line(boat,bronze,.00085,[[x+.063,.555,z],[x+.063,.556,z-.03],[x+.064,.555,z-.109]],4);
  }
 }
 for(const s of [-1,1]){
  const rail=Array.from({length:32},(_,i)=>{const z=1+i*.074;return [s*1.07*(1-(z/3.4)**2.45),.682+.8*(z/3.4)**4,-z]});
  line(boat,edge,.055,rail,72);
  line(boat,bronze,.009,rail.map(([x,y,z])=>[x-s*.05,y+.018,z]),72);
 }
 batch(boat,[bronze,tar]);
 const kit=pack||clinic(boat,gold);
 if(pack)boat.add(pack);
 // Soft contact occlusion on the boards below the leather roll and the lamp post.
 const shade=document.createElement('canvas');shade.width=shade.height=128;
 const ctx=shade.getContext('2d'),fade=ctx.createRadialGradient(64,64,2,64,64,64);
 fade.addColorStop(0,'#130800ee');fade.addColorStop(.56,'#140900a0');fade.addColorStop(1,'#14090000');
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
 function occlusion(x,z,w,h){
  const obj=mesh(boat,new T.PlaneGeometry(w,h),shadow,x,.559,z);obj.rotation.x=-PI/2;return obj;
 }
 const under=occlusion(-.26,-1.91,1.31,.94),foot=occlusion(.49,-1.98,.57,.67);
 occlusion(0,-2.38,1.19,.55);

 const stand=new T.Group();if(!pack)boat.add(stand);
 slab(stand,edge,0,.655,-.132,.71,.198,.077);
 slab(stand,cedar,0,.582,.13,.71,.052,.145);
 const bracket=new T.Group();boat.add(bracket);
 slab(bracket,edge,.153,.961,0,.068,.85,.079);
 slab(bracket,cedar,.047,1.397,0,.321,.056,.08);
 for(const y of [.68,1.22,1.367])slab(bracket,bronze,.153,y,0,.077,.032,.088);
 line(bracket,bronze,.011,[[.15,1.21,0],[.091,1.313,0],[-.059,1.379,0]]);
 line(bracket,gold,.009,[[0,1.388,0],[0,1.316,0],[0,1.283,.028],[0,1.306,.051]]);
 const pivot=new T.Group();bracket.add(pivot);pivot.position.y=1.311;
 pivot.add(lamp,shine,point);
 lamp.position.set(0,-.637,.018);shine.position.set(0,-.38,.075);point.position.set(-.05,-.373,.176);
 const travel=pack?()=>{}:channel(scene,edge,cedar,rope,bronze,leg,rand);
 return (t,aspect,u,wave,response)=>{
  const narrow=Math.min(1,aspect/.65);
  if(pack){
   kit.position.set(-.288*narrow,.552,-1.938);
   kit.rotation.set(-.08,-.26,.012*Math.sin(t*2.6));
  }else kit.position.set(-.249*narrow,.725,-1.965);
  under.position.x=kit.position.x;foot.position.x=.49*narrow;
  stand.position.copy(kit.position);stand.position.y=0;stand.rotation.y=kit.rotation.y;
  bracket.position.set(.485*narrow,0,-1.99);
  if(response){
   pivot.rotation.z=response.hang;
   pivot.rotation.x=response.sway;
   kit.rotation.z=-.14*response.bank;
   kit.rotation.x=-.08-.12*response.pitch;
   return;
  }
  // A damped pendulum driven by delayed roll and pitch. Sample in time, independent of frame rate.
  let roll=0,pitch=0;
  for(let i=0;i<36;i++){
   const lag=i*.06,k=.06*5.95*Math.exp(-1.65*lag)*sin(5.64*lag);
   roll+=k*.18*(wave(.8,0,t-lag)-wave(-.8,0,t-lag));
   pitch+=k*.18*(wave(0,-2,t-lag)-wave(0,2,t-lag));
  }
  pivot.rotation.z=-roll*.82+.045*sin(t*3.25)+strength*.036*sin(4.4*t);
  pivot.rotation.x=-pitch*.54+.032*cos(2.7*t);
  travel(t,u);
 };
}


export function channel(scene,oak,wood,rope,bronze,leg,rand,limestone){
 const world=new T.Group();scene.add(world);
 const stormLight={value:0};
 const stone=finish([0xb07b53,0x927764,0x756b62,0x484457][leg],0,.92);
 stone.vertexColors=true;
 if(limestone)stone.onBeforeCompile=shader=>{
  shader.uniforms.limestone={value:limestone};
  shader.uniforms.squall={value:leg/3};
  shader.uniforms.skyPulse=stormLight;
  shader.vertexShader='varying vec3 rockPos,rockNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockPos=position;rockNormal=normal;');
  shader.fragmentShader='varying vec3 rockPos,rockNormal; uniform sampler2D limestone;uniform float squall,skyPulse;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
   vec3 q=rockPos;
   vec3 face=normalize(cross(dFdx(q),dFdy(q)));
   vec3 shaded=normalize(mix(face,normalize(rockNormal),.72*smoothstep(.72,.95,squall)));
   vec3 N=abs(shaded);
   N*=N; N/=max(.001,N.x+N.y+N.z);
   vec3 mineral=texture2D(limestone,q.yz*.23).rgb*N.x+texture2D(limestone,q.xz*.23).rgb*N.y+texture2D(limestone,q.xy*.23).rgb*N.z;
   float fleck=texture2D(limestone,(q.xy+q.z*.61)*.82).g;
   float layer=abs(fract(q.y*1.21+q.x*.36+q.z*.25+.39*mineral.r+.11*fleck)-.5);
   float joint=smoothstep(.006,.094,layer);
   float wash=smoothstep(.05,.92,q.y+.59*(fleck-.53));
   float light=clamp(.63+dot(outgoingLight,vec3(1.2,2.,.8)),.43,1.5);
   vec3 stone=mix(vec3(.42,.278,.187),vec3(.097,.113,.166),squall);
   vec3 grain=pow(max(vec3(.06),mineral*1.86),vec3(2.12))*(.21+fleck*1.49)*(.47+.53*joint);
   vec3 moss=mix(vec3(.048,.079,.025),vec3(.019,.036,.045),squall);
   stone=mix(stone,moss,.81*N.y*smoothstep(.41,.68,mineral.g+.22*fleck));
   vec3 color=stone*grain*light*(.64+.41*abs(dot(N,vec3(.39,.93,.15))));
   color*=mix(vec3(.26,.43,.44),vec3(1.),wash);
   color+=vec3(.032,.086,.099)*(1.-wash)*fleck;
   if(squall>.99){
    vec3 facing=shaded;
    float vein=texture2D(limestone,(q.xy+q.z*.3)*.087).g;
    float ledges=q.y*.55+sin(q.x*.54-q.z*.25)*.44+vein*1.4+.12*fleck;
    float strata=.54+.46*smoothstep(.018,.29,abs(fract(ledges)-.5));
    float rift=(q.x+q.y*.23+q.z*.51)*.72+vein*.42+fleck*.09;
    strata*=.59+.41*smoothstep(.0,.135,abs(fract(rift)-.5));
    float moon=clamp(dot(facing,normalize(vec3(-.66,.74,.28))),0.,1.);
    float glaze=pow(max(0.,dot(facing,normalize(vViewPosition+vec3(-3.,12.,-6.)))),7.);
    float cup=length(vec2(q.x*.91,(q.y-.12)*.77));
    float rim=exp(-abs(cup-2.23)*1.24-abs(q.z+34.35)*.33);
    float grainL=dot(color,vec3(.27,.59,.14));
    float shade=clamp(grainL*.53+.067*vein,.012,.18)*strata;
    color=vec3(.49,.65,.98)*shade*(.56+1.67*moon);
    color+=vec3(.087,.133,.201)*glaze*(.063+.39*fleck);
    color+=vec3(.017,.038,.062)*(1.-wash)*(.31+vein);
    color+=vec3(.94,.325,.063)*rim*(.027+shade*.78)*(.44+abs(facing.x));
    color+=skyPulse*vec3(.25,.43,.86)*(.068+.83*moon+.27*glaze)*strata;
    color*=.64+.36*smoothstep(.0,2.4,q.y+vein);
    color=mix(color,vec3(.035,.066,.12),smoothstep(1.1,6.1,-q.z-34.)*.32);
    color=mix(color,vec3(.046,.078,.153),smoothstep(38.,66.,-q.z)*.66);
   }
   vec3 haze=mix(vec3(.32,.48,.59),vec3(.065,.083,.15),squall);
   outgoingLight=mix(color,haze,smoothstep(7.,47.,length(vViewPosition))*.35);
   #include <opaque_fragment>
  `);
 };
 function crag(r){
  const geo=new T.DodecahedronGeometry(r,4),p=geo.attributes.position;
  const rgb=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const seam=sin(x*5+z*2+y*3)+.3*sin(x*13+z*17)+.2*cos(y*27+x*7);
   const k=1+.132*seam+.042*sin(y*16+z*4);
   const w=leg===3?.071:.22;
   const shape=leg===3?1+.48*(k-1):k;
   p.setXYZ(i,x*shape+w*y,y*shape+.051*sin(x*5)-.065*sin(y*8.+2*x),z*shape+.15*y);
   const value=.71+.19*seam+.12*sin(y*24+x*2)+.12*cos(z*28+x*47);
   rgb.set([value*1.15,value,value*.91],3*i);
  }
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));if(leg!==3)geo.computeVertexNormals();return geo;
 }
 function rocks(side,z,n,size){
  for(let i=0;i<n;i++){
   const r=size*(.27+.78*rand());
   const b=mesh(world,crag(r),stone,side*(2.7+rand()*2.8+r*.47),-.29,z+rand()*3);
   b.scale.set(1,.6+rand(),1.32);b.rotation.set(rand(),rand(),rand());
  }
 }
 const paint=finish(0x1b5d5b),stripe=finish(0xe2cdb0);
 function pier(s,z){
  for(let i=0;i<24;i++){
   slab(world,i%4?wood:oak,s*3.62,.54,z+i*.32,4.21,.16,.309,.015);
  }
  slab(world,oak,s*1.7,.32,z+3.68,.26,.34,7.67);
  for(let i=0;i<4;i++){
   const a=z+i*2.38,x=s*1.58;
   peg(world,oak,x,.22,a,.144,2.58);
   peg(world,paint,x,1.39,a,.15,.25);peg(world,stripe,x,1.338,a,.153,.043);
   peg(world,bronze,x,1.529,a,.151,.032);
   for(let j=0;j<4;j++)mesh(world,new T.TorusGeometry(.152,.023,7,21),rope,x,.99+.043*j,a).rotation.x=PI/2;
   if(i)line(world,rope,.03,[[x,1.095,a],[x,.847,a-1.19],[x,1.095,a-2.38]]);
  }
 }
 let shimmer;
 pier(-1,-9.4);rocks(-1,-12,11,1.55);rocks(1,-16,8,1.08);
 if(leg<3){
  pier(1,-37.4);rocks(1,-40,16,2.7);rocks(-1,-39,12,1.6);
 }
 else{
  for(const s of [-1,1]){
   rocks(s,-36,23,3.1);
   for(let i=0;i<9;i++){
    const a=i*.18;
    const obj=mesh(world,crag(1.67),stone,s*4*cos(a),5*sin(a),-36+rand()*.56);
    obj.scale.set(1,1.22,1.15);obj.rotation.z=a*s;
   }
  }
  // Angled ridges break the simple arch. Leave a clear central channel.
  for(const s of [-1,1]){
   for(let i=0;i<12;i++){
    const x=(5.1+1.47*i)*s,z=-38.8-rand()*6.2;
    const r=1.3+rand()*1.67;
    const rise=(s===1?5.8:4.9)+3.7*Math.sin(i*.72+.22*s)+2.92*rand();
    const needle=mesh(world,crag(r),stone,x,.82,z);
    needle.scale.set(.91+rand()*.59,Math.max(1.7,rise/r)*.91,1.27);
    needle.rotation.z=.12+.18*rand();
    const shelf=mesh(world,crag(.73+r*.48),stone,x*.96,-.14,z+5.5);
    shelf.scale.set(1.57,.7+rand(),1.74);
   }
   for(let i=0;i<9;i++){
    const side=mesh(world,crag(.58+rand()*.73),stone,s*(3.66+rand()*2.33),-.2,-23-rand()*9);
    side.scale.set(1.19,.72+rand(),1.34);
   }
  }
  // Threads define the mouth of the cocoon without obscuring the passage.
  const silk=finish(0xe8ac68,.19);silk.emissive.set(0xa2571b);
  for(const side of [-1,1])for(let j=0;j<9;j++){
   const a=j*.24;
   line(world,silk,.008+rand()*.012,[[side*(2.56+.46*cos(a*3)),.35+a,-34],[side*(1.91+.34*cos(a)),1.91+a*.37,-34.5],[side*(1.45-.61*a),3.19+.4*cos(a),-34.24],[side*(.72-a*.55),4.42,-34.8]]);
  }
  // Lower sweeps of thread, with three stray lines catching the light.
  for(const side of [-1,1])for(let j=0;j<6;j++){
   const x=side*(1.12+.14*j);
   const top=side*(.21+j*.17);
   line(world,silk,.009+.003*(j%2),[[side*4.28,.54+.2*j,-34.88],[side*3.24,1.01+.16*j,-32.5-.19*j],[x*1.33,1.23+.21*j,-32.82],[x,2.61+.1*j,-33.98],[top,3.64+.3*sin(j),-34.46],[top*1.06,4.16,-35.93]],26);
  }
  const breeze={value:0};
  silk.onBeforeCompile=shader=>{
   shader.uniforms.windTime=breeze;
   shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float span=smoothstep(.9,1.6,position.y)*(1.-smoothstep(2.7,3.73,position.y));
    transformed.x+=.066*span*sin(windTime*3.4+position.y*2.41+position.x);
    transformed.z+=.096*span*cos(windTime*4.3+position.z*1.95);
   `);
  };
  batch(world,[silk]);
  const glow=new T.PointLight(0xf07829,9,7);glow.position.set(0,1.5,-34);world.add(glow);
  // Several rings of basalt inside the arch give the light a surface at
  // different depths. The distant chamber stays below the water line.
  const wall=finish(0x131728,.02,.77);
  for(let j=0;j<3;j++)for(let i=0;i<=10;i++){
   const a=i*.31416;
   const rock=mesh(world,crag(1.02+rand()*.71),wall,(3.58-.38*j)*cos(a),3.86*sin(a),-37.3-j*1.54);
   rock.scale.set(.87,1.23,1.36);
  }
  batch(world,[wall]);
  const dark=new T.ShaderMaterial({
   vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 uv0;void main(){
    vec2 p=uv0-.5;
    float lumen=exp(-length((p-vec2(.025,.12))*vec2(9.,16.)));
    float lintel=1.-smoothstep(.015,.23,length(p-vec2(0.,.12)));
    vec3 room=vec3(.023,.046,.099)+vec3(.17,.071,.012)*lumen+vec3(.07,.03,.01)*lintel;
    gl_FragColor=vec4(room,1.);
   }`
  });
  mesh(world,new T.PlaneGeometry(12,12),dark,0,0,-41.69);

  const sparks=firelight(world,rand,glow,silk);
  shimmer=(t,u)=>{breeze.value=t;sparks(t,u)};
 }
 batch(world,[stone,oak,wood,paint,bronze,rope,stripe]);
 const float=new T.Group();world.add(float);
 peg(float,paint,0,.18,0,.226,.49);peg(float,stripe,0,.22,0,.23,.09);peg(float,bronze,0,.63,0,.037,.49);
 const red=finish(0xb54421);mesh(float,new T.SphereGeometry(.107,12,9),red,0,.894,0);
 return (t,u,flash=0)=>{
  stormLight.value=flash;
  shimmer?.(t,u);
  world.position.z=26.1*u;
  float.position.set(-2.41,.08*sin(t*3.7),-21);
  float.rotation.z=.21*sin(t*3.2);
 };
}


// A single soft point field for sparks. The small ones describe the depth of
// the opening. A few break off and are carried toward the oncoming boat.
function firelight(parent,rand,light,silk){
 const count=95,positions=new Float32Array(count*3),seeds=new Float32Array(count*4);
 const radiance=new Float32Array(count*3);
 for(let i=0;i<seeds.length;i++)seeds[i]=rand();
 const sheet=document.createElement('canvas');sheet.width=sheet.height=96;
 const ctx=sheet.getContext('2d'),fade=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [at,a] of [[0,1],[.064,.95],[.135,.53],[.26,.25],[.49,.088],[1,0]])fade.addColorStop(at,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
 const flecks=new T.BufferGeometry();
 flecks.setAttribute('position',new T.BufferAttribute(positions,3));
 flecks.setAttribute('color',new T.BufferAttribute(radiance,3));
 const stars=new T.Points(flecks,new T.PointsMaterial({map:new T.CanvasTexture(sheet),size:.52,vertexColors:true,
  transparent:true,opacity:.98,depthWrite:false,blending:T.AdditiveBlending}));
 stars.frustumCulled=false;parent.add(stars);
 return (t,u)=>{
  light.intensity=7+1.74*sin(t*4.25)+1.42*cos(t*7.37);
  silk.emissiveIntensity=.79+.2*cos(t*3.54)+.12*sin(t*6.4);
  for(let j=0;j<count;j++){
   const i=j*4,a=seeds[i],b=seeds[i+1],c=seeds[i+2],d=seeds[i+3];
   const phase=(c+t*(.092+.096*a))%1;
   const stray=j<22,angle=t*(.85+d)+a*PI*2;
   const z=stray?-35.6+phase*9.8:-35.2+2.84*c;
   const x=(2*a-1)*(stray?2.25:1.76)+.21*sin(angle*2.71)+.39*cos(t*1.58+c*7);
   const y=(stray?1.11+.48*b:.46+.65*b)+phase*(stray?2.22:1.98)+.15*sin(angle*3.);
   const bright=sin(phase*PI)**.86*(1.06+.6*sin(angle*7.6))*(stray?.58:1.)*(.74+.43*u);
   positions[j*3]=x;positions[j*3+1]=y;positions[j*3+2]=z;
   radiance[j*3]=bright;radiance[j*3+1]=bright*.39;radiance[j*3+2]=bright*.053;
  }
  flecks.attributes.position.needsUpdate=flecks.attributes.color.needsUpdate=true;
 };
}
