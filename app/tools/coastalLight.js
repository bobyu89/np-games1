import * as T from 'three';

// Fine leaf silhouettes, darker along the clump's underside. Shared by all trees of a species.
function crown(kind){
 let seed=kind.charCodeAt(1)*119;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const c=document.createElement('canvas');c.width=c.height=384;
 const g=c.getContext('2d'),pine=kind==='Pine',flowers=kind==='Vine';
 const palette={Pine:['#233b30','#304831','#4b5d35','#71753d'],Olive:['#435339','#647741','#899654','#b2b263'],Laurel:['#253e30','#41602f','#5d7a37','#939746'],Vine:['#3f5125','#8d2944','#cf3559','#fa7790']}[kind];
 for(let i=0;i<215;i++){
  const theta=random()*Math.PI*2,r=Math.sqrt(random()),y=pine?random()*.83+.09:.51+Math.sin(theta)*r*.334;
  const x=pine?.5+(random()-.5)*(.17+.56*Math.sin(2.78*y)**1.4)*Math.min(1,y*5):.5+Math.cos(theta)*r*.379;
  const radius=(.02+.072*random())*(pine?.63:1);
  g.fillStyle=palette[0];g.beginPath();g.arc(x*384,y*384,radius*330,0,Math.PI*2);g.fill();
  for(let j=0;j<70;j++){
   const a=random()*Math.PI*2,d=random()**.6*radius*1.39;
   const light=.34*random()+.48*(1-y)+.26*(.5-Math.sin(a)*.5)-.12*Math.cos(a);
   g.fillStyle=palette[Math.max(0,Math.min(3,Math.floor(4*light)))];
   g.beginPath();g.ellipse((x+Math.cos(a)*d)*384,(y+Math.sin(a)*d)*384,2+random()*5,1.6+random()*2,a,0,Math.PI*2);g.fill();
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map,alphaTest:.36,alphaToCoverage:true,side:T.DoubleSide});
}
export function coastMaterial(o,rock){
 const m=o.material,name=m.name;
 if(['Pine','Laurel','Olive','Vine'].includes(name)){
  o.material=crown(name);o.castShadow=false;return;
 }
 const far=name==='Distance',earth=name==='Basalt';
 if(!['Distance','Basalt','Shale','Bedding','Masonry','Slate'].includes(name))return;
 Object.assign(m,rock);m.normalScale.setScalar(far?.09:earth?.43:.64);m.roughness=1;
 m.color.set({Distance:0x8195a0,Basalt:0xb2a789,Bedding:0xffe1ae,Shale:0xb5aba0,Masonry:0xe6d5b5,Slate:0xc1b29a}[name]);
 m.customProgramCacheKey=()=>far?'horizon':earth?'slope':'coast';
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 ledge; varying vec3 faceDir;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nledge=(modelMatrix*vec4(position,1.)).xyz; faceDir=normalize(mat3(modelMatrix)*normal);');
  s.fragmentShader='varying vec3 ledge; varying vec3 faceDir;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 tile=vec2(ledge.x+.62*ledge.z,ledge.y-.19*ledge.x);
   float grit=texture2D(map,vMapUv*.62).r;
   float wash=texture2D(map,tile*.051).r;
   float wet=smoothstep(.02,.97,ledge.y+grit*.71);
   float crack=sin(tile.y*8.+wash*2.3+grit*.85);
   diffuseColor.rgb*=mix(vec3(.27,.48,.5),vec3(1.),wet);
   diffuseColor.rgb*=.71+.62*wash+.16*smoothstep(-1.,-.37,crack);
   float green=smoothstep(.19,.49,grit*.42+wash*.69+.15*faceDir.y)*smoothstep(.25,2.6,ledge.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.151,.051)*(.59+wash),green*${far?'0.54':earth?'0.97':'0.39'});
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.246,.25),smoothstep(46.,137.,length(cameraPosition-ledge))*.27);
  `);
 };
}

// Resolve geometry before a small, luminance-weighted diffusion and warm film shoulder.
export function finish(renderer){
 const target=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType});
 const stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const step=new T.Vector2();
 const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,
  uniforms:{frame:{value:target.texture},pixel:{value:step}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D frame;uniform vec2 pixel;
   vec3 blur(vec2 p){
    return (texture2D(frame,v+p).rgb+texture2D(frame,v-p).rgb+
     texture2D(frame,v+vec2(-p.x,p.y)).rgb+texture2D(frame,v+vec2(p.x,-p.y)).rgb)*.25;
   }
   void main(){
    vec3 c=texture2D(frame,v).rgb;
    vec3 near=blur(pixel*.77),wide=blur(pixel*3.2);
    c=mix(c,near,.32)+max(vec3(0.),wide-.58)*.077;
    float l=dot(c,vec3(.26,.62,.12));
    c=mix(c,vec3(l),.068);
    c=c*vec3(1.038,1.,.949)+vec3(.011,.013,.017);
    vec3 high=max(c-.62,vec3(0.));
    c=c-high+high/(1.+high*2.22);
    c*=1.-.33*dot(v-.5,v-.5);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`});
 stage.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
 return (scene,cam,w,h)=>{
  target.setSize(w,h);const r=Math.max(.8,h/760);
  step.set(r/w,r/h);
  renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(stage,eye);
 };
}

// Rasterize the actual waterline of the land meshes once. Derive the shallow band and
// broken foam edge from this mask instead of drawing a flat ring around each island.
export function coastMask(port){
 const w=1536,h=1024,c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);
 g.strokeStyle='#fff';g.lineJoin='round';g.lineCap='round';
 const path=new Path2D();
 port.updateMatrixWorld(true);
 const v=new T.Vector3();
 port.traverse(o=>{
  if(!o.isMesh||!['Shale','Bedding','Basalt','Masonry'].includes(o.material.name))return;
  const {attributes,index}=o.geometry,p=attributes.position;
  const world=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(world,i*3);
  for(let i=0;i<index.count;i+=3){
   let start=true;
   for(let k=0;k<3;k++){
    const a=index.getX(i+k)*3,b=index.getX(i+(k+1)%3)*3;
    if((world[a+1]>0)===(world[b+1]>0))continue;
    const u=world[a+1]/(world[a+1]-world[b+1]);
    const x=(world[a]+u*(world[b]-world[a])+96)*8,y=(world[a+2]+170+u*(world[b+2]-world[a+2]))*8;
    if(start)path.moveTo(x,y);else path.lineTo(x,y);start=false;
   }
  }
 });
 for(const [width,blur,opacity] of [[54,18,.29],[17,6,.69],[4,2,1]]){
  g.globalAlpha=opacity;g.filter='blur('+blur+'px)';g.lineWidth=width;g.stroke(path);
 }
 const mask=new T.CanvasTexture(c);mask.flipY=false;return mask;
}
