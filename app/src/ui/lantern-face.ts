import {approach} from './lantern.ts';
import {townspeople} from './harbor-cast.ts';
type Eye=[number,number,number,number,number];
export type Face={turn?:number;pause?:number;eyes:Eye[];mouth:[number,number,number,number];skin:string;chin:[number,number];speed:number;size:[number,number];
  breath:number;blinks:number[];rest:number;pace:number};
export const portraitBox={x:420,y:190,width:504,height:488};
// Landmarks are in the untrimmed source artwork's space. The eyebrows, cheek
// shading, moustache and hair stay on the original cel, even during blinks.
export const faces:Record<string,Face>={
 ...townspeople,
 lin:{size:[1200,1310],eyes:[[570,371,34,33,-.36],[701,324,24,31,-.38]],mouth:[697,478,31,-.39],skin:'#f9aa6b',chin:[597,540],speed:1.09,breath:3.12,blinks:[1.71,4.46,4.83,9.58,13.15,16.7],rest:.17,pace:19.83},
 jian:{size:[1194,1317],eyes:[[703,386,42,34,-.23],[845,363,23,34,-.13]],mouth:[799,499,29,-.22],skin:'#fbad70',chin:[620,545],speed:1.02,breath:4.12,blinks:[2.91,7.65,11.68,15.77,16.11],rest:.198,pace:21.74},
 tong:{size:[1194,1317],eyes:[[701,446,44,28,-.245],[845,414,28,30,-.29]],mouth:[782,586,20,-.31],skin:'#f6a96a',chin:[621,558],speed:.82,breath:4.66,blinks:[1.33,5.47,8.05,13.94,18.88],rest:.304,pace:22.57}
};

// The closer portraits keep their own eye lines. Limit redraws to the
// natural extent of both eyes and the mouth, including the feathered edge.
const frames=new Map<Face,typeof portraitBox>();
export function portraitFrame(face:Face){
 if(face.turn===undefined)return portraitBox;
 const box=frames.get(face);
 if(box)return box;
 const [u,v,r]=face.mouth;
 const xs=face.eyes.flatMap(([x,,rx,ry])=>[x-Math.max(rx,ry),x+Math.max(rx,ry)]);
 const ys=face.eyes.flatMap(([,y,rx,ry])=>[y-Math.max(rx,ry),y+Math.max(rx,ry)]);
 const x=Math.min(u-r,...xs)-32,y=Math.min(v-42,...ys)-30;
 const width=4*Math.ceil((Math.max(u+r,...xs)+32-x)/4);
 const height=4*Math.ceil((Math.max(v+42,...ys)+30-y)/4);
 const frame={x,y,width,height};
 frames.set(face,frame);return frame;
}
type Brush=CanvasRenderingContext2D;
export type Mood='listen'|'concern'|'answer'|'observe'|'consent'|'focus'|'note';
export type Beat={at:number;length:number;shape:number};
export function phrasing(line:string,rate:number,pause=0):Beat[]{
 let at=.21,since=0;
 const beats:Beat[]=[];
 for(const ch of Array.from(line).slice(0,42)){
  if(/[\s，、。…！？～；—,.?!]/.test(ch)){at+=.19/rate;since=0;continue}
  if(pause&&since===pause){at+=.24/rate;since=0}
  since++;
  const code=ch.codePointAt(0)!;
  const length=(.145+(code%8)*.012)/rate;
  beats.push({at,length,shape:(code%4)});
  at+=length;
 }
 return beats;
}
function syllable(g:Brush,face:Face,amount:number,shape:number){
 const [x,y,r,angle]=face.mouth;
 const wide=shape===2? .69 : shape===1?1.18:1;
 const w=(r+1)*(1+amount*(wide-1)),h=(shape===0?15:shape===2?29:23)*amount;
 g.save();g.translate(x,y);g.rotate(angle);
 g.fillStyle=face.skin;g.beginPath();g.ellipse(0,3,r+7,14,0,0,Math.PI*2);g.fill();
 g.fillStyle='#682f21';g.strokeStyle='#713920';g.lineWidth=4;g.lineJoin='round';
 g.beginPath();g.moveTo(-w,1);
 g.bezierCurveTo(-w*.7,-7-h*.26,w*.68,-7-h*.26,w,1);
 g.bezierCurveTo(w*.62,-4+h*1.19,-w*.56,-4+h*1.2,-w,1);g.closePath();g.fill();g.stroke();g.clip();
 g.fillStyle='#e08d78';g.beginPath();g.ellipse(0,h*.94,w*.84,h*.47,0,0,Math.PI*2);g.fill();
 if(shape!==2&&amount>.3){g.fillStyle='#ffebca';g.fillRect(-w*.8,-16,w*1.6,12.5)}
 g.restore();
}
const pulse=(t:number,at:number,width:number)=>approach(at,at+width*.4,t)*(1-approach(at+width*.52,at+width,t));

// Work inside the existing painted sclera. The crease and moustache remain on
// the fixed cel. Tong's resting upper lid cuts across the iris, unlike Jian's.
function closeEyes(g:Brush,face:Face,close:number){
 // Keep the original irises all the way through the closing movement.
 // In particular, do not paint new eyes over a sleeping visitor.
 if(close<.12)return;
 for(const [x,y,w,h,angle] of face.eyes){
  g.save();g.translate(x,y);g.rotate(angle);
  const rx=w+11,ry=h+9;
  const end=Math.max(0,(close-.14)*1.22);
  const hi=ry*(Math.min(1,end)*1.07-.99);
  // A half-lidded eye starts with an almost straight lash line. Its
  // outside corners fall beyond the ellipse of the iris.
  if(w>=h*1.22||(face.eyes[0][2]>=face.eyes[0][3]*1.45&&w>=h)){
   g.save();g.globalAlpha=approach(.34,.77,close);
   g.lineWidth=21;g.strokeStyle=face.skin;g.lineCap='round';
   g.beginPath();g.moveTo(-w*.93,-h*.88);g.lineTo(w*.96,-h*.88);g.stroke();g.restore();
  }
  g.save();g.scale(rx,ry);
  const paper=g.createRadialGradient(0,0,.83,0,0,1.12);
  paper.addColorStop(0,face.skin);paper.addColorStop(1,face.skin+'00');
  g.fillStyle=paper;g.beginPath();
  g.moveTo(-1.15,-1.15);g.lineTo(1.15,-1.15);g.lineTo(1.15,hi/ry);
  g.quadraticCurveTo(0,hi/ry+.72,-1.15,hi/ry);g.fill();
  if(close>.67){
   g.globalAlpha=approach(.67,.86,close);
   g.fillRect(-1.17,.01,2.34,1.13);
  }
  g.restore();
  g.globalAlpha=Math.min(1,end*3);g.strokeStyle='#562d19';g.lineWidth=5.3;g.lineCap='round';
  g.beginPath();g.moveTo(-w*.89,hi);g.quadraticCurveTo(0,hi+h*.67,w*.89,hi);g.stroke();
  g.restore();
 }
}
function lid(g:Brush,actor:string,eye:Eye,close:number,glance:number,attention:number){
 const [x,y,rx,ry,angle]=eye;
 const tired=actor==='tong';
 const lidHeight=(tired?.38+attention*.67:1.29-.42*glance)*(1-close);
 const corner=tired?-ry*.27:0;
 const arch=ry*(.81-lidHeight*1.64);
 const iris=actor==='jian'?.54:actor==='tong'?.49:.44;
 const face=faces[actor];
 g.save();g.translate(x,y);g.rotate(angle);
 // Feather only the edge of the paper-colour retouch.
 g.save();g.scale(rx+12,ry+17);
 const paper=g.createRadialGradient(0,0,.79,0,0,1);
 paper.addColorStop(0,face.skin);paper.addColorStop(1,face.skin+'00');
 g.fillStyle=paper;g.fillRect(-1,-1,2,2);g.restore();
 const contour=()=>{
  g.beginPath();g.moveTo(-rx,corner);
  g.bezierCurveTo(-rx*.74,arch+corner,rx*.62,arch+corner,rx,corner);
 };
 if(close<.94){
  contour();
  g.bezierCurveTo(rx*.81,ry*1.23,-rx*.7,ry*1.3,-rx,corner);
  g.fillStyle=tired?'#ffce9e':'#ffdbb7';g.fill();g.save();g.clip();
  const dx=rx*(iris-.48*glance+.06*attention);
  const dy=ry*((tired?.27:.08)+.32*glance-.44*attention);
  g.fillStyle='#472519';g.beginPath();g.ellipse(dx,dy,rx*.401,ry*.66,0,0,Math.PI*2);g.fill();
  g.fillStyle='#281b15';g.beginPath();g.ellipse(dx+1,dy-2,rx*.31,ry*.54,0,0,Math.PI*2);g.fill();
  g.fillStyle='#fff3dc';g.beginPath();g.arc(dx+4,dy-8,2.4,0,Math.PI*2);g.fill();g.restore();
 }
 contour();
 g.lineWidth=actor==='lin'?5.6:6.8;g.strokeStyle='#482619';g.lineCap='round';g.stroke();
 g.restore();
}
export function expression(g:Brush,actor:string,clock:number,dt:number,mood:Mood,beats:Beat[]){
 const face=faces[actor];
 const blinkTime=clock%face.pace;
 const concern=mood==='concern', focus=mood==='focus', answer=mood==='answer';
 const acknowledgement=mood==='consent';
 const tired=actor==='tong';
 // Settle between lines. Ordinary questions never restart the blink clock.
 const blink=face.blinks.reduce((amt,at)=>Math.max(amt,pulse(blinkTime,at,face.rest)),0);
 const consider=concern?pulse(dt,.11,tired?2.44:1.6):focus?pulse(dt,.32,1.32):0;
 const glance=Math.max(consider*(actor==='jian'?.62:.89),pulse(blinkTime,face.pace*.42,1.62)*.47);
 const last=beats.at(-1);
 const answering=answer||acknowledgement||concern;
 const lift=tired&&answering?approach(.19,.56,dt)*(1-approach(Math.min(last?.at??1.46,3.3)+.52,Math.min(last?.at??1.46,3.3)+1.14,dt))*(1-consider):0;
 const syll=beats.find(b=>b.at<=dt&&dt<=b.at+b.length);
 const amount=syll?Math.sin(Math.PI*(dt-syll.at)/syll.length):0;
 const {x,y,width,height}=portraitFrame(face);
 g.clearRect(x,y,width,height);
 if(face.turn!==undefined){
  closeEyes(g,face,Math.max(blink,concern?pulse(dt,.49,face.rest*1.19):0));
 }else if(blink>.01||glance>.02||lift>.03){
  g.globalAlpha=Math.min(1,Math.max(blink*5,glance*6,lift*9));
  for(const eye of face.eyes)lid(g,actor,eye,blink,glance,lift);
  g.globalAlpha=1;
 }
 if(syll&&amount>.08&&face.mouth[2])syllable(g,face,amount*(tired?.64:face.turn!==undefined?.8:1),syll.shape);
 // A prompt changes posture, without bobbing on each syllable. The shoulders
 // support Tong's lowered chin; the arm remains anchored to the bed.
 const idle=.29*Math.sin(clock*4.17/face.breath)+.13*Math.sin(clock*2.41);
 const delay=beats[0]?.shape??0;
 const accent=answer?-pulse(dt,.01+delay*.045,.79)+.72*pulse(dt,.83+delay*.1,.88):0;
 const nod=acknowledgement?pulse(dt,.06,.71)+(actor==='lin'?.54*pulse(dt,.65,.48):0):0;
 if(face.turn!==undefined)return face.turn*(idle+accent*1.29+2.37*nod+2.15*consider);
 if(tired)return idle*.68-2.49*lift+1.36*consider+1.92*nod;
 if(actor==='jian')return idle+accent*.72+2.7*nod+2.2*consider;
 return idle+accent*1.24+3.34*nod+3.06*consider;
}
