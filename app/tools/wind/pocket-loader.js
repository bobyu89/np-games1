// Keep the ordinary HTML playtest independent of the optional web export.
// An offline installation failure must not disable online play.
(()=>{
 const {chapter,weight}=__PAGE__;
 const boot=document.querySelector('#harbor-boot');
 const line=boot.querySelector('span');
 const note=boot.querySelector('small');
 const bypass=document.createElement('button');
 const swURL=new URL('sw.js',location.href).href;
 let started=false,waiting;
 const fail=()=>{
  line.textContent='這次沒有載入完成';
  note.textContent='先連上網路再試一次，已經寫下的手記會留在瀏覽器裡。';
  note.style.animation='none';bypass.textContent='重新開啟';
  bypass.hidden=false;bypass.onclick=()=>location.reload();
 };
 function start(saved){
  if(started)return;
  started=true;clearTimeout(waiting);bypass.hidden=true;
  line.textContent=saved?'離線內容已備妥':'正在展開海圖';
  note.textContent=saved?'正在翻開航海日誌':'這次需要網路。請讓頁面保持開啟，等海圖出現。';
  note.style.animation='none';
  const game=document.createElement('script');
  game.type='module';game.src=chapter;game.onerror=fail;document.body.append(game);
 }
 boot.append(bypass);
 bypass.textContent='先連線玩';bypass.hidden=true;bypass.onclick=()=>start(false);
 if(location.protocol==='file:'){
  line.textContent='這是網站安裝包';
  note.textContent='想直接玩，請開啟手機試玩包裡的「歸航記-08-隨身巡診.html」。';
  note.style.animation='none';return;
 }
 let sw;
 try{if(window.isSecureContext)sw=navigator.serviceWorker}catch{}
 if(!sw||!sw.register){start(false);return}
 const ownsPage=()=>sw.controller?.scriptURL===swURL;
 if(ownsPage())start(true);
 else{
  line.textContent='正在準備離線巡診';
  note.textContent='首次下載約 '+weight+' MB。請等海圖出現。';note.style.animation='none';
  sw.addEventListener('message',({data})=>{
    if(started||data?.edition!==chapter)return;
    line.textContent='正在準備離線巡診　'+data.progress+'%';
  });
  sw.addEventListener('controllerchange',()=>{if(ownsPage())start(true)});
  waiting=setTimeout(()=>{bypass.hidden=false},15000);
 }
 Promise.resolve().then(()=>sw.register('sw.js',{scope:'./',updateViaCache:'none'})).then(reg=>{
  if(started)return;
  if(ownsPage()){start(true);return}
  const pending=reg.installing||reg.waiting;
  if(!pending){start(false);return}
  function check(){
   if(pending.state==='redundant')start(false);
   if(pending.state==='activated')start(ownsPage());
  }
  pending.addEventListener('statechange',check);check();
 }).catch(()=>start(false));
})();
