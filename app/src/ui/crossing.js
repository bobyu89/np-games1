import {launch} from './launch.js';
import {cedar,channel} from './voyageDetail.js';
import * as T from 'three';
import {arrivalScene} from './harbor3d.js';

export async function crossing(canvas,asset,leg=0,preview=false,flashes=true,signal){
 const load=async key=>{const im=new Image();im.src=asset('voyage/'+key+'.webp');await im.decode();return im};
 const [stone,sea,quay,art]=await Promise.all([new T.TextureLoader().loadAsync(globalThis.isleMaps?.[1]||asset('voyage/limestone.jpg')),load(['clear','cloud','mist','night'][leg]),load('quay'),new T.TextureLoader().loadAsync(globalThis.paintURL||asset('voyage/prow.png'))]);
 if(signal?.aborted){stone.dispose();art.dispose();return}
 stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.anisotropy=4;
 art.colorSpace=T.SRGBColorSpace;art.anisotropy=4;
 const prow=launch(art,leg),weather=new T.Scene();
 const strength=[.14,.31,.54,1][leg],day=[1,.79,.38,0][leg];
 const {sin,cos,exp,max}=Math;
 let seed=887;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const coast=new T.Texture(sea);coast.needsUpdate=true;
 const setup=({boat,cam,scene,water,sky,gulls,rim,sun,uniforms,halo})=>{
  boat.visible=false;
  cam.fov=72;cam.far=400;
  for(let g of gulls)g.visible=false;
  scene.children.filter(x=>x.isHemisphereLight).forEach(x=>{x.intensity=.68+day*1.63;x.color.set(0x6088a4).lerp(new T.Color(0xffefd2),day);x.groundColor.set(0x092334).lerp(new T.Color(0xb7986b),day)});
  sun.color.set(0xbddaff).lerp(new T.Color(0xffd592),day);rim.color.set(0x8ab4d9);rim.intensity=.52;
  const grain=cedar(rand);
  const oak=new T.MeshStandardMaterial({map:grain,color:0x79553c,roughness:.72});
  const boards=new T.MeshStandardMaterial({map:grain,color:0xc48954,roughness:.63});
  const rope=new T.MeshStandardMaterial({color:0xbe9565});
  const bronze=new T.MeshStandardMaterial({color:0xbe8340,metalness:.45,roughness:.42});
  const motion=channel(scene,oak,boards,rope,bronze,leg,rand,stone);
  uniforms.limestone={value:stone};
  const N=256,noise=new T.DataTexture(Uint8Array.from({length:4*N*N},()=>rand()*255),N,N);
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;
  const bolts=[0,1].map(b=>{
    const c=document.createElement('canvas');c.width=1024;c.height=768;let g=c.getContext('2d');
    function arc(x,y,h,d){
     g.beginPath();g.moveTo(x,y);let children=[];
     for(let i=1;i<=32;i++){
      x+=(rand()-.5)*h*.074+d/32;y+=h/32;g.lineTo(x,y);
      if(h>180&&i<28&&rand()<.16)children.push([x,y,h*.31,(rand()-.5)*h*.46]);
     }
     g.lineWidth=h/365;g.strokeStyle='#ffffff';g.shadowColor='#94deff';g.shadowBlur=13;g.stroke();g.stroke();
     children.forEach(a=>arc(...a));
    } arc(520,-2,790,b?-80:70);return new T.CanvasTexture(c)
  });
  Object.assign(uniforms,{travel:{value:0},strength:{value:strength},day:{value:day},coast:{value:coast},noiseMap:{value:noise},zap:{value:bolts[0]},energy:{value:0},struck:{value:0}});
  const common=`
  uniform sampler2D coast,noiseMap,zap;uniform float clock,energy,struck,day,strength,travel;
  float n(vec2 p){return texture2D(noiseMap,(p+.5)/256.).r;}
  float fb(vec2 p){float f=0.;float a=.54;for(int i=0;i<6;i++){f+=n(p)*a;p=mat2(1.7,-1.18,1.18,1.7)*p+22.1;a*=.5;}return f;}
  float seaLevel(vec2 p){return strength*(.6*sin(.42*p.y+.12*p.x+clock*1.7)+.42*sin(.67*p.x-.18*p.y-clock*2.3)+.21*sin(p.y*.88+.67*p.x+clock*2.9)+.12*sin(p.y*1.66-p.x*.72+clock*3.4)+.06*sin(p.y*3.13+.98*p.x-clock*4.5));}
  vec3 fog(){return mix(vec3(.15,.25,.38),vec3(.16,.56,.73),day)+energy*vec3(.38,.48,.53);}
  varying vec3 pos;
  `;
  sky.geometry.dispose();sky.geometry=new T.SphereGeometry(220,36,22);
  sky.material.side=T.BackSide;
  sky.material.vertexShader='varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  sky.material.fragmentShader=common+`
  void main(){
    vec3 d=normalize(pos-cameraPosition);
    vec2 coord=d.xy/max(.05,-d.z);
    float y=max(.01,d.y+.135);
    vec2 q=d.xz*2.3/y+vec2(-clock*.23,0);
    float cloud=fb(q+fb(q*.7+10.)*2.4);
    float edge=fb(q+.28+cloud);
    float inside=smoothstep(.16,.77,.75*cloud+.25*edge);
    float focal=mix(1.12,.69,travel);
    float bearing=.055-.123*travel;
    vec2 uv=vec2(.5+bearing,.434)+vec2(atan(coord.x)*.431,coord.y*.699)*focal;
    uv.y=min(uv.y,.88)+.11*(1.-exp(-max(0.,uv.y-.88)*9.));
    vec3 col=texture2D(coast,uv).rgb;
    float x=coord.x-struck;
    float glow=exp(-3.9*length(vec2(x,coord.y-.2)));
    col+=energy*vec3(.59,.76,1.)*(.12+2.6*glow)*(1.1-inside);

    vec2 st=vec2(x+.5,coord.y*1.23);
    if(st.x>0.&&st.x<1.&&st.y>=0.&&st.y<1.)col+=vec3(.76,.91,1.)*texture2D(zap,st).a*energy*1.55;
    gl_FragColor=vec4(col,1.);
  }`;
  water.material.vertexShader=common+`
   void main(){vec2 p=position.xz*(9.+78.*dot(position.xz,position.xz));pos=vec3(p.x,seaLevel(p),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`;
  water.material.fragmentShader=common+`
   uniform mat4 ship;
   float ripple(vec2 p){return .19*fb((p-vec2(0.,travel*26.1))*vec2(1.2,2.1)+clock*.72)+.038*fb(p*vec2(6.,8.)-clock);}
   void main(){
    vec3 b=(ship*vec4(pos,1.)).xyz;
    // The launch now renders over the surface. The original hull cutout
    // would punch a black hole through a crest on the upward roll.
    vec2 p=pos.xz;
    float r=ripple(p),dist=distance(pos,cameraPosition),e=.03+.0015*dist;
    vec2 a=p+vec2(e,0),c=p+vec2(0,e);
    vec2 slope=(vec2(seaLevel(a)+ripple(a),seaLevel(c)+ripple(c))-seaLevel(p)-r)/e;
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y)),v=normalize(cameraPosition-pos),R=reflect(-v,N);
    float fres=pow(1.-clamp(dot(N,v),0.,1.),3.);
    float spec=pow(max(0.,dot(normalize(vec3(struck,.3,-1.)),R)),14.);
    vec3 col=mix(vec3(.012,.065,.093),fog()*(.46+.47*smoothstep(.05,.7,R.y)),.16+.81*fres);
    col+=vec3(.018,.12,.14)*smoothstep(-.2,1.25,pos.y)+vec3(.57,.79,1.)*(.33+energy*2.5)*spec;
    float crest=smoothstep(.38,1.34,pos.y)+.34*exp(-abs(abs(b.x)-.84)*3.)*step(abs(b.z),3.);
    float run=p.y-travel*26.1;
    float shoal=exp(-abs(abs(p.x)-3.65)*1.45)*(exp(-abs(run+14.)*.43)+exp(-abs(run+36.)*.42));
    crest+=shoal*1.76;
    crest+=exp(-abs(abs(p.x)-2.62+.52*sin(run*1.37))*.94)*smoothstep(19.,29.,-run)*.84;
    float foam=smoothstep(.57,.87,.46*crest+.72*fb((p-vec2(0.,travel*26.1))*vec2(4.,5.)-clock)+.17*n(p*42.));
    col=mix(col,vec3(.69,.81,.85)*(.71+energy*.52),foam);
    col=mix(col,fog(),1.-exp(-dist*.012));
    vec3 hand=texture2D(coast,vec2(.555-.123*travel+atan(-v.x,v.z)*.431*mix(1.12,.69,travel),.397-clamp(.31*abs(v.y)+r*.47,0.,.38))).rgb;
    col=mix(col,hand,.28+day*.32)+vec3(.04,.08,.13)*foam;
    col+=vec3(.22,.39,.37)*day*(.24+.38*N.y);
    col+=vec3(1.,.57,.18)*exp(-abs(v.x-.33+.07*slope.y)*26.)*pow(N.y,4.)*.53;
    // Light from the moving mouth of the cave, broken across wave facets.
    float distanceToGate=abs(run+34.5);
    float strand=abs(p.x+.72*slope.x+1.62*(r-.11))+.21*abs(slope.y);
    float glitter=smoothstep(.25,.91,fb(vec2(p.x*2.4,p.y*13.1-clock*4.1)))+spec*.42;
    vec3 amber=vec3(1.,.49,.095)*(.24+.77*glitter)*exp(-distanceToGate*.093);
    col+=amber*exp(-1.42*strand)*(1.-smoothstep(.03,.32,day));
    col+=vec3(.95,.46,.13)*exp(-length(b.xz-vec2(.57,-1.92))*1.12)*max(0.,N.x);

    gl_FragColor=vec4(col,1.);
   }`;
  const geo=new T.BufferGeometry(),drops=new Float32Array(1850*6),source=Array.from(drops,()=>rand());
  geo.setAttribute('position',new T.BufferAttribute(drops,3));
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc3eaff,transparent:true,opacity:.21,depthWrite:false}));rain.frustumCulled=false;weather.add(rain);
  rain.visible=leg>=2;
  if(leg===2){geo.setDrawRange(0,990);rain.material.opacity=.18}
  setup.layers=[prow.rig,weather];
  let shake={};
  setup.over=(renderer,t)=>{
    prow.draw(renderer,t,cam.aspect,shake);
    if(!rain.visible)return;
    renderer.autoClear=false;renderer.clearDepth();renderer.render(weather,cam);renderer.autoClear=true;
  };
  return t=>{
    const second=t>4.1,d=t-(second?5.36:1.85),flash=leg===3&&flashes?exp(-Math.abs(d)*6.6)*.76:0;
    uniforms.zap.value=bolts[Number(second)];uniforms.struck.value=second?.49:.18;uniforms.energy.value=flash;
    uniforms.clock.value=t;sun.intensity=.35+day*2.28+flash*3.4;
    const wave=(x,z,t)=>strength*(.6*sin(.42*z+.12*x+t*1.7)+.42*sin(.67*x-.18*z-t*2.3)+.21*sin(z*.88+.67*x+t*2.9)+.12*sin(z*1.66-x*.72+t*3.4)+.06*sin(z*3.13+.98*x-t*4.5));
    boat.position.set(0,(wave(0,1.1,t)+wave(0,-1.1,t))*.5,0);
    boat.rotation.set((wave(0,-2,t)-wave(0,2,t))*.18,.045*sin(t),.18*(wave(.8,0,t)-wave(-.8,0,t)),'YXZ');
    const progress=Math.min(1,t/[5.1,5.8,6,8][leg]);
    const u=progress-.52*sin(6.2831853*progress)/6.2831853;
    uniforms.travel.value=u;
    motion(t,u,flash);boat.updateMatrixWorld();uniforms.ship.value.copy(boat.matrixWorld).invert();
    const portrait=cam.aspect<.94;
    cam.fov=portrait?84:67;cam.updateProjectionMatrix();
    cam.position.set(.034*sin(t*2),1.63+.056*strength*sin(3*t),-.60).applyMatrix4(boat.matrixWorld);
    cam.rotation.set((portrait?-.038:-.089)+boat.rotation.x*.49,(portrait?.012:0)+.036*sin(t*.94),boat.rotation.z*.73,'YXZ');
    shake={look:.038*sin(t*.94),flash,bank:boat.rotation.z*.92,pitch:boat.rotation.x*.72,
      y:boat.position.y*.18,hang:-boat.rotation.z+.088*strength*sin(t*3.26-.45),sway:-boat.rotation.x*.84};

    for(let i=0;i<drops.length;i+=6){
     let y=((source[i+1]+32-t*(leg===2?.84:1.21))%1)*8-2;
     let x=source[i]*18-9+y*.36,z=-source[i+2]*15-1;
     drops.set([x,y,z,x-(leg===2?.034:.083),y-(leg===2?.095:.23),z+.02],i);
    }
    rain.geometry.attributes.position.needsUpdate=true;
  }
 };
 setup.atSea=preview||leg!==0;
 return arrivalScene(canvas,sea,quay,setup);
}

// Mesh detail for the close camera. The regular broadside shot keeps the lighter rig.
export function outfit(boat,scene,rand,strength,grain){
 const V=(...x)=>new T.Vector3(...x);
 function tex(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
  const m=new T.CanvasTexture(c);m.wrapS=m.wrapT=T.RepeatWrapping;return m;
 }
 const wet=new T.MeshStandardMaterial({map:grain,color:0x8c5635,roughness:.23,roughnessMap:grain,bumpMap:grain,bumpScale:.018});
 const metal=new T.MeshStandardMaterial({color:0x98571f,metalness:.35,roughness:.4});
 const hemp=new T.MeshStandardMaterial({color:0xbf975c,roughness:.69});
 const dark=wet.clone();dark.color.set(0x573421);
 boat.traverse(o=>{
  if(o.isMesh&&o.geometry.type==='BoxGeometry'&&o.parent===boat){
   o.material=wet.clone();o.material.color.set(rand()<.5?0xb37848:0x875736);
  }
  if(o.isMesh&&o.geometry.type==='TubeGeometry'&&o.material.map)o.material=wet;
 });
 const block=(x,y,z,a,b,c,m)=>{
  const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);boat.add(o);return o;
 };
 const rope=(a,b,r=.022)=>{
  const axis=b.clone().sub(a).normalize(),u=V(0,0,1).cross(axis).normalize(),v=u.clone().cross(axis);
  const len=a.distanceTo(b);
  for(let j=0;j<3;j++){
   const points=Array.from({length:96},(_,i)=>{
    const t=i/95,q=t*len*62+j*2.094;
    return a.clone().lerp(b,t).addScaledVector(u,r*.53*Math.cos(q)).addScaledVector(v,r*.53*Math.sin(q));
   });
   boat.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),158,r*.51,6,false),hemp));
  }
 };
 block(0,.7,-2.56,.65,.33,.44,dark);
 for(let i=0;i<4;i++)block(0,.59+i*.083,-2.335,.66,.077,.021,wet);
 for(let s of [-1,1]){
  block(.23*s,.70,-2.318,.035,.33,.021,metal);block(.23*s,.87,-2.55,.035,.021,.48,metal);
  rope(V(s*.91,.92,-1.32),V(s*.044,1.46,-3.36),.018);
 }
 block(0,1.35,-3.39,.21,.93,.21,dark);
 for(let i=0;i<16;i++){
  const t=i/16;
  block(.23*(i%2?1:-1),.61+.206*t,-2.295,.018,.016,.01,metal);
 }
 for(let i=0;i<5;i++){
  const band=new T.Mesh(new T.TorusGeometry(.153,.019,8,32),hemp);boat.add(band);band.position.set(0,1.42+i*.036,-3.39);band.rotation.x=1.54;
 }
 rope(V(-1.05,.79,-1.14),V(-.54,3.06,-1.91),.028);
 rope(V(-1.10,.79,-1.14),V(-.88,3.06,-1.54),.024);
 let pulley=new T.Mesh(new T.SphereGeometry(.074,22,22),wet);
 pulley.scale.y=1.62;pulley.position.set(-.824,1.9,-1.44);boat.add(pulley);

 const cloth=tex(768,512,g=>{
  g.fillStyle='#ffe3af';g.fillRect(0,0,768,512);
  g.fillStyle='#213763';g.fillRect(0,469,768,6);g.fillRect(0,483,768,3);g.fillRect(0,403,768,3);
  for(let i=0;i<24;i++){
   g.save();g.translate(i*34,438);g.fillRect(0,-2,36,4);
   for(let s of [-1,1]){
    g.save();g.rotate(s*.61);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(14,14,40,0);g.quadraticCurveTo(16,-12,0,0);g.fill();g.restore();
   }
   g.restore();
  }
  for(let i=0;i<768;i+=116){
   g.fillStyle='#63452739';g.fillRect(i,0,3,512);
   g.fillStyle='#fff4c9ac';g.fillRect(i+3,0,2,512);
   for(let y=1;y<512;y+=8){g.fillStyle='#613b2077';g.fillRect(i-3,y,1,4)}
  }
  for(let i=0;i<20000;i++){g.fillStyle=i%2?'#34190e21':'#fffef580';g.fillRect(rand()*768,rand()*512,2,rand()*14)}
 });
 cloth.colorSpace=T.SRGBColorSpace;
 const sail=new T.Mesh(new T.PlaneGeometry(1,1,48,16),new T.MeshStandardMaterial({map:cloth,side:T.DoubleSide,emissiveMap:cloth,emissive:0x746755}));
 sail.frustumCulled=false;boat.add(sail);
 rope(V(0,1.58,-3.39),V(.44,1.94,-3.01));
 const spray=new T.BufferGeometry(),pts=new Float32Array(1100*3),seed=Array.from(pts,rand);
 spray.setAttribute('position',new T.BufferAttribute(pts,3));
 const beads=new T.Points(spray,new T.PointsMaterial({size:.012,color:0xfff1d6,transparent:true,opacity:.67,depthWrite:false}));beads.frustumCulled=false;boat.add(beads);
 const timber=new Set();
 boat.traverse(o=>{
  if(o.isMesh&&o.parent===boat&&o.material.isMeshStandardMaterial&&
     (o.material.map===grain || o.geometry.type==='BoxGeometry'||o.geometry.type==='TorusGeometry'||o.material.color.getHex()===0x095253)){
     timber.add(o.material);
  }
 });
 for(const mat of timber){
  mat.onBeforeCompile=shader=>{
    shader.uniforms.patina={value:grain};
    shader.vertexShader='varying vec3 deckCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n deckCoord=position;');
    shader.fragmentShader='uniform sampler2D patina; varying vec3 deckCoord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=vec2(deckCoord.x*1.6+deckCoord.y*.16,deckCoord.z*.29+deckCoord.y*.9);
      vec3 marks=texture2D(patina,q).rgb;
      float fleck=texture2D(patina,q*.37+marks.r*.028).r;
      float strength=smoothstep(.46,.78,fleck);
      vec3 dry=mix(vec3(.015,.007,.004),outgoingLight,clamp(.32+1.29*(marks.r-.26),.18,1.));
      outgoingLight=dry*(.78+strength*.71)+vec3(.009,.012,.020)*fleck;
      outgoingLight+=vec3(.88,.47,.16)*smoothstep(.68,.87,marks.r)*strength*(.22+outgoingLight.r);
      #include <opaque_fragment>
    `);
  };
 }
 const light=new T.DirectionalLight(0xffc995,1.1);light.position.set(1.2,1,-2.7);scene.add(light);
 return (t,aspect,air)=>{

  const g=sail.geometry,p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
   let x=uv.getX(i),y=uv.getY(i);
   const gust=.55+.28*Math.sin(2.7*t-3*x)+.17*Math.cos(4.9*t-7*x);
   const wind=air===undefined?.58+strength*.64:.36+air*.58,free=x*(1-y);
   const flutter=Math.sin(23*x-9*t+y*3)*.069+Math.sin(11*x-5*t)*.15;
   p.setXYZ(i,.44+x*3.8+.86*y,1.94+.72*x+y*1.9+wind*free*(flutter+gust*.29)-.21*Math.sin(x*3.14)*(1-y),
     -3.01-wind*(.48+gust*.57)*Math.sin(x*3.14)+free*flutter+.042*Math.sin(45*x-4*t)*Math.sin(y*3.14));
  }
  p.needsUpdate=true;g.computeVertexNormals();
  for(let j=0;j<pts.length;j+=3){
   const side=j%2?-1:1,age=(seed[j]+t*1.28)%1;
   const force=.18+.82*strength*Math.max(0,Math.sin(t*3.9+side))**2;
   pts[j]=side*(1.21-age*.45+seed[j+1]*.47);
   pts[j+1]=.16+age*(2.4+seed[j+2]*5.6)*force-7*age*age;
   pts[j+2]=-2.85+seed[j+1]*1.6+age*1.75;
  }
  spray.attributes.position.needsUpdate=true;
 };
}
