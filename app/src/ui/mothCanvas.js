// Fallback for a missing or interrupted WebGL context. Use the same
// projected Three.js vertices, texture coordinates and painter's order
// as the live rig. These translucent wings don't use a depth buffer.
import {Matrix4} from 'three';

export function paperStage(root,camera){
 const cell=document.createElement('canvas');
 const brush=cell.getContext('2d');
 const pv=new Matrix4(),clip=new Matrix4();
 const pieces=[...root.children].sort((a,b)=>a.renderOrder-b.renderOrder).map(m=>{
  const {position,uv,color}=m.geometry.attributes;
  const tex=m.material.map.image;
  const g=tex.getContext('2d');
  const pixels=()=>g.getImageData(0,0,tex.width,tex.height).data;
  // Only the iris texture is redrawn from one frame to the next.
  const fixed=color?pixels():null;
  const screen=new Float32Array(position.count*5);
  return {m,position,uv,color,tex,pixels,fixed,screen};
 });
 let buffer;
 function draw(w,h){
  // Cap the pixel budget on handhelds without an accelerated canvas.
  const scale=Math.min(1,800/w,620/h);
  w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale));
  if(!buffer||cell.width!==w||cell.height!==h){
   cell.width=w;cell.height=h;buffer=brush.createImageData(w,h);
  }else buffer.data.fill(0);
  camera.updateMatrixWorld();root.updateWorldMatrix(true,true);
  pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  for(const {m,position,uv,color,tex,pixels,fixed,screen} of pieces){
   const e=clip.multiplyMatrices(pv,m.matrixWorld).elements;
   const p=position.array;
   for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2];
    const q=1/(x*e[3]+y*e[7]+z*e[11]+e[15]),j=i/3*5;
    screen[j]=((x*e[0]+y*e[4]+z*e[8]+e[12])*q+1)*w*.5;
    screen[j+1]=(1-(x*e[1]+y*e[5]+z*e[9]+e[13])*q)*h*.5;
    screen[j+2]=q;
    screen[j+3]=q*(uv.getX(i/3)*tex.width-.5);
    screen[j+4]=q*((1-uv.getY(i/3))*tex.height-.5);
   }
   const data=fixed||pixels();
   const idx=m.geometry.index.array;
   for(let i=0;i<idx.length;i+=3){
    triangle(buffer,screen,idx[i],idx[i+1],idx[i+2],color?.array,m.material.color,data,tex.width,tex.height);
   }
  }
  brush.putImageData(buffer,0,0);
  return cell;
 }
 return {draw};
}

function triangle({width,height,data},v,a,b,c,tint,light,tex,tw,th){
 const i=a*5,j=b*5,k=c*5;
 const x=v[i],y=v[i+1],x1=v[j],y1=v[j+1],x2=v[k],y2=v[k+1];
 const xl=Math.max(0,Math.floor(Math.min(x,x1,x2))),xr=Math.min(width,Math.ceil(Math.max(x,x1,x2)));
 const yt=Math.max(0,Math.floor(Math.min(y,y1,y2))),yb=Math.min(height,Math.ceil(Math.max(y,y1,y2)));
 if(xl>=xr||yt>=yb)return;
 const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,area=dx*ey-dy*ex;
 if(Math.abs(area)<.001)return;
 const da=ey/area,db=-dy/area;
 const q=v[i+2],u=v[i+3],s=v[i+4];
 const dq=v[j+2]-q,dq2=v[k+2]-q,du=v[j+3]-u,du2=v[k+3]-u,ds=v[j+4]-s,ds2=v[k+4]-s;
 // Approximate the linear-to-sRGB gain over these small triangles.
 const red=tint?Math.sqrt(light.r*(tint[a*3]+tint[b*3]+tint[c*3])/3):Math.sqrt(light.r);
 const green=tint?Math.sqrt(light.g*(tint[a*3+1]+tint[b*3+1]+tint[c*3+1])/3):Math.sqrt(light.g);
 const blue=tint?Math.sqrt(light.b*(tint[a*3+2]+tint[b*3+2]+tint[c*3+2])/3):Math.sqrt(light.b);
 for(let py=yt;py<yb;py++){
  const ry=py+.5-y;
  let r=((xl+.5-x)*ey-ry*ex)/area,t=(ry*dx-(xl+.5-x)*dy)/area;
  for(let px=xl,o=(py*width+xl)*4;px<xr;px++,r+=da,t+=db,o+=4){
   if(r<-.00001||t<-.00001||r+t>1.00001)continue;
   const d=1/(q+dq*r+dq2*t);
   const U=(u+du*r+du2*t)*d,V=(s+ds*r+ds2*t)*d;
   if(U<0||U>=tw-1||V<0||V>=th-1)continue;
   const X=U|0,Y=V|0,l=(Y*tw+X)*4,h=l+4*tw;
   const f=U-X,g=V-Y;
   const a0=(1-f)*(1-g)*tex[l+3],a1=f*(1-g)*tex[l+7],a2=(1-f)*g*tex[h+3],a3=f*g*tex[h+7];
   const src=a0+a1+a2+a3;
   if(src<.5)continue;
   const old=data[o+3]*(1-src/255),total=old+src;
   data[o]=((tex[l]*a0+tex[l+4]*a1+tex[h]*a2+tex[h+4]*a3)*red+data[o]*old)/total;
   data[o+1]=((tex[l+1]*a0+tex[l+5]*a1+tex[h+1]*a2+tex[h+5]*a3)*green+data[o+1]*old)/total;
   data[o+2]=((tex[l+2]*a0+tex[l+6]*a1+tex[h+2]*a2+tex[h+6]*a3)*blue+data[o+2]*old)/total;
   data[o+3]=total;
  }
 }
}
