import {reveal} from './rise.js';
import {apparition} from './shadows.js';
import {aboard} from './friends.js';
import {home,lengths} from './notes.js';
import {fade,clamp,light} from './paint.js';
import {cue,wash} from './sound.js';

const {chart,images}=storyBook;
const $=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const state=(el,on)=>el.setAttribute('aria-pressed',String(on));
const label=(el,v)=>{el.setAttribute('aria-label',v);el.title=v};
const view=$('#view'),g=view.getContext('2d',{alpha:false});
const old=document.createElement('canvas');
const before=old.getContext('2d',{alpha:false});
const low=matchMedia('(prefers-reduced-motion:reduce)');
const stages=all('nav button');
const stage=$('#illustration'),scene=$('.scene'),shelf=$('#islands');
const play='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 4L20 12 7 20z"/></svg>';
const pause='<svg viewBox="0 0 24 24"><path stroke-width="3.4" d="M9 5V19M15 5V19"/></svg>';
let idx=0,step=0,t=0,clock=0,paused=low.matches,still=low.matches,sequence=false,immersive=false;
// Input follows the most recent request, even if its pictures have not
// decoded yet. The canvas keeps displaying the last complete spread.
let wanted={island:0,scene:0};
let showing=false,loading=false,live=false,ticket=0,previous=0,raf=0,transition=0;
let sound=false,ac,active=[],timer,movedAt=0,down;
const hot=new Map();
let im={},revealShot=null;
const picture=(key)=>{
 if(!hot.has(key)){
  const img=new Image();
  img.src=images[key];
  hot.set(key,img.decode().then(()=>img));
 }
 return hot.get(key);
};
function collect(n){
 const {key}=chart[n];
 return [key+0,key+1,key,home[key].scene,'lamp','props'];
}
function warm(){
 const keep=new Set([idx,(idx+1)%12,(idx+11)%12].flatMap(collect));
 for(const k of hot.keys())if(!keep.has(k))hot.delete(k);
 for(const k of collect((idx+1)%12))picture(k).catch(()=>hot.delete(k));
}
function hush(){
 for(const voice of active)voice.stop();
 active=[];
}
function call(){
 if(!sound||paused||!ac||document.hidden||!live)return;
 active=active.filter(a=>a.end>ac.currentTime);
 active.push(cue(ac,idx,step,ac.currentTime+.016,t));
}
function voice(){
 state($('#sound'),sound);
 label($('#sound'),sound?'關閉環境音':'開啟環境音');
}
function audio(){
 if(sound){sound=false;hush();ac?.suspend()}
 else {
  try{
   if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();wash(ac)}
   sound=true;
   if(!paused)ac.resume().then(()=>{if(!paused&&sound)call()}).catch(()=>{sound=false;voice()});
   else ac.suspend();
  }catch{sound=false}
 }
 voice();
}
function progress(){
 const p=sequence?clamp(t/lengths(idx)[step]):1;
 const r=stages[step];
 r.style.setProperty('--progress',String(p));
}
function buttons(){
 for(const b of [$('#play'),$('#motion')]){
  b.innerHTML=paused?play:pause;label(b,paused?'播放動畫':'暫停動畫');
 }
 state($('#run'),sequence);state($('#reel'),sequence);
 $('#reel').textContent=sequence?'停播':'連播';
 label($('#reel'),sequence?'停止連播':'從這一島開始連播');
 $('#run span').textContent=sequence?'停播':'連播';
 label($('#run'),sequence?'停止連播':'從這一島開始連播');
}
function update(){
 const entry=chart[idx],post=home[entry.key];
 const first=['走近巢穴','解開咒語',post.action][step];
 label(stage,immersive?'顯示或隱藏控制列':first);
 $('#act').textContent=first;
 $('#name').textContent=step===0?entry.lair:entry.boss;
 $('#place').textContent=step===0?entry.island:step===1?entry.lair:post.title;
 $('#words').textContent=[entry.quiet,entry.enter,post.line][step];
 view.setAttribute('aria-label',[entry.island,entry.lair,step===0?'':entry.boss,$('#words').textContent].join(' '));
 $('#count').textContent=entry.no+' / 12';
 stages.forEach((b,i)=>{state(b,i===step);b.style.setProperty('--progress','0')});
 Array.from(shelf.children).forEach((b,i)=>state(b,i===idx));
 buttons();progress();
 view.dataset.key=entry.key;
 view.dataset.step=String(step);
}
function size(){
 const width=stage.getBoundingClientRect().width;
 const w=16*Math.ceil(Math.min(1600,Math.max(640,width*(devicePixelRatio||1)))/16);
 if(w!==view.width){view.width=w;view.height=w*9/16;transition=0}
}
function paint(){
 if(!live)return;
 const {key}=chart[idx];
 const time=still?.74:clock;
 // Static exposures use each companion's most descriptive held pose.
 const v=still?(step<2?1.62:[3.91,1.91,2.79,3.13,1.23,3.26,1.91,2.48,3.42,2.72,2.55,3.39][idx]):t;
 g.setTransform(view.width/1200,0,0,view.height/675,0,0);
 g.imageSmoothingQuality='high';
 if(step===2)aboard(g,im,key,v,time);
 else{
  g.drawImage(im[key+step],0,0,1200,675);
  apparition(g,idx,step,v,time);
 }
 if(transition>0){
  const p=fade(0,transition,t);
  if(revealShot&&p<1){revealShot(g,old,t)}else if(p<1){
   g.globalAlpha=1-p;g.drawImage(old,0,0,1200,675);g.globalAlpha=1;
   if(step===2)light(g,630,331,842,.33*Math.sin(Math.PI*p),'#ffda8c');
  }else {transition=0;revealShot=null}
 }
}
function tick(now){
 raf=0;
 if(document.hidden||paused||loading||!live)return;
 const dt=previous?Math.min(.14,(now-previous)*.001):0;
 previous=now;t+=dt;clock+=dt;
 if(sequence&&t>=lengths(idx)[step]){
  if(step!==2||idx!==11){
   void show(step===2?idx+1:idx,(step+1)%3,true);
   return;
  }
  sequence=false;buttons();progress();
 }
 if(sequence)progress();
 paint();animate();
}
function animate(){
 if(!raf&&!paused&&!loading&&!document.hidden&&live)raf=requestAnimationFrame(tick);
}
function manual(){
 sequence=false;hush();buttons();
}
async function show(n,s,automatic=false){
 const seq=++ticket;
 n=(n+chart.length)%chart.length;
 wanted={island:n,scene:s};
 if(!automatic)manual();
 const changed=idx!==n||step!==s;
 revealShot=null;
 loading=true;
 if(live&&changed&&!paused){
  old.width=view.width;old.height=view.height;before.drawImage(view,0,0);
  if(n===idx&&step===0&&s===1)revealShot=reveal(n);
  transition=revealShot ? .94 : n!==idx ? .46 : s===2 ? .57 : .41;
 }else transition=0;
 const keys=collect(n);
 let entries;
 try{
  entries=await Promise.all(keys.map(async key=>[key,await picture(key)]));
 }catch{
  if(seq===ticket){
   $('#loading').hidden=false;$('#loading').textContent='有一頁沒能打開。請重新開啟圖鑑。';
   wanted={island:idx,scene:step};loading=false;
  }
  return;
 }
 if(seq!==ticket)return;
 im=Object.fromEntries(entries);
 idx=n;step=s;t=0;previous=0;
 live=true;loading=false;
 $('#loading').hidden=true;
 update();paint();call();animate();
 warm();
}
function stopMotion(){
 if(paused&&still){still=false;t=0}
 paused=!paused;previous=0;
 if(paused){hush();ac?.suspend()}else {if(sound)ac.resume();call();animate()}
 buttons();
}
function auto(){
 if(sequence){sequence=false;buttons();progress();return}
 paused=false;still=false;sequence=true;if(sound)ac.resume();
 void show(wanted.island,0,true);
}
function go(){void show(wanted.island,Math.min(wanted.scene+1,2))}
function move(d){void show(wanted.island+d,wanted.scene)}
function controls(open=true){
 clearTimeout(timer);
 showing=open&&immersive;
 scene.classList.toggle('shown',showing);
 if(showing)timer=setTimeout(()=>controls(false),2220);
}
function focusPicture(on=!immersive){
 immersive=on;
 document.body.classList.toggle('focus',on);
 state($('#expand'),on);
 label($('#expand'),on?'回到圖鑑':'放大畫面');
 label(stage,on?'顯示或隱藏控制列':$('#act').textContent);
 controls(on);size();paint();
 if(on)stage.focus({preventScroll:true});
 else $('#expand').focus({preventScroll:true});
}
document.documentElement.style.setProperty('--night','url("'+images.rail+'")');
for(const [i,{key,island,no}] of chart.entries()){
 const b=document.createElement('button');
 b.innerHTML='<span class="port"><span class="num">'+no+'</span></span><span class="isleName">'+island+'</span>';
 b.firstElementChild.style.backgroundImage='url("'+images[key+'0']+'")';
 label(b,no+' '+island);
 b.addEventListener('click',()=>void show(i,wanted.scene));
 shelf.append(b);
}
for(const [i,b] of stages.entries())b.onclick=()=>void show(wanted.island,i);
$('#prev').onclick=$('#back').onclick=()=>move(-1);
$('#next').onclick=$('#forward').onclick=()=>move(1);
$('#act').onclick=go;
$('#play').onclick=$('#motion').onclick=stopMotion;
$('#expand').onclick=()=>focusPicture();
$('#leave').onclick=()=>focusPicture(false);
$('#sound').onclick=audio;
$('#replay').onclick=()=>{if(!still){paused=false;if(sound)ac.resume()}void show(wanted.island,0)};
$('#run').onclick=auto;
$('#reel').onclick=()=>{
 auto();
 stage.focus({preventScroll:true});
 controls(false);
};
stage.addEventListener('pointerdown',e=>{if(e.isPrimary)down=[e.clientX,e.clientY,e.pointerId]});
stage.addEventListener('pointercancel',()=>{down=null});
stage.addEventListener('pointerup',e=>{
 if(!down||down[2]!==e.pointerId)return;
 const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
 if(Math.abs(dx)>48&&Math.abs(dx)>1.4*Math.abs(dy)){
  movedAt=performance.now();move(dx<0?1:-1);
 }
});
stage.onclick=e=>{
 if(e.detail&&movedAt&&performance.now()-movedAt<340)return;
 if(immersive){controls(!showing);return}
 go();
};
scene.addEventListener('pointermove',e=>{if(immersive&&e.pointerType==='mouse')controls()});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'&&immersive)focusPicture(false);
 else if(e.key==='ArrowLeft')move(-1);
 else if(e.key==='ArrowRight')move(1);
 else if(e.key==='ArrowDown')void show(wanted.island,(wanted.scene+1)%3);
 else if(e.key==='ArrowUp')void show(wanted.island,(wanted.scene+2)%3);
 else if(e.key===' '&&(!e.target.closest('button')||e.target===stage))stopMotion();
 else if(e.key==='f'||e.key==='F')focusPicture();
 else if(e.key==='a'||e.key==='A'){auto();if(immersive)controls(false)}
 else return;
 e.preventDefault();
});
document.addEventListener('visibilitychange',()=>{
 previous=0;
 if(document.hidden){
  cancelAnimationFrame(raf);raf=0;
  if(sound)ac?.suspend();
 }else{if(sound&&!paused)ac?.resume();animate()}
});
low.addEventListener('change',()=>{
 if(low.matches){still=true;paused=true;transition=0;ac?.suspend();manual();progress();paint()}
});
new ResizeObserver(()=>{size();paint()}).observe(scene);
size();voice();void show(0,0);
