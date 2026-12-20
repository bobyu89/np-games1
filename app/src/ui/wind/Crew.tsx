import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Companion} from '../HarborLight.tsx';
import {aeolian,callOf,handover,heights,sequence,type Stop} from './course.ts';
import {sfx,still} from '../sound.ts';
import {caseById} from '../../data/index.ts';

export type Shipmate='moth'|'frog';
export function loadCrew(key:string){
 try{return localStorage.getItem(key)}catch{return null}
}
export function Frog(){
 return <span aria-hidden className="small-toad" style={{backgroundImage:'url("'+aeolian('frog')+'")'}}/>;
}
export function Crew({choose,mate}:{choose:(shipmate:Shipmate)=>void;mate:Shipmate}){
 return <div className="ae-crew" role="group" aria-label="選一位隨行船伴">
   <button onClick={()=>choose('moth')} aria-pressed={mate==='moth'}><Companion/><span>獨眼蛾<small>對照假設</small></span></button>
   <button onClick={()=>choose('frog')} aria-pressed={mate==='frog'}><Frog/><span>風袋蛙<small>重播安排</small></span></button>
 </div>;
}
export function Followup({stage,asked,attempts,answer,next}:{
 stage:number;asked:string[];attempts:number[];answer:(n:number)=>void;next:()=>void;
}){
 const q=handover[stage];
 const success=attempts.includes(q.correct);
 const voice=asked.includes('q-'+q.source);
 const name=caseById(heights[stage]).patient.name;
 return <div className="wind-oral">
   <div className="rubric"><b>孟拓的追問</b><small>不另計分</small></div>
   <p>{q.ask}</p>
   {success?<><blockquote role="status"><b>{voice?'你聽到的原話':'孟拓補充'}　·　{name}</b><br/>「{callOf(heights[stage],q.source)}」</blockquote>
     <button className="it-primary" onClick={()=>{sfx.page();next()}}>回到{name}身邊　→</button></>:<>
     {!!attempts.length&&<blockquote role="status">{q.hint}</blockquote>}
     {q.choices.map((str,i)=><button key={str} disabled={attempts.includes(i)} onClick={()=>{(i===q.correct?sfx.clue:sfx.miss)();answer(i)}}>{str}</button>)}
   </>}
 </div>;
}

export function ReplayTiles({stop,inside=false}:{stop:Stop;inside?:boolean}){
 const [turn,play]=useState(0);
 const [at,advance]=useState(-1);
 const rail=useRef<HTMLDivElement>(null);
 const list=sequence(stop);
 const motion=useRef(0);
 useEffect(()=>{
   const box=rail.current;if(!turn||!box||!list.length)return;
   const behavior=still()?'instant' as const:'smooth' as const;
   // The player may have tapped the last visible button on a short phone.
   // Bring the entire strip into view when it fits; otherwise follow each tile.
   box.scrollIntoView({block:'nearest',inline:'nearest',behavior});
   let frame=0,last=0,elapsed=0,step=-1;
   function tick(now:number){
     if(last&&!document.hidden)elapsed+=Math.min(140,now-last);
     last=now;
     const i=still()?list.length:Math.floor(elapsed/950);
     if(step!==i){
       step=i;advance(i);
       if(i>=list.length)return;
       sfx.tap();
     }
     frame=requestAnimationFrame(tick);
   }
   motion.current=turn;frame=requestAnimationFrame(tick);
   return ()=>cancelAnimationFrame(frame);
 },[turn,list.length]);
 useEffect(()=>{
   const el=rail.current?.querySelector<HTMLElement>('[data-step="now"]');
   if(!el||at<=0)return;
   el.scrollIntoView({block:'nearest',inline:'nearest',behavior:still()?'instant':'smooth'});
 },[at]);
 if(!list.length)return null;
 return <div className={'ae-retrace'+(inside?' inset':'')} ref={rail}>
   <button onClick={()=>{advance(-1);play(motion.current+1)}}><Frog/>{inside?'重播安排':'聽風 · 重播安排'}</button>
   <div aria-live="polite">{turn>0&&<ol key={turn}>{list.map((o,i)=><li key={o.id} data-step={i<at?'past':i===at?'now':'wait'} style={{'--position':i} as CSSProperties}>
    <b>{i+1}</b><span>{o.slot}</span>{o.label}</li>)}</ol>}</div>
   {turn>0&&<small>依送出的先後回放。只回顧你的安排。</small>}
 </div>;
}
