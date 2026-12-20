import type {CSSProperties, RefObject} from 'react';
import type {Exam, ExamPart, Session} from '../core/types.ts';
import {still} from './sound.ts';

interface DeckProps {
  exams:Exam[]; examined:Session['examined']; consent:boolean; part:string;
  methods:RefObject<HTMLDivElement|null>;
  select:(area:ExamPart,button:HTMLButtonElement)=>void;
  perform:(exam:Exam,button:HTMLButtonElement,done:boolean)=>void;
}

export function AssessmentDeck({exams,examined,part,consent,methods,select,perform}:DeckProps){
  const areas=[...new Set(exams.map(e=>e.part))];
  const active=areas.find(area=>area===part)??areas[0];
  const checked=new Set(examined.map(e=>e.id));
  const choices=exams.filter(e=>e.part===active);
  return <>
    {/* Shared paint definitions also serve the separate card in flight. */}
    <svg aria-hidden="true" width="0" height="0" style={{position:'absolute'}}>
      <defs>
        <linearGradient id="worn-gold" x2="26%" y2="100%">
          <stop stopColor="#c27730"/><stop offset=".3" stopColor="#ffefb1"/><stop offset=".62" stopColor="#d19c51"/><stop offset=".82" stopColor="#ffdf91"/><stop offset="1" stopColor="#ad652d"/>
        </linearGradient>
        <radialGradient id="sea-glass" cx=".31" cy=".24" r=".8">
          <stop stopColor="#478376"/><stop offset=".75" stopColor="#163e40"/><stop offset="1" stopColor="#0e262b"/>
        </radialGradient>
        <path id="olive-etch" d="M-25 33C-31 32-32 28-31 24Q-24 26-25 33M-26 31l-4-5"/>
        <path id="collar-notch" d="M36 11.5V14M39 11.75l-.2 1.55"/>
      </defs>
    </svg>
    <div className="regions" role="group" aria-label="評估部位" data-size={areas.length}>
      {areas.map((area,i)=>{
        const items=exams.filter(e=>e.part===area);
        const count=items.filter(e=>checked.has(e.id)).length;
        const fan=(i-(areas.length-1)/2)/Math.max(1,(areas.length-1)/2);
        const style={'--stack':(-fan*157)+'%','--tilt':fan*11+'deg','--drop':fan*fan*10+'px','--deal':i*45+'ms'} as CSSProperties;
        return <button key={area} className="fate-card" style={style} aria-pressed={active===area}
          data-complete={count===items.length} onClick={event=>select(area,event.currentTarget)}>
          <RegionIcon area={area}/><b>{area}</b>
          <small>{count===items.length?'✓ ':''}{count}/{items.length}</small>
        </button>;
      })}
    </div>
    <div className="methods" ref={methods} key={active}>
      <div className="speaker"><span>✦</span>{active} · {consent?'選一張檢查卡':'請先說明並取得同意'}</div>
      {choices.map((e,i)=>{
        const done=checked.has(e.id);
        return <button key={e.id} data-exam={e.id} disabled={!consent&&!done} data-done={done}
          style={{'--delay':Math.min(i,3)*65+'ms'} as CSSProperties}
          onClick={event=>perform(e,event.currentTarget,done)}>
          <b><i aria-hidden="true">{done?'✓':'✧'}</i>{e.label}{done&&<small>回看</small>}</b>
          <span>{e.explain}</span>
        </button>;
      })}
    </div>
  </>;
}

function RegionIcon({area}:{area:ExamPart}){
  const paths:Record<ExamPart,string>={
    整體:'M10 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 8l6 2v4l-3 7m10 0-3-7v-4l6-2M6 7l6 1 6-1',
    頭頸:'M8 21v-4H5v-5H3l2-4Q6 2 12 2Q22 2 18 13Q15 16 17 21M8 9h1m4 0q3-2 1 2',
    胸部:'M11 3v7l-4 4M13 3v7l4 4M9 7Q4 7 2 18Q1 22 10 18V12M15 7Q20 7 22 18Q23 22 14 18V12',
    心臟:'M12 21C-7 8 7-1 12 7C17-1 31 8 12 21ZM3 12h5l2-3 3 6 2-3h6',
    腹部:'M5 3Q8 10 5 16L6 21M19 3Q16 10 19 16L18 21M6 16Q12 22 18 16M12 12v1M8 5Q12 8 16 5',
    神經:'M12 3Q8 0 6 5Q1 6 4 11Q0 16 6 18Q8 24 12 20Q17 24 18 18Q24 16 20 11Q23 6 18 5Q16 0 12 3V20M6 5Q6 10 9 10M18 5Q18 10 15 10M6 18Q5 14 9 14M18 18Q19 14 15 14',
    背部:'M8 2Q9 5 3 6L6 12L5 21M16 2Q15 5 21 6L18 12L19 21M12 4V21M9 8H15M10 12H14M10 16H14',
    皮膚:'M2 10Q5 7 8 10T14 10T22 10V20H2ZM2 14Q5 11 8 14T14 14T22 14M11 12Q11 7 7 2M15 12Q15 6 19 3M5 17H7M11 17H13M17 17H19',
    四肢:'M9 21L3 12Q3 9 5 11L8 14V5Q9 3 11 5V12V3Q12 1 14 3V12V5Q16 3 17 5V13V8Q20 6 20 9V15L17 21'
  };
  return <svg viewBox="0 0 72 68" aria-hidden="true" stroke="currentColor" fill="none">
    <circle cx="36" cy="35" r="23.5" stroke="url(#worn-gold)" strokeWidth="1.4" fill="#6d3825"/>
    <circle cx="36" cy="35" r="20.5" stroke="#f1ca7c" fill="url(#sea-glass)"/>
    {Array.from({length:24},(_,i)=><use key={i} href="#collar-notch" transform={'rotate('+15*i+' 36 35)'} strokeWidth=".8"/>)}
    <path d="M36 1l2 6 8 1-8 2-2 7-2-7-8-2 8-1ZM36 54l4 6-4 6-4-6Z" fill="url(#worn-gold)" stroke="#fff2c0" strokeWidth=".7"/>
    <circle r="1.9" cx="36" cy="8" fill="#a43b25" stroke="#ffeaba"/>
    {[1,-1].map(d=><g key={d} transform={'translate(36 0) scale('+d+' 1)'} stroke="url(#worn-gold)" strokeWidth="1.2">
      <path d="M-4 62Q-38 54-24 17Q-19 4-31 7Q-35 14-27 11M-7 62q-9 4-17-1"/>
      {Array.from({length:6},(_,i)=><use key={i} href="#olive-etch" transform={'rotate('+(i*17-48)+' 0 35)'} fill="url(#worn-gold)" strokeWidth=".45"/>)}
      <circle cx="-15" cy="9" r="1.5" fill="#ffd495"/>
    </g>)}
    <g strokeLinecap="round" strokeLinejoin="round">
     <path transform="translate(18 18.5) scale(1.5)" stroke="#092023" strokeWidth="2.1" d={paths[area]}/>
     <path transform="translate(18 17) scale(1.5)" stroke="#ffdd8e" strokeWidth="1.64" d={paths[area]}/>
     <path transform="translate(18 16.3) scale(1.5)" stroke="#fff4c4" strokeWidth=".56" d={paths[area]}/>
    </g>
  </svg>;
}

// Keep the effect independent of the button, which can disappear during clue review.
// The card catches the loop in the middle. A short transverse pulse travels
// out to the reel and decays. Never move the loose end off the patient's chest.
function pullSilk(loom:HTMLElement,delay:number,side:number,strong:boolean){
  const strand=loom.querySelector<SVGPathElement>('#red-thread');
  const reel=loom.querySelector<HTMLElement>('.spinner');
  if(!strand||!reel)return;
  for(const node of [strand,reel])for(const a of node.getAnimations())if(a.id==='draw-silk')a.cancel();
  const action={id:'draw-silk',delay,duration:920};
  reel.animate([{transform:'rotate(0)'},{transform:'rotate(-2.6deg)',offset:.17},
    {transform:'rotate(1.7deg)',offset:.4},{transform:'rotate(-.6deg)',offset:.7},{transform:'rotate(0)'}],
    {...action,delay:delay+65,easing:'ease-out'});
  const d=strand.getAttribute('d');
  if(!d||!CSS.supports('d','path("M0 0L1 1")'))return;
  const wave=(x:number,t:number)=>{
    const local=t-Math.abs(x-498)*.00068;
    if(local<=0)return 0;
    return Math.sin(24*local)*Math.exp(-5.36*local)*Math.max(0,1-Math.abs(x-495)/237);
  };
  strand.animate(Array.from({length:29},(_,j)=>{
    const t=j/28;
    const shape=j===0||j===28?d:d.replace(/(\d+) (\d+)/g,(_,xs,ys)=>{
      const pull=wave(+xs,t)*(strong?45:32);
      return (+xs+pull*side*.32).toFixed(1)+' '+(+ys-pull).toFixed(1);
    });
    return {d:'path("'+shape+'")'};
  }),action);
}

export function playCard(source:HTMLButtonElement,loom:HTMLElement|null,label?:string){
  if(still()||!source.animate)return;
  const scene=source.closest<HTMLElement>('.scene-exam');
  const target=loom??scene?.querySelector<HTMLElement>('.guest-scene');
  if(!scene||!target)return;
  const anchor=loom?.querySelector('.knot circle')?.getBoundingClientRect();
  const end=anchor??target.getBoundingClientRect(), start=source.getBoundingClientRect();
  const x0=start.left+start.width/2, y0=start.top+start.height/2;
  const dx=end.left+end.width*(loom ? .5 : .72)-x0;
  const dy=end.top+end.height*(anchor ? .5 : loom ? .367 : .33)-y0;
  const bend=(dx>0?-1:1)*Math.min(52,Math.hypot(dx,dy)*.16);
  scene.querySelector('.card-flight')?.remove();
  const layer=document.createElement('div');
  layer.className='card-flight';
  layer.inert=true;
  layer.setAttribute('aria-hidden','true');
  layer.style.left=x0+'px';layer.style.top=y0+'px';
  const shot=document.createElement('div');
  if(label){
    shot.className='flying-method';
    shot.textContent=label;
  }else{
    shot.className='fate-card played';
    shot.style.width=source.offsetWidth+'px';
    shot.style.height=source.offsetHeight+'px';
    source.childNodes.forEach(child=>shot.append(child.cloneNode(true)));
  }
  layer.append(shot);
  scene.append(layer);
  const duration=label?880:740;
  if(loom)pullSilk(loom,duration*.63,Math.sign(dx),!!label);
  const path=(t:number)=>{
    const arc=Math.sin(Math.PI*t);
    return 'translate('+ (dx*t+bend*arc)+'px,'+(dy*t-22*arc)+'px)';
  };
  const frames=Array.from({length:25},(_,i)=>{
    const t=i/24,arc=Math.sin(Math.PI*t);
    const scale=1+.19*arc-.92*Math.max(0,(t-.76)/.24);
    return {transform:path(t)+' perspective(550px) rotateY('+arc*26+'deg) rotate('+(bend*.23*arc)+'deg) scale('+scale+')',opacity:Math.min(1,(1-t)*6)};
  });
  const timing={duration,easing:'cubic-bezier(.36,.16,.35,1)'};
  shot.animate(frames,timing);
  for(let i=0;i<7;i++){
    const spark=document.createElement('i');
    layer.append(spark);
    spark.animate(frames.map((f,j)=>({
      transform:path(j/24)+' translate('+Math.sin(i*4)*9+'px,'+Math.cos(i*4)*8+'px) scale('+(1-i*.065)+')',
      opacity:f.opacity*Math.min(1,j/4)*(1-i*.08)
    })),{...timing,delay:22*i});
  }
  const burst=document.createElement('div');
  burst.className='thread-burst';
  burst.style.transform=path(1);
  layer.append(burst);
  for(const angle of [9,48,89,155,183,224,278,315]){
    const ray=document.createElement('i');
    burst.append(ray);
    ray.animate([{transform:'rotate('+angle+'deg) translateX(3px)',opacity:.88},
      {transform:'rotate('+angle+'deg) translateX('+(21+angle%33)+'px) scale(.42)',opacity:0}],
      {duration:530,delay:duration*.72,easing:'ease-out'});
  }
  layer.animate([{opacity:1},{opacity:1}],duration+550).onfinish=()=>layer.remove();
  loom?.querySelector('.thread-flare')?.animate([
    {opacity:0,strokeDashoffset:100},{opacity:1,strokeDashoffset:0,offset:.55},{opacity:0,strokeDashoffset:-16}
  ],{duration:1080,delay:duration*.44});
  loom?.querySelector('.knot')?.animate([{opacity:0,scale:'.15'},{opacity:.94,scale:'1.22',offset:.34},{opacity:0,scale:'1.69'}],{duration:625,delay:duration*.55});
}
