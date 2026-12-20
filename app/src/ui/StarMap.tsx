import {useEffect,useRef,useState, type ReactNode, type CSSProperties} from 'react';
import type {Board, CaseDef, Session} from '../core/types.ts';
import {clueOf} from '../core/engine.ts';
import {matchWritten,normalize,WRITE_LEN,WRITE_MAX} from './freetext.ts';
import {sfx} from './sound.ts';
import {Companion} from './HarborLight.tsx';
import './starmap.css';

type Mode='proof'|'primary'|'exclude';
type Position={order:string[];links:Record<string,string[]>;exclude:string[];proof:string};
export type SkyDraft={order:string[];links:Record<string,string[]>;history:Position[]};
export type Recall={ideas:{title:string;clue:string}[];clue:string;entry:string;revealed:boolean};
interface Props {
  companion?:boolean;
  recall?:Recall;remember:(value:Recall)=>void;
  spec:CaseDef;session:Session;board:Board;proof?:string;draft?:SkyDraft;art:string;
  save:(sky:SkyDraft,likely:string|null,exclude:string[],proof:string)=>void;
  back:()=>void;next:()=>void;book:boolean;toggleBook:()=>void;overlay:ReactNode;alert:string;
}
const seats=[[80,54],[240,186],[240,54],[80,186],[50,120],[270,120],[160,23],[160,217]];
const points=[[22,24],[78,24],[22,75],[78,75]];
const motifs:Record<string,string>={
 cardiac:'M50 74C43 68 21 54 29 38Q37 23 50 37Q64 22 72 38C80 54 57 69 50 74ZM25 51H40L46 41L52 61L58 50H75',
 vascular:'M43 74V46C43 36 61 35 61 47V72H72V46C72 18 30 20 30 46V60M40 31L35 22M51 28V19M61 31L66 22M61 57L51 64M72 59L80 64',
 tumor:'M48 26V42L37 52M52 26V42L63 52M43 35Q29 36 26 66Q26 76 45 67L46 44M57 35Q71 36 74 66Q74 76 55 67L54 44M66 59a5 5 0 1 1-10 0a5 5 0 1 1 10 0',
 msk:'M29 58L57 30Q55 18 65 22Q71 23 70 30Q84 31 77 42Q74 46 68 42L42 69Q44 82 33 78Q28 76 29 70Q16 70 22 60Q24 57 29 58ZM42 51L53 40'
};
// A numbered constellation is neutral across different complaint modules.
const paths=[
 'M27 63L46 31L65 58L38 68L27 63M46 31L72 41',
 'M27 38L43 59L56 36L72 56M43 59L38 72',
 'M28 54L45 29L70 43L61 66L39 70L28 54M45 29L61 66',
 'M29 35L59 46L44 69L29 35M59 46L71 29M59 46L72 61'
];
function Emblem({id,index}:{id:string;index:number}){
 return <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
  <circle cx="50" cy="50" r="45" fill="#111f40" strokeWidth="1.8"/>
  <circle cx="50" cy="50" r="43" strokeWidth=".75"/>
  <circle cx="50" cy="50" r="41" strokeDasharray="1 3"/>
  <circle cx="50" cy="50" r="37"/>
  {[-1,1].map(side=><g key={side} transform={'translate(50 50) scale('+side+' 1)'}>
    <path d="M-10 39Q-43 31-37-6" strokeWidth="2"/>
    {Array.from({length:5},(_,k)=><path key={k} transform={'rotate('+(-k*14-1)+')'} d="M-36 3Q-43 1-40-8Q-36-5-36 3M-36 4Q-37-4-31-8Q-31 1-36 4" strokeWidth="1.2" fill="currentColor"/>)}
  </g>)}
  <path d={motifs[id]??paths[index]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="#cd745d50"/>
  {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+' 50 50)'} d="M50 0L53 7L60 9L53 11L50 18L47 11L40 9L47 7Z" fill="#ffea9d"/>)}
 </svg>;
}
// This ornament never receives a list of answers or a result. Only a player's
// own hypotheses and explicit choices can light a route on the sky.
export function Astrolabe(){
 return <div className="latitude" aria-hidden="true">
  <svg viewBox="-150 -150 300 300" fill="none" stroke="currentColor">
   <defs><path id="degree" d="M0-130V-122M6.8-129.8L6.6-126M13.6-129.3L13.2-125.5M20.3-128.4L19.4-122.5M27-127.1L26.2-123.2M33.6-125.6L32.6-121.7"/></defs>
   <circle r="134" strokeWidth=".85"/>
   <circle r="130" strokeWidth="1.5"/>
   <circle r="119" strokeWidth=".65"/>
   <circle r="106" strokeDasharray=".8 4.4"/>
   <g className="vernier">
    {Array.from({length:20},(_,i)=><use key={i} href="#degree" transform={'rotate('+i*18+')'}/>)}
   </g>
   {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+i*45+')'}>
    <path d="M-6-132L0-147 6-132 0-110Z" fill="#9c6d44"/>
    <path d="M0-144L5-132 0-111Z" fill="#fff2ac"/>
    <path d="M0-106V-76M-7-92Q0-99 7-92" strokeWidth=".7"/>
   </g>)}
   <g className="ecliptic">
    <ellipse cx="0" cy="0" rx="78" ry="99" transform="rotate(53)" strokeWidth=".8"/>
    <circle cx="79" cy="-50" r="6" fill="#544439"/><circle cx="79" cy="-50" r="3" fill="#ffe9aa"/>
    <ellipse cx="0" cy="0" rx="78" ry="99" transform="rotate(-53)" strokeWidth=".8"/>
   </g>
   <circle r="59" strokeDasharray="2 3"/><circle r="50" strokeWidth=".7"/>
  </svg>
 </div>;
}

export function Observatory({art}:{art:string}){
 return <div className="night-port" aria-hidden="true">
   <img src={art} alt=""/>
   <svg viewBox="0 0 1672 941" preserveAspectRatio="none">
    <defs><radialGradient id="lamp-haze"><stop stopColor="#fff6ac"/><stop offset=".4" stopColor="#ffc049" stopOpacity=".55"/><stop offset="1" stopColor="#ff9a29" stopOpacity="0"/></radialGradient></defs>
    <circle cx="1410" cy="802" r="127" fill="url(#lamp-haze)" className="flame-glow"/>
    <path d="M1411 817q-17-9 1-41q-4 9 7 22q6 16-8 19" fill="#fff7d6"/>
    {Array.from({length:34},(_,i)=><ellipse key={i} className="starlit-crests"
       cx={455+(i*83)%682} cy={706+(i*31)%54} rx={4+i%4*5} ry={1+i%2} fill="#fff6b9"
       style={{animationDelay:-i*.857+'s'}}/>)}
    <g transform="translate(382 622)">
     <path className="guide-star" fill="#fff5a8" d="M-32 0-5-5 0-39 5-5 32 0 4 5 0 39-5 4Z"/>
    </g>
   </svg>
 </div>;
}
// Some browsers lift a smaller window over the unchanged page when a
// keyboard opens. Only fit the chart inside that visible area. Pinch zoom
// is left to the browser and a blur alone must not move the submit button.
function useWritingSpace(writing:boolean){
 const form=useRef<HTMLFormElement>(null);
 useEffect(()=>{
  const field=form.current,viewport=window.visualViewport;
  const chart=field?.closest<HTMLElement>('.scene-stars');
  const frame=chart?.parentElement;
  if(!writing||!field||!viewport||!chart||!frame)return;
  let fitting=false;
  const clear=()=>{
   if(!fitting)return;
   fitting=false;
   chart.style.removeProperty('top');
   chart.style.removeProperty('height');
  };
  const fit=()=>{
   if(Math.abs(viewport.scale-1)>.02||document.documentElement.clientHeight-viewport.height<96)return clear();
   if(!fitting&&!field.contains(document.activeElement))return;
   const bounds=frame.getBoundingClientRect();
   const top=Math.max(bounds.top,viewport.offsetTop);
   const bottom=Math.min(bounds.bottom,viewport.offsetTop+viewport.height);
   if(bottom<=top)return clear();
   fitting=true;
   chart.style.top=Math.round(top-bounds.top)+'px';
   chart.style.height=Math.floor(bottom-top)+'px';
  };
  viewport.addEventListener('resize',fit);
  viewport.addEventListener('scroll',fit);
  field.addEventListener('focusin',fit);
  window.addEventListener('resize',fit);
  return ()=>{
   viewport.removeEventListener('resize',fit);
   viewport.removeEventListener('scroll',fit);
   field.removeEventListener('focusin',fit);
   window.removeEventListener('resize',fit);
   clear();
  };
 },[writing]);
 return form;
}
export function StarMap({companion,recall,remember,spec,session,board,proof='',draft,art,save,back,next,book,toggleBook,overlay,alert}:Props){

 const order=draft?.order??(board.likely?[board.likely]:[]);
 const links=draft?.links??(board.likely&&proof?{[board.likely]:[proof]}:{});
 const history=draft?.history??[];
 const [mode,setMode]=useState<Mode>(!proof?'proof':links[order[0]]?.includes(proof)?'exclude':'primary');
 const [open,setOpen]=useState('');
 const [hint,setHint]=useState(false);
 const exclude=board.exclude;
 const current={order,links,exclude,proof};
 const name=(id:string)=>spec.forms.find(f=>f.id===id)?.name;
 const text=(id:string)=>clueOf(spec,id).text;
 function store(pos:Position,undo=false){
   const likely=pos.order[0]??null;
   save({order:pos.order,links:pos.links,history:undo?history.slice(0,-1):[...history.slice(-19),current]},likely,pos.exclude,pos.proof);
   sfx.tap();
 }
 function select(id:string){
   if(mode==='exclude'&&id!==order[0]){

     store({...current,exclude:exclude.includes(id)?exclude.filter(x=>x!==id):[...exclude,id]});
     return;
   }
   if(!proof){setMode('proof');return}
   const updated=[proof,...(links[id]??[]).filter(x=>x!==proof)];
   store({...current,order:[id,...order.filter(x=>x!==id)],links:{...links,[id]:updated},exclude:exclude.filter(x=>x!==id)});
   setMode('exclude');
 }
 function move(i:number,delta:number){
   const sorted=[...order];
   [sorted[i],sorted[i+delta]]=[sorted[i+delta],sorted[i]];
   store({...current,order:sorted,exclude:exclude.filter(id=>id!==sorted[0]),proof:links[sorted[0]][0]});
 }
 const notes:Recall=recall??{ideas:[],clue:'',entry:'',revealed:!!(draft||board.likely)};
 const writing=!notes.revealed;
 const form=useWritingSpace(writing&&!overlay);
 const {ideas,clue,entry}=notes;
 const update=(change:Partial<Recall>)=>remember({...notes,...change});
 const duplicate=ideas.some(x=>normalize(x.title)===normalize(entry));
 const canAdd=clue&&entry.trim()&&!duplicate&&ideas.length<WRITE_MAX;
 const matches=writing?[]:matchWritten(spec.complaint,spec.forms,ideas.map(x=>x.title));
 const focus=clue||ideas.at(-1)?.clue;
 const showDirections=()=>{
   setHint(false);
   update({revealed:true});
   setMode(proof&&order.length?'exclude':'proof');
   sfx.page();
 };
 const ready=!!(order[0]&&links[order[0]]?.includes(proof)&&exclude.length);
 return <>
  <section className="firmament" data-recall={writing} aria-label="鑑別星圖">
   <Observatory art={art}/>
   <span className="sky-comet" aria-hidden="true"/>
   <div className="sky-chart">
    <Astrolabe/><div className="map-title">星圖推演</div>
    <svg className="sky-trail" viewBox="0 0 360 300" preserveAspectRatio="none" aria-hidden="true">
      <path d="M4 96L21 117 46 123 79 152 140 130 153 93 169 81 189 104 218 95 232 58 269 31 316 25 345 8M104 276L135 249 158 256 180 227 224 232 244 253 284 226 302 188 348 178"/>
      {[[21,117],[46,123],[79,152],[140,130],[153,93],[169,81],[189,104],[218,95],[232,58],[269,31],[316,25],[135,249],[158,256],[180,227],[224,232],[244,253],[284,226],[302,188]].map(([x,y])=><circle key={x} cx={x} cy={y} r="1.6"/>)}
    </svg>
    {writing?<div className="open-sky">
      <svg viewBox="0 0 320 240" preserveAspectRatio="none" aria-hidden="true">
        {ideas.map((idea,i)=><path key={idea.title} pathLength="1" className={idea.clue===focus?'current':''} d={'M160 120 L'+seats[i][0]+' '+seats[i][1]}/>)}
      </svg>
      <div key={ideas.length} className="north" aria-hidden="true">✦</div>
      {!ideas.length&&<div className="sky-question">{clue?'你想到了什麼？':'還有哪些可能？'}</div>}
      {ideas.map((idea,i)=><button key={idea.title} className="idea-star" disabled={!!overlay} aria-pressed={idea.clue===focus}
        style={{left:seats[i][0]/3.2+'%',top:seats[i][1]/2.4+'%'}} title={idea.title}
        onClick={()=>update({clue:idea.clue})}><i aria-hidden="true">✦</i><b>{idea.title}</b></button>)}
    </div>:<>
    <svg className="sky-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <circle cx="50" cy="50" r="36" strokeDasharray="1 2"/>
      <path d="M22 24L50 8 78 24 93 49 78 75 50 92 22 75 7 49Z" strokeDasharray=".7 1.2"/>
      {spec.forms.map((f,i)=>{
        const [x,y]=points[i],linked=links[f.id]?.includes(proof);
        const trail='M50 50 Q'+x+' 46 '+x+' '+y;
        return <g key={f.id+proof+linked+exclude.includes(f.id)}>
          <path pathLength="1" className={linked?'lit':exclude.includes(f.id)?'watchful':'dim'} d={trail}/>
          {(linked||exclude.includes(f.id))&&<path className="travel-spark" pathLength="1" d={trail}/>}
        </g>;
      })}
    </svg>
    {spec.forms.map((f,i)=>{
      const rank=order.indexOf(f.id)+1,watch=exclude.includes(f.id);
      return <button key={f.id} className="sky-node" style={{left:points[i][0]+'%',top:points[i][1]+'%'} as CSSProperties}
        disabled={!!overlay} aria-pressed={mode==='exclude'?watch:rank===1} data-first={rank===1} data-watch={watch} onClick={()=>select(f.id)}>
        <Emblem id={spec.complaintName==='胸痛'?f.id:''} index={i}/><b>{f.name}</b>
        {(watch||rank>0)&&<small>{rank===1?'首選':watch?'待排除':'第 '+rank+' 位'}</small>}
      </button>
    })}
    <button disabled={!!overlay} key={proof+order.join()} className="pole-star" onClick={()=>setMode('proof')} aria-label="更換線索">✦</button>
    </>}
   </div>
  </section>
  <section className="sky-table" aria-label="推演手記">
   {alert&&<div role="alert">{alert}</div>}
   {overlay?<div className="exchange">{overlay}</div>:writing?<div className="recall-log">
    <div className="recall-heading"><strong>先提出假設</strong><span>{ideas.length} / {WRITE_MAX}</span>
      <small>自由推演 · 不計分</small>
    </div>
    <p className="recall-help" data-hint={hint} role="status">{ideas.length>=2?'還有其他可能嗎？可繼續點星，或對照本案的評分方向。':hint?'先看症狀怎麼開始、後來有什麼變化。還有哪種可能不能漏掉？':ideas.length?'換個角度，還有哪個診斷也能解釋這些線索？':'選一條線索，寫下可能的診斷。先試著想出兩種不同的解釋。'}</p>
    <form ref={form} onSubmit={event=>{
      event.preventDefault();
      if(!canAdd)return;
      event.currentTarget.querySelector('input')?.blur();
      update({entry:'',ideas:[...ideas,{title:entry.trim(),clue}]});sfx.tap();
    }}>
      <input aria-label="我的診斷假設" enterKeyHint="done" value={entry} maxLength={WRITE_LEN} autoComplete="off" placeholder="輸入診斷或縮寫" onChange={e=>update({entry:e.target.value})}/>
      <button type="submit" disabled={!canAdd}>點星 ✦</button>
    </form>
    <div className="recall-status" role="status">{duplicate?'已經寫過這個假設了。':ideas.length>=WRITE_MAX?'已記下八種可能。':clue?'✧ '+text(clue):'從手記選線索'}</div>
    <div className="recall-list">
      {companion&&<details className="moth-notebook"><summary><Companion/>獨眼蛾 · 對照我的假設</summary>
        {ideas.length<2?<p>先記下兩個可能，各挑一條線索。我會把你寫的兩頁攤開。</p>:<>
          <ol>{ideas.map(item=><li key={item.title}>{item.title}　·　{text(item.clue)}</li>)}</ol>
          <p>哪一條線索最不符合你的第一個想法？還想問病人什麼？</p>
        </>}
      </details>}
      {ideas.length>0&&<div className="recall-ideas">{ideas.map((idea,i)=><button key={idea.title} aria-label={'移除'+idea.title} onClick={()=>update({ideas:ideas.filter((_,j)=>i!==j)})}>{idea.title} ×</button>)}</div>}
      {session.clues.map(id=><button key={id} className="proof-card" aria-pressed={clue===id} onClick={()=>{update({clue:id});sfx.tap()}}><span>✧</span>{text(id)}</button>)}
    </div>
   </div>:<>
    <div className="sky-tabs">
      <button aria-pressed={mode==='proof'} onClick={()=>setMode('proof')}>① 線索</button>
      <button aria-pressed={mode==='primary'} disabled={!proof} onClick={()=>setMode('primary')}>② 首選</button>
      <button aria-pressed={mode==='exclude'} disabled={!links[order[0]]?.includes(proof)} onClick={()=>setMode('exclude')}>③ 待排除</button>
      <button disabled={!history.length} onClick={()=>{const prev=history.at(-1)!;store(prev,true);setMode(!prev.proof?'proof':prev.links[prev.order[0]]?.includes(prev.proof)?'exclude':'primary')}}>↶ 復原</button>
    </div>
    <div className="star-log" key={mode}>
    <details className="compare-ideas">
      <summary>本案評分方向 · 非完整清單　{ideas.length?'對照假設':'補寫假設'}</summary>
      <p>只比對題庫用詞，不判定對錯。其他可能仍保留在手記。</p>
      {matches.map((m,i)=><p key={m.text}>{m.text}　·　{m.forms.map(name).join('、')||'未對應'}<br/>{text(ideas[i].clue)}</p>)}
      <button onClick={()=>update({revealed:false})}>返回自由推演</button>
    </details>
    {mode==='proof'?<>
      <div className="sky-prompt">從手記選一條線索，再點亮星圖上的診斷。</div>
      {session.clues.map(id=><button key={id} className="proof-card" aria-pressed={proof===id} onClick={()=>{
        save({order,links,history:[...history.slice(-19),current]},board.likely,exclude,id);sfx.tap();setMode('primary');
      }}><span>✧</span>{text(id)}</button>)}
    </>:<>
      <div className="sky-prompt" role="status">{mode==='primary'?'點選星圖，把線索連到你的首選。':'點選其他星座，標記仍要排除的可能。'}</div>
      <button className="proof-card" onClick={()=>setMode('proof')}><span>✦</span>{text(proof)}</button>
      {order.map((id,i)=><div key={id}><div className="sky-rank">
        <button className="inspect-proof" aria-expanded={open===id} onClick={()=>setOpen(open===id?'':id)}><b>{i+1}　{name(id)}</b><span>{links[id].length} 條線索 {open===id?'▴':'▾'}</span></button>
        {order.length>1&&<><button aria-label={'上移'+name(id)} disabled={!i} onClick={()=>move(i,-1)}>↑</button><button aria-label={'下移'+name(id)} disabled={i===order.length-1} onClick={()=>move(i,1)}>↓</button></>}
      </div>
        {open===id&&<div className="sky-evidence">{links[id].map(clue=><p key={clue}>✧ {text(clue)}</p>)}</div>}
      </div>)}
      {exclude.length>0&&<p>待排除　{exclude.map(name).join('、')}</p>}
    </>}
    </div>
   </>}
   <nav aria-label="星圖工具">
    <button disabled={!!overlay} onClick={back}>補問或複查</button>
    <button onClick={toggleBook}>{book?'闔上':'手記 '+session.clues.length}</button>
    {writing?<button className="it-primary" disabled={!!overlay} onClick={ideas.length>=2||hint?showDirections:()=>setHint(true)}>{ideas.length>=2?'對照題庫 →':hint?'看評分方向':'思考提示'}</button>:<button className="it-primary" disabled={!!overlay||!ready} onClick={next}>證據天秤 →</button>}
   </nav>
  </section>
 </>;
}
