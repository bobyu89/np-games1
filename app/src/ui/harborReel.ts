// Alternate decoder for the very same camera paths. Only used if WebGL2 is
// unavailable, or a context disappears in the middle of a journey.
import {painting} from './lantern.ts';
import {webglSurface} from './webglSurface.js';

export function seaContext(canvas:HTMLCanvasElement){
 try{
  const gl=webglSurface(canvas).canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  return !!gl&&!gl.isContextLost();
 }catch{return false}
}

export type Crossing='sun'|'cloud'|'rain'|'return'|'storm';
type Reel={canvas:HTMLCanvasElement;path:Crossing;start:number;
 frame:(elapsed:number)=>void;done:()=>void};
export function playReel({canvas,path,start,frame,done}:Reel){
 const video=document.createElement('video');
 video.className='harbor-reel';
 video.muted=true;video.playsInline=true;video.preload='auto';
 video.setAttribute('aria-hidden','true');
 video.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0';
 canvas.after(video);
 canvas.style.opacity='0';
 const shape=innerHeight>innerWidth?'tall':'wide';
 const key='voyage/harbor/'+path+'-'+shape+'.mp4';
 const resource=painting(key);
 // Older individual practice files have no coast reels.
 const embeddedOnly=location.protocol==='file:'&&resource===key;
 let closed=false,draw=0,prior=-1,changed=performance.now();
 function stop(){
  if(closed)return;
  closed=true;
  cancelAnimationFrame(draw);
  document.removeEventListener('visibilitychange',resume);
  video.pause();video.removeAttribute('src');video.load();video.remove();
 }
 function finish(){
  if(!closed){stop();done()}
 }
 function tick(now:number){
  if(closed||document.hidden)return;
  if(video.readyState>=2&&!video.seeking&&video.currentTime+0.1>=start){
   if(prior!==video.currentTime){prior=video.currentTime;changed=now}
   video.style.opacity='1';
   canvas.dataset.elapsed=video.currentTime.toFixed(3);
   frame(video.currentTime);
  }
  if(video.ended||now-changed>4200){finish();return}
  if(!closed)draw=requestAnimationFrame(tick);
 }
 function resume(){
  cancelAnimationFrame(draw);
  if(document.hidden){video.pause();return}
  changed=performance.now();
  void video.play().catch(()=>{if(!closed&&!document.hidden)finish()});
  draw=requestAnimationFrame(tick);
 }
 video.addEventListener('ended',finish,{once:true});
 video.addEventListener('error',finish,{once:true});
 if(embeddedOnly){queueMicrotask(finish);return stop}
 // Chromium can clamp an early seek to zero while the cached movie is
 // still loading its index. Seek once the real time range is available.
 if(start>0)video.addEventListener('loadedmetadata',()=>{
  if(!closed)video.currentTime=Math.min(start,Math.max(0,video.duration-.05));
 },{once:true});
 video.src=resource;
 document.addEventListener('visibilitychange',resume);
 resume();
 return stop;
}
