// Harbour joinery in metres. All static faces share the quay buffer.
// The small geometry is left out of the software version.
import * as T from 'three';
import {stonework} from './scenery.js';
import {medallion,arcade,vine} from './ornament.js';
const {PI,sin,cos,max}=Math,tau=PI*2;
const tar=0x433634,walnut=0x744124,cork=0xac7343,metal=0x54463b,glint=0xd79d57;
const staves=[0xb67440,0x985432,0xc58348,0xc58456,0xa3673e,0xab6935];
export function cask(b,x,y,z,turn,s=1){
 const {face,tube}=b,plain=b.cheap;
 const n=plain?7:16;
 const radius=t=>s*(.276+.059*sin(PI*t));
 const pt=(a,t,d=0)=>[x+(d+radius(t))*sin(a),y+s*t*.903,z+(d+radius(t))*cos(a)];
 const dark=[.64,.67,.93,.96];
 const parts=plain?[0,.5,1]:[0,.13,.33,.5,.68,.88,1];
 for(let i=0;i<n;i++){
  const a=turn+tau*i/n,h=a+tau/n;
  for(let k=1;k<parts.length;k++){
   const t=parts[k-1],v=parts[k];
   const ps=[pt(a,t),pt(h,t),pt(h,v),pt(a,v)];
   face(ps,staves[(i*5)%6],1,null,.24,.116,k===1?dark:[.87,.71,.95,1.01]);
   if(!plain)face([pt(a,t,.001),pt(a+.014,t,.001),pt(a+.014,v,.001),pt(a,v,.001)],walnut,1);
  }
  for(const f of [0,.206,.715,.956]){
   const end=f+.045;
   face([pt(a,f,.009),pt(h,f,.009),pt(h,end,.009),pt(a,end,.009)],metal,1,null,.73,.046,dark);
   if(!plain){
    face([pt(a,end,.009),pt(h,end,.009),pt(h,end+.008,.009),pt(a,end+.008,.009)],0x9d7e5b,2);
    if(i%4===1)tube(pt(a,f+.023,.008),pt(a,f+.023,.021),s*.012,glint,1,6);
   }
  }
 }
 tube([x,y+s*.876,z],[x,y+s*.901,z],.277*s,cork,1,n);
 if(!plain){
  for(let k=-2;k<=2;k++){
   const a=k*.086,dx=Math.sqrt(.063-a*a);
   tube([x-s*dx,y+.902*s,z+s*a],[x+s*dx,y+.902*s,z+s*a],.0036,walnut,1,4);
  }
  tube([x+.136*s,y+.899*s,z],[x+.136*s,y+.92*s,z],.036*s,walnut,1,8);
 }
}

export function cargo(b,x,y,z,dusk,n){
 const {cube,tube}=b;
 const W=.94+.075*sin(n),H=.63+.08*cos(n),Z=.754;
 const twist=.08*cos(n*4.4);
 const P=(u,v,w)=>[x+cos(twist)*u+sin(twist)*w,y+v,z+cos(twist)*w-sin(twist)*u];
 const beam=(u,v,w,a,d,f,c)=>cube(...P(u,v,w),a,d,f,c,1,twist);
 beam(0,0,0,W,H,Z,walnut);
 for(let j=0;j<4;j++)beam(0,.012+j*H*.242,0,W+.02,.231*H,Z+.02,staves[(n+j)%6]);
 for(const side of [-1,1]){
  for(const t of [.017,H-.064])beam(side*(W*.5+.01),t,0,.059,.061,Z+.08,glint);
  for(const f of [-1,1]){
   const w=(Z*.5+.018)*f;
   beam((W*.5-.066)*side,0,w,.08,H+.015,.059,cork);
   if(!b.cheap)for(const h of [.06,H-.05])tube(P((W*.5-.066)*side,h,w),P((W*.5-.066)*side,h,w+f*.042),.014,tar,1,6);
  }
  // Packing battens on opposing diagonals.
  if(!b.cheap)for(const f of [0,1])tube(P(side*(W*.5+.017),.081,.345*(1-2*f)),P(side*(W*.5+.017),H-.048,-.345*(1-2*f)),.041,cork,1,4);
 }
 for(const t of [-1,1]){
  beam(.276*W*t,H,0,.038,.034,Z+.065,tar);
  for(const f of [-1,1])beam(.276*W*t,0,(Z*.5+.02)*f,.037,H+.024,.029,tar);
 }
 if(!b.cheap){
   const col=dusk?0x9e4230:0x216970;
   beam(0,H*.31,Z*.5+.019,.272,H*.436,.016,0xedcf97);
   beam(0,H*.348,Z*.5+.031,.209,H*.35,.009,col);
   tube(P(0,H*.52,Z*.5+.031),P(0,H*.52,Z*.5+.053),.078,0xffd37c,2,4);
 }
}

// The bell returns the player to the harbour of the first chapter.
// Between strokes the bronze cup and clapper have different pendulum phases.
export function belfry(root,mat,b,x,y,z,R){
 const ash=0xf4d7ad,stone=0xd9b686,rust=0xa55d3e,teal=0x356666;
 const {cube,tube}=b;
 const lower=y+5.08,roof=lower+2.93;
 cube(x,y-.28,z,2.57,5.32,2.58,ash);
 for(const [i,width] of [2.92,2.71,3.04].entries())cube(x,lower-.29+i*.145,z,width,.16,width,i===1?rust:stone);
 for(const s of [-1,1]){
  for(const f of [-1,1]){
   const X=x+1.091*s,Z=z+1.091*f;
   cube(X,lower+.119,Z,.405,2.719,.403,ash);
   cube(X,lower+.112,Z,.526,.218,.508,rust);
   cube(X,lower+1.91,Z,.543,.218,.548,stone);
   if(!b.cheap)for(let j=0;j<8;j++)cube(X,lower-3.701+.386*j,Z,.449,.373,.463,j%3?0xe4c698:stone);
  }
  arcade(b,x,lower+1.996,z+s*1.103,.854,.265,.324,16);
  cube(x+1.22*s,y+3.415,z,.271,.957,.33,0xfea847,4);
 }
 cube(x,roof-.19,z,2.832,.321,2.836,ash);
 cube(x,roof+.113,z,3.01,.145,3.008,rust);
 const at=t=>1.631*cos(PI*t*.5)+.045;
 for(let j=0;j<8;j++){
  const a=j/8,c=(j+1)/8;
  tube([x,roof+.26+1.53*sin(PI*a*.5),z],[x,roof+.26+1.53*sin(PI*c*.5),z],at(a),j%3?0x3c7671:teal,2,20,at(c));
 }
 for(let j=0;j<10&&!b.cheap;j++){
  const p=(t)=>[x+at(t)*sin(tau*j/10),roof+.27+1.53*sin(PI*t*.5),z+at(t)*cos(tau*j/10)];
  for(let n=0;n<8;n++)tube(p(n/8),p((n+1)/8),.032,0xa89c65,1,5);
 }
 tube([x,roof+1.74,z],[x,roof+2.63,z],.077,glint,1,9,.036);
 tube([x,roof+1.78,z],[x,roof+2.02,z],.214,glint,1,12,.103);
 cube(x,roof+2.304,z,.97,.057,.079,metal,1);
 b.face([[x-.52,roof+2.147,z],[x-.883,roof+2.333,z],[x-.52,roof+2.528,z]],glint,2);
 medallion(b,x,y+3.513,z+1.333,.611,teal);
 if(!b.cheap)vine(b,x-.946,lower+.14,z+1.522,2.41,.776,R,true);
 cube(x,lower+2.29,z,2.63,.17,.165,walnut,1);
 const cup=new T.Group(),hammer=new T.Group();
 root.add(cup,hammer);cup.position.set(x,lower+2.36,z);
 const mount=stonework(cup,mat,b.cheap);
 const rings=[[0,.145],[-.276,.16],[-.309,.327],[-.51,.411],[-.91,.485],[-1.12,.595],[-1.237,.756],[-1.28,.748]];
 for(let i=1;i<rings.length;i++){
   const [h,r]=rings[i-1],[H,L]=rings[i];
   mount.tube([0,h,0],[0,H,0],r,i===1||i===7?walnut:i===3?0xd39045:0xeead50,2,16,L);
 }
 mount.finish();
 const bob=stonework(hammer,mat,b.cheap);
 bob.tube([0,-.44,0],[0,-1.547,0],.081,metal);
 bob.tube([0,-1.315,0],[0,-1.531,0],.136,cork);
 bob.finish();
 return t=>{
   const ph=t*3.181,mag=.424*(.8+.2*sin(t*1.28));
   cup.rotation.z=mag*sin(ph);
   hammer.position.copy(cup.position);hammer.rotation.z=.37*sin(ph-.78);
 };
}

// Gliding gulls. The shoulder leads the narrower outer wing on each stroke.
// A short power stroke lifts the bird, then gravity takes over during the glide.
export function glider(root,mat,cheap,mirror,n){
 const bird=new T.Group();root.add(bird);
 const plumage=0xfff1d3,pearl=0xe0ddd1,tip=0x3d454b;
 const body=stonework(bird,mat,cheap);
 body.tube([0,.023,-.224],[0,0,.098],.044,plumage,3,7,.082);
 body.tube([0,0,.098],[0,0,.284],.08,plumage,3,7,.032);
 body.tube([0,.023,-.224],[0,.018,-.296],.028,glint,2,5,.006);
 body.face([[-.026,0,.183],[.028,0,.183],[.104,.028,.383],[-.104,.028,.383]],pearl,3);
 body.finish();
 const wings=[];
 for(const s of [-1,1]){
  const arm=new T.Group(),hand=new T.Group();
  bird.add(arm);arm.add(hand);
  arm.position.set(.042*s,.039,0);
  hand.position.set(.305*s,.017,-.13);
  const base=stonework(arm,mat,cheap);
  base.face([[0,0,-.113],[s*.305,.017,-.13],[s*.305,.018,.084],[0,-.022,.141]],pearl,3);
  base.finish();
  const primary=stonework(hand,mat,cheap);
  primary.face([[0,0,0],[s*.251,-.045,.073],[s*.24,-.077,.177],[0,.001,.214]],plumage,3);
  primary.face([[s*.251,-.045,.073],[s*.487,-.161,.213],[s*.24,-.077,.177]],tip,3);
  primary.finish();
  wings.push({s,arm,hand});
 }
 bird.scale.setScalar([1,.88,.72][n]);
 return t=>{
   const u=t-.41*n,phi=u*(11.8+n*.24)+n;
   const lift=max(0,sin(.966*u+n*.98))**2;
   const x=mirror*(sin(.431*u-1.6)*11.1-1.83*n);
   const z=6.78-1.27*u-n*2.06+2.245*cos(u*.448);
   const y=11.67+1.57*n+2.171*sin(.685*u+1.2)+.052*lift*cos(phi);
   const dx=mirror*.431*11.1*cos(.431*u-1.6),dz=-1.27-2.245*.448*sin(.448*u);
   bird.position.set(x,y,z);
   bird.rotation.set(.139*cos(.685*u+1.2),Math.atan2(-dx,-dz),mirror*.44*sin(.431*u-1.33),'YXZ');
   for(const {s,arm,hand} of wings){
     arm.rotation.z=s*(.206+.092*sin(u*2.32)+lift*.581*sin(phi));
     hand.rotation.z=s*(-.133+lift*(.331*sin(phi-.912)-.143));
   }
 };
}
