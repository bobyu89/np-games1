import {draw} from './scene.js';
const $=s=>document.querySelector(s),hint=$('#hint'),bar=$('nav'),canvas=$('canvas');
const capture=location.search.includes('capture');
if(capture){
 hint.hidden=true;window.renderGale=t=>draw(t,innerWidth,innerHeight,0,0,location.search.includes("air"));window.renderGale(0);
}else{
 const sound=new Audio(window.soundURL||'../sunrise/breeze.mp3');
 const start=$('#start'),range=$('input'),clock=$('time'),mute=$('#audio'),full=$('#full');
 let aerial=false,t=0,run=false,offset=0,pointer=null,lx=0,ly=0,timer,frame;
 function show(){
  bar.classList.remove('hide');clearTimeout(timer);
  if(run)timer=setTimeout(()=>bar.classList.add('hide'),1550);
 }
 function render(){
  const d=Math.min(devicePixelRatio,1.75,1920/Math.max(innerWidth,innerHeight));
  draw(t,Math.round(innerWidth*d),Math.round(innerHeight*d),lx,ly,aerial);
  range.value=t;clock.textContent=Math.floor(t)+' / 13';
 }
 function stop(){
  run=false;cancelAnimationFrame(frame);sound.pause();start.textContent=t>=13?'再出航':'繼續';show();
 }
 function step(){
  if(!run)return;
  t=Math.min(13,(performance.now()-offset)/1000);
  render();if(t>=13)stop();else frame=requestAnimationFrame(step);
 }
 function play(){
  if(run){stop();return}
  if(t>=13)t=0;
  sound.currentTime=t;sound.play().catch(()=>{mute.textContent='無聲'});
  offset=performance.now()-t*1000;run=true;hint.hidden=true;start.textContent='暫停';show();step();
 }
 canvas.onpointerdown=e=>{
  pointer=[e.clientX,e.clientY,lx,ly];canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(!pointer)return;
  const bound=x=>Math.max(-1,Math.min(1,x));
  lx=bound(pointer[2]+(pointer[0]-e.clientX)/innerWidth*3);
  ly=bound(pointer[3]+(e.clientY-pointer[1])/innerHeight*2);
  hint.hidden=true;if(!run)render();
 };
 canvas.onpointerup=e=>{
  if(pointer&&Math.hypot(pointer[0]-e.clientX,pointer[1]-e.clientY)<5){
   play();
  }
  pointer=null;
 };
 canvas.onpointercancel=()=>pointer=null;
 canvas.ondblclick=()=>{lx=ly=0;render()};
 range.oninput=()=>{t=+range.value;stop();hint.hidden=true;render()};
 start.onclick=play;
 $('#view').onclick=()=>{aerial=!aerial;lx=ly=0;$('#view').textContent=aerial?'船上':'俯看';hint.hidden=true;render();show()};
 mute.onclick=()=>{sound.muted=!sound.muted;mute.textContent=sound.muted?'開聲':'靜音';show()};
 full.hidden=!document.fullscreenEnabled;
 full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
 window.onkeydown=e=>{
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();play()}
  if(e.key==='Home'){lx=ly=0;render()}
 };
 window.onresize=render;
 document.onvisibilitychange=()=>{if(document.hidden&&run)stop()};
 hint.textContent='雙島晴航　·　拖曳看景';bar.hidden=false;render();
}
