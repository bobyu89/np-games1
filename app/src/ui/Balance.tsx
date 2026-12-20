import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {CaseDef,Session} from '../core/types.ts';
import {clueOf,formOf} from '../core/engine.ts';
import {still,sfx} from './sound.ts';
import {BalanceGarden} from './BalanceGarden.tsx';
import type {HarborWeather} from './SeaWeather.tsx';
import {EngravedBalance,angleFor} from './EngravedBalance.tsx';
import './balance.css';
import {webglSurface} from './webglSurface.js';

const pans=['支持','反對','尚難判斷'] as const;
export type Weights=Record<string,number>;
interface Props{
  model:string;sea:string;sky:HarborWeather;spec:CaseDef;session:Session;likely:string;proof?:string;
  weights:Weights;save:(next:Weights)=>void;summary:ReactNode;overlay:ReactNode;
  stars:()=>void;book:boolean;toggleBook:()=>void;alert:string;
}
export function Balance({model,sea,sky,spec,session,likely,proof,weights,save,summary,overlay,stars,book,toggleBook,alert}:Props){
 const look=spec.patient.look;
 const [arrival,land]=useState({key:0,pan:0});
 const canvas=useRef<HTMLCanvasElement>(null);
 const stage=useRef<{set:(a:number,b:number)=>void;dispose:()=>void}|null>(null);
 const [fallback,fail]=useState(false);
 const [useGPU,setGPU]=useState(()=>'gpu' in navigator&&!!navigator.gpu&&window.isSecureContext);
 const [review,setReview]=useState(false);
 const clues=[...session.clues].sort((a,b)=>Number(b===proof)-Number(a===proof));
 const [active,choose]=useState(clues[0]);
 const [undo,remember]=useState<{weights:Weights;id:string}[]>([]);
 const [peek,inspect]=useState(false);
 const [feedback,announce]=useState('');
 const selection=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
   if(!overlay&&!review)selection.current?.scrollIntoView({block:'nearest',behavior:still()?'instant':'smooth'});
 },[active,review,overlay,peek]);
 const counts=pans.map((_,i)=>clues.filter(id=>weights[id]===i).length);
 const [left,right]=counts;
 const current=useRef([left,right]);
 current.current=[left,right];
 useEffect(()=>{
   let gone=false;
   const node=canvas.current!;
   if(!useGPU&&!webglSurface(node).canvas.getContext('webgl2',{powerPreference:'low-power',alpha:true,antialias:true})){
     fail(true);return;
   }
   function unavailable(error?:unknown){
     if(gone)return;
     console.warn('Balance renderer unavailable',error);
     // Too slow to animate: go straight to the engraved scale, whatever the renderer.
     if(error instanceof Error&&error.message==='balance too slow'){
       gone=true;stage.current?.dispose();stage.current=null;fail(true);return;
     }
     // A canvas already bound to WebGPU cannot be reused as a WebGL canvas.
     if(useGPU)setGPU(false);else fail(true);
   }
   // A device that cannot finish loading and drawing the 3D scale in a few
   // seconds gets the engraved scale instead; a late scene is discarded.
   const slow=setTimeout(()=>{
     if(gone||node.dataset.ready==='yes')return;
     gone=true;stage.current?.dispose();stage.current=null;fail(true);
   },6000);
   import('./balance-stage.js').then(m=>m.createBalance(node,model,still(),true,useGPU,unavailable)).then(view=>{
     if(gone){view.dispose();return}
     stage.current=view;
     view.set(current.current[0],current.current[1]);
   }).catch(unavailable);
   return ()=>{gone=true;clearTimeout(slow);stage.current?.dispose();stage.current=null};
 },[model,useGPU]);
 useEffect(()=>{
   // Land the flying card before applying its impulse. Rapid moves replace the pending load.
   if(!stage.current)return;
   const timer=setTimeout(()=>stage.current?.set(left,right),still()?0:410);
   return ()=>clearTimeout(timer);
 },[left,right]);
 const placed=counts.reduce((a,b)=>a+b,0);
 const text=(id:string)=>clueOf(spec,id).text;
 const entries=new Map(session.log.filter(k=>k.type==='clue').map(k=>[k.clue,k]));
 const source=entries.get(active);
 const stamp=(t?:number)=>t==null?'':[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
 const question=source?.note==='ask'?spec.questions.find(q=>q.id===source.id):undefined;
 const exam=source?.note==='exam'?spec.exams.find(e=>e.id===source.id):undefined;
 const measured=source?.note==='vitals'?session.vitalsSeen:null;
 const at=measured?.at??source?.t;
 const clock=stamp(at);
 const origin=question?'病人原話':exam?exam.label:measured?'最近一次量測':'手記';
 const detail=question?.answer??exam?.finding??(measured?
   '血壓 '+measured.v.bp+'　心跳 '+measured.v.hr+'　呼吸 '+measured.v.rr+'　血氧 '+measured.v.spo2+'%　體溫 '+measured.v.bt+'°C':text(active));
 function restore(){
   const previous=undo.at(-1);
   if(!previous)return;
   choose(previous.id);save(previous.weights);remember(undo.slice(0,-1));inspect(false);
   announce('已復原 · '+text(previous.id));sfx.tap();
 }
 function place(i:number){
   if(!active||overlay)return;
   const card=canvas.current?.closest('.balance-layout')?.querySelector<HTMLElement>('.weigh-card[aria-pressed=true]');
   if(card&&canvas.current&&weights[active]!==i&&!still()){
     const rect=card.getBoundingClientRect(),stageRect=canvas.current.getBoundingClientRect();
     const destination=canvas.current.closest('.colonnade')?.querySelectorAll(i===2?'.weigh-actions button':'.pan-hit')[i]?.getBoundingClientRect();
     const x=destination?destination.left+destination.width/2:stageRect.left+stageRect.width/2;
     const y=destination?destination.top+destination.height/2:stageRect.bottom;
     land(last=>({key:last.key+1,pan:i}));
     const token=document.createElement('div');
     token.className='balance-flight';
     token.dataset.pan=String(i);
     token.setAttribute('aria-hidden','true');token.textContent=text(active);
     const x0=rect.left+rect.width/2,y0=rect.top+rect.height/2;
     token.style.left=x0+'px';token.style.top=y0+'px';
     card.closest('.balance-layout')?.append(token);
     const delta='translate('+(x-x0)+'px,'+(y-y0)+'px)';
     const arc='translate('+((x-x0)*.58)+'px,'+((y-y0)*.62-30)+'px)';
     canvas.current.closest('.balance-layout')?.querySelectorAll('.balance-flight').forEach(el=>{if(el!==token)el.remove()});
     const hit=canvas.current.closest('.colonnade')?.querySelectorAll(i===2?'.weigh-actions button':'.pan-hit')[i];
     hit?.animate([{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 16px #ffdb73,inset 0 0 16px #fdd97a99',offset:.28},{boxShadow:'0 0 0 transparent'}],{duration:480,delay:455});
     token.animate([
       {transform:'scale(.84)',opacity:0},
       {transform:'translate(0,-20px) scale(1) rotate(-3deg)',opacity:1,offset:.17},
       {transform:arc+' perspective(440px) rotateX(14deg) rotate('+(i===0?-8:8)+'deg) scale(.78)',opacity:1,offset:.54},
       {transform:delta+' perspective(440px) rotateX(55deg) scale(.39)',opacity:.97,offset:.9},
       {transform:delta+' scale(.21) rotateX(68deg)',opacity:0}
     ],{duration:600,easing:'ease-in-out'}).onfinish=()=>token.remove();
   }
   const next={...weights};
   if(next[active]===i)delete next[active];else next[active]=i;
   remember([...undo.slice(-19),{weights,id:active}]);save(next);sfx.clue();inspect(false);
   announce((next[active]===undefined?'已取回':pans[i])+' · '+text(active));
   const nextClue=clues.find(id=>next[id]===undefined&&id!==active);
   if(nextClue&&next[active]!==undefined){
     choose(nextClue);

   }
 }
 return <div className="balance-layout" data-courtyard="true">
   <section className="colonnade" aria-label="證據天秤">
    <div className="balance-view" data-sky={sky}>
    <img className="balance-sea" alt="" src={sea}/>
    <BalanceGarden actor={look} sky={sky} placed={placed} peek={peek} arrival={arrival}/>
    <div className="scale-heading"><span>證據天秤</span><b>{formOf(spec,likely)?.name}</b></div>
    <div className="scale-stage">
      <canvas key={useGPU?"webgpu":"webgl"} ref={canvas} aria-hidden="true"/>
      {[0,1].map(i=><button key={i} className="pan-hit" aria-label={i?'右秤盤，反對':'左秤盤，支持'}
        style={fallback?{left:(i?71.8:28.2)+'%',top:((330+(i?218:-218)*Math.sin(angleFor(left,right)))/5.63)+'%',width:'20%'}:undefined}
        disabled={!!overlay||review} onClick={()=>place(i)}/>)}
      {fallback&&<EngravedBalance left={left} right={right}/>}
    </div>
    </div>
    <div className="weigh-actions">{pans.map((label,i)=><button key={label} disabled={!!overlay||review} aria-pressed={weights[active]===i}
      onClick={()=>{setReview(false);place(i)}}>{label} <b>{counts[i]}</b></button>)}</div>
   </section>
   <section className="balance-desk" aria-label="核對證據">
    {alert&&<div role="alert">{alert}</div>}
    {overlay?<div className="exchange">{overlay}</div>:review?<div className="balance-summary" key="summary">
      <div className="weigh-review-title">本次放牌 · {placed} / {clues.length}</div>
      {pans.map((label,i)=><details key={label}><summary>{label} · {counts[i]}</summary>
        {clues.filter(id=>weights[id]===i).map(id=><p key={id}>{text(id)}</p>)}</details>)}
      {placed<clues.length&&<details><summary>尚未放牌 · {clues.length-placed}</summary>
        {clues.filter(id=>weights[id]===undefined).map(id=><p key={id}>{text(id)}</p>)}</details>}
      {summary}
    </div>:<>
     <div className="balance-intro">
       <strong>手記線索　{placed} / {clues.length}</strong>
       <button aria-expanded={peek} onClick={()=>inspect(!peek)}>{peek?'收起來源':'查來源'}</button>
       <button disabled={!undo.length} onClick={restore}>↶ 復原</button>
     </div>
     <div className="weigh-track" aria-hidden="true">{counts.map((n,i)=><i key={i} style={{width:100*n/Math.max(clues.length,1)+'%'}}/>)}</div>
     {peek?<div className="source-slip" role="status"><b>{clock}　{origin}</b><p>{measured?detail.split('　').map(value=><span key={value}>{value}</span>):detail}</p></div>:
      <p className="weigh-tip" role="status">{feedback||'選牌後點秤盤或分類，再點同一類可取回。'}<small>每張牌等重，傾斜只反映你的選擇。</small></p>}
     <div className="weigh-list">
       {clues.map(id=>{
         const entry=entries.get(id);
         const where=entry?.note==='ask'?'問診':entry?.note==='vitals'?'生命徵象':entry?.note==='exam'?'身體評估':'手記';
         return <button className="weigh-card"  data-side={weights[id]} ref={active===id?selection:null} key={id} aria-pressed={active===id} onClick={()=>{choose(id);announce('');sfx.tap()}}>
         <i aria-hidden="true" className="clue-seal">{id===proof?'✦':entry?.note==='ask'?'言':entry?.note==='vitals'?'脈':'察'}</i>
         <span><small>{stamp(entry?.t)}　{where}{id===proof?' · 星圖連線':''}</small>{text(id)}</span>
         <b>{pans[weights[id]]??(active===id?'已選':'未放')}</b>
       </button>})}
     </div>
    </>}
    <nav aria-label="天秤工具">
     <button disabled={!!overlay} onClick={stars}>重排假設</button>
     <button onClick={toggleBook}>{book?'闔上':'手記 '+clues.length}</button>
     <button className="it-primary" disabled={!!overlay} onClick={()=>setReview(!review)}>{review?'回到秤盤':'問題摘要 →'}</button>
    </nav>
   </section>
 </div>;
}
