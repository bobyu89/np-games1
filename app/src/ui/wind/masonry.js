import {rng} from './scenery.js';
import {arcade,medallion,vine,grove} from './ornament.js';
const {sin,cos,PI,min,max,sqrt}=Math;
const tau=PI*2;
const cream=0xfbe4b2,rind=0xcc9954,ochre=0xbd632d,ink=0x4e3125,ox=0x8c4731,green=0x275c61;

// Recessed doors and casements. Keep the wood frames, handles, brackets
// and shutters in relief. At dusk lamplight reaches the sill from inside.
export function opening(b,x,y,z,w,h,a,day,door=false){
 const {tube,cube}=b,s=sin(a),c=cos(a);
 const place=(u,v,d)=>[x+c*u+s*d,y+v,z-s*u+c*d];
 const beam=(u,v,d,width,height,depth,col,kind=1)=>cube(...place(u,v,d),width,height,depth,col,kind,a);
 beam(0,-.06,.001,w+.158,h+.15,.087,0xc99b6c,2);
 beam(0,0,.05,w+.03,h+.039,.047,0x422f2c);
 beam(0,.013,.079,w-.034,h-.026,.034,door?green:day?0x273847:0xffb950,day||door?1:4);
 beam(0,-.097,.039,w+.27,.104,.272,cream,2);
 beam(0,h+.012,.054,w+.233,.109,.204,day?0xc09866:cream,2);
 if(b.cheap)return;
 for(const dir of [-1,1]){
  beam(dir*w*.499,0,.111,.042,h,.05,0x915832);
  if(!door){
   const size=w*.367;
   beam(dir*w*.752,0,.054,size,h,.057,green);
   for(let k=0;k<6;k++)beam(dir*w*.752,(.066+k*.162)*h,.088,size+.024,.047,.038,0x497b75);
   beam(dir*w*.752,-.02,.085,size+.046,.08,.039,0x584938);
  }
 }
 if(door){
   for(let n=-2;n<=2;n++)beam(n*w*.178,.036,.104,.017,h-.065,.025,0x5e8981);
   for(const Y of [.092,h*.76])beam(0,Y,.108,w,.078,.038,0x497b70);
   const p=place(w*.321,h*.472,.131);
   tube(p,place(w*.321,h*.472,.198),.043,0xd39b41,2);
 }else{
   beam(0,0,.093,.036,h,.04,0x986537);
   beam(0,.63*h,.094,w,.045,.038,0x905734);
 }
}

export function crock(b,x,y,z,s,glaze=ochre){
 const {tube}=b;
 const p=h=>[x,y+s*h,z];
 const profile=[[0,.162],[.065,.167],[.22,.269],[.391,.294],[.486,.214],[.56,.171],[.587,.216],[.626,.214]];
 for(let i=1;i<profile.length;i++){
    const [f,r]=profile[i-1],[t,o]=profile[i];
    tube(p(f),p(t),s*r,i===6?0xd79d68:glaze,2,b.cheap?5:11,s*o);
 }
 if(!b.cheap){
   for(const k of [.251,.303,.353])tube(p(k),p(k+.026),(.285+(k-.25)*.12)*s,cream,2,11);
   tube(p(.626),p(.639),.158*s,0x402924,1,11);
 }
}

// Eaves are laid up from overlapping half-rounds. Each roof has its own
// pitch, front arcade and plant growth, with all seams in world coordinates.
export function cottage(b,x,y,z,w,d,h,id,dusk,R){
 const {cube,tube,face,cord}=b;
 const tile=[0xb65128,0x9d4c2b,0xc0683a,0xbd6039,0xdb8245];
 const base=[0xf4d8a6,0xffedc3,0xeec596,0xffe5ba,0xfdf0c4];
 const front=z+.5*d;
 cube(x,y-.26,z,w,h+.26,d,base[id%5],2);
 cube(x,y+.038,z,w+.065,.21,d+.059,0xc5ad95,2);
 cube(x,y+h-.197,z,w+.033,.071,d+.071,0xe5b977,2);
 cube(x,y+h-.074,z,w+.14,.135,d+.154,ox,1);
 const top=y+h;
 const ridge=.332+w*.109,over=w*.5+.229;
 const col=tile[id%5];
 for(const s of [-1,1]){
  const p=(k,v)=>[x+k*over,top+ridge*(1-k)-.024,z+v*s*(d*.5+.21)];
  const end=(r,v)=>[x+s*r*over,top+ridge*(1-r),z+v*(d*.5+.238)];
  const a=p(-1,1),b1=p(1,1),c=p(0,.95);
  a[1]=top;b1[1]=top;
  face([a,b1,c],base[id%5],2);
  face([end(0,-1),end(1,-1),end(1,1),end(0,1)],col,2);
  tube(end(1,-1),end(1,1),.076,0x974332,2,7);
  const rows=b.cheap?4:Math.ceil(d/.181);
  for(let j=0;j<=rows;j++){
    const u=2*j/rows-1;
    tube(end(.016,u),end(1,u),.057,tile[(id+Math.floor(R()*3)+1)%5],2,5,.074);
  }
  for(let j=1;j<=5;j++){
    const u=j*.191;
    tube(end(u,-1.04),end(u,1.03),.037,ox,2,5);
  }
 }
 tube([x,top+ridge,z-d*.5-.24],[x,top+ridge,z+d*.5+.24],.111,0xbc602e,2,9);
 if(id%2===0){
  const px=x-.26*w;
  cube(px,top+.06,z-.53,.36,.91,.39,0xeccba6);
  cube(px,top+.936,z-.53,.461,.083,.49,0x92422a);
 }
 opening(b,x-w*.172,y+.081,front,.68,1.32,0,true,true);
 opening(b,x+w*.239,y+.586,front,min(w*.205,.57),.661,0,!dusk);
 const side=x>0?-1:1;
 opening(b,x+side*w/2,y+.68,z,.48,.72,side*PI/2,!dusk);
 if(h>2.64){
  cube(x,y+1.654,z,w+.086,.103,d+.126,0xcb9666,2);
  for(const sign of [-1,1])opening(b,x+sign*w*.231,y+1.91,front,min(w*.192,.51),.636,0,!dusk);
  opening(b,x+side*w/2,y+1.99,z-.3,.5,.67,side*PI/2,!dusk);
  cube(x,y+1.636,front+.213,w+.19,.128,.659,0x945637,1);
  for(let i=0;i<9;i++){
   const X=x+(i/8-.5)*w;
   cube(X,y+1.74,front+.527,.036,.39,.047,ink,1);
   if(i%3===0)tube([X,y+1.331,front],[X,y+1.661,front+.44],.051,ox);
  }
  cube(x,y+2.086,front+.535,w+.083,.079,.066,ink,1);
  vine(b,x-.517*w,y+2.132,front+.575,w,.713,R,id%4!==0);
 }else if(id%2===0){
  for(const s of [-1,1])tube([x+s*.48,top-.48,front+.08],[x+s*.537,top-.19,front+.7],.048,ink);
  face([[x-.61,top-.091,front],[x+.61,top-.091,front],[x+.61,top-.22,front+.772],[x-.61,top-.22,front+.772]],green,3);
  vine(b,x-.5*w,top,front+.26,w*.49,.58,R,id!==1);
 }
 if(!b.cheap){
   for(const sign of [-1,1])crock(b,x+w*.413*sign,y+.04,front+.286,.594+R()*.35,id%2?0x987147:0xc16f43);
   const a=x+side*w*.5;
   cord([a,y+h-.026,z-.992],[a+side*.48,y+h-.497,front+.64],.16,.018,0x92603a);
   vine(b,x+.187*w,top+.115,front+.3,.367*w,.835,R,true);
   medallion(b,x,top+.201,front+.209,.102);
 }
}

// Asymmetric shelves with fractures along the bedding plane. Small rocks
// settle in the troughs below them. The water line is shaded by fabric().
export function crag(b,x,y,z,w,h,d,R,col){
 const n=b.cheap?5:7+Math.floor(R()*3);
 const phi=tau*R(),tilt=(R()-.5)*.72;
 const rings=b.cheap?[[-.1,.98],[.81,.974],[1,.42]]:[[-.12,1.06],[.28,1.025],[.66,.902],[.89,.804],[1,.49]];
 const radii=Array.from({length:n},()=>.76+.44*R());
 let last;
 for(const [v,r] of rings){
  const pts=radii.map((k,i)=>{
    const a=tau*i/n+phi+.08*R(),size=r*k*(.96+.08*R());
    return [x+w*(sin(a)*size+v*tilt),y+h*(v+(R()-.5)*.15+tilt*sin(a)*.15),z+d*(cos(a)*size+.18*v)];
  });
  const shade=v>.917?1.12:v>.52?.99:v>.18?.83:.51;
  for(let j=0;j<n;j++){
   const s=(j+1)%n;
   if(last)b.face([last[j],last[s],pts[s],pts[j]],col,8,null,1,1,[shade*.89,shade*.91,shade,shade*1.12]);
   if(v===1)b.face([pts[j],pts[s],[x+w*tilt,y+h*.996,z+.147*d]],col,8);
  }
  last=pts;
 }
}
export function rocks(b,x,z,dusk){
 const R=rng(dusk?334:228);
 const tones=[0xdab883,0x968e80,0xb49978,0xbfb5a2,0xe2bb91,0xffebc6,0x937e73];
 const at=(i,r,y)=>[x+r*sin(tau*i/32),y,z+cos(tau*i/32)*r];
 for(let j=0;j<32;j++){
  const col=tones[Math.floor(6*R())];
  const a=at(j,6.87,2.22),c=at(j+1,6.87,2.22);
  b.face([a,c,[x,2.26,z]],0xb3a059,2);
  b.face([a,c,at(j+1,7.1,-.29),at(j,7.1,-.29)],col,8);
  const [X,Y,Z]=at(j,6.62+R()*.43,-.454);
  crag(b,X,Y,Z,.92+R()*.61,2.24+.81*R(),1.08+.69*R(),R,col);
  const shore=at(j,7.74+.81*R(),-.24);
  crag(b,...shore,.77+R()*.89,.57+1.15*R(),.78+R(),R,tones[Math.floor(R()*5)]);
  if(!b.cheap){
   for(let k=0;k<3;k++){
    const pos=at(j+k/3,8.98+R()*.96,-.16);
    crag(b,...pos,.15+R()*.68,.32+.53*R(),.32+.51*R(),R,tones[Math.floor(7*R())]);
   }
  }
  const edge=at(j+.2,6.32,2.078);
  if(j%5!==0)grove(b,...edge,.594+.57*R(),R,j%6===0);
  if(j<8||j>23)vine(b,X-.86,2.282,Z+.78,1.66,1.36*R()+.32,R,j%3!==0);
 }
 // A timber landing at the foot of the vaulted retaining wall.
 for(let i=-1;i<=1;i++){
   const X=x+i*2.443,Z=z+5.264;
   b.cube(X,1.112,Z,2.576,1.356,1.036,cream,2);
   b.cube(X,.981,Z+.571,1.906,1.006,.14,0x705b49,1);
   arcade(b,X,1.499,Z+.632,.647,.272,.312,13);
   b.cube(X,2.422,Z+.193,2.451,.137,1.84,0xe4be8b,2);
   vine(b,X-1.1,2.62,Z+1.136,2.162,.853,R,i!==0);
 }
}

export function market(b,x,y,z,side,dusk,lights){
 const R=rng(2139);
 const {tube,cube,face,cord}=b;
 for(const n of [-1,1]){
   const X=x+n*1.094;
   for(const f of [-1,1]){
    const Z=z+f*1.47;
    tube([X,y,Z],[X,y+2.754,Z],.062,ink,1,10,.043);
    for(let k=0;k<4;k++)tube([X,y+2.265+.034*k,Z],[X,y+2.296+.034*k,Z],.072,k%2?rind:0x9d6741);
   }
   tube([X,y+2.329,z-1.6],[X,y+2.329,z+1.6],.061,ink);
 }
 // A stitched canopy, fixed to a crossbar and slack between the posts.
 for(const sign of [-1,1]){
   const p=(u,v)=>[x+1.234*u*sign,y+3.15-.826*u-.081*sin(PI*u)-.157*sin(PI*v),z+(v-.5)*3.151];
   const col=dusk?0x267776:0x277385;
   for(let j=0;j<12;j++){
    const a=j/12,c=(j+1)/12;
    for(let k=0;k<5;k++){
     const d=k*.2,e=d+.2;
     const colour=j===0||j===11?rind:j%3===0?cream:col;
     face([p(d,a),p(e,a),p(e,c),p(d,c)],colour,3);
    }
    const [X,Y,Z]=p(1,a),tip=[X+.052*sign,Y-.222,Z+.144];
    const tipL=[X,Y-.12,Z],tipR=[X,Y-.12,Z+.261];
    face([[X,Y,Z],p(1,c),tipR,tipL],rind,3,[0,0,-.18,-.18]);
    face([tipL,tipR,tip],j%3?col:cream,3,[-.18,-.18,-.29]);
   }
 }
 for(const f of [-1,1]){
   tube([x,y+2.987,z+f*1.5],[x+1.21,y+2.317,z+f*1.5],.072,ox);
   tube([x,y+2.987,z+f*1.5],[x-1.21,y+2.317,z+f*1.5],.072,ox);
   medallion(b,x,y+2.933,z+f*1.586,.189,green);
 }
 cube(x,y+.101,z+.626,1.68,.626,.669,0x956337,1);
 cube(x,y+.72,z+.626,1.906,.092,.779,0xa66a3c,1);
 for(let j=0;j<6;j++){
   const X=x+(.312*j-.779);
   crock(b,X,y+.799,z+.596,.565+.138*R(),j%3?0xba6238:0x327978);
   if(j%2)grove(b,X,y+1.13,z+.59,.161,R,true);
 }
 vine(b,x-1.06,y+2.361,z+1.563,2.103,.52,R,dusk);
 const hanging=x-side*.712;
 cord([hanging,y+2.35,z+1.496],[hanging,y+1.91,z+1.496],.08,.019,ink);
 tube([hanging,y+1.64,z+1.496],[hanging,y+1.92,z+1.496],.11,dusk?0xffc253:0xca8132,dusk?4:2,10,.09);
 tube([hanging,y+1.93,z+1.496],[hanging,y+2.039,z+1.496],.142,ink,1,9,.024);
 tube([hanging,y+1.61,z+1.496],[hanging,y+1.671,z+1.496],.143,ink);
 if(dusk)lights.push([hanging,y+1.8,z+1.614,.77]);
}
