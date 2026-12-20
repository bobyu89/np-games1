import {sin,cos,TAU,PI,abs,fade,beat,clamp,seed,windowed,local,dot,light,line,gleam,dust,foam,bubble,wind,movingLeaves,reflections,spray} from './paint.js';

// Direction and landmarks come from the original two shots of each lair.
// Foreground is animated independently. No camera zoom on the paintings.
const lanterns=[[231,530],[266,514],[231,524],[224,529],[241,569],[287,559],
 [223,535],[274,526],[234,530],[235,563],[254,534],[242,551]];
const beams=[['#efae47',752,273],['#c2f6ff',720,145],['#ffe0aa',813,423],['#ff9043',761,307],
 ['#ffd793',776,239],['#ffc385',809,380],['#ffe5ae',722,360],['#8feadd',733,450],
 ['#ffd2c6',707,400],['#7effd4',779,374],['#ffe07b',831,274],['#ffc05a',748,319]];

function thread(g,t,awake){
 const open=awake?fade(0,.64,t):0;
 for(let i=0;i<14;i++){
  const a=i*TAU/14,r=80+seed(10+i)*107;
  const dx=cos(a),dy=sin(a),a1=1.8*sin(i*.73+t*1.42);
  const x=751+dx*(r+open*510),y=252+dy*(r+open*554);
  const X=760+dx*705,Y=252+dy*705;
  windowed(g,(1-open)*(.18+seed(i+9)*.56),()=>{
   g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo((x+X)/2+43*a1,(y+Y)/2+41+28*a1,X,Y);
   g.strokeStyle='#ffce6a';g.lineWidth=.96+seed(83+i)*2;g.stroke();
   const b=(t*.37+i*.15)%1;
   gleam(g,x*(1-b)+X*b+86*b*(1-b)*a1,y*(1-b)+Y*b+(82+56*a1)*b*(1-b),4,.91);
  });
 }
 if(awake){
  for(let i=0;i<49;i++){
   const u=(t*.66+seed(i*13))%1,a=i*TAU/49;
   gleam(g,743+cos(a)*(u*460+130),253+sin(a)*u*380,5.2*sin(u*PI),.61*sin(u*PI));
  }
 }
}
function current(g,x,y,r,t,colour,flat=1){
 local(g,x,y,0,()=>{
  g.scale(1,flat);
  for(let i=0;i<14;i++){
   const p=(i*.193+t*.26)%1,a=i*.87-t*1.36;
   windowed(g,.42*sin(PI*p),()=>{
    g.beginPath();g.arc(0,0,26+p*r,a,a+.76+i*.024);
    g.lineWidth=1.45+p*1.77;g.strokeStyle=colour;g.stroke();
   });
  }
 });
}
function embers(g,t){
 for(let i=0;i<37;i++){
  const u=(seed(48+i)+t*.35)%1;
  const x=406+seed(i+82)*720-148*u+36*sin(8*u+5*i),y=568-532*u;
  windowed(g,sin(u*PI)**2,()=>{
   light(g,x,y,14,.55,'#ff7331');
   dot(g,x,y,seed(i+83)*3+.6,'#ffd887',2.7);
  });
 }
}
function stones(g,t){
 for(let i=1;i<=24;i++){
  const u=clamp((t-.042*i)/.95),x=823+(seed(54+i)-.5)*702*u;
  const y=447+u*(530*u-617*seed(79+i));
  windowed(g,sin(PI*u),()=>local(g,x,y,u*12+i,()=>{
   const r=3+seed(i*4)*11;
   g.fillStyle='#744535';g.beginPath();g.moveTo(-r,0);g.lineTo(-.5*r,-r*.56);
   g.lineTo(r*.91,-r*.8);g.lineTo(r,r*.27);g.lineTo(-.37*r,r*.82);g.fill();
   line(g,-r*.55,-r*.57,r*.91,-r*.8,'#eebd80',2);
  }));
 }
}
function pulse(g,t,x,y,delay=0){
 for(let i=0;i<4;i++){
  const u=clamp((t-delay-i*.19)/1.25);
  if(!u||u>=1)continue;
  windowed(g,(1-u)**1.8*.65,()=>{
   g.beginPath();g.arc(x,y,21+u*321,0,TAU);
   g.lineWidth=2.3;g.strokeStyle='#fff3c9';g.stroke();
  });
 }
}
function discharge(g,t,awake){
 const a=awake?fade(0,.28,t)*fade(2.62,1,t):.43;
 for(let i=0;i<5;i++){
  const p=(t*.63+i*.21)%1;
  const x0=635+sin(i*4.67)*142,y0=361+94*cos(i*13.52);
  const dx=cos(i*2.5)*430,dy=sin(i*2.5)*326;
  windowed(g,a*sin(p*PI)**2,()=>{
   g.beginPath();g.moveTo(x0,y0);
   for(let k=1;k<22;k++){
    const u=k/22;
    g.lineTo(x0+u*dx+13*sin(i*21+k*3+t),y0+u*dy+18*sin(k*13.7+t*2.3+i));
   }
   g.lineWidth=7;g.strokeStyle='#fbb44466';g.stroke();g.lineWidth=1.6;g.strokeStyle='#ffe290';g.stroke();
  });
 }
}
export function apparition(g,index,stage,t,time){
 const awake=stage===1;
 const [colour,x,y]=beams[index];
 const [lamp,wick]=lanterns[index];
 const flash=awake?beat(t,0,.88):0;
 const atm=.6+.14*sin(time*5)+.043*sin(time*12.6);
 light(g,lamp,wick,80,atm*.92,'#ffb52b');
 light(g,lamp,wick,30,atm*.86,'#ffca57');
 gleam(g,lamp,wick,8,.27+.37*atm);
 dust(g,time,9,lamp-29,wick-83,58,101);
 light(g,x,y,237,(.06+.055*sin(time*3))+flash*.32,colour);
 if(awake)light(g,x,y,377,flash*.22,colour);
 const u=awake?t:time;
 switch(index){
  case 0:
   thread(g,t,awake);reflections(g,time,360,451,439,143);
   if(awake){spray(g,t,635,497,.76);spray(g,t,998,499,.61)}
   break;
  case 1:
   current(g,713,88,408,time,'#f4faff',.42);
   if(awake)wind(g,t,578,351,-532,9);
   movingLeaves(g,time,10,-1,['#fffbcb','#fff6e1','#f5efd9']);break;
  case 2:
   reflections(g,time,308,417,654,169,52);
   if(awake){stones(g,t);spray(g,t,632,509,.83)}
   foam(g,772,506,303,(time*.56)%1);break;
  case 3:
   light(g,325,234,135,.34+.13*sin(time*2.6),'#ff6534');
   embers(g,time);if(awake)light(g,868,206,292,.35*beat(t,0,1.2),'#ff8a24');
   break;
  case 4:
   if(!awake)pulse(g,u%3.48,328,188);
   else movingLeaves(g,time,17,1,['#fff1c1','#e8cf89','#f6e6cc']);
   dust(g,time,47,143,79,878,554);break;
  case 5:
   if(awake)stones(g,t);
   dust(g,time,85,223,335,974,340,'#fdd492');
   light(g,826,577,339,.36*flash,'#ffd6ac');
   break;
  case 6:
   movingLeaves(g,time,32,awake?-1:1);
   if(awake)wind(g,t,932,423,-650,7);
   break;
  case 7:
   if(!awake)current(g,715,435,424,time,'#c5fffd',.29);
   else {spray(g,t,916,439);spray(g,t,593,486);foam(g,752,463,421,(t*.74)%1)}
   reflections(g,time,248,428,814,176,56,'#cef7f3');break;
  case 8:
   movingLeaves(g,time,10,1,['#eb8e9d','#fbc4bb','#fbdfc8']);
   for(let i=0;i<3;i++)foam(g,730,511,355,(time*.43+i*.32)%1,'#faccac');
   if(awake)spray(g,t,520,510,.51);break;
  case 9:
   for(let i=1;i<20;i++){
    const k=(.37*time+seed(i+93))%1;
    bubble(g,765+sin(i*18)*118+29*sin(k*7+i),343-272*k,3+9*seed(i+642),sin(PI*k)**1.6);
   }
   reflections(g,time,315,454,688,163,40,'#dbffdb');break;
  case 10:
   for(let i=1;i<=24;i++){
    const u=(.48*time+seed(i+2))%1;
    gleam(g,755+sin(i*4+u)*183,228+302*u*u,2+seed(i+63)*6,sin(PI*u));
   }
   reflections(g,time,239,489,690,114);
   light(g,808,263,158,atm*.42,'#ffdc73');break;
  case 11:
   discharge(g,u,awake);
   reflections(g,time,222,508,892,128,54,'#afddff');
   break;
 }
}
