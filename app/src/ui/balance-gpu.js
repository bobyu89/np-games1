import {WebGPURenderer,PMREMGenerator,MeshStandardNodeMaterial,MeshBasicNodeMaterial,TSL} from 'three/webgpu';
const {positionLocal:p,uv,float,vec2,vec3,sin,cos,fract,floor,dot,smoothstep,mix,length,abs}=TSL;

export {PMREMGenerator};
export async function init(canvas,onFailure){
 const renderer=new WebGPURenderer({canvas,alpha:true,antialias:true});
 renderer.onDeviceLost=onFailure;
 try{
   await renderer.init();
   if(!renderer.backend.isWebGPUBackend)throw Error('WebGPU adapter unavailable');
   return renderer;
 }catch(error){
   if(renderer.initialized)renderer.dispose();
   throw error;
 }
}

// Local coordinates keep the patina attached to the moving beam and dishes.
export function metal(source){
 const mat=new MeshStandardNodeMaterial();
 mat.color.copy(source.color);mat.metalness=source.metalness;mat.roughness=source.roughness;
 mat.side=source.side;mat.name=source.name;
 const stain=sin(p.x.mul(41).add(sin(p.y.mul(25)))).mul(cos(p.z.mul(50).add(sin(p.y.mul(68)))));
 const tooth=fract(sin(dot(floor(p.mul(210)),vec3(17.1,19.3,13.7))).mul(173.14));
 const fleck=sin(p.z.mul(83).add(p.x.mul(60)).add(tooth.mul(2.2))).mul(cos(p.y.mul(90).sub(p.x.mul(18))));
 const base=vec3(mat.color.r,mat.color.g,mat.color.b).mul(float(.87).add(tooth.mul(.14)).add(stain.mul(.17)));
 const gilded=mix(base,vec3(.64,.31,.079),smoothstep(.56,.92,stain.mul(.62).add(fleck.mul(.52))).mul(.43));
 mat.colorNode=mix(gilded,vec3(.035,.14,.112),smoothstep(.68,1,stain).mul(.28));
 return mat;
}
export function shadow(){
 const mat=new MeshBasicNodeMaterial({transparent:true,depthWrite:false,toneMapped:false});
 mat.colorNode=vec3(.15,.069,.036).pow(2.2);
 mat.opacityNode=smoothstep(.46,.99,length(uv().mul(2).sub(1))).oneMinus().mul(.65);
 return mat;
}
export function oak(){
 const mat=new MeshBasicNodeMaterial({toneMapped:false});
 const stripe=p.y.mul(52).add(sin(p.x.mul(1.9).add(sin(p.y.mul(3)))).mul(1.1)).add(sin(p.y.mul(17)).mul(.9));
 const grain=sin(stripe).mul(.1).add(sin(stripe.mul(3.5)).mul(.06)).add(sin(stripe.mul(.28)).mul(.11));
 const wood=mix(vec3(.08,.032,.019),vec3(.36,.18,.089),grain.add(.52).add(sin(p.x.mul(.7).add(1.5)).mul(.24)));
 const shade=smoothstep(1.28,2.05,length(p.xy.mul(vec2(.96,1)))).mul(.62).add(.38);
 const seam=smoothstep(0,.025,abs(fract(p.y.mul(.52)).sub(.5))).mul(.35).add(.65);
 mat.colorNode=wood.mul(shade).mul(seam);
 return mat;
}
