import {sound} from '../../src/ui/sound.ts';
import {voyageInterval} from '../../src/ui/voyagePace.ts';
import {painting as resource} from '../../src/ui/lantern.ts';
import {playReel,seaContext} from '../../src/ui/harborReel.ts';
import {courtyardAudio} from './footfalls.js';
import {warmVoyage} from '../../src/ui/pwa.ts';
// The local file and the web app use the same boat, clocks and approach.
// The permanent overlay belongs to the document, not the active React view.
export function mountPassage(){
const shell=document.getElementById('landing'),game=document.getElementById('app');
const place=document.getElementById('landing-place'),skip=document.getElementById('walk-skip');
const screen=document.getElementById('landing-camera');
const cover=document.getElementById('landing-cover');
cover.style.backgroundImage='url("'+window.paintURL+'")';
const audio=new Audio();
const interval=voyageInterval();
audio.preload='none';
let steps,stopReel;
let quality=1,frames=0,spent=0,slowFrames=0,slowSpent=0;
let leg=0,next=0,at=0,playing=false,prev=null,scene,ready,generation=0;
function finish(){
 ++generation;
 stopReel?.();stopReel=null;
 steps?.close();steps=null;
 cancelAnimationFrame(next);audio.pause();playing=false;prev=null;
 shell.hidden=true;game.inert=false;
}
function show(t){
 const duration=leg===3?10.6:leg?13:23.43;
 const scale=quality*Math.min(devicePixelRatio,1.65,1680/Math.max(innerWidth,innerHeight));
 const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);

 if(t<13||leg){
  scene.draw(Math.min(13,t),w,h,0,0,false,null,leg);
  screen.style.opacity=leg?'1':String(1-scene.fade((t-12.57)/.43));
  shell.style.opacity=leg?String(1-scene.fade((t-duration+.72)/.72)):'1';
 }else{
  const {fadeIn,enter}=scene.walk(t-13,w,h);
  screen.style.opacity=String(fadeIn);
  shell.style.opacity=String(1-enter);
 }
 caption(t);
}
function caption(t){
 const returning=leg===3;
 const duration=returning?10.6:leg?13:23.43;
 if(t>=12.06&&steps)steps.update(t-13);
 place.textContent=returning?'歸航  ·  伊塔洛斯':leg?['','雲起  ·  簡晴的碼頭','細雨  ·  莫桐的船塢'][leg]:t<13?'伊塔洛斯  ·  晴':'霧港  ·  公會石階';
 place.style.opacity=t<2.65||t>13.5&&t<15.5?'1':'0';
 shell.classList.remove('preparing');
 screen.dataset.elapsed=t.toFixed(3);
 if(leg)audio.volume=Math.max(0,Math.min(1,(duration-t)/.85));
 if(t>=duration)finish();
}
function useReel(){
 if(shell.hidden||stopReel)return;
 cancelAnimationFrame(next);playing=false;
 const id=++generation;
 stopReel=playReel({
  canvas:screen,path:['sun','cloud','rain','return'][leg],start:at,
  frame(t){
   if(id!==generation)return;
   const duration=leg===3?10.6:leg?13:23.43;
   shell.style.opacity=String(Math.max(0,Math.min(1,(duration-t)/.64)));
   caption(t);
  },
  done:()=>{if(id===generation)finish()}
 });
}
function step(now){
 if(!playing||document.hidden)return;
 if(prev!==null){
  if(now-prev<interval){next=requestAnimationFrame(step);return}
  const real=(now-prev)/1000,dt=Math.min(.16,real);
  at+=dt;
  // From the first frame: a device drawing under 6 frames a second over 2.5 s
  // (one slow shader compile does not count) gets the pre-rendered reel.
  if(!location.hash.includes('record')){
   slowFrames++;slowSpent+=real;
   if(slowSpent>2.5){if(slowFrames/slowSpent<6){useReel();return}slowFrames=slowSpent=0}
  }
  // Change only the 3D buffer, in infrequent steps. Text stays at native resolution.
  // Measure wall-clock frames: the story clock is capped per frame, so it
  // cannot reveal a device that draws one frame every second or two.
  if(at>.7&&!location.hash.includes('record')){
   frames++;spent+=Math.min(1,real);
   if(spent>1.65){
    const fps=frames/spent;
    frames=spent=0;
    // Too slow for the live harbour even at the smallest buffer: switch to the
    // pre-rendered reel of the same camera path, so the opening keeps its length.
    if(fps<12&&quality<=.72){useReel();return}
    if(fps<26)quality=Math.max(.72,quality-.14);
    else if(fps>(interval?42:52)&&quality<1)quality=Math.min(1,quality+.07);
   }
  }
 }
 prev=now;
 try{show(at)}catch{useReel()}if(playing)next=requestAnimationFrame(step);
}
async function replay(start=0,weather=0){
 if(location.hash!=='#record')warmVoyage();
 leg=weather;frames=spent=slowFrames=slowSpent=0;screen.dataset.elapsed='0';
 const id=++generation;
 stopReel?.();stopReel=null;at=start;prev=null;
 cancelAnimationFrame(next);playing=false;audio.pause();
 steps?.close();steps=!leg&&location.hash!=='#record'?courtyardAudio():null;
 const view=leg&&resource('voyage/lantern/'+['','room-jian','room-tong','home'][leg]+'.webp');
 cover.style.backgroundImage='url("'+(view||window.paintURL)+'")';
 shell.classList.toggle('preparing',location.hash!=='#record');
 shell.hidden=false;game.inert=true;
 shell.style.opacity='1';screen.style.opacity='0';
 place.style.opacity='1';place.textContent=leg===3?'歸航  ·  伊塔洛斯':'霧港  ·  整備中';
 skip.focus();
 if(sound.on){audio.volume=1;audio.loop=leg===2;audio.src=leg===3?resource('voyage/silk/dawn.mp3'):leg===2?resource('voyage/drizzle.mp3'):window.soundURL;audio.currentTime=0;audio.play().catch(()=>{});}
 try{
  if(!seaContext(screen)){useReel();return}
  ready??=Promise.all([import('../marina-soft/scene.js'),import('./walk.js')]);
  const [{draw},{walk}]=await ready;
  if(id!==generation)return;
  scene={draw,walk,fade:x=>x<=0?0:x>=1?1:x*x*(3-2*x)};
  at=start;prev=null;
  if(location.hash==='#record'){skip.hidden=true;place.hidden=true;window.sampleWalk=t=>show(13+t);return}
  playing=true;
  next=requestAnimationFrame(step);
 }catch{if(id===generation)useReel()}
}
skip.onclick=finish;
screen.addEventListener('webglcontextlost',useReel);
document.addEventListener('visibilitychange',()=>{
 if(shell.hidden)return;
 prev=null;cancelAnimationFrame(next);
 if(document.hidden){audio.pause();steps?.mute()}
 else{
  if(!audio.ended&&audio.src&&sound.on)audio.play().catch(()=>{});
  if(playing)next=requestAnimationFrame(step);
 }
});
if(location.hash==='#record')replay(13);
return replay;
}
