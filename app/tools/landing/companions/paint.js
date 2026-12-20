// All stage distances in hand-painted 1200 × 675 coordinates.
// No timeline randomness. Scrubbing and replay use the same wind, dust and wake.
export const {sin,cos,PI,abs,exp,sqrt}=Math;
export const TAU=PI*2;
export const clamp=x=>Math.max(0,Math.min(1,x));
export function fade(a,b,t){
 const u=clamp((t-a)/(b-a));
 return u*u*(3-2*u);
}
export const beat=(t,a,b)=>sin(PI*clamp((t-a)/(b-a)));
export const seed=n=>{const x=sin(1.33*n+.1)*7536.2;return x-Math.floor(x)};
export function windowed(g,alpha,fn){
 if(alpha<=0)return;
 g.save();g.globalAlpha*=clamp(alpha);fn();g.restore();
}
export function local(g,x,y,a,fn){
 g.save();g.translate(x,y);if(a)g.rotate(a);fn();g.restore();
}
export function line(g,x,y,X,Y,c,w=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
export function dot(g,x,y,r,c,b=r){
 g.beginPath();g.ellipse(x,y,r,b,0,0,TAU);g.fillStyle=c;g.fill();
}
export function halo(g,x,y,r,color,alpha=.5,flatten=1){
 if(!alpha||alpha<.001)return;
 g.save();g.globalAlpha*=clamp(alpha);g.translate(x,y);if(flatten!==1)g.scale(1,flatten);
 const h=g.createRadialGradient(0,0,0,0,0,r);h.addColorStop(0,color);h.addColorStop(1,color.slice(0,7)+'00');
 g.fillStyle=h;g.fillRect(-r,-r,r*2,r*2);g.restore();
}
export function contact(g,x,y,w,h=21,a=.74){
 halo(g,x+11,y+5,w*1.38,'#391907',a*.81,h*1.39/w);
 halo(g,x,y,w,'#271608',a,h*.64/w);
}
export function light(g,x,y,r,a=.5,col='#ffbe4e'){
 g.save();g.globalCompositeOperation='screen';halo(g,x,y,r,col,a);g.restore();
}
export function gleam(g,x,y,r,a,c='#fff2af'){
 if(a<.02)return;
 windowed(g,a,()=>{
  halo(g,x,y,3.4*r,c,.42);
  g.translate(x,y);g.beginPath();
  for(let i=0;i<4;i++){
   g.moveTo(0,-1.5*r);g.quadraticCurveTo(.07*r,-.08*r,r,0);g.lineTo(0,0);
   g.rotate(PI/2);
  }
  g.fillStyle=c;g.fill();
  dot(g,0,0,Math.max(1,r*.22),'#fffbe1');
 });
}
export function foam(g,x,y,r,p,c='#fffcd5',ratio=.16){
 const a=.7*(1-p)**1.4;
 if(p<0||p>=1)return;
 windowed(g,a,()=>{
  const radius=10+r*Math.sqrt(p);
  for(let i=0;i<4;i++){
   const angle=PI*i*.5+p*.3;
   g.beginPath();g.ellipse(x,y,radius,radius*ratio,0,angle+.18,angle+1.4);
   g.lineWidth=3.6-p*2;g.strokeStyle=i===2?'#b8faff':c;g.stroke();
  }
 });
}
export function spray(g,t,x,y,power=1){
 if(t<0||t>1.55)return;
 for(let i=1;i<=29;i++){
  const u=t-seed(45+i)*.14;
  if(u<0)continue;
  const xx=(seed(i*17)-.5)*615*power*u;
  const yy=power*(605*u*u-(195+seed(621+i)*478)*u);
  if(yy>25)continue;
  windowed(g,.62*fade(25,-15,yy),()=>dot(g,x+xx,y+yy,1.4+seed(i)*2.1,'#d5fcff',3+seed(i)*4.2));
 }
}
export function reflections(g,t,x,y,w,h,n=48,colour='#fff3c4'){
 for(let i=0;i<n;i++){
  const v=seed(i+743);
  const xx=x+w*seed(183+i), yy=y+v*h;
  const a=sin(i*11+t*(1.4+seed(i*2)*2.1)),p=clamp(a)**2;
  if(!p)continue;
  const dx=(6+v*13)*sin(t*2.1+yy);
  windowed(g,p*.87,()=>{
   dot(g,xx+dx,yy,1.8+(4+11*seed(i+123))*v,colour,.75+v*.94);
   if(i%7===0)gleam(g,xx+dx,yy,2.6+v*5,p);
  });
 }
}
export function dust(g,t,n,x,y,w,h,color='#ffda8b'){
 for(let i=1;i<=n;i++){
  const depth=seed(i*26),p=(t*(.055+.12*depth)+seed(997+i))%1;
  const xx=x+w*seed(442+i)+22*sin(4*p+3*i), yy=y+h*(1-p);
  windowed(g,(.15+depth*.66)*sin(PI*p)**2,()=>{
   dot(g,xx,yy,.75+depth*1.6,color);
   if(depth>.79)halo(g,xx,yy,11,color,.46);
  });
 }
}
export function leaf(g,x,y,angle,size,c,vein='#fff1ae'){
 local(g,x,y,angle,()=>{
  g.scale(size,size);
  g.fillStyle=c;g.beginPath();
  g.moveTo(-14,1);g.quadraticCurveTo(-3,-10,15,0);g.quadraticCurveTo(0,9,-14,1);g.fill();
  line(g,-15,1,9,-.2,vein,.96);
 });
}
export function movingLeaves(g,t,n,direction=1,colors=['#c46233','#e6a653','#b74224']){
 for(let i=0;i<n;i++){
  const u=(seed(i*41+1)+t*(.087+.097*seed(65+i)))%1;
  const v=direction<0?1-u:u;
  const d=.3+seed(55+i)*.8;
  const x=1260*v-30,y=seed(205+i)*570+42*sin(u*TAU+i)+35*(u-.2);
  windowed(g,d*.97,()=>leaf(g,x,y,u*15+i,d*1.38,colors[i%colors.length]));
 }
}
export function wind(g,t,x,y,w,count,c='#fff6d4'){
 if(t<0||t>2.2)return;
 for(let i=0;i<count;i++){
  const p=clamp((t-i*.075)/1.09);
  if(!p||p>=1)continue;
  windowed(g,.87*sin(PI*p),()=>{
   const x0=x+(i%2?-.09:0)*w;
   const y0=y+sin(i*45)*32;
   const yy=sin(1.64*i)*64-54;
   g.beginPath();
   for(let b=0;b<=30;b++){
    const k=Math.max(0,p-.13+b*.009)*1.18;
    const dx=w*k,dy=yy*k+17*sin(k*6+p*6+2*i)+8*sin(i*1.3);
    if(!b)g.moveTo(x0+dx,y0+dy);else g.lineTo(x0+dx,y0+dy);
   }
   g.lineCap='round';g.strokeStyle=c;g.lineWidth=i%2?2:3.4;g.stroke();
  });
 }
}
export function bubble(g,x,y,r,a){
 if(a<.01||r<.01)return;
 windowed(g,a,()=>{
  const s=g.createRadialGradient(x-r*.25,y-r*.24,0,x,y,r);
  s.addColorStop(0,'#95e5fc04');s.addColorStop(.65,'#a8f9ff20');s.addColorStop(.94,'#dff8ff98');s.addColorStop(1,'#96e3ef77');
  dot(g,x,y,r,s);
  g.beginPath();g.arc(x,y,r,0,TAU);g.strokeStyle='#fff6dcb8';g.lineWidth=1.8;g.stroke();
  dot(g,x-.43*r,y-.45*r,.12*r,'#fffffe');
  g.beginPath();g.arc(x,y,r*.84,.4,1.4);g.strokeStyle='#ffcf9b';g.lineWidth=1.55;g.stroke();
 });
}
export function rope(g,x,y,X,Y,r){
 const a=Math.atan2(Y-y,X-x),d=Math.hypot(Y-y,X-x);
 local(g,x,y,a,()=>{
  g.lineCap='round';
  line(g,0,0,d,0,'#4a2518',r*2.25);
  line(g,0,0,d,0,'#af6027',r*1.95);
  for(let i=1;i<d;i+=r*.9){
   line(g,i-r*.36,r*.74,i+r*.36,-r*.74,'#7a3d21',r*.43);
   line(g,i+.5*r,-.5*r,i+.18*r,+.7*r,'#f8c26d',r*.38);
  }
 });
}
