import {useEffect,useRef,useState} from 'react';
import {sound,still} from '../sound.ts';
import {voyageInterval} from '../voyagePace.ts';
import {layer,painting} from '../lantern.ts';
import {aeolian,travel} from './course.ts';
import {effect} from './windSound.ts';
import type {prepare} from './windJourney.js';

const lengths=[12.6,10.8,10.5,10.5,11.8];
const music=['jetty','barley','arches','gust','sail'];
type Passage=NonNullable<Awaited<ReturnType<typeof prepare>>>;
export function WindVoyage({leg,flashes,finish}:{leg:number;flashes:boolean;finish:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null);
 const caption=useRef<HTMLDivElement>(null);
 const wrap=useRef<HTMLElement>(null);
 const progress=useRef<HTMLSpanElement>(null);
 const button=useRef<HTMLButtonElement>(null);
 const [muted,mute]=useState(!sound.on);
 const quiet=useRef(muted);
 const [paused,hold]=useState(false);
 const pausedRef=useRef(false);
 const [stillFrame,rest]=useState(still);
 const complete=useRef(finish);complete.current=finish;
 const score=useRef<HTMLAudioElement>(null);
 const {title,place,cue}=travel[leg];
 const duration=lengths[leg];
 const poster=leg===4?layer('home'):aeolian(['zephyr','highland','cumulus','cumulus'][leg]);
 useEffect(()=>{
   const abort=new AbortController();
   const screen=canvas.current!,audio=score.current!,container=wrap.current!;
   const preference=matchMedia('(prefers-reduced-motion: reduce)');
   // Polling MediaQueryList.matches in a frame can consume Chrome’s change event.
   let reduced=preference.matches;
   const interval=voyageInterval();
   function motion(event:MediaQueryListEvent){reduced=event.matches;wake()}
   let journey:Passage|undefined;
   let prior=0,time=0,frame=0,ended=false,available=false;
   let step=-1,weather=-1,air=-1,chime=0,spent=0,frames=0,quality=1;
   function pause(){audio.pause();prior=0}
   function visibility(){
    if(document.hidden||pausedRef.current||reduced||quiet.current||!available||ended)pause();
    else if(audio.paused){void audio.play().catch(()=>{})}
   }
   const stop=()=>{ended=true;cancelAnimationFrame(frame);pause();complete.current()};
   function foley(){
     if(quiet.current)return;
     if(leg===4){
       const strike=time>=10.018?2:time>=8.044?1:0;
       if(strike!==chime){chime=strike;effect('bell',strike===2?.78:.5)}
     }
     const motor=Math.floor(time*[.26,3.18,1.84,.49,.26][leg]);
     if(step!==motor){
       step=motor;
       if(time<duration-.54)effect(leg===1?'hoof':leg===2?'foot':'creak',leg===3?.96:.65+.24*Math.cos(step*14));
     }
     if(leg===2||leg===3){
       const n=Math.floor(time/.78);
       if(n!==weather){weather=n;effect('rain',leg===2?.55:1.2)}
     }
     const gust=Math.floor((time+.42)/2.41);
     if(air!==gust){air=gust;effect('gust',leg===3?1.34:.48)}
   }
   function paint(){
    const w=screen.clientWidth,h=screen.clientHeight;
    const high=Math.max(w,h);
    if(!high||!journey)return;
    const ratio=Math.min(1.95,devicePixelRatio,1570/high)*quality;
    try{
     journey.draw(reduced?duration*.58:time,duration,Math.round(w*ratio),Math.round(h*ratio));
     screen.style.opacity='1';
    }catch{fallback()}
   }
   function draw(now:number){
     if(ended||document.hidden||pausedRef.current||reduced)return;
     if(prior&&now-prior<interval){frame=requestAnimationFrame(draw);return}
     const dt=prior?Math.min(.15,(now-prior)/1000):0;
     prior=now;time+=dt;
     if(time>=duration){stop();return}
     if(time>.55&&dt>0){
      frames++;spent+=dt;
      if(spent>1.3){
       if(frames/spent<24)quality=Math.max(.62,quality-.16);
       else if(frames/spent>(interval?42:51))quality=Math.min(1,quality+.08);
       frames=spent=0;
      }
     }
     if(!quiet.current&&!audio.paused){
       if(Math.abs(audio.currentTime-time)>.46&&audio.readyState>1)audio.currentTime=time;
       audio.volume=.64*Math.max(0,Math.min(1,(duration-time)/.45));
     }
     foley();paint();screen.dataset.elapsed=time.toFixed(3);
     if(progress.current)progress.current.style.transform='scaleX('+time/duration+')';
     if(caption.current)caption.current.style.opacity=String(Math.max(0,Math.min(1,(time-2)*1.65,(duration-1.25-time)*1.5)));
     container.style.setProperty('--shutter',String(Math.max(0,Math.min(.98,1-(duration-time)/.55))));
     frame=requestAnimationFrame(draw);
   }
   let timeout=0,loading=false;
   function wake(){
     pause();cancelAnimationFrame(frame);
     rest(reduced);
     if(document.hidden||ended)return;
     if(!available&&!reduced){begin();return}
     if(reduced||pausedRef.current)paint();
     else{visibility();frame=requestAnimationFrame(draw)}
   }
   function start(){
     if(available||ended)return;
     available=true;audio.volume=.64;wake();
   }
   function fallback(){
     if(ended)return;
     clearTimeout(timeout);journey?.dispose();journey=undefined;
     screen.style.opacity='0';screen.dataset.mode='illustration';start();
   }
   function begin(){
    if(ended||loading||available)return;
    loading=true;
    timeout=window.setTimeout(fallback,5500);
    void import('./windJourney.js').then(m=>m.prepare(screen,leg,poster,flashes,abort.signal)).then(next=>{
      clearTimeout(timeout);
      if(ended||available){next?.dispose();return}
      if(!next){fallback();return}
      journey=next;start();
    }).catch(fallback);
   }
   if(reduced)screen.dataset.mode='still';else begin();
   const pauseEvent=()=>wake();
   const resize=new ResizeObserver(()=>{if(pausedRef.current||reduced)paint()});
   resize.observe(screen);
   button.current?.focus({preventScroll:true});
   preference.addEventListener('change',motion);
   document.addEventListener('visibilitychange',wake);
   container.addEventListener('wind:resume',pauseEvent);
   document.addEventListener('pointerdown',visibility);
   return ()=>{
    ended=true;abort.abort();pause();clearTimeout(timeout);resize.disconnect();cancelAnimationFrame(frame);
    preference.removeEventListener('change',motion);
    document.removeEventListener('visibilitychange',wake);
    document.removeEventListener('pointerdown',visibility);
    container.removeEventListener('wind:resume',pauseEvent);
    journey?.dispose();
   };
 },[leg,poster,flashes,duration]);
 function wake(){wrap.current?.dispatchEvent(new Event('wind:resume'))}
 return <main className="ith wind-passage" ref={wrap} style={{backgroundImage:'url("'+poster+'")'}} data-leg={leg} data-still={stillFrame}>
   <audio ref={score} preload="auto" src={painting('voyage/aeolia/'+music[leg]+'.mp3')}/>
   <canvas ref={canvas} aria-label={place+'。'+cue} role="img"/>
   <header><span>{title}　·　{place}</span>
    <button onClick={()=>{quiet.current=!muted;mute(!muted);sound.on=muted;wake()}}>{muted?'開聲音':'靜音'}</button>
    {!stillFrame&&<button onClick={()=>{pausedRef.current=!paused;hold(!paused);wake()}}>{paused?'繼續':'暫停'}</button>}
   </header>
   <div className="ae-subtitle" ref={caption}>{cue}</div>
   <button className="wind-skip" ref={button} onClick={finish}>{stillFrame?'繼續前進':'略過動畫'}　›</button>
   <span ref={progress}/>
 </main>;
}
