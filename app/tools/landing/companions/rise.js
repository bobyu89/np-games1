import {clamp,fade,cos,sin} from './paint.js';

// A dry, irregular travelling edge follows each particular entrance. The two
// paintings keep their exact perspective. The mask is prepared once per cut.
export function reveal(id){
 const w=300,h=169;
 const matte=document.createElement('canvas');
 matte.width=w;matte.height=h;
 const m=matte.getContext('2d'),rgb=m.createImageData(w,h);
 const d=new Float32Array(w*h);
 const hypot=Math.hypot;
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++){
  const x=k/w,y=j/h;
  const wiggle=.022*sin(x*43+cos(42*y)*.89)+.012*sin(71*y+sin(131*x))+.009*sin(186*x+12*y)+.007*sin(271*y-141*x);
  let q;
  switch(id){
   case 0:q=hypot((x-.621)*1.72,(y-.213)*.78);break; // eye to wingtips
   case 1:q=hypot((x-.627)*1.24,(y-.65))+.04*sin(16*x+12*y);break;
   case 2:q=.65-y*.54+Math.min(hypot(x-.423,y-.61),hypot(x-.801,y-.57))*.61;break;
   case 3:q=(x-.34)*.83+.69*Math.abs(y-.245+.079*sin(10*x-4));break;
   case 4:q=.48*y+.82*Math.abs(x-.726+y*.34);break;
   case 5:q=1-y+.25*Math.abs(.68-x);break;
   case 6:q=hypot((x-.60)*1.35,(y-.31)*.99)+.18*Math.abs(x-.6);break;
   case 7:q=hypot((x-.651)*1.36,(y-.712)*1.1)+.032*sin(12*x+13*y);break;
   case 8:q=hypot((x-.666)*1.37,(y-.371)*1.18);break;
   case 9:q=1-y+.42*Math.abs(x-.58)-.14*sin(x*37)*y;break;
   case 10:q=hypot((x-.764)*1.4,(y-.432)*1.06);break;
   case 11:q=hypot((x-.547)*.93,(y-.656+sin(14*x)*.18)*.8);break;
  }
  d[i]=Math.max(0,.74*q+wiggle);
 }
 const mix=document.createElement('canvas'),layer=mix.getContext('2d');
 return (g,old,t)=>{
  const p=clamp(t/.94);
  if(p>=1)return;
  if(mix.width!==old.width){mix.width=old.width;mix.height=old.height}
  // Black transparent to opaque with a soft brush falloff. The layer with
  // the old view covers only places the creature has yet to reach.
  const r=(1-(1-p)**1.51)*1.27-.12;
  for(let i=0;i<d.length;i++)rgb.data[4*i+3]=255*fade(r-.13,r+.12,d[i])*(1-fade(.72,.99,p));
  m.putImageData(rgb,0,0);
  layer.globalCompositeOperation='source-over';
  layer.drawImage(old,0,0);
  layer.globalCompositeOperation='destination-in';
  layer.drawImage(matte,0,0,mix.width,mix.height);
  g.drawImage(mix,0,0,1200,675);
 };
}
