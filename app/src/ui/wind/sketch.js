import * as T from 'three';
import {paperStage} from '../mothCanvas.js';
// An unlit software projection of the same small meshes. This is deliberately
// independent of both WebGL and a video decoder, including after context loss.
// Depth uses reciprocal camera Z, so the nearest stair can overlap its post.
export function sketch(world,cam,mat){
 const canvas=document.createElement('canvas');
 const g=canvas.getContext('2d');
 const clip=new T.Matrix4(),proj=new T.Matrix4(),sun=new T.Vector3(-.63,.84,.27).normalize();
 const objects=[];
 const normal=new T.Vector3(),edge=new T.Vector3(),base=new T.Vector3();
 const sky=mat.uniforms.sky.value,atmosphere=mat.uniforms.decay.value;
 const shade=mat.uniforms.wash.value;
 world.traverse(mesh=>{
  if(!mesh.isMesh||mesh.material!==mat)return;
  const {position:pos,pigment,wave,kind}=mesh.geometry.attributes;
  const index=mesh.geometry.index.array;
  const xyz=new Float32Array(pos.count*3);
  const colour=new Float32Array(index.length);
  for(let i=0;i<index.length;i+=3){
   const v=index[i];base.fromBufferAttribute(pos,v);
   normal.fromBufferAttribute(pos,index[i+1]).sub(base);
   edge.fromBufferAttribute(pos,index[i+2]).sub(base);
   normal.cross(edge).normalize();
   const light=kind.getX(v)===4?1.96:.56+.46*Math.abs(normal.dot(sun));
   colour[i]=pigment.getX(v)*light*shade.r;
   colour[i+1]=pigment.getY(v)*light*shade.g;
   colour[i+2]=pigment.getZ(v)*light*shade.b;
  }
  objects.push({mesh,pos,index,xyz,wave,colour});
 });
 let w=0,h=0,pixels,depth;
 const channel=v=>Math.round(Math.sqrt(Math.min(1,Math.max(0,v)))*255);
 function raster(x,y,z,i,j,k,u,v,wz,r,b,f){
  if(Math.max(z,k,wz)<=0)return;
  const l=Math.max(0,Math.floor(Math.min(x,i,u))),top=Math.max(0,Math.floor(Math.min(y,j,v)));
  const right=Math.min(w,Math.ceil(Math.max(x,i,u))),bottom=Math.min(h,Math.ceil(Math.max(y,j,v)));
  if(l>=right||top>=bottom)return;
  const ax=i-x,ay=j-y,bx=u-x,by=v-y,area=ax*by-ay*bx;
  if(Math.abs(area)<.06)return;
  const dx=by/area,ex=-ay/area,dy=-bx/area,ey=ax/area;
  const rgb=pixels.data;
  const fog=1-Math.exp(-(.58*atmosphere*atmosphere*9)/((z+k+wz)**2+.00001));
  const R=channel(r+(sky.r-r)*fog),G=channel(b+(sky.g-b)*fog),B=channel(f+(sky.b-f)*fog);
  const a0=(l+.5-x)*dx+(top+.5-y)*dy,b0=(l+.5-x)*ex+(top+.5-y)*ey;
  for(let py=top;py<bottom;py++){
   let a=a0+(py-top)*dy,c=b0+(py-top)*ey;
   for(let px=l,t=py*w+l;px<right;px++,t++,a+=dx,c+=ex){
    if(a<-.0002||c<-.0002||a+c>1.0002)continue;
    const q=z+a*(k-z)+c*(wz-z);
    if(q<depth[t])continue;
    depth[t]=q;
    const ix=t*4;
    rgb[ix]=R;rgb[ix+1]=G;rgb[ix+2]=B;rgb[ix+3]=255;
   }
  }
 }
 return (time,W,H)=>{
  const scale=Math.min(1,713/Math.max(W,H));
  const width=Math.max(1,Math.round(W*scale)),height=Math.max(1,Math.round(H*scale));
  if(width!==w||height!==h){
   w=canvas.width=width;h=canvas.height=height;
   pixels=g.createImageData(w,h);depth=new Float32Array(w*h);
  }else{pixels.data.fill(0);depth.fill(0)}
  world.updateMatrixWorld();cam.updateMatrixWorld();
  proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  for(const {mesh,pos,index,xyz,wave,colour} of objects){
   const e=clip.multiplyMatrices(proj,mesh.matrixWorld).elements;
   for(let i=0,j=0;i<pos.count;i++,j+=3){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const gain=wave.getX(i);
    if(gain)x+=gain*Math.sin(z*.46-2.6*time);
    const d=x*e[3]+y*e[7]+z*e[11]+e[15];
    const inv=1/Math.max(.09,d);
    xyz[j]=(.5+.5*(x*e[0]+y*e[4]+z*e[8]+e[12])*inv)*w;
    xyz[j+1]=(.5-.5*(x*e[1]+y*e[5]+z*e[9]+e[13])*inv)*h;
    xyz[j+2]=d<.09?-1:inv;
   }
   for(let i=0;i<index.length;i+=3){
     const a=3*index[i],b=3*index[i+1],c=3*index[i+2];
     if(xyz[a+2]<0||xyz[b+2]<0||xyz[c+2]<0)continue;
     raster(xyz[a],xyz[a+1],xyz[a+2],xyz[b],xyz[b+1],xyz[b+2],xyz[c],xyz[c+1],xyz[c+2],colour[i],colour[i+1],colour[i+2]);
   }
  }
  g.putImageData(pixels,0,0);return canvas;
 };
}

export function paintedBow(picture){
 const surface=document.createElement('canvas');surface.width=picture.width;surface.height=picture.height;
 const g=surface.getContext('2d',{willReadFrequently:true});
 g.drawImage(picture,0,0);
 const cache=g.getImageData(0,0,surface.width,surface.height);
 const proxy={width:surface.width,height:surface.height,getContext:()=>({getImageData:()=>cache})};
 let painter,value,w,h;
 const renderer={
  clearDepth(){},
  render(root,eye){
   if(!painter){
    const children=[];
    root.traverse(o=>{
     if(!o.isMesh||o.material.transparent)return;
     const node={geometry:o.geometry,renderOrder:children.length,matrixWorld:o.matrixWorld,
      material:{color:o.material.color,map:{image:proxy}}};
     children.push(node);
    });
    painter=paperStage({children,updateWorldMatrix(){root.updateWorldMatrix(true,true)}},eye);
   }
   value=painter.draw(w,h);
  }
 };
 return (boat,t,width,height,p)=>{
   w=width;h=height;boat.draw(renderer,t,w/h,p);return value;
 };
}
