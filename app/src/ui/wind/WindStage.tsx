import {useEffect,useRef,useState} from 'react';
import {aeolian} from './course.ts';
import {effect} from './windSound.ts';
import type {theatre} from './arena.js';

export type Cue='stair'|'dais'|'arrival'|'awake'|'first'|'second'|'third'|'aboard';
type Props={cue:Cue;take:number;stage:number;quiet:boolean;pause:boolean;reduced:boolean;onContact:()=>void;settled:()=>void};
const keys=['cumulus','dais','frog','bellows','props','railDay'];
type Painter=ReturnType<typeof theatre>;
type Player={art:Painter;contact:Record<Cue,number>;end:Record<Cue,number>};

export function WindStage(props:Props){
 const {cue,take,stage,reduced}=props;
 const canvas=useRef<HTMLCanvasElement>(null);
 const live=useRef(props);live.current=props;
 const [ready,load]=useState<Player|null>(null);
 const [failure,fail]=useState(false);
 const clock=useRef(0);
 const poster=aeolian(cue==='stair'?'cumulus':cue==='aboard'?'railDay':'dais');
 useEffect(()=>{
   let finished=false,art:Painter|undefined;
   const screen=canvas.current!;
   const pictures=Promise.all(keys.map(async key=>{
     const img=new Image();img.src=aeolian(key);await img.decode();return [key,img];
   }));
   Promise.all([import('./arena.js'),pictures]).then(([module,images])=>{
     if(finished)return;
     art=module.theatre(screen,Object.fromEntries(images));
     load({art,contact:module.contactAt,end:module.holds});
   }).catch(()=>{if(!finished)fail(true)});
   return ()=>{finished=true;art?.dispose()};
 },[]);
 useEffect(()=>{
  if(failure){live.current.onContact();live.current.settled();return}
  if(!ready)return;
  const screen=canvas.current!;
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const {art,contact,end}=ready;
  const hit=contact[cue],length=end[cue];
  const strike=cue==='first'||cue==='second'||cue==='third';
  let quietMotion=preference.matches;
  let frame=0,prev=0,elapsed=quietMotion||reduced?length:0,done=false,met=false;
  const play=(name:Parameters<typeof effect>[0])=>{if(!live.current.quiet&&!quietMotion)effect(name)};
  const entered=elapsed>=length;
  if(!entered&&(cue==='arrival'||strike||cue==='aboard'))play(strike?'rope':'lift');
  const paint=()=>{
    if(failure)return;
    try{
     art.draw(cue,elapsed,clock.current,stage);
     screen.dataset.beat=cue;screen.dataset.elapsed=elapsed.toFixed(3);
     screen.style.opacity='1';
    }catch{fail(true);return}
    if(!met&&elapsed>=hit){
     met=true;live.current.onContact();
     if(!entered){
      if(cue==='arrival'||strike)play(cue==='third'?'burst':'land');
      else if(cue==='aboard')play('puff');
     }
    }
    if(!done&&elapsed>=length){done=true;live.current.settled()}
  };
  const tick=(now:number)=>{
    if(document.hidden||quietMotion)return;
    const ms=now-prev;
    if(live.current.pause)prev=0;
    else if(!prev||ms>=(screen.dataset.rig==='software'?40:done?33:16)){
     const delta=prev?Math.min(.115,ms/1000):0;prev=now;
     clock.current+=delta;elapsed+=delta;paint();
    }
    frame=requestAnimationFrame(tick);
  };
  function visibility(){
   prev=0;cancelAnimationFrame(frame);
   if(document.hidden)return;
   if(quietMotion){elapsed=length;paint()}else frame=requestAnimationFrame(tick);
  }
  function motion(event:MediaQueryListEvent){quietMotion=event.matches;visibility()}
  const resize=new ResizeObserver(paint);
  resize.observe(screen);paint();visibility();
  document.addEventListener('visibilitychange',visibility);
  preference.addEventListener('change',motion);
  return ()=>{cancelAnimationFrame(frame);resize.disconnect();preference.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility)};
 },[ready,cue,take,reduced,stage,failure]);
 return <>
   <img className="ae-poster" src={poster} alt="" draggable={false}/>
   {failure&&cue!=='stair'&&cue!=='dais'&&<img className="ae-proof" src={aeolian('bellows')} alt="風袋蛙" draggable={false}/>}
   <canvas ref={canvas} className="ae-cel" style={failure?{display:'none'}:undefined} aria-hidden/>
 </>;
}
