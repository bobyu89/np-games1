import {surface} from './water.js';
import {home} from './notes.js';
import {sin,cos,TAU,PI,exp,abs,clamp,fade,beat,seed,windowed,local,line,dot,halo,contact,light,gleam,dust,leaf,wind,foam,bubble,reflections,rope} from './paint.js';

// The illustrator supplied a held pose, anticipation, action and rest.
// Pose changes are deliberate exposures. The deck, objects and water run on
// continuous time. A prop never scales or slides along with the camera.
function cell(g,im,id,x,y,size,pin=[250,250],a=0){
 const w=im.naturalWidth/2,h=im.naturalHeight/2;
 local(g,x,y,a,()=>g.drawImage(im,(id%2)*w,(id>>1)*h,w,h,-pin[0]*size/500,-pin[1]*size/500,size,size));
}
function pose(g,images,key,id,x,y,size,angle=0){
 cell(g,images[key],id,x,y,size,home[key].pins[id],angle);
}
function signal(g,t,x,y,scale=1){
 local(g,x,y,0,()=>{
  g.scale(scale,scale);
  for(let i=0;i<9;i++){
   const k=clamp((t-i*.034)/.84),a=i*2.399;
   const r=27+91*k;
   gleam(g,cos(a)*r,sin(a)*r-47*k,5+seed(i)*6,sin(PI*k)**1.33);
  }
 });
}
function sea(g,t,key){
 switch(key){
  case 'rail':
   for(let i=1;i<=23;i++)gleam(g,112+seed(i)*950,11+seed(i+19)*245,2+3*seed(i+53),(sin(t*1.86+i)+1)*.41);
   reflections(g,t,100,351,224,145);
   reflections(g,t,836,353,169,148);
   light(g,258,286,39,.35+.17*sin(t*2.4));
   break;
  case 'railDay':
   reflections(g,t,86,380,830,116,88);
   light(g,104,378,164,.22+.04*sin(t*1.65));
   break;
  case 'lagoon':
   reflections(g,t,70,255,949,406,107,'#f9ffe5');
   reflections(g,t,117,251,109,222);
   foam(g,1027,399,71,(t*.39)%1);
   light(g,129,136,111,.22+.047*sin(t*3));
   break;
  case 'cabin':
   reflections(g,t,316,276,172,60,26);
   light(g,1120,245,173,.39+.079*sin(t*4)+.027*cos(t*11));
   light(g,1120,245,62,.38+.1*sin(t*6.4));
   dust(g,t,26,231,78,695,275);
   break;
  case 'stern':
   light(g,360,140,88,.61+.12*sin(t*6));
   reflections(g,t,248,218,213,334,72);
   reflections(g,t,266,243,892,395,44,'#b8edff');
   break;
  case 'mast':
   light(g,116,323,164,.21+.067*sin(t*2.34));
 }
}
// Flapping about the attachment point. Each wing has its own pitched
// surface, outside edge lifted a little later than the root in a downstroke.
function moth(g,im,t,T){
 const land=fade(.86,3.38,t),u=fade(.25,2.93,t);
 const fly=1-land;
 const x=290+381*u+fly*(61*sin(t*3.6)-44*cos(t*1.65));
 const y=306-102*land+fly*(-88*sin(PI*u)-61*sin(4.16*t));
 const s=132+39*land;
 const wave=sin(t*27+.35*sin(t*10))*fly+.095*sin(T*2.25)*land;
 const lit=.6+.28*land+.07*sin(T*6.5)+.043*sin(T*12.91);
 contact(g,674,545,112,18);
 light(g,673,439,243,lit*.43);
 g.drawImage(im.lamp,571,238,206,309);
 light(g,673,411,127,lit*.68,'#ff973f');
 light(g,673,425,43,lit*.72,'#ffca51');
 light(g,673,515,75,.4);
 dust(g,T,19,575,202,186,196);
 const w=im.moth.naturalWidth/3,h=im.moth.naturalHeight;
 for(let i=0;i<15;i++){
  const a=(t*.91+i*.091)%1;
  gleam(g,x-fly*146*a+sin(i*38)*87,y+83*a+sin(i)*51,3.7,.76*sin(a*PI)*fly);
 }
 light(g,x,y,168,.28+.15*land,'#ffd780');
 local(g,x,y,.092*fly*sin(t*4.5)+.017*sin(T*2.25),()=>{
  for(const side of [-1,1]){
   const id=side<0?0:2;
   const span=s*(.83+.11*wave),off=side*s*.19;
   local(g,off,-s*.02,side*(.66*wave+.11+.08*land),()=>{
    const height=s*(.9-.29*wave*wave);
    g.drawImage(im.moth,id*w,0,w,h,side<0?-span*.91:-span*.09,-height*.53,span,height);
   });
  }
  g.drawImage(im.moth,w,0,w,h,-s*.5,-s*.5,s,s);
  if(T%4.12<.14){
   const a=sin(PI*(T%4.12)/.14);
   windowed(g,fade(.2,.78,a),()=>{
    dot(g,0,s*.019,s*.105,'#eeba69',s*.087);
    g.beginPath();g.moveTo(-s*.098,0);g.quadraticCurveTo(0,s*.071,s*.098,0);
    g.strokeStyle='#824017';g.lineWidth=2.7;g.stroke();
   });
  }
 });
 signal(g,t-3.16,x,y,.96);
}
function frog(g,im,t,T){
 const puff=fade(1.46,1.95,t)*fade(3.85,2.46,t);
 const breath=sin(t*5.2);
 const k=t<.72?0:t<1.04?1:t<1.53?2:t<2.71?3:t<2.92?1:0;
 // Both edge loops are made fast to the rigging. The leech opens in the gust.
 const x=756+11*sin(T*1.6),y=97;
 const slack=.047*sin(T*3.8)+.022*sin(T*6.7);
 rope(g,x+9,-18,x-17,517,6);
 rope(g,x-7,91,x+17,95,4.4);
 rope(g,x-22,457,x+2,455,4);
 local(g,x,y,.025+slack-.082*puff,()=>{
  g.scale(.76+slack*.45+.255*puff,1);
  cell(g,im.props,1,0,0,440,[55,50]);
 });
 contact(g,458,556,193,20);
 const lean=.023*breath*(k===2?.92:.28)+.049*beat(t,1.5,1.97);
 pose(g,im,'frog',k,452,556,481,lean);
 wind(g,t-1.49,628,372,382,6);
 for(let i=0;i<5;i++){
  const a=clamp((t-1.49-i*.099)/.95);
  if(a>0&&a<1)windowed(g,sin(PI*a),()=>leaf(g,625+475*a,361-132*a+sin(i*42+a*4)*43,a*11+i,.42+i*.072,'#a2ac42'));
 }
}
function crab(g,im,t){
 const k=t<.88?0:t<1.18?1:t<1.38?0:t<1.79?1:t<2.31?2:3;
 const tug=beat(t,.83,1.42)*.093+beat(t,1.37,1.91)*.083;
 const y=551-22*beat(t,2.25,2.67),x=591+12*beat(t,1.65,2.11);
 contact(g,x,555,181,27,.75-(551-y)*.009);
 pose(g,im,'crab',k,x,y,463,-tug+.009*sin(t*4.17)+beat(t,1.82,2.14)*.04);
 signal(g,t-1.7,x+5,456,1.23);
}
function steam(g,x,y,t,strength=1){
 for(let i=0;i<12;i++){
  const f=(.49*t+i*.089)%1;
  const xx=x+sin(f*8.6)*13+sin(f*4+i)*8-f*27,yy=y-170*f;
  halo(g,xx,yy,14+19*f,'#fff9e6',.36*(1-f)*strength,1.57);
 }
 for(let i=0;i<3;i++){
  windowed(g,.25*strength,()=>{
   g.lineWidth=2.4;g.strokeStyle='#ffecc1';g.beginPath();
   for(let j=0;j<27;j++){
    const f=j/27;
    const a=x+6*(i-1)+19*f*sin(t*3+i-f*7)-21*f,b=y-f*(111+14*i);
    if(j)g.lineTo(a,b);else g.moveTo(a,b);
   }
   g.stroke();
  });
 }
}
function newt(g,im,t,T){
 const k=t<.72?0:t<1.12?1:t<1.95?3:t<2.4?1:2;
 const x=604,y=554;
 contact(g,x,y,150,28);
 // Fixed pot. Breathing shows in the reflected coal glow and rising tea.
 steam(g,432,378,T);
 pose(g,im,'newt',k,x,y,483);
 const a=.13+.08*sin(T*1.97)+.28*beat(t,1.09,1.98);
 light(g,x+48,k===3?241:256,94,a,'#ff992b');
 light(g,x+108,319,74,a,'#ff9d20');
}
function bird(g,im,t,T){
 const k=t<.73?0:t<1.12?1:t<1.32?2:t<1.57?0:t<1.78?1:t<1.97?2:t<2.84?3:0;
 const swing=s=>s<0?0:-.34*exp(-1.78*s)*sin(9.8*s);
 const a=.006*sin(T*2)+swing(t-1.163)+swing(t-1.83);
 const peck=beat(t,1.063,1.41)+beat(t,1.732,2.032);
 const bellX=739,bellY=267;
 rope(g,bellX+19,-19,bellX,bellY,7.5);
 cell(g,im.props,0,bellX,bellY,342,[256,81],a);
 rope(g,bellX-5,bellY-45,bellX+3,bellY-26,6.5);
 rope(g,bellX-12,bellY-50,bellX+14,bellY-53,4.6);
 contact(g,491,557,101);
 pose(g,im,'bird',k,492,550,432,(k===2?-.316-.026*peck:.017*sin(t*4)));
 for(const delay of [1.16,1.83]){
  const u=clamp((t-delay)/.88);
  if(u>0&&u<1)windowed(g,(1-u)**1.3,()=>{
   for(let i=0;i<3;i++){
    g.beginPath();g.ellipse(772,449,108+136*u+i*12,79+114*u+i*12,-.22,-.83,.8);
    g.strokeStyle='#fff7bc';g.lineWidth=2.64-i*.4;g.stroke();
   }
   gleam(g,644,480,18,1-u);
  });
 }
 light(g,257,286,88,.64*beat(t,2.6,3.55));
}
function tortoise(g,im,t,T){
 const walk=fade(.78,1.68,t)+fade(1.78,2.62,t);
 const k=t<.72?0:t<1?1:t<1.49?2:t<1.73?0:t<2.04?1:t<2.49?2:t<2.79?0:t<4.36?3:0;
 const x=693-91*walk;
 const off=sin(walk*TAU);
 contact(g,x,552,172,25);
 pose(g,im,'tortoise',k,x,552,492,.038*off+.008*sin(T*2.6));
 if(k===3)gleam(g,x+42,200,12,beat(t,2.79,3.82));
}
function heron(g,im,t,T){
 const k=t<.63?0:t<1.01?1:t<2.17?2:t<2.73?3:t<3.05?0:t<3.42?1:2;
 const breeze=t-2.11;
 const a=breeze<0?0:.155*exp(-2.64*breeze)*sin(breeze*10.9);
 contact(g,590,469,67,13);
 pose(g,im,'heron',k,590,469,412,a+.013*sin(T*1.4));
 wind(g,t-1.94,69,230,963,4);
 for(let i=0;i<6;i++){
  const u=clamp((t-1.81-i*.105)/1.67);
  if(u>0&&u<1)leaf(g,1260*u-30,126+sin(8*u+i*26)*78+29*i,13*u+i,.82+i*.111,i%2?'#bc4b2a':'#e17f36');
 }
}
function puffer(g,im,t,T){
 const blow=[1.1,1.48,1.81,2.44];
 const k=t<.53?0:t<1?1:t<2.03?2:t<2.33?1:t<2.68?2:t<3.23?3:0;
 const x=675-86*fade(.37,3.59,t),y=416+8*sin(3.1*T)-39*beat(t,1,3);
 const angle=.052*sin(T*3.4);
 halo(g,x+17,y+147,210,'#144453',.35,.17);
 foam(g,x,y+43,244,(T*.52)%1);
 pose(g,im,'puffer',k,x,y,450,angle);
 surface(g,im,'puffer',T,x+1,431+5*sin(2*T),219);
 // The bubbles have separate lift, drift and bursting time.
 for(const [i,at] of blow.entries()){
  const u=t-at,p=clamp(u/(1.63-.11*i)),r=[31,22,15,39][i];
  if(u<0||u>2.25)continue;
  const dx=665-86*fade(.37,3.59,at)-128-140*p+sin(8*p+i*3)*22*p,dy=347+10*sin(at*2.02)-237*p-32*sin(PI*p);
  bubble(g,dx,dy,r*(.32+.68*fade(0,.17,p)),fade(1,.91,p));
  if(p>.91&&p<1)gleam(g,dx,dy,r*.67,sin(PI*clamp((p-.91)/.09)));
 }
}
function otter(g,im,t,T){
 const x=606+7*sin(1.8*T),y=564+7*sin(3*T)-18*fade(2.05,2.5,t);
 const k=t<.94?0:t<1.46?1:t<2.23?2:3;
 halo(g,x+4,y+13,213,'#1d3d43',.48,.27);
 foam(g,x,y-6,303,(T*.51)%1);
 g.save();g.beginPath();g.ellipse(x,y-186,341,205,0,0,TAU);g.clip();
 pose(g,im,'otter',k,x,y,462,.02*sin(1.9*T));
 g.restore();
 surface(g,im,'otter',T,x,y-18,155);
 light(g,x,y-137,116,.26*fade(2.16,2.93,t),'#ffd7bc');
 for(let i=0;i<3;i++){
  const u=(T*.129+.31*i)%1;
  leaf(g,256+u*685,572+47*sin(u*5+i),.19*sin(T+14*i),1-.11*i,i===1?'#e88087':'#ffbdbe');
 }
}
function squid(g,im,t){
 const k=t<.68?0:t<1.23?1:t<2.44?2:t<3.57?3:0;
 const q=fade(.06,.68,t),x=442-93*(1-q);
 const trace=fade(1.49,2.61,t);
 const y=506+12*trace;
 contact(g,751,505,149,21);
 contact(g,x,550,236,30);
 cell(g,im.props,2,x,510,467,[250,276]);
 contact(g,210,498,65);
 cell(g,im.props,3,210,507,151,[262,380]);
 const points=[[539,512],[518,516],[490,514],[503,527],[526,530],[546,529],[562,526],[580,511],
  [538,515],[536,493],[537,442],[530,460],[503,502],[536,501],[537,457],[549,479],[566,503],[536,503]];
 const wet=beat(t,1.17,1.89);
 if(wet>0){
  dot(g,539,512,10.7*wet,'#203d42',7.3*wet);
  halo(g,539,513,29*wet,'#0f3d46',.41,.6);
 }
 if(trace>0){
  g.save();g.lineJoin='round';g.lineCap='round';
  g.strokeStyle='#224950';g.lineWidth=3.2;
  g.beginPath();g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++){
   const u=clamp(trace*(points.length-1)-i+1);
   if(!u)break;
   const [x0,y0]=points[i-1],[x1,y1]=points[i];
   g.lineTo(x0+(x1-x0)*u+.26*sin(i*2),y0+(y1-y0)*u+.83*sin(i*3));
  }
  g.stroke();g.restore();
  if(t>2.52){
   windowed(g,fade(2.52,2.78,t),()=>{
    const waves=['M488 535q12 -4 22 0t24 0t23 0t21 0','M510 543q13 -3 22 0t23 -1'];
    g.lineWidth=2;g.strokeStyle='#225158';
    for(const path of waves)g.stroke(new Path2D(path));
   });
  }
 }
 pose(g,im,'squid',k,734+trace*19,y,480,k===2?.04*sin(trace*6.28):0);
 signal(g,t-2.62,527,490,.62);
}
function mouse(g,im,t){
 const k=t<.52?0:t<.81?1:t<1.19?2:t<1.48?1:t<1.84?2:t<2.14?0:3;
 const nibble=beat(t,.76,1.19)+beat(t,1.42,1.85);
 contact(g,595,537,147,23);
 pose(g,im,'mouse',k,604,524,449,.02*sin(t*4)+.041*nibble);
 for(let i=0;i<14;i++){
  const tt=t-.85-(i<7?0:.66)-seed(i)*.13;
  if(tt<=0)continue;
  const ground=527+seed(23+i)*50,power=143+133*seed(i+77);
  const duration=(power+Math.sqrt(power**2+4*863*(ground-293)))/(2*863);
  const u=Math.min(tt,duration),jump=tt-duration;
  const yy=293-power*u+863*u*u-(jump>0?abs(sin(19.5*jump))*exp(-6*jump)*28:0);
  const x=706+u*(27+173*seed(352+i))+(jump>0?19*(1-exp(-jump*2)):0)-145*fade(2.76+i*.04,4.1,t);
  const r=(2.7+seed(i*17)*3.3)*fade(4.13,2.9+i*.04,t);
  if(!r)continue;
  contact(g,x,ground,r*1.62,3,.63*clamp((yy-ground+50)/50));
  local(g,x,yy,u*12,()=>{
   dot(g,0,0,r,'#98541b',r*.74);dot(g,-.71,-1.36,r*.88,'#ffce75',r*.63);
  });
 }
 // Draw the last few crumbs back under its paws as it tidies up.
 for(let i=0;i<5;i++){
  const p=fade(2.43+i*.185,2.87+i*.185,t);
  const xx=753+34*i-(139+34*i)*p,yy=530+8*sin(i*4)-37*beat(p,0,1);
  windowed(g,1-p,()=>dot(g,xx,yy,3.6,'#ffda8d',2.5));
 }
}
function eel(g,im,t,T){
 // The four separate drawings retrace one complete swimming stroke.
 const u=fade(.08,5.63,t);
 const X=512+506*u,Y=389+37*sin(u*6.28-1)+10*sin(T*2.2);
 const k=Math.floor((t*6.2)%4),x=X+8*sin(t*2.76);
 const a=.105*cos(6.28*u)+.05*sin(t*3);
 for(let i=1;i<46;i++){
  const p=(i*.143+T*.42)%1;
  const xx=x-296-404*p,yy=Y+sin(p*6.7+i*.12)*47+sin(i*1.34)*27;
  gleam(g,xx,yy,1+seed(i*5)*6,.66*sin(PI*p));
 }
 const glow=.66+.24*sin(t*4.2);
 light(g,x-201,Y,256,.52*glow,'#ffad3b');
 foam(g,x-268,Y+48,253,(T*.6)%1,'#e1efba');
 windowed(g,.94,()=>pose(g,im,'eel',k,x,Y,532,a));
 light(g,x-182,Y+9,101,.18*glow,'#ffc45a');
 surface(g,im,'eel',T,x-206,Y+4,246);
 foam(g,x-7,Y+49,156,(T*.77)%1);
 reflections(g,T,x-489,Y+23,500,78,25,'#fff4aa');
}
const players={moth,frog,crab,newt,bird,tortoise,heron,puffer,otter,squid,mouse,eel};
export function aboard(g,im,key,t,time){
 const {scene}=home[key];
 g.drawImage(im[scene],0,0,1200,675);
 sea(g,time,scene);
 players[key](g,im,t,time);
 if(scene==='cabin')dust(g,time,10,118,91,987,530);
}
