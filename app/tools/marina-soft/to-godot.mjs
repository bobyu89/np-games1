// Run from app. Export authored geometry, motion and local shader details only.
import * as T from 'three'
import {buildTown} from './town.js'
import {motion} from '../swell.js'
import fs from 'node:fs'
const path='../godot-sea/'
globalThis.window={}
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const group=new T.Group()
new T.Scene().add(group)
const {update}=await buildTown(group,null,{render(){},setRenderTarget(){}})
update(0,0,null)
const meshes=group.children.filter(m=>m.visible&&m.geometry.attributes.tint)
const scene=fs.readFileSync('src/ui/launch.js','utf8')
const bow=new T.Group()
const build=scene.slice(scene.indexOf('const pos='),scene.indexOf('const rig='))
const lamp=new Function('T','bow','picture','shared', 'const W=1672,H=941,F=1100,horizon=535,eye=2.6,V=(...a)=>new T.Vector3(...a),{sin,cos,PI}=Math;'+build+';return lamp')(T,bow,null,null)
const fd=fs.openSync(path+'port.bin','w')
const write=a=>fs.writeSync(fd,Buffer.from(a.buffer,a.byteOffset,a.byteLength))
function record(m,type){
 const {position:p,uv,tint,gust,kind}=m.geometry.attributes
 const ix=m.geometry.index.array
 write(new Uint32Array([type,p.count,ix.length]))
 write(p.array)
 const aux=new Float32Array(p.count*2),col=new Float32Array(p.count*4)
 for(let i=0;i<p.count;i++){
  uv.setY(i,1-uv.getY(i))
  aux[i*2]=gust?.getX(i)||0;aux[i*2+1]=kind?.getX(i)||0
  if(tint)col.set([tint.getX(i),tint.getY(i),tint.getZ(i),1],4*i)
 }
 write(uv.array);write(aux);write(col);write(new Uint32Array(ix))
}
meshes.forEach(m=>record(m,1))
bow.traverse(m=>{if(m.isMesh&&!m.material?.transparent)record(m,m.parent===lamp?3:2)})
write(new Uint32Array([0]))
write(new Float32Array(lamp.position.toArray()))
const response=motion()
for(let j=0;j<=780;j++){
 const t=j/60, {progress:u,bank,pitch,y,hang,sway,speed}=response(t)
 update(t,0,null)
 write(new Float32Array([u,bank,pitch,y,hang,sway,speed]))
 for(const m of meshes){
  m.updateMatrix()
  write(new Float32Array(m.matrix.elements.filter((_,i)=>i%4!==3)))
 }
}
fs.closeSync(fd)
console.log(meshes.length,fs.statSync(path+'port.bin').size)
const src=meshes[0].material.fragmentShader
const body=src.slice(src.indexOf('vec3 col='),src.indexOf('gl_FragColor')).replaceAll('texture2D','texture').replace('cameraPosition','CAMERA_POSITION_WORLD').replace('shadeAt(pos)','1.').replaceAll('light','tint').replace('texture(atlas,st)','texture(atlas,UV)').replace('vec2 tip=(st','vec2 tip=(UV').replace('vec2(.26,.42)','vec2(.26,.58)')
fs.writeFileSync(path+'port.gdshader',`shader_type spatial;
render_mode cull_disabled;
uniform sampler2D atlas:source_color,filter_linear_mipmap_anisotropic;
uniform sampler2D bark:repeat_enable,filter_linear_mipmap_anisotropic;
uniform sampler2D limestone:repeat_enable,filter_linear_mipmap_anisotropic;
uniform float clock;
varying vec3 wp;
varying vec3 tint;
varying float surface;
void vertex(){
 float gust=UV2.x;
 vec3 p=VERTEX;
 ${meshes[0].material.vertexShader.split('vec3 p=position;')[1].split('surface=kind')[0]}
 VERTEX=p; wp=(MODEL_MATRIX*vec4(p,1.)).xyz;
 surface=UV2.y;tint=CUSTOM0.rgb;
}
void fragment(){
 ${body}
 ALBEDO=col;
 ROUGHNESS=1.;
}
void light(){
 DIFFUSE_LIGHT+=ATTENUATION*LIGHT_COLOR/PI*(.59+.42*abs(dot(NORMAL,LIGHT)));
}
`)
