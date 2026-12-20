// Art direction uses an 800-unit wide stage. Only the creature is WebGL.
// Threads, the water plane and the sparks use the same clock and camera pose.
import {mothRig} from './mothRig.js';
const {sin,cos,exp,PI,min,max,pow}=Math;
const TAU=2*PI;
const clamp=x=>min(1,max(0,x));
const blend=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
const pulse=(a,b,c,t)=>blend(a,b,t)*(1-blend(b,c,t));
const hash=i=>{const f=sin(i*91.89+2.15)*43758.54;return f-Math.floor(f)};
const at=(t,peak,decay)=>t<peak?0:exp((peak-t)*decay);
export const contact=[1.62,.43,.48,.58];
export const settle=[3.95,1.95,2.15,2.95];

export function poseAt(t,k,h){
 const reveal=k===0,fin=k===3,dir=k===2?-1:1;
 const delta=t-contact[k],stop=[.064,.096,.115,.145][k];
 const after=max(0,delta-stop);
 // Hit-stop suspends motion at contact but leaves embers and camera on real time.
 const clock=t-min(max(0,delta),stop);
 const recoil=reveal?0:pulse(0,.155,.67,after);
 const rush=reveal?pulse(.94,1.62,2.55,clock):blend(0,contact[k],clock)*(1-blend(.02,.25,after));
 const friend=fin?blend(.34,1.51,after):0;
 const phase=clock*3.3+(reveal?-3.2:1.5)+friend*clock*4.7;
 const beat=sin(phase)+rush*.56;
 const emerge=reveal?blend(.68,1.32,t):1;
 const lift=reveal?blend(1.15,1.61,clock):1;
 const power=[1,1,1.17,1.38][k];
 const force=delta<0?0:exp(-3.7*after);
 const lag=(reveal?pulse(1.3,1.54,1.84,clock)-pulse(1.7,1.95,2.42,clock):-.9*recoil)+.08*beat;
 const fold=reveal?.86*(1-lift)+.09*pulse(1.9,2.14,2.68,clock):.49*recoil+.075*sin(phase*.9);
 const jolt=(delta<0?0:at(delta,0,7.4))*power;
 const dx=dir*jolt*(11*cos(delta*66)+5*sin(delta*99));
 const dy=jolt*(9*sin(delta*72)-5*cos(delta*43));
 const baseScale=min(1.18,h/457);
 const size=reveal?(.19+.26*emerge+.40*lift+.67*rush+.14*pulse(2.25,2.71,3.24,t)):1+.15*rush-.38*recoil-.16*blend(.15,.72,after);
 const scale=baseScale*size*(1-.78*friend)*(1+.015*beat);
 const cocoon=252+.295*max(450,h)*1.09*16/9;
 const x=(reveal?cocoon+(446-44*rush-cocoon)*lift:400+dir*(29-54*recoil))+dx+8*sin(clock*1.38)+friend*(32*sin(after*3.1)-61*blend(.4,1.62,after));
 const y=h*(reveal?.346+.025*(1-lift)+.052*rush:.346+.08*recoil+friend*.08)+dy+8*cos(phase-.28);
 const blink=pulse(4.95,5.04,5.18,clock%6.4);
 const open=(reveal?blend(1.1,1.51,t):1)*(1-.96*blink)*(1-.98*recoil);
 const shade=(reveal?.11+.89*blend(1.22,1.75,t):1-.36*recoil)*(1+.29*force);
 return {h,t,k,after,delta,power,rush,clock,reveal,fin,friend,emerge,lift,dx,dy,x,y,scale,phase,beat,fold,lag,open,shade,force,
  gaze:reveal?-16+18*blend(1.22,1.6,t)-13*blend(2.85,3.67,t):-6*dir+16*dir*recoil-10*friend,
  roll:-.025*sin(clock*1.6)+dir*recoil*.21+friend*.17*cos(phase*.3),
  yaw:.06*sin(clock*1.7)-.08+dir*.26*recoil};
}

function glow(c,x,y,r,colour,alpha,flat=1){
 if(alpha<.004||r<=0)return;
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=clamp(alpha);c.translate(x,y);c.scale(1,flat);
 const g=c.createRadialGradient(0,0,0,0,0,r);
 g.addColorStop(0,colour);g.addColorStop(.32,colour+'78');g.addColorStop(1,colour+'00');
 c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
}
function line(c,path,w,color,alpha){
 if(alpha<=.001)return;
 c.strokeStyle=color;c.lineWidth=w;c.globalAlpha=clamp(alpha);c.stroke(path);
}
function gem(c,x,y,r,colour,rotate){
 c.save();c.translate(x,y);c.rotate(rotate);c.fillStyle=colour;
 c.beginPath();c.moveTo(0,-r);c.lineTo(r*.3,0);c.lineTo(0,r);c.lineTo(-r*.3,0);c.fill();c.restore();
}

function ripple(c,x,y,age,weight){
 if(age<0||age>1.35)return;
 const spread=1-exp(-2.15*age),r=6+265*spread*weight;
 const light=(1-blend(.13,1.35,age))*.82;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<18;i++){
  const path=new Path2D(),a=i*TAU/18;
  path.ellipse(x,y,r+5*hash(i),r*.155+3*hash(i+10),0,a,a+.105+hash(i+3)*.22);
  line(c,path,4*(1-spread)+1,'#f4d69e',light);
  line(c,path,11*(1-spread)+3,'#ffae52',light*.4);
 }
 for(let i=0;i<44;i++){
  const u=hash(i+30)*TAU,z=sin(u),b=clamp(age*(1.5+hash(i)*1.45));
  if(b>=1)continue;
  c.globalAlpha=light;
  gem(c,x+r*cos(u),y+r*.15*z-(130+hash(i+11)*240)*b*(1-b),2+4*(1-b),'#ffe2aa',.35*cos(u));
 }
 c.restore();
}

function cavern(c,art,p){
 const {t,h,reveal,emerge,x,y,force,rush,dx,dy,friend}=p;
 const opening=reveal?blend(0,.68,t):1;
 const scale=1.055+opening*.035+rush*.064;
 const height=max(450,h)*scale,w=height*16/9;
 const left=400-w*.5+max(0,w-800)*.185+dx*.64;
 const top=(h-height)*.49+dy*.67;
 const cx=left+w*.61,cy=top+height*.34;
 c.drawImage(art,left,top,w,height);
 c.fillStyle='rgba(5,10,30,'+(.19+.27*opening+.18*rush-.18*friend)+')';c.fillRect(0,0,800,h);
 const dark=c.createRadialGradient(cx,cy,25,cx,cy,230);
 dark.addColorStop(0,'#0c1020');dark.addColorStop(.48,'#12172cec');dark.addColorStop(1,'#11172900');
 c.globalAlpha=emerge;c.fillStyle=dark;c.fillRect(0,0,800,h);c.globalAlpha=1;
 const warm=p.k===2?'#f88342':'#ffb331';
 glow(c,cx,cy,180,warm,reveal?.6*pulse(.12,.74,1.12,t):0,1.6);
 glow(c,x,y+56,311,warm,(.27+.34*rush+.21*friend)*emerge,.77);
 const wx=left+.192*w,wy=top+.788*height;
 glow(c,wx,wy,57,'#ff972c',.6+.13*sin(5*t));
 glow(c,wx,wy,17,'#ffc448',.8);
 // Project a moving shadow and broken highlights into the water under the body.
 const sy=h*.785+dy*.4;
 c.save();c.translate(x,sy);c.scale(1,.14);
 const shadow=c.createRadialGradient(0,0,1,0,0,300);
 shadow.addColorStop(0,'#031023e8');shadow.addColorStop(1,'#07121b00');
 c.fillStyle=shadow;c.globalAlpha=emerge;c.fillRect(-300,-300,600,600);c.restore();
 glow(c,x,sy+7,170,'#ffae4b',.23+.22*force,.15);
 for(let j=0;j<36;j++){
  c.globalAlpha=(.13+.14*force+.1*friend)*(.52+.45*sin(j+3*t));
  c.fillStyle=j%2?'#fff1ad':'#ffc670';
  c.fillRect(x+sin(.84*j+t*2)*(23+j*1.2)-19,sy+j*h*.005,25+28*hash(j),1+hash(j)*2);
 }
 c.globalAlpha=1;
 ripple(c,x,sy,p.delta,1.13);ripple(c,x,sy,p.delta-.21,.89);
 if(reveal)ripple(c,x,sy,t-2.67,.74);
 if(p.fin)ripple(c,x,sy,t-1.69,1);
 // Angled rays stay behind the chitin, like light passing through the torn cocoon.
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<33;i++){
  const a=i*TAU/33+.03*sin(t*.65+i),l=180+210*hash(i);
  const gx=x+l*cos(a),gy=y+66+l*sin(a);
  const g=c.createLinearGradient(x,y+66,gx,gy);
  g.addColorStop(0,'#ffdc8d');g.addColorStop(1,'#ffb42d00');
  c.globalAlpha=emerge*(.13+.32*rush+.27*force+.27*friend)*(.32+.68*hash(i*11));
  c.fillStyle=g;c.beginPath();c.moveTo(x,y+66);c.lineTo(gx,gy);
  c.lineTo(x+l*cos(a+.085),y+66+l*sin(a+.085));c.fill();
 }
 c.restore();
}

function hatch(c,p){
 const {t,h,x,y,emerge}=p;
 if(t>2.4)return;
 const gap=blend(.58,1.47,t),tear=blend(.16,.83,t);
 const cx=x,cy=y+17;
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<28;i++){
  const a=i*1.9+sin(2*t+i)*.16,s=i%2?1:-1;
  const startX=cx+680*cos(a),startY=cy+640*sin(a);
  const off=sin(i*7+t*1.6)*34;
  const px=cx+off*(1-tear)+s*460*gap,py=cy+cos(i)*94;
  const thread=new Path2D();
  thread.moveTo(startX,startY);
  thread.bezierCurveTo(startX*.5+cx*.5,cy+off*4,startX*.31+px*.69,py+off*(1+gap*4),px,py);
  line(c,thread,i%5?.9:2.3,'#ffbe49',(.23+.22*tear)*(1-gap));
 }
 for(const side of [-1,1]){
  const seam=new Path2D();
  for(let j=0;j<24;j++){
   const a=j/23;
   const px=cx+11*sin(j*1.7)+6*sin(j*7.8)+side*gap*(50+280*sin(a*PI));
   const py=cy-h*.36+h*.64*a;
   if(!j)seam.moveTo(px,py);else seam.lineTo(px,py);
  }
  line(c,seam,16,'#ff8b23',.28*tear*(1-gap));
  line(c,seam,4,'#ffeba1',.95*tear*(1-gap));
 }
 c.restore();
 glow(c,cx,cy,45,'#ffde78',pulse(.28,.67,1.05,t),5.5);
 glow(c,cx,cy,212,'#ffbe56',.63*pulse(.5,.77,1.14,t));
 if(emerge>0){
  particles(c,t-.71,cx,cy,1,85);
  const w=p.scale*125;
  glow(c,x+9,y,w,'#ffb542',.62*pulse(1.16,1.47,1.91,t),.4);
  glow(c,x+9,y,w*2.61,'#ffe27e',.69*pulse(1.32,1.5,1.75,t),.032);
 }
}


// A cord consists of two independent bundles meeting at the tension point.
// After the impact the free ends recoil, uncurl and fall back under gravity.
function cords(c,p,cx,cy){
 const {k,delta,after,power}=p;
 const tension=blend(-.55,-.04,delta);
 const release=1-exp(-after*5.1);
 if(after>1.34)return;
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<6;i++){
  const offset=(i-2.5)*9;
  const angle=[0,.32,-.41,.74][k]+(i-2.5)*.111;
  for(const side of [-1,1]){
   const a=angle+(side<0?PI:0),ax=cx+cos(a)*572,ay=cy+sin(a)*572;
   const yy=cy+offset*(1-.82*tension);
   const px=cx+(ax-cx)*release*.79;
   const py=yy+(ay-yy)*release*.77+side*(sin(after*11+i*.6)*159*power*release*(1-release)+after*after*120);
   for(let j=0;j<3;j++){
    const path=new Path2D();
    const slack=(1-tension)*88+after*after*60;
    const whip=sin(12*after+i)*165*release*(1-release);
    path.moveTo(ax,ay);
    path.bezierCurveTo(ax*.6+px*.4,ay*.6+py*.4+slack+whip,px+side*(80+after*85),py+side*72*sin(angle)-whip*2+slack+j*6,px+side*3*j,py+j*4);
    const opacity=(.35+.55*tension)*(1-blend(.12,1.27,after));
    if(!j)line(c,path,9,'#ef7819',opacity*.29);
    line(c,path,j===0?2.6:1,'#ffcb6b',opacity*(j?.54:1));
   }
   if(after>0)glow(c,px,py,28,'#ffc95e',1-blend(.05,.62,after));
  }
 }
 c.restore();
}
function particles(c,age,x,y,power,n){
 if(age<0||age>1.92)return;
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){
  const seed=hash(i+1),a=TAU*hash(i+86);
  const r=age-.084*hash(i+37),life=.54+1.22*seed;
  if(r<0||r>life)continue;
  const d=(1-exp(-3.6*r))*(77+470*hash(i*9.4))*power;
  const px=x+cos(a)*d+sin(4*r+i)*r*17,py=y+sin(a)*d*.82+174*r*r;
  const size=(2.2+6.5*seed)*power*(1-r/life);
  const opacity=(.42+seed*.58)*(1-blend(.23,1,r/life));
  const color=i%4?'#ffc563':'#fff7ca';
  if(i%3===0&&r<.39){
   const path=new Path2D();path.moveTo(px,py);
   const trail=(1-r/.39)*d*.49;
   path.lineTo(px-cos(a)*trail,py-sin(a)*trail*.82);
   line(c,path,1.6,color,opacity);
  }
  c.globalAlpha=opacity;
  gem(c,px,py,size,color,a+.5*PI+2*r);
  if(!(i%6))glow(c,px,py,size*3,'#ff822c',opacity*.44);
 }
 c.restore();
}
function stroke(c,delta,x,y,angle,weight){
 const head=blend(-.125,.064,delta),tail=blend(.11,.46,delta);
 if(head===0||tail===1)return;
 c.save();c.translate(x,y);c.rotate(angle);c.globalCompositeOperation='lighter';
 const a=-590+1180*tail,b=-590+1180*head;
 for(let i=0;i<7;i++){
  const spread=i?hash(5*i)*2-1:0;
  const path=new Path2D();
  const curve=u=>-u*u*.00018+(sin(u*.009+i)*9+18)*spread;
  path.moveTo(a,curve(a));
  for(let j=1;j<=24;j++){const u=a+(b-a)*j/24;path.lineTo(u,curve(u))}
  if(i===0){
   line(c,path,46*weight,'#ff8727',.15*(1-tail));
   line(c,path,19*weight,'#ff9c29',.54*(1-tail));
  }
  line(c,path,(i?1.7:6)*weight,'#fff4b1',(i?.52:.99)*(1-tail));
 }
 glow(c,b,-b*b*.00018,133,'#ffd88a',.93);
 c.restore();
}
function shatter(c,p){
 const {k,h,after,delta,power,fin,dx,dy}=p;
 const x=400+dx,y=h*.49+dy;
 cords(c,p,x,y);
 const slash=[0,-.6,.64,-.82][k];
 const cracked=pulse(-.045,0,.42,delta);
 stroke(c,delta,x,y,slash,power);
 if(fin)stroke(c,delta-.09,x,y,.82,1.18);
 glow(c,x,y,286,'#ffa732',.65*cracked);
 glow(c,x,y,132,'#ffdd71',.91*cracked);
 glow(c,x,y,386,'#ffebb1',cracked,.046);
 if(delta>=0&&after<1){
  const radius=47+510*(1-exp(-after*3));
  for(let i=0;i<3;i++){
   const path=new Path2D();
   path.ellipse(x,y,radius+17*i,(radius+17*i)*.88,.24,0,TAU);
   line(c,path,i?1.5:5,'#ffe397',(.61-.13*i)*(1-blend(.03,.62,after)));
  }
  c.globalAlpha=1;
 }
 particles(c,after,x,y,power,fin?136:86);
 if(fin){
  for(let j=0;j<28;j++){
   const age=after-.45-j*.022;
   if(age<0||age>1.53)continue;
   const alpha=pulse(0,.14,1.52,age);
   const angle=j*2.4+age*3.5;
   const d=172*(1-age*.61);
   const sx=p.x+cos(angle)*d,sy=p.y+sin(angle)*d*.56+90-60*age;
   glow(c,sx,sy,16,'#ffb541',alpha*.62);
   c.globalAlpha=alpha;gem(c,sx,sy,6,'#ffefad',angle);c.globalAlpha=1;
  }
  glow(c,p.x,p.y+31,204,'#ffb941',.76*pulse(.45,.88,1.57,after));
  particles(c,after-.85,p.x,p.y+31,.54,66);
 }
}
// Every success removes one of the three bindings. The loose spans flutter
// faster near the wing tips than at the knot, then pass behind the torso.
function bindings(c,p,behind){
 const {x,y,scale,clock,t,delta,k,beat,reveal}=p;
 const visible=reveal?blend(1.69,2.68,t):blend(.14,.87,delta);
 if(visible<=0||k===3)return;
 c.save();c.globalCompositeOperation='lighter';
 for(let i=k;i<3;i++){
  const direction=i%2===0?1:-1;
  const r=scale*(348+15*i+18*beat);
  const slope=.11*direction+.06*sin(clock*.88+i*1.83);
  const phase=clock*.93+i*2.5;
  const offset=behind?PI:0;
  for(let fibre=0;fibre<3;fibre++){
   const linePath=new Path2D();
   for(let j=0;j<=64;j++){
    const a=PI*j/64+offset,u=cos(a),v=sin(a);
    const px=x+r*u+v*16*sin(phase);
    const wave=(9+14*u*u)*sin(phase*2+6*a+fibre*.45);
    const py=y+scale*(105+i*38)+r*(u*slope+.2*v)+wave+fibre*4;
    if(!j)linePath.moveTo(px,py);else linePath.lineTo(px,py);
    if(!fibre&&Math.abs(a-(phase*direction%TAU+TAU)%TAU)<.027){
     glow(c,px,py,23,'#ffb23b',visible*.62);
     c.globalAlpha=visible*.8;
     gem(c,px,py,10,'#fff5a6',.36);
    }
   }
   const a=visible*(behind?.6:.31);
   if(!fibre)line(c,linePath,6,'#ff8736',a*.27);
   line(c,linePath,!fibre?1.7:.76,'#ffc979',a);
  }
 }
 c.restore();
}

// The first downbeat pushes fragments across the near plane. The hero and moon
// remain behind them, so the apparent size change has a fixed reference.
function gust(c,p){
 const {h,delta,dx,dy}=p;
 if(delta<-.12||delta>1.8)return;
 const age=delta+.12;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<28;i++){
  const side=i%2?1:-1;
  const d=clamp((age-.33*hash(i+15))*.79);
  if(!d||d>=1)continue;
  const u=1-pow(1-d,3);
  const a=hash(i+3)*PI*.94-1.24;
  const r=120+(325+178*hash(i+7))*u;
  const x=400+side*r*cos(a)+dx,y=h*.41+sin(a)*r+dy+190*d*d;
  const s=side*(5+hash(47+i)*9);
  const wisp=new Path2D();
  wisp.moveTo(x,y);
  wisp.bezierCurveTo(x-s*1.4,y-sin(a)*28-s*1.5,x-s*4,y-sin(a)*44+s*2,x-s*6,y-sin(a)*66);
  const life=sin(d*PI);
  line(c,wisp,2,'#ffdb86',life*.78);line(c,wisp,7,'#ffa34d',life*.23);
  gem(c,x,y,13*life,'#fff6a8',a+6*d);
  glow(c,x,y,27,'#ffb544',life*.48);
 }
 c.restore();
}

function motes(c,p){
 const {t,x,y,force,friend,h}=p;
 c.save();c.globalCompositeOperation='screen';
 for(let i=1;i<=64;i++){
  const a=hash(i+200)*TAU+t*(.06+.07*hash(i));
  const r=107+317*hash(i)+45*force;
  const px=x+cos(a)*r,py=y+h*.18+sin(a)*r*.77+sin(t*2+i)*13;
  c.globalAlpha=.18+.6*pow(.5+.5*sin(t*2+17*i),2);
  const size=(i%5?2.3:5.6)*(.6+hash(i+9));
  gem(c,px,py,size,'#ffdb8f',a+t*.3);
  if(i%5===0){
   gem(c,px,py,size*.68,'#fff4bd',a+t*.3+PI*.5);
   glow(c,px,py,size*3,'#ff993c',.38);
  }
 }
 c.restore();
 if(friend>.1)glow(c,x,y,93,'#ffe598',.33*friend);
}
function vignette(c,h){
 const g=c.createRadialGradient(400,h*.45,120,400,h*.46,486);
 g.addColorStop(0,'#090f2000');g.addColorStop(.62,'#050a1a13');g.addColorStop(1,'#040a17bc');
 c.fillStyle=g;c.fillRect(0,0,800,h);
}
export async function prepareMoth(host,art,signal){
 const image=async url=>{const i=new Image();i.src=art(url);await i.decode();return i};
 const [background,moth]=await Promise.all([image('voyage/moth-0.webp'),image('art/live/shadow-moth.webp')]);
 if(signal.aborted)return;
 const [back,model,front]=host.querySelectorAll('canvas');
 const cave=back.getContext('2d',{alpha:false}),fx=front.getContext('2d');
 // Composite the mesh on the same surface as its silk. Some WebKit
 // compositors drop a transparent WebGL layer between two 2D canvases.
 // Read the fresh drawing buffer synchronously, before the next paint.
 model.style.opacity='0';
 let rig;
 try{rig=mothRig(model,moth)}catch{rig=null}
 let h,ratio;
 function resize(){
  const width=host.clientWidth,height=host.clientHeight;
  if(!width||!height)return;
  ratio=min(2.25,devicePixelRatio,1400/width);
  const w=Math.round(width*ratio),v=Math.round(height*ratio);
  if(back.width===w&&back.height===v&&h)return;
  h=800*v/w;
  for(const c of [back,front]){c.width=w;c.height=v;c.getContext('2d').setTransform(w/800,0,0,w/800,0,0)}
  rig?.size(w,v,h);
 }
 function draw(k,t){
  resize();if(!h)return;
  const p=poseAt(t,k,h);
  cavern(cave,background,p);bindings(cave,p,true);
  fx.clearRect(0,0,800,h);
  if(rig){
   const proof=rig.draw(p);
   const path=proof?'software':'webgl';
   if(host.dataset.rig!==path)host.dataset.rig=path;
   if(p.emerge>0){
    fx.save();fx.globalAlpha=p.emerge;fx.drawImage(proof||model,0,0,800,h);fx.restore();
   }
  }else{
   // Last resort if the painting cannot be sliced into a mesh.
   host.dataset.rig='still';
   fx.save();fx.translate(p.x,p.y);fx.rotate(-p.roll);fx.scale(p.scale,p.scale);
   fx.globalAlpha=p.emerge;fx.drawImage(moth,-350.5,-166,701,512);fx.restore();
  }
  if(k===0){hatch(fx,p);gust(fx,p)}else shatter(fx,p);
  bindings(fx,p,false);
  motes(fx,p);vignette(fx,h);
 }
 return {draw,dispose(){rig?.dispose()}};
}
