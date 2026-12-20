import {useEffect,useLayoutEffect,useRef,type CSSProperties,type RefObject} from 'react';
import {layer,portraitFor,painted,type Actor} from './lantern.ts';
import {expression,faces,phrasing,portraitFrame,type Mood} from './lantern-face.ts';
import {still} from './sound.ts';
import {playBasin} from './basin.ts';
import './lantern.css';

interface Props{
 actor:string;
 patient:string;
 place:string;
 location:string;
 wet:boolean;
 mode:'talk'|'exam'|'entry'|'hand';
 line?:string;
 cue?:string;
 eventId?:number;
 thread?:RefObject<HTMLDivElement|null>;
}
const sceneNames:Record<Actor,string>={lin:'夕照下的燈塔',jian:'雲下的船廠',tong:'細雨裡的鐘樓'};

function moodFor(cue:string,line:string):Mood{
 if(cue==='q-wash'||cue==='window')return 'observe';
 if(cue==='q-concern')return 'concern';
 if(cue==='consent'||cue==='explain')return 'consent';
 if(cue.startsWith('x-'))return 'focus';
 if(cue==='vitals')return 'observe';
 if(line)return 'answer';
 return 'listen';
}

// Separate the face at the neckline. Articulating the neck, torso and eyelids
// independently keeps the embroidered quilt, pillow and bed still.
export function Patient({actor,cue='',line='',eventId=0}:{actor:string;cue?:string;line?:string;eventId?:number}){
 const face=faces[actor];
 const frameBox=portraitFrame(face);
 const art=portraitFor(actor);
 const head=useRef<HTMLDivElement>(null);
 const canvas=useRef<HTMLCanvasElement>(null);
 const cueAt=useRef({mood:moodFor(cue,line),beats:phrasing(line,face.speed,face.pause),stamp:0});
 const clock=useRef(0);
 useEffect(()=>{
  cueAt.current={mood:moodFor(cue,line),beats:phrasing(line,face.speed,face.pause),stamp:clock.current};
 },[actor,line,cue,eventId]);
 useEffect(()=>{
  const node=head.current,ctx=canvas.current?.getContext('2d');
  if(!node||!ctx)return;
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const app=node.closest('#app');
  let frame=0,last=0;
  const {x,y,width,height}=frameBox;
  const ratio=ctx.canvas.width/width;
  ctx.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio);
  function animate(now:number){
   if(now-last>=1000/30&&ctx&&node&&!app?.hasAttribute('inert')){
    clock.current+=last?Math.min(.088,(now-last)/1000):0;
    last=now;
    const {mood,beats,stamp}=cueAt.current;
    const dt=clock.current-stamp;
    const nod=expression(ctx,actor,clock.current,dt,mood,beats);
    node.style.rotate=nod.toFixed(2)+'deg';
    node.dataset.action=dt<2.5?mood:'listen';
   }
   frame=requestAnimationFrame(animate);
  }
  function wake(){
   cancelAnimationFrame(frame);last=0;
   if(preference.matches&&node&&ctx){node.style.rotate='';ctx.clearRect(x,y,width,height);return}
   if(!document.hidden)frame=requestAnimationFrame(animate);
  }
  preference.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);wake();
  return ()=>{cancelAnimationFrame(frame);preference.removeEventListener('change',wake);document.removeEventListener('visibilitychange',wake)};
 },[actor]);
 const {chin,size,breath}=face;
 const {x,y,width,height}=frameBox;
 const placement={left:100*x/size[0]+'%',top:100*y/size[1]+'%',width:100*width/size[0]+'%',height:100*height/size[1]+'%'};
 return <div className="cast-patient" data-actor={actor} data-guest={!painted(actor)} style={{
   '--breath':breath+'s','--hinge':(100*chin[1]/size[1]).toFixed(2)+'%',aspectRatio:size.join('/')} as CSSProperties}>
   <div className="ribcage">
    <img src={art} className="still-body" alt=""/>
    <div className="listening" ref={head} style={{transformOrigin:chin.map((p,i)=>p/size[i]*100+'%').join(' ')}}>
     <img src={art} alt=""/>
     <canvas ref={canvas} className="expression" style={placement} width={width*.75} height={height*.75} aria-hidden="true"/>
    </div>
   </div>
   <img src={art} className="quilt" alt=""/>
 </div>;
}

function Notes({actor,eventId,mode,cue}:{actor:string;eventId:number;mode:Props['mode'];cue:string}){
 const writing=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const w=writing.current;
  if(!w||still()||!cue)return;
  if(mode==='exam'){
   const draw=w.animate([{rotate:'0deg'},{rotate:'2.4deg',translate:'.65% 0',offset:.46},{rotate:'-.7deg',offset:.74},{rotate:'0deg',translate:'0 0'}],{duration:1090,easing:'ease-in-out'});
   return ()=>draw.cancel();
  }
  const pen=w.querySelector('.pen-hand');
  const head=w.querySelector('.incline');
  // A worry gets her full attention. She waits with the pencil off the page.
  const pause=cue==='q-concern'||cue==='consent'||cue==='explain';
  const pace=actor==='tong'?1.26:actor==='jian'?1.06:1;
  const nod=head?.animate([{rotate:'0deg'},{rotate:pause?'1.52deg':'-2.89deg',offset:.36},{rotate:pause?'1deg':'-2.7deg',offset:.75},{rotate:'0deg'}],
    {duration:(pause?1640:1040)*pace,delay:190,easing:'ease-in-out'});
  const glyphs=Array.from({length:28},(_,i)=>{
    const t=i/27,a=Math.sin(Math.PI*t),x=Math.sin(t*29);
    return {translate:(a*(2*t-1)*3+.5*a*x)+'% '+(Math.sin(t*31)*.6*a)+'%',rotate:(a*1.38*x)+'deg'};
  });
  const move=pause?pen?.animate([{translate:'0 0'},{translate:'.14% -.78%',rotate:'1.32deg',offset:.18},{translate:'.14% -.71%',rotate:'1.26deg',offset:.86},{translate:'0 0'}],{duration:1660*pace,easing:'ease-in-out'}):
    pen?.animate(glyphs,{duration:860*pace,delay:520*pace});
  return ()=>{nod?.cancel();move?.cancel()};
 },[actor,cue,eventId,mode]);
 const rig=mode==='exam'?'spinner':'yian';
 return <div ref={writing} className={'notetaker '+rig}>
    <img className="cape" src={layer(rig)} alt=""/>
    <div className="incline">
     <img src={layer(rig)} alt=""/>
     {mode==='exam'&&<svg className="spool-lids" viewBox="0 0 1122 1402" aria-hidden="true">
       <g fill="#fcb97e">
        <ellipse cx="391" cy="463" rx="24" ry="46" transform="rotate(-33 391 463)"/>
        <ellipse cx="510" cy="424" rx="40" ry="54" transform="rotate(-31 510 424)"/>
       </g>
       <path d="M373 464q18 33 39 14M478 438q34 26 66-21" fill="none" stroke="#583120" strokeWidth="9" strokeLinecap="round"/>
     </svg>}
    </div>
    {mode!=='exam'&&<div className="pen-hand"><img src={layer('yian')} alt=""/></div>}
 </div>;
}

function Washstand({wash}:{wash:boolean}){
 useEffect(()=>{
  if(!wash)return;
  try{return playBasin()}catch{/* Audio unavailable in private browsing. */}
 },[wash]);
 return <div className="washstand">
  <img alt="" src={layer('washstand')}/>
  {wash&&<svg viewBox="0 0 1312 1199" preserveAspectRatio="none" className="wash-rings">
   <g transform="translate(558 222) rotate(-3)">
    <ellipse rx="247" ry="46"/><ellipse rx="211" ry="45"/><ellipse rx="252" ry="46"/>
    <g className="water-beads">
     <path d="M-33 -85q30 36 5 38q-19 0-5-38M23-40q31 14 18 23q-16 5-18-23M100-119q-2 30-21 24q-6-10 21-24"/>
    </g>
   </g>
  </svg>}
 </div>;
}
export function LookingDown(){
 return <svg viewBox="0 0 627 1254" className="entry-lids" aria-hidden="true">
       <g fill="#fcb97b">
        <ellipse cx="189" cy="279" rx="16" ry="25" transform="rotate(-34 189 279)"/>
        <ellipse cx="257" cy="263" rx="24" ry="29" transform="rotate(-37 257 263)"/>
       </g>
       <path d="M177 277q11 18 24 9M238 270q18 17 37-9" fill="none" stroke="#593424" strokeWidth="5.3" strokeLinecap="round"/>
     </svg>;
}
function Exploration({actor,cue,line,eventId}:{actor:string;cue:string;line:string;eventId:number}){
 const wash=cue==='q-wash';
 const speaking=line!==''&&!wash&&cue!=='window'&&!line.startsWith('（');
 return <div className="small-stage" data-cue={cue}>
   <img className="loom-rug" src={layer('weave')} alt=""/>
   <div className="small-bed">
    <img className="bedstead" src={layer('cot')} alt=""/>
    <Patient key={actor} actor={actor} cue={cue} eventId={eventId} line={speaking?line:''}/>
    <img className="coverlet" src={layer('cot')} alt=""/>
   </div>
   <Washstand wash={wash}/>
   <div className="small-nurse">
    <div className="listener-cel">
     <img src={layer('attendant')} alt=""/>
     <LookingDown/>
    </div>
    {wash&&<div className="wash-cel">
     <img src={layer('attendant')} alt="" className="arms-down"/>
     <img src={layer('attendant')} alt="" className="lather"/>
     <svg viewBox="0 0 627 1254" className="suds" fill="#cdf3fc">
      <path d="M501 602q17 21 0 24q-16-2 0-24"/>
      <path d="M542 586q14 21 0 24q-13-2 0-24"/>
      <path d="M470 604q8 16 0 20q-12 0 0-20"/>
     </svg>
    </div>}
   </div>
 </div>;
}

function Silk(){
 return <svg className="healing" viewBox="0 0 1000 435" preserveAspectRatio="none" aria-hidden="true">
   <defs>
    <linearGradient id="weft" x1="0%" y1="0%" x2="100%" y2="20%">
     <stop stopColor="#e69262"/><stop offset=".52" stopColor="#ffde8c"/><stop offset=".92" stopColor="#ffc87c"/><stop offset="1" stopColor="#c94729"/>
    </linearGradient>
    <path id="red-thread" pathLength="100" d="M251 286 C342 277 373 194 454 210 C551 234 548 140 500 143 C447 144 414 222 495 225 C579 228 569 162 512 163 C465 164 446 130 418 166 C399 198 450 232 499 188 C543 153 579 232 643 217 Q666 211 689 221"/>
   </defs>
   <g className="spun">
    <use className="wind-silk" href="#red-thread" fill="none" stroke="#b73c25" strokeWidth="6" opacity=".69"/>
    <use className="wind-silk" href="#red-thread" fill="none" stroke="url(#weft)" strokeWidth="2.5"/>
    <use className="thread-flow" href="#red-thread" pathLength="100"/>
    <use className="thread-flare" href="#red-thread" pathLength="100"/>
   </g>
   <g className="thread-star">
    <path d="M500 152l4 27 25 4-25 5-4 25-5-25-25-5 25-4Z" fill="#fff5b3"/>
    <circle cx="500" cy="183" r="8" fill="white"/>
   </g>
   <g className="knot"><circle cx="500" cy="183" r="33" fill="none" stroke="#ffe08b" strokeWidth="1.5"/>
    <path d="M500 144l7 30 28 9-28 8-7 31-7-31-28-8 28-9Z"/>
    <path d="M466 151q8-3 15 7q-10 1-15-7M529 211q-8 2-12-6q9-3 12 6" fill="#efae49"/>
   </g>
 </svg>;
}

// A long introduction must not obscure the figures. Derive the reserve from
// the live typeset text (including a user's font scale), not a character count.
// Keep the room and window still while repositioning the foreground and hotspots.
function reserveSpace(stage:HTMLElement){
 const frame=stage.closest<HTMLElement>('.port-overlay .paint');
 const sheet=stage.closest('.port-overlay')?.querySelector<HTMLElement>('.it-body');
 const cast=stage.querySelector<HTMLElement>('.small-stage');
 const label=stage.closest('.port-overlay')?.querySelector<HTMLElement>('.port-condition');
 if(!frame||!sheet||!cast)return;
 const measure=()=>{
   const words=sheet.querySelector<HTMLElement>(':scope > p, :scope > .first-words');
   let lift=0;
   if(words&&matchMedia('(orientation:portrait)').matches){
     const top=stage.getBoundingClientRect().top;
     const feet=top+cast.offsetTop+cast.offsetHeight*.915;
     const room=Math.min(stage.offsetHeight*.24,stage.offsetWidth*.29);
     lift=Math.max(0,Math.min(room,feet+13-words.getBoundingClientRect().top));
   }
   frame.style.setProperty('--cast-up',(-Math.round(lift))+'px');
   // Clear the whole arc between the book and the washstand.
   const head=cast.offsetTop+cast.offsetHeight*.91-cast.offsetWidth*.55;
   frame.style.setProperty('--entry-row',Math.round(head-31)+'px');
   // On short phones a stacked pair would slip behind the nameplate.
   // Place the three actions side by side above the figures instead.
   const reserved=Math.max(0,(label?.getBoundingClientRect().bottom??0)-frame.getBoundingClientRect().top);
   const align=matchMedia('(orientation:portrait)').matches&&head-lift-31-53-22<reserved+7;
   frame.toggleAttribute('data-actions-inline',align);
   if(align)frame.style.setProperty('--entry-inline',Math.ceil(reserved+31)+'px');
 };
 measure();
 const resize=new ResizeObserver(measure);
 for(const target of [frame,sheet,cast,...sheet.children])resize.observe(target);
 if(label)resize.observe(label);
 document.fonts?.ready.then(()=>{if(stage.isConnected)measure()});
 return ()=>{resize.disconnect();frame.style.removeProperty('--cast-up');frame.style.removeProperty('--entry-row');frame.removeAttribute('data-actions-inline');frame.style.removeProperty('--entry-inline')};
}

export function LanternRoom({actor,patient,place,location,wet,mode,thread,cue='',line='',eventId=0}:Props){
 const screen=useRef<HTMLDivElement>(null);
 const root=useRef<HTMLDivElement>(null);
 const art=layer('room-'+location);
 useLayoutEffect(()=>{
  if(root.current&&mode==='entry')return reserveSpace(root.current);
 },[mode,eventId]);
 useEffect(()=>{
  const holder=screen.current;
  if(!holder)return;
  let closed=false,stop:(()=>void)|undefined;
  import('./bedside-light.js').then(({bedsideLight})=>{
    if(!closed)stop=bedsideLight(holder,art,location,mode,wet);
  }).catch(()=>{ /* The base layer and all interactions work without WebGL. */ });
  return ()=>{closed=true;stop?.()};
 },[art,location,mode,wet]);
 useEffect(()=>{
  const stage=root.current;
  if(!stage||still()||mode!=='entry'||cue!=='window')return;
  const path=stage.querySelector('.window-glint path');
  const trail=path?.animate([{strokeDashoffset:1,opacity:0},{opacity:1,offset:.15},{strokeDashoffset:0,opacity:.95,offset:.73},{strokeDashoffset:0,opacity:0}],{duration:3100,easing:'ease-in-out'});
  return ()=>trail?.cancel();
 },[mode,cue,eventId]);
 return <div className={'studio set-'+mode} ref={root} data-actor={actor} data-region={location} data-rain={wet} role="img"
    aria-label={patient+'與伊安，窗外是'+(painted(actor)?sceneNames[actor]:place)}>
   <div className="room-back" style={{backgroundImage:'url("'+art+'")'}}>
    <div className="vista lamp-stage" aria-hidden="true" ref={screen}/>
    {mode==='entry'&&<svg className="window-glint" viewBox="0 0 1000 600" preserveAspectRatio="none">
     <path pathLength="1" strokeDasharray="1" opacity="0" d="M1000 480C761 455 784 254 636 291S456 357 485 293S604 309 536 333C464 359 385 157 159 241"/>
    </svg>}
   </div>
   {mode==='entry'?<Exploration actor={actor} cue={cue} line={line} eventId={eventId}/>:<div className={'actors'+(mode==='exam'?' dusk':'')} ref={thread}>
    <img src={layer('pillow')} className="headboard" alt=""/>
    <Patient key={actor} actor={actor} cue={cue} line={line} eventId={eventId}/>
    <Notes actor={actor} mode={mode} cue={cue} eventId={eventId}/>
    {mode==='exam'&&<><Silk/><img className="exam-sill" src={layer('desk')} alt=""/></>}
    {mode==='talk'&&<div className="tool-rail">
     <img src={layer('desk')} alt=""/>
     <span key={eventId} className={cue?'on-record':''}/>
    </div>}
   </div>}
   <div className="rimlight" aria-hidden="true"/>
 </div>;
}
