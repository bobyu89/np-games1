// Ported from prototypes/harbor/voyage/tour.js and tour.html.
import { useLayoutEffect, useRef } from 'react';
import './arrival.css';

import {useState} from 'react';
import {playReel,seaContext} from './harborReel.ts';
import {sound,still} from './sound.ts';
import {voyageInterval} from './voyagePace.ts';
type ArrivalProps={leg?:number;flashes?:boolean;done:()=>void;asset:(url:string)=>string};
export function Arrival({done,asset,leg=0,flashes=true}:ArrivalProps){
 const duration=[11.7,5.8,6,8][leg];
 const backdrop=asset('voyage/'+['clear','cloud','mist','night'][leg]+'.webp');
 const title=['晴空，航向霧港','雲起，前往簡晴所在的碼頭','細雨，前往莫桐所在的船塢','雷雨，駛向金絲繭室'][leg];
 const canvas=useRef<HTMLCanvasElement>(null);
 const complete=useRef(done);
 complete.current=done;
 const [fallback,setFallback]=useState(false);
 useLayoutEffect(()=>{
  if(fallback){
   if(!leg)return;
   if(leg===3&&canvas.current&&!still()){
    const screen=canvas.current;
    const offset=Number(screen.dataset.elapsed)||0;
    const ambience=sound.on?new Audio(asset('voyage/rain.mp3')):null;
    const listen=()=>{
     if(document.hidden)ambience?.pause();
     else if(ambience)void ambience.play().catch(()=>{});
    };
    if(ambience)ambience.currentTime=offset;
    listen();
    document.addEventListener('visibilitychange',listen);
    const stopReel=playReel({canvas:screen,path:'storm',start:offset,frame:t=>{
     const alpha=Math.max(0,Math.min(1,(duration-t)/.55));
     if(ambience)ambience.volume=alpha;
     if(screen.parentElement)screen.parentElement.style.opacity=String(alpha);
    },done:()=>complete.current()});
    return ()=>{ambience?.pause();stopReel();document.removeEventListener('visibilitychange',listen)};
   }
   const auto=window.setTimeout(()=>complete.current(),duration*1000);
   return ()=>clearTimeout(auto);
  }
  const abort=new AbortController();
  const screen=canvas.current!;
  if(leg===3&&!seaContext(screen)){setFallback(true);return}
  const track=sound.on?new Audio(asset('voyage/'+['arrival','arrival','drizzle','rain'][leg]+'.mp3')):null;
  const play=()=>{if(track)void track.play().catch(()=>{});};
  const interval=voyageInterval();
  let stop=false,id=0,previous=0,time=0,frames=0,spent=0;
  let scene:ReturnType<typeof import('./harbor3d.js').arrivalScene>|undefined;
  const fail=()=>{if(!stop)setFallback(true)};
  const hide=()=>{previous=0;if(document.hidden)track?.pause();else if(scene)play()};
  const timer=window.setTimeout(fail,5500);
  screen.addEventListener('webglcontextlost',fail);
  document.addEventListener('visibilitychange',hide);
  function tick(now:number){
   if(stop||!scene)return;
   if(!document.hidden&&(!previous||now-previous>=interval)){
    if(previous){
     // Wall-clock rate: a device drawing under 6 frames a second uses the fallback.
     frames++;spent+=Math.min(1000,now-previous)/1000;
     if(spent>2){if(frames/spent<6){fail();return}frames=spent=0}
    }
    time+=previous?Math.min(180,now-previous)/1000:0;previous=now;
    try{scene.draw(time,screen.clientWidth,screen.clientHeight)}catch{fail();return}
    screen.dataset.elapsed=time.toFixed(2);
    screen.style.opacity=String(Math.min(1,(duration-time)/.55));
    if(track)track.volume=Math.max(0,Math.min(1,(duration-time)/.55));
    if(time>=duration){complete.current();return}
   }
   id=requestAnimationFrame(tick);
  }
  import('./crossing.js').then(m=>m.crossing(screen,asset,leg,false,flashes&&!still(),abort.signal)).then(value=>{
    if(stop||!value){value?.dispose();return}
    clearTimeout(timer);
    scene=value;
    if(!document.hidden)play();
    screen.parentElement!.style.background='transparent';
    id=requestAnimationFrame(tick);
  }).catch(fail);
  return ()=>{
   stop=true;abort.abort();track?.pause();clearTimeout(timer);cancelAnimationFrame(id);
   document.removeEventListener('visibilitychange',hide);
   screen.removeEventListener('webglcontextlost',fail);scene?.dispose();
  };
 },[asset,fallback,leg,duration,flashes]);
 if(fallback&&!leg)return <PaintedArrival done={done} asset={asset}/>;
 return <div id="passage" role="dialog" aria-label={title} style={{background:'center / cover url("'+backdrop+'")'}}>
   <canvas ref={canvas} id="harbor3d" style={{width:'100%',height:'100%',position:'absolute',inset:0}}/>
   <span className="weather-title">{title}</span>
   <button id="skip" autoFocus onClick={done}>略過動畫</button>
 </div>
}

function PaintedArrival({done,asset}:ArrivalProps) {
 const root=useRef<HTMLDivElement>(null);
 const complete=useRef(done);
 complete.current=done;
 useLayoutEffect(()=>{
 const passage=root.current!;
 const el=(id:string)=>passage.querySelector<HTMLElement>('#'+id)!;
 const clip=passage.querySelector('video')!, title=el('filmTitle');
 const leaves=Array.from(passage.querySelectorAll<HTMLElement>('.leaf'));
 const petals=Array.from(passage.querySelectorAll<HTMLElement>('#petals i'));
 el('house').style.setProperty('--quay','url('+asset('voyage/quay.webp')+')');
 el('pier').style.setProperty('--wood','url('+asset('voyage/door.webp')+')');
 const smooth=(v:number,from:number,to:number)=>{
  const x=Math.min(1,Math.max(0,(v-from)/(to-from)))
  return x*x*(3-2*x)
 }
 // Use the video clock until the travelling pier post has occluded the ship.
 function compose(t:number){
  const pan=smooth(t,-.5,4.9),wipe=smooth(t,2.92,4.44)
  const open=smooth(t,6.32,8.36)
  clip.style.objectPosition=(7+pan*77)+'% '+(innerWidth>innerHeight?'72%':'52%')
  clip.style.transform='scale('+(1.095-.095*pan)+')'
  clip.style.visibility=wipe===1?'hidden':'visible'
  title.style.opacity=String(smooth(t,.16,1)*(1-smooth(t,2.4,3.05)))
  title.style.transform='translateY('+(14-20*smooth(t,0,3))+ 'px)'
  const edge=106-143*wipe
  el('pier').style.transform='translateX('+edge/.28+'%)'
  const walk=el('walk')
  walk.style.clipPath=wipe===1?'none':'inset(0 0 0 '+Math.max(0,edge+13)+'%)'
  const width=innerWidth,height=innerHeight
  const far=Math.max(width/392,height/582),near=Math.max(width/101,height/191)
  const steps=smooth(t,3.48,6.95)
  const progress=.78*steps+.22*smooth(t,6.34,8.58)
  // Camera distance to the facade. Each step alternates lateral weight.
  const zoom=far/(1-progress*(1-far/near))
  const gait=Math.sin(steps*Math.PI)
  const dockOffset=width>height?Math.min(height*.54,far*292-height*.5)*(1-smooth(t,3.95,5.95)):0
  el('house').style.transform='translate('+(gait*4*Math.sin(t*6))+'px,'+(gait*3*Math.cos(t*12)-dockOffset)+'px) scale('+zoom+')'
  el('lamp').style.opacity=String(.73+.15*Math.sin(t*7)+.09*Math.sin(t*21))
  petals.forEach((p,i)=>{
   const z=(i*.371+steps*.4)%1,age=(i*.33+t*.31)%1
   p.style.opacity=String(Math.sin(Math.PI*age)*(1-open)*.94)
   p.style.transform='translate('+(width*(.56-age*.98)+28*Math.sin(i*31+t*4))+'px,'+(height*(age-.58)+110*Math.cos(i*4))+'px) rotate('+(i+t*4)+'rad) scale('+(1+z*1.6)+','+Math.cos(i+5*t)+')'
  })
  leaves.forEach((d,i)=>{
   const angle=smooth(t,6.28+i*.13,8.19+i*.13)
   d.style.transform='rotateY('+((i?1:-1)*95*angle)+'deg)'
   d.style.setProperty('--shade',String(.1+.64*angle))
  })
  walk.style.visibility=t>=8.62?'hidden':'visible'
  passage.style.background='rgba(25,13,6,'+(1-smooth(t,6.32,8.4))+')'
  el('skip').style.opacity=String(1-smooth(t,7.42,8.1))
 }
 let frame=0, elapsed=0, previous=0, fallback=false, disposed=false;
 const play=()=>{void clip.play().catch(()=>{fallback=true;});};
 const visibility=()=>{previous=0;lastProgress=performance.now();if(document.hidden)clip.pause();else if(elapsed<4.05)play()};
 function tick(now:number){
   if(disposed)return;
   if(!document.hidden){
     if(clip.currentTime!==lastTime){lastTime=clip.currentTime;lastProgress=now;}
     if(clip.error||now-lastProgress>4500)fallback=true;
     if(elapsed<4.05&&!fallback&&!clip.ended)elapsed=clip.currentTime;
     else elapsed+=previous?Math.min(80,now-previous)/1000:0;
     previous=now;
     compose(elapsed);
     if(elapsed>=8.9){complete.current();return;}
   }
   frame=requestAnimationFrame(tick);
 }
 let lastProgress=performance.now(),lastTime=0;
 document.addEventListener('visibilitychange',visibility);
 compose(0);play();frame=requestAnimationFrame(tick);el('skip').focus({preventScroll:true});
 return ()=>{disposed=true;cancelAnimationFrame(frame);clip.pause();document.removeEventListener('visibilitychange',visibility);};
 },[asset]);
 return <div ref={root} id="passage" role="dialog" aria-label="第一幕，航向霧港">
   <div id="film"><video muted playsInline preload="auto" src={asset('voyage/crossing.mp4')} poster={asset('voyage/sea.webp')}/>
   <div id="walk"><div id="house"><div id="wall"/><div id="lamp"/><div id="doors"><div className="leaf"/><div className="leaf starboard"/></div></div>
   <div id="petals">{Array.from({length:14},(_,i)=><i key={i}/>)}</div></div><div id="pier"><i/></div>
   <div id="filmTitle">起　·　霧港碼頭</div></div><button id="skip" onClick={done}>略過動畫</button>
 </div>
}
