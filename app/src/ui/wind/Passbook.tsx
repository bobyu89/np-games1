import {useLayoutEffect,useRef,useState} from 'react';
import {limit,openPassport,pack,restore,type Passport} from './passport.ts';
import {sfx} from '../sound.ts';

function why(e:unknown,solo:boolean){
 if(e instanceof Error){
   if(e.message==='edition')return solo?'這是群島主線的存檔，請在「隨身巡診」開啟。':'這是獨立試玩的存檔，請在「風的方向」開啟。';
   if(e.message==='size')return '這份檔案太大，請確認選到航程存檔。';
   if(e.message==='empty')return '尚未留下航程。開始巡診後再來取存檔吧。';
   if(e.name==='SecurityError')return '瀏覽器不允許存取進度，請保留目前的頁面。';
 }
 return '這份航程不完整，或屬於其他版本。你的進度沒有更動。';
}
export function Passbook({storageKey,solo,restored,close}:{
 storageKey:string;solo:boolean;restored:()=>void;close:()=>void;
}){
 const ref=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null),text=useRef<HTMLTextAreaElement>(null);
 const [message,say]=useState('');
 const [incoming,receive]=useState<Passport|null>(null);
 const [writing,write]=useState('');
 const [paste,show]=useState(false);
 const [contents,set]=useState('');
 const [busy,hold]=useState(false);
 useLayoutEffect(()=>{
  const dialog=ref.current!;
  const prior=document.activeElement;
  dialog.showModal();
  return ()=>{dialog.close();if(prior instanceof HTMLElement&&prior.isConnected)prior.focus({preventScroll:true})};
 },[]);
 useLayoutEffect(()=>{
  const el=ref.current;
  if(!el)return;
  if(message)el.querySelector('[role=status]')?.scrollIntoView({block:'nearest'});
  else if(incoming)el.scrollTop=0;
  else if(paste)el.querySelector('textarea')?.scrollIntoView({block:'nearest'});
 },[message,incoming,paste]);
 function start(){write('');show(false);say('');receive(null);set('')}
 function read(value:string){
  try{
    const passport=openPassport(value,solo);
    start();receive(passport);sfx.page();ref.current?.scrollTo(0,0);
  }catch(e){say(why(e,solo))}
 }
 function choose(){
  start();input.current?.click();
 }
 async function fileSelected(){
  const file=input.current?.files?.[0];
  if(!file)return;
  input.current!.value='';
  hold(true);
  try{
    if(file.size>limit)throw Error('size');
    read(await file.text());
  }catch(e){say(why(e,solo))}
  finally{hold(false)}
 }
 function apply(){
  if(!incoming)return;
  try{
    restore(localStorage,storageKey,solo,incoming);
    restored();start();say('航程已收好。回首頁後就能繼續。');sfx.done();
  }catch{say('這個瀏覽器現在無法儲存。請保留檔案，稍後再試。')}
 }
 async function exportFile(copy=false){
  start();
  let data='';
  try{data=pack(localStorage,storageKey,solo).data}catch(e){say(why(e,solo));return}
  const name='歸航記-'+(solo?'風的方向':'群島')+'-航程-'+new Date().toISOString().slice(0,10)+'.json';
  try{
   if(copy){
    write(data);
    if(!navigator.clipboard){say('按住下方文字，全選並複製。');return}
    await navigator.clipboard.writeText(data);say('航程已複製。請在另一台裝置選「貼上文字」。');return;
   }
   const blob=new File([data],name,{type:'application/json'});
   const a=document.createElement('a');
   if(!('download' in a)&&navigator.canShare?.({files:[blob]})){
     await navigator.share({files:[blob],title:'歸航記 · 航程存檔'});
     say('請到另一台裝置的「航程存檔」選擇這個檔案。');return;
   }
   const url=URL.createObjectURL(blob);
   a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
   window.setTimeout(()=>URL.revokeObjectURL(url),15000);
   say('已請瀏覽器下載。若找不到檔案，也能複製文字帶走。');
  }catch(e){
    if(e instanceof Error&&e.name==='AbortError')return;
    write(data);say('這裡無法直接儲存。請全選並複製下方文字。');
  }
 }
 return <dialog ref={ref} className="wind-leaf wind-pass" onCancel={e=>{e.preventDefault();close()}} aria-label="航程存檔">
  <header><b>航程存檔</b><button onClick={close}>闔上</button></header>
  <article>
   {incoming?<><h2>接續這份航程嗎？</h2>
     <p>{new Date(incoming.when).toLocaleString('zh-TW',{hour12:false})}</p>
     <ul>{incoming.label.map(label=><li key={label}>{label}</li>)}</ul>
     <p>同一章或同一位病人的記錄會被這個檔案取代。其他巡診保留。想先備份，請按「取消」。</p>
     <div className="wind-pair"><button onClick={start}>取消</button><button className="it-primary" onClick={apply}>確認接續</button></div>
   </>:<>
    <h2>{solo?'風的方向　·　獨立試玩':'群島主線與自由巡診'}</h2>
    <p>{solo?'這份進度可在另一台裝置的第二章獨立版繼續。':'兩章主線、船伴與自由巡診可以在隨身版、高畫質版及網頁版之間接續。'}</p>
    <h3>帶到另一台裝置</h3>
    <p>檔案含你在星圖寫的文字和巡診手記。請勿輸入真實病人資料。</p>
    <div className="wind-pair"><button disabled={busy} onClick={()=>void exportFile()} className="it-primary">存成檔案</button><button disabled={busy} onClick={()=>void exportFile(true)}>複製文字</button></div>
    {writing&&<textarea ref={text} onFocus={()=>text.current?.select()} aria-label="匯出的航程" rows={3} readOnly value={writing}/>}
    <h3>在這裡接續</h3>
    <input hidden ref={input} type="file" accept=".json,application/json,text/plain" onChange={fileSelected}/>
    <div className="wind-pair"><button disabled={busy} onClick={choose}>選擇存檔</button><button disabled={busy} onClick={()=>{start();show(!paste)}}>{paste?'收起':'貼上文字'}</button></div>
    {paste&&<><textarea rows={4} aria-label="貼上航程" placeholder="在這裡貼上整段航程" value={contents} onChange={e=>set(e.currentTarget.value)} maxLength={limit}/>
      <button className="it-primary" disabled={!contents.trim()} onClick={()=>read(contents)}>檢查內容</button></>}
   </>}
   <p role="status">{message}</p>
   <small>航程留在目前的瀏覽器。{solo?'獨立版與主線進度分開。':'原版公會的帳號同步與進度另存。'}</small>
  </article>
 </dialog>;
}
