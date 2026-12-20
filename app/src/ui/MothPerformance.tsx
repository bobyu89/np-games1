import {useLayoutEffect,useRef,useState} from 'react';
import {playCocoon} from './mothFoley.ts';
import {still} from './sound.ts';
import type {prepareMoth} from './mothStage.js';

type Stage=NonNullable<Awaited<ReturnType<typeof prepareMoth>>>;
type Player={stage:Stage;contacts:number[];durations:number[]};
type Props={
 art:(key:string)=>string;cue:number;take:number;mute:boolean;hit:()=>void;
};

// One rig per visit. Warm the scene while the player reads the cave text.
// Replies and the notebook never start a second animation or write to the run.
export function MothPerformance({art,cue,take,mute,hit}:Props){
 const host=useRef<HTMLDivElement>(null);
 const [player,mount]=useState<Player|null>(null);
 const [unavailable,fail]=useState(false);
 const impact=useRef(hit);
 impact.current=hit;
 const stopAudio=useRef<(()=>void)|undefined>(undefined);
 useLayoutEffect(()=>{
  const abort=new AbortController();
  const root=host.current!;
  let instance:Stage|undefined;
  void import('./mothStage.js').then(async module=>{
   if(abort.signal.aborted)return;
   const stage=await module.prepareMoth(root,art,abort.signal);
   if(!stage)return;
   if(abort.signal.aborted){stage.dispose();return}
   instance=stage;
   stage.draw(0,0);
   mount({stage,contacts:module.contact,durations:module.settle});
  }).catch(()=>{if(!abort.signal.aborted)fail(true)});
  return ()=>{abort.abort();instance?.dispose()};
 },[art]);
 useLayoutEffect(()=>{if(mute)stopAudio.current?.()},[mute]);
 useLayoutEffect(()=>{
  if(cue<0)return;
  if(unavailable){impact.current();return}
  if(!player)return;
  const root=host.current!;
  const {stage,contacts,durations}=player;
  const contact=contacts[cue],end=durations[cue];
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  const animate=!!take&&!still();
  let met=!animate,stamp=performance.now(),elapsed=animate?0:end;
  let id=0,prev=-1;
  function draw(){
   stage.draw(cue,elapsed);
   root.dataset.ready='yes';
   root.dataset.time=elapsed.toFixed(3);
   if(!met&&elapsed>=contact){
    met=true;impact.current();
   }
  }
  function tick(now:number){
   if(!document.hidden){
    elapsed+=Math.max(0,now-stamp)/1000;
    const live=elapsed<end&&root.dataset.rig!=='software';
    if(live||elapsed-prev>=1/28||(!met&&elapsed>=contact)){draw();prev=elapsed}
   }
   stamp=now;
   id=requestAnimationFrame(tick);
  }
  const settle=()=>{
   cancelAnimationFrame(id);
   elapsed=end;draw();
   stopAudio.current?.();
  };
  const resize=new ResizeObserver(()=>draw());
  const hidden=()=>{if(document.hidden)stopAudio.current?.();stamp=performance.now()};
  draw();resize.observe(root);
  if(animate){
   try{stopAudio.current=playCocoon(cue,contact)}catch{/* browser audio disabled */}
   stamp=performance.now();
   id=requestAnimationFrame(tick);
  }else impact.current();
  document.addEventListener('visibilitychange',hidden);
  query.addEventListener('change',settle);
  return ()=>{
   cancelAnimationFrame(id);resize.disconnect();stopAudio.current?.();
   document.removeEventListener('visibilitychange',hidden);
   query.removeEventListener('change',settle);
   delete root.dataset.ready;
  };
 },[player,unavailable,cue,take]);
 return <div className="moth-performance" ref={host} data-cue={cue} aria-hidden="true">
  <canvas/><canvas/><canvas/>
 </div>;
}
