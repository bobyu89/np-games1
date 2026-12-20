import {bellows} from './bellows.js';
import {aboard} from '../../../tools/landing/companions/friends.js';
import {sin,cos,PI,TAU,exp,abs,clamp,fade,beat,seed,windowed,local,line,dot,contact,light,gleam,dust,leaf,wind} from '../../../tools/landing/companions/paint.js';
const {max,min}=Math;
export const contactAt={stair:.5,dais:.4,arrival:1.18,first:.63,second:.72,third:.86,awake:.02,aboard:1.54};
export const holds={stair:1.4,dais:1.6,arrival:3.82,first:1.88,second:2.16,third:3.83,awake:.08,aboard:3.8};
const strikes=['first','second','third'];
const easeOut=x=>1-(1-clamp(x))**3;

function position(t,T,cue){
 const index=strikes.indexOf(cue),isHit=index>=0;
 const u=isHit?t-contactAt[cue]:-1;
 const landing=cue==='arrival'?t-contactAt.arrival:8;
 const airborne=landing<0;
 const hot=isHit?beat(t,.07,contactAt[cue]):0;
 const wave=landing>=0&&landing<1?sin(landing*18)*exp(-landing*5.3):0;
 const recoil=u>=0?sin(u*16)*exp(-u*4):0;
 const hit=u>=0?exp(-u*3.9):0;
 const hop=max(0,u*(.53-u))*4*(index===2?441:168);
 const breath=(.5+.5*sin(2.61*T-.8))**1.64;
 const call=cue==='arrival'?beat(t,1.38,3.34):0;
 const charge=clamp(.05+.37*breath+.94*hot+call-.3*hit);
 const blow=cue==='arrival'?beat(t,2.51,3.84):0;
 const close=beat(T%4.57,2.17,2.41)+beat(t,contactAt[cue],contactAt[cue]+.35)*(isHit||cue==='arrival'?1:0);
 const dx=[1,-1,.65][index]||0;
 const shrink=index===2?fade(.41,.92,u):0;
 const farewell=index===2?clamp((u-1.09)/1.38):0;
 const x=769+dx*(28*recoil-15*hot)+6.5*sin(T*1.05)+124*min(0,landing);
 const bottom=491-(airborne?1020*(1-clamp((landing+.57)/.57)**2):0)-hop;
 const scale=.946*(1-.83*shrink);
 return {t:T,x,bottom,airborne,landing,scale,index,u,dx,hit,shrink,farewell,blow,
  twist:.011*sin(T*1.06)+dx*(.13*recoil-.03*hot)-.026*wave,
  turn:.043*sin(T*.8)+.19*dx*recoil-.036*blow,
  charge,compression:wave+hit*.21+recoil*.48+.27*blow,
  shudder:recoil,closed:clamp(close+hot*.25+shrink),shade:.94+hit*.34+charge*.054};
}

function breeze(g,T,factor,phase,reverse){
 const inbound=reverse?-1:1;
 for(let j=0;j<24;j++){
  const v=seed(j*2+17);
  const k=(j*.217+T*(.078+v*.08)+phase*.49)%1;
  if((v>.33)!==reverse)continue;
  const x=600+inbound*(k-.5)*1590, y=575-v*546+91*sin(8*k+32*v)+21*sin(12*k+73*v);
  const theta=sin(61*v+T*4.2)+8*k;
  windowed(g,sin(k*PI)*(.43+.46*factor),()=>leaf(g,x,y,theta,.34+v*.39,v>.78?'#cd9549':j%2?'#cdad55':'#879550'));
 }
}
function cyclone(g,T,power,front){
 if(power<=0)return;
 for(let i=0;i<7;i++){
  const a=T*(1.56+i*.062)+i*2.27,u=cos(a),v=sin(a);
  if((v>0)!==front)continue;
  const h=71+70*i;
  const radius=360+sin(i*14)*137,spread=.77+.47*power;
  windowed(g,(front?.67:.44)*power,()=>{
   g.lineWidth=1.8+3.6*seed(i+2);
   g.strokeStyle=i%2?'#fff6c5':'#ddfbff';
   g.beginPath();
   for(let j=0;j<61;j++){
    const d=a-j*.022;
    g.lineTo(731+radius*cos(d)*spread,h+sin(d)*(74+i*1.9)*spread-j*.86);
   }
   g.stroke();
   gleam(g,731+radius*u*spread,h+v*(74+i*1.9)*spread,7,.82);
  });
 }
}
function windsock(g,T,x,y,lit,mark){
 local(g,x,y,0,()=>{
  const a=lit?1:.25;
  light(g,0,0,68,a*.55);
  g.strokeStyle='#a66d31';g.lineWidth=3;
  dot(g,0,0,31,lit?'#12645d':'#143143');g.stroke();
  g.strokeStyle='#f1cb84';g.lineWidth=1.6;
  g.beginPath();g.arc(0,0,27,0,TAU);g.stroke();
  local(g,0,0,T*(lit?1.2:.14)+mark,()=>{
   for(let j=0;j<6;j++){
    g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);
    g.lineTo(1,-23);g.lineTo(14,-16);g.quadraticCurveTo(4,-9,0,0);
    g.fillStyle=lit?'#ffe297':'#9dbbc6';g.fill();
   }
  });
  dot(g,0,0,4,'#fff4cf');
 });
}
function stairs(g,T,stage){
 light(g,605,145,157,.2+.05*sin(T*1.5),'#fff0cc');
 dust(g,T,37,100,142,1000,478,'#ffd88a');
 for(let i=0;i<3;i++){
  const x=409+i*190,y=495-50*sin(i*PI/2);
  if(i<2){
   g.save();g.lineWidth=2.5;g.setLineDash([4,7]);g.lineDashOffset=-T*7;
   g.strokeStyle='#ffe7a7';g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+93,y+32,x+190,495-50*sin((i+1)*PI/2));g.stroke();g.restore();
  }
  windsock(g,T,x,y,i<=stage,i);
 }
}

function airBlast(g,x,y,t,k){
 if(t<0||t>1.34)return;
 const f=clamp(t/1.22),r=1-(1-f)**2;
 for(let i=0;i<67;i++){
  const a=i*2.399,depth=seed(41+i*13),range=240+depth*321;
  const X=x+cos(a)*range*r,Y=y+sin(a)*range*r*.74-(.92-r)*r*128;
  windowed(g,fade(1,.21,f)*min(1,20*f),()=>{
   if(i%3===0)gleam(g,X,Y,4+6*depth,1,'#fff6bd');
   else{
    g.lineCap='round';
    const trail=(1-f)*(.01+depth*.17);
    line(g,X,Y,X-trail*range*cos(a),Y-trail*range*.72*sin(a),i%2?'#d6faff':'#ffe695',depth*5+.67);
   }
  });
 }
 windowed(g,.75*(1-f)**2,()=>{
  g.beginPath();g.ellipse(x,y,60+440*r,(60+440*r)*(k===-1?.16:.74),0,0,TAU);
  g.lineWidth=12-10*f;g.strokeStyle='#fff6cb';g.stroke();
  light(g,x,y,190+160*r,.82,'#fff0bb');
 });
}
function stoneDust(g,pose){
 const u=pose.landing;
 if(u<0||u>1.85)return;
 for(let i=0;i<65;i++){
  const s=seed(428+i),r=seed(i+71),k=clamp((u-.21*r)/(.63+s*.91));
  if(k===0||k===1)continue;
  const side=i%2?1:-1;
  const x=764+side*(93+117*r+(83+207*s)*k),y=488-242*k*(1-k)*(.16+1.92*r)+125*k**3;
  windowed(g,.94*(1-k**2),()=>local(g,x,y,k*i*.81,()=>{
   const d=1+s*6;
   g.beginPath();g.moveTo(-d,-d*.5);g.lineTo(0,-d);g.lineTo(d,-d*.14);g.lineTo(.5*d,d*.72);g.lineTo(-d,.4*d);g.closePath();
   g.fillStyle=i%2?'#9f7746':'#f6d192';g.fill();
   line(g,-d,-d*.5,0,-d,'#fff3ae',1.3);
  }));
 }
}

const anchors=[[661,259],[806,338],[925,241]];
function cable(g,points,shade){
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const [width,ink,stroke] of [[7.7,'#533918bf',[]],[5,'#90abb2',[]],[3.2,'#fcf6dd',[3,3]]]){
   g.lineWidth=width*shade;g.strokeStyle=ink;g.setLineDash(stroke);
   g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y));g.stroke();
 }
 g.restore();
}
function seal(g,x,y,r,T){
 local(g,x,y,T*.24,()=>{
  g.lineWidth=2.8;g.strokeStyle='#694421';dot(g,0,0,r,'#ecc369');g.stroke();
  g.lineWidth=1.2;g.strokeStyle='#fff6ae';dot(g,0,0,r*.82,'#125059');g.stroke();
  for(let j=0;j<4;j++){
    g.rotate(PI/2);
    g.beginPath();g.moveTo(0,0);g.lineTo(0,-r*.74);g.quadraticCurveTo(r*.69,-r*.27,0,0);
    g.fillStyle='#fff2c1';g.fill();
  }
  gleam(g,0,-r*.78,6,.46+.42*cos(T*4));
 });
}
// The knot follows two sling endpoints. Once free each half whips outwards,
// falling behind the stone verge while the medallion spins off separately.
function bindings(g,T,p,broken){
 const dissolve=fade(.27,.84,p.landing);
 if(!dissolve)return;
 for(let j=0;j<3;j++){
  if(j<broken&&j!==p.index)continue;
  const hit=j===p.index;
  const out=hit?clamp(p.u/.76):0;
  if(out>=1)continue;
  const hinge=anchors[j],x=hinge[0]+p.x-769,y=hinge[1]+p.bottom-491-11*p.charge;
  const end=(j-1)*159+756;
  const tension=hit?beat(p.u,-.45,.03):0;
  windowed(g,dissolve*(1-out**2),()=>{
   for(const side of [-1,1]){
    const knots=[];
    for(let i=0;i<=29;i++){
     const t=i/29,a=sin(t*PI);
     const fall=164*out*out;
     const X=x+(end-x)*t+side*(57*t+22*a)+a*3.6*sin(t*7+T*2+j)
      +side*(1-t)*(318*easeOut(out)+a*85*out*sin(11*t-out*17));
     const Y=y+(472-y)*t+(21-16*tension)*a+(1-t)*(-150*beat(out,0,.69)+fall);
     knots.push([X,Y]);
    }
    cable(g,knots,1);
   }
   const px=x+121*out*sideOf(j),py=y-371*out+545*out*out;
   light(g,px,py,54,tension*.69,'#ffcf62');
   seal(g,px,py,21+6*tension,T+50*out);
  });
 }
}
const sideOf=i=>i%2?1:-1;
function compassStrike(g,t,k){
 const a=contactAt[k],id=strikes.indexOf(k);
 const [end,y]=anchors[id],launch=t-a;
 const u=fade(-.55,-.02,launch);
 if(!u)return;
 if(launch<.24){
  for(let i=0;i<4;i++)windowed(g,(1-fade(.03,.24,launch))*(.86-.12*i),()=>{
   g.beginPath();
   for(let j=0;j<42;j++){
    const r=clamp(u-j*.014-i*.021);
    g.lineTo(265+(end-265)*r,514+(y-514)*r-(109+21*i)*sin(PI*r));
   }
   g.lineWidth=11-2.6*i;g.strokeStyle=['#ffe89a','#fffedf','#a7ffff','#fffbe7'][i];g.stroke();
   gleam(g,265+(end-265)*u,514+(y-514)*u-109*sin(PI*u),38,.88);
  });
 }
 airBlast(g,end,y,launch,id);
}
function freed(g,im,p){
 const h=p.farewell;
 const cell=im.frog.naturalWidth/2;
 const x=759-382*h,y=477-164*sin(h*PI)+57*h;
 const v=h>.87?0:1;
 windowed(g,fade(.61,.95,p.shrink),()=>local(g,x,y,.27*sin(h*TAU),()=>{
  contact(g,0,(1-h)*30,61,9,.39);
  g.drawImage(im.frog,v*cell,0,cell,cell,-87,-145,174,174);
  light(g,0,-59,88,.36+.24*sin(PI*h),'#ffe9a3');
 }));
}

export function theatre(canvas,images){
 const g=canvas.getContext('2d',{alpha:false});
 let rig,oldW=0;
 function size(){
  const w=canvas.clientWidth;
  if(!w)return;
  const r=min(2.35,devicePixelRatio||1,1540/w);
  const width=max(1,Math.round(w*r));
  if(width!==oldW){
   canvas.width=width;canvas.height=Math.round(width*9/16);oldW=width;
  }
 }
 function draw(cue,t,T,stage){
  size();if(!oldW)return;
  const w=canvas.width,h=canvas.height;
  g.setTransform(w/1200,0,0,h/675,0,0);
  if(cue==='aboard'){aboard(g,images,'frog',t,T);return}
  if(cue==='stair'){
   g.drawImage(images.cumulus,0,0,1200,675);stairs(g,T,stage);return;
  }
  g.drawImage(images.dais,0,0,1200,675);
  light(g,266,515,62,.58+.17*sin(T*7.8));
  dust(g,T,34,143,92,957,530,'#fff4ca');
  if(cue==='dais'){breeze(g,T,.4,0,true);cyclone(g,T,.21,false);return}
  const p=position(t,T,cue);
  const intense=cue==='arrival'?beat(t,.18,2.48):beat(p.u,-.53,.24);
  const power=.17+.83*intense;
  breeze(g,T,power,intense,true);cyclone(g,T,power,false);
  const s=fade(-.57,-.04,p.landing)*(1-p.shrink);
  contact(g,770,475,309,49,s*.82);
  if(p.landing>-.6&&p.shrink<.96){
   rig??=bellows(images.bellows);
   canvas.dataset.rig=rig.draw(g,w,h,p);
   const broken=p.index>=0?p.index:max(0,stage-3);
   bindings(g,T,p,broken);
  }
  if(p.landing>0&&p.landing<1.4)airBlast(g,765,474,p.landing,-1);
  stoneDust(g,p);cyclone(g,T,power,true);
  if(cue==='arrival')wind(g,t-2.31,885,215,-763,9,'#fffdea');
  if(p.index>=0)compassStrike(g,t,cue);
  if(p.index===2&&p.shrink>0){
   airBlast(g,769,394,p.u-.52,2);freed(g,images,p);
  }
  breeze(g,T,power,intense,false);
 }
 return {draw,dispose(){rig?.dispose();rig=null}};
}
