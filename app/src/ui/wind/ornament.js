// Small, hand-scaled construction details. The mesh builder bakes all these
// faces into the same draw call as the building to keep the phone path light.
import {rng} from './scenery.js';
const {PI,sin,cos,min,max}=Math,TAU=PI*2;
const honey=0xe7b157,walnut=0x71442b,ash=0xedd5ad,azure=0x2a696c;
const leafy=[0x41563c,0x67723f,0x8c9746,0xa3a353,0x526d3b,0xbcb257];
const pink=[0xba3742,0xf75d6f,0xea6366,0xe33d5b,0xffcb92,0xff8b70];

// A drooping leaf joined to a branch. The tip has less mass than its root.
function bud(b,x,y,z,size,col,R,k,drape){
 const r=size*(.78+.45*R()),theta=(R()-.5)*2.6;
 const X=x+.92*r*sin(theta),Y=y+.63*r*cos(theta)-r*drape;
 const ax=cos(theta)*r*.51,ay=sin(theta)*r*.48;
 b.face([[x-ax,y+ay,z],[X,Y,z+r*.23],[x+ax,y-ay,z],[x,y-r*.54,z-r*.23]],col,7,[k*.66,k,k*.63,k*.42],.063,.053,[.83,1.19,.98,.62]);
}
export function vine(b,x,y,z,len,drop,R,flowers=true){
 const n=b.cheap?max(4,Math.round(len*2)):max(9,Math.round(len*11));
 for(let j=0;j<n;j++){
  const u=j/n,a=x+len*(u+.06*(R()-.5));
  const h=drop*(.14+.64*R()+.22*sin(j*5.78));
  const steps=b.cheap?2:3+Math.floor(h/.16);
  const d=z+.078*cos(j)+.059*R();
  for(let k=0;k<steps;k++){
    const f=k/steps,px=a+.054*sin(6*f+j),py=y-h*f+.16*R(),r=.18*(1-f*.32);
    bud(b,px,py,d,r+.031,leafy[Math.floor(R()*6)],R,.023*f,.4);
    if(flowers&&R()>.28){
      for(let m=0;m<(b.cheap?1:3);m++)
       bud(b,px+.17*(R()-.5),py-.018+.15*(R()-.5),d+r*.36,r*(.42+.33*R()),pink[Math.floor(R()*6)],R,.025*f,.3);
    }
  }
 }
}
export function grove(b,x,y,z,r,R,bloom=false){
 const count=b.cheap?14:Math.round(46+r*42);
 for(let i=0;i<count;i++){
  const a=TAU*R(),h=R(),w=r*(.4+.55*R())*Math.sqrt(1-h*h);
  const tall=y+r*h*.94,clr=bloom&&i%5===1?pink:leafy;
  bud(b,x+w*sin(a),tall,z+w*cos(a),(b.cheap?.63:.32)*r,clr[Math.floor(R()*5+.5)],R,.027*h,.12);
 }
}
export function medallion(b,x,y,z,r,tint=azure,gold=honey){
 const {tube,face}=b;
 const loc=(a,w,step=0)=>[x+cos(a)*w*r,y+sin(a)*w*r,z+step*r];
 const n=b.cheap?8:24;
 tube([x,y,z-r*.084],[x,y,z],r*1.04,walnut,1,n);
 tube([x,y,z],[x,y,z+r*.08],r,gold,2,n,.93*r);
 tube([x,y,z+r*.08],[x,y,z+r*.094],r*.81,tint,1,n);
 for(let j=0;j<8;j++){
  const a=j*PI/4;
  face([loc(a,.1,.112),loc(a,.766,.116),loc(a+.23,.41,.132),loc(a+.22,.09,.125)],j%2?gold:0xffe5a2,2);
 }
 tube([x,y,z+r*.11],[x,y,z+r*.208],.145*r,gold,2,9,.109*r);
}
export function arcade(b,x,y,z,r,thickness,depth,sections=17,storm=false){
 const {face}=b,R=rng(Math.abs(Math.round(z*100))+512);
 const p=(t,w,f)=>[x+w*cos(t),y+w*sin(t),z+f];
 const stone=storm?[0xb9b4ae,0xd7c5a8,0xb8bdc6,0xdfccad]:[0xe0c999,0xffe7be,0xd5b789,0xe7d2b7];
 const count=b.cheap?9:sections;
 for(let j=0;j<count;j++){
   const a=PI*j/count,d=PI*(j+1)/count,key=j===Math.floor(count/2);
   const outer=r+thickness,inner=key?r-.18*thickness:r;
   const t=depth*(key?.639:.493+.023*R());
   const col=key?0xc79349:stone[Math.floor(4*R())];
   face([p(a,inner,t),p(d,inner,t),p(d,outer,t),p(a,outer,t)],col,2,null,.43,.46,[.72,.84,1.09,1.03]);
   face([p(a,inner,-depth*.5),p(a,inner,t),p(d,inner,t),p(d,inner,-depth*.5)],0xb7a794,2,null,.85,.61,[.51,.82,.88,.71]);
   face([p(a,outer,-depth*.5),p(a,outer,t),p(d,outer,t),p(d,outer,-depth*.5)],col,2);
   face([p(a,inner,-depth*.5),p(d,inner,-depth*.5),p(d,outer,-depth*.5),p(a,outer,-depth*.5)],col,2);
   if(b.cheap)continue;
   const line=(q,c,gain,extra=.062)=>{
    const u=depth*(.544+extra);
    face([p(a,q,u),p(d,q,u),p(d,q+gain,u),p(a,q+gain,u)],c,2);
    face([p(a,q,t),p(d,q,t),p(d,q,u),p(a,q,u)],0x9d8263,2);
   };
   line(outer-.105,ash,.12);line(outer-.164,0xb78343,.038,.037);
   line(inner+.035,0xf9dfad,.052);
   if(!key){
     const k=a+.005;
     face([p(a,inner,t+.004),p(k,inner,t+.004),p(k,outer,t+.005),p(a,outer,t+.005)],0x725b4a,2);
   }
   if(j%2===0&&!key){
     const q=(a+d)/2,w=r+thickness*.51;
     face([p(q,w-.114,t+.015),p(q+.082/w,w,t+.016),p(q,w+.114,t+.015),p(q-.082/w,w,t+.016)],0x9f834a,2);
   }
 }
 medallion(b,x,y+r+thickness*.33,z+depth*.676,thickness*.414);
}
