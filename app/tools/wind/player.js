// Film, timecode and frame data are packed by salon.mjs.
(()=>{
 const find=s=>document.querySelector(s);
 const video=find('#theatre video'),still=find('.still'),list=find('#list');
 const tabs=Array.from(find('#editions').children);
 const inspect=find('#inspect'),modal=find('#lightbox'),zoomed=find('#lightbox img');
 const [back,nextImage,exit]=modal.querySelectorAll('button');
 const resume=find('#resume'),notice=find('#notice');
 const caption=find('#caption em'),counter=find('#caption span');
 const positions=[0,0];
 let mode=-1,index=-1,frame=0,source=-1,seek=null;
 const msg=text=>{notice.textContent=text;notice.hidden=!text};
 const failure=()=>{
  if(mode===2)return;
  msg('影片無法播放。請確認已完整解壓縮，並把 MP4 與觀映室放在同一層。也可以先看畫格。');
 };
 function focusOn(n,scroll=true){
  if(n===index||n<0||n>=list.children.length)return;
  const prev=list.children[index],next=list.children[n];
  prev?.removeAttribute('aria-current');next.setAttribute('aria-current','true');
  index=n;
  counter.textContent=(index+1)+' ／ '+list.children.length;
  if(scroll){
   const a=next.getBoundingClientRect(),b=list.getBoundingClientRect();
   if(a.top<b.top||a.bottom>b.bottom)list.scrollTop+=a.top-b.top-(b.height-a.height)/2;
  }
 }
 function showTime(){
  if(mode===2||mode<0)return;
  const t=seek??video.currentTime;
  const parts=cuts.films[mode].parts;
  let n=0;
  while(n+1<parts.length&&parts[n+1].t<=t+.015)n++;
  focusOn(n);
 }
 function applySeek(){
  if(mode!==2&&video.readyState>=1&&seek!==null){
   const t=seek;seek=null;
   if(t>0||video.currentTime>0)video.currentTime=t;
  }
 }
 function cue(t,start){
  seek=t;applySeek();showTime();
  if(!start)return;
  const active=mode;
  video.play()?.catch(e=>{
    if(e.name==='AbortError'||mode!==active)return;
    if(e.name==='NotAllowedError')msg('請點影片中的播放鍵繼續。');
    else failure();
  });
 }
 function showStill(n){
  frame=n;
  const item=cuts.images[n];
  still.src=item.src;
  still.alt=item.caption+'　'+item.part;
  focusOn(n);
  caption.textContent=item.part+' · '+item.caption;
 }
 function switchTo(next,t){
  if(next===mode&&t===undefined)return;
  if(mode===0||mode===1){
   positions[mode]=seek??(video.ended?0:video.currentTime);
   video.pause();
  }
  mode=next;index=-1;seek=null;
  msg('');
  const gallery=mode===2;
  video.hidden=gallery;inspect.hidden=resume.hidden=!gallery;
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(next===i)));
  list.classList.toggle('tiles',gallery);
  list.setAttribute('aria-label',gallery?'選一張畫格':'從這一段開始');
  const items=gallery?cuts.images:cuts.films[mode].parts;
  const buttons=items.map((item,i)=>{
   const btn=document.createElement('button'),span=document.createElement('span'),time=document.createElement('time');
   btn.type='button';span.textContent=item.caption;time.textContent=item.stamp;
   if(gallery){
    const image=document.createElement('img');image.alt='';image.src=item.src;image.draggable=false;
    btn.append(image);
   }
   btn.append(time,span);
   btn.addEventListener('click',()=>{
    if(gallery)showStill(i);
    else cue(item.t,true);
   });
   return btn;
  });
  list.replaceChildren(...buttons);
  list.scrollTop=0;
  if(gallery){showStill(frame);return}
  caption.textContent=next===0?'選一段看精華':'選一段看完整操作';
  if(source!==mode||video.error){
   video.src=cuts.films[mode].file;source=mode;
  }
  cue(t??positions[mode],t!==undefined);
 }
 function enlarge(n){
  if(n<0||n>=cuts.images.length)return;
  showStill(n);
  zoomed.src=still.src;zoomed.alt=still.alt;
  back.disabled=n===0;nextImage.disabled=n===cuts.images.length-1;
  modal.querySelector('small').textContent=cuts.images[n].caption;
 }
 inspect.addEventListener('click',()=>{
  enlarge(frame);
  if(modal.showModal)modal.showModal();else modal.setAttribute('open','');
 });
 back.addEventListener('click',()=>enlarge(frame-1));
 nextImage.addEventListener('click',()=>enlarge(frame+1));
 exit.addEventListener('click',()=>modal.close?modal.close():modal.removeAttribute('open'));
 let down=null;
 zoomed.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY]:null});
 zoomed.addEventListener('pointercancel',()=>{down=null});
 zoomed.addEventListener('pointerup',e=>{
   if(!down)return;
   const delta=e.clientX-down[0];
   if(Math.abs(delta)>50&&Math.abs(delta)>Math.abs(e.clientY-down[1])*1.5)enlarge(frame-Math.sign(delta));
   down=null;
 });
 modal.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft')enlarge(frame-1);
   if(e.key==='ArrowRight')enlarge(frame+1);
 });
 tabs.forEach((btn,i)=>btn.addEventListener('click',()=>switchTo(i)));
 resume.addEventListener('click',()=>{
  switchTo(1,cuts.images[frame].t);
  video.focus({preventScroll:true});
 });
 video.addEventListener('timeupdate',showTime);
 video.addEventListener('loadedmetadata',applySeek);
 video.addEventListener('error',failure);
 video.addEventListener('playing',()=>msg(''));
 switchTo(0);
})();
