import {useRef, useState, useLayoutEffect, type ReactNode} from 'react';
import {HarborLight, Insignia} from './HarborLight.tsx';
import {Dust} from './HarborArt.tsx';
import {painting} from './lantern.ts';
import {sfx, still} from './sound.ts';
import './harbor-menu.css';

const lines = {
  guide:'M3 5Q8 3 12 6Q16 3 21 5V19Q16 17 12 20Q8 17 3 19Z M12 6V20 M6 9Q8 8 9 9 M15 9Q17 8 18 9 M6 12Q8 11 9 12',
  helm:'M12 2V7M12 17V22M2 12H7M17 12H22M5 5L9 9M15 15L19 19M5 19L9 15M15 9L19 5 M12 5A7 7 0 1 0 12 19A7 7 0 1 0 12 5 M12 10A2 2 0 1 0 12 14A2 2 0 1 0 12 10',
  muted:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15M21 10L16 15',
  sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q25 12 19 19',
  boat:'M2 15Q10 17 22 14L18 19H6Z M12 14V2L4 12H12 M15 5L20 11H15Z M3 22Q5 20 8 21T14 21T21 21',
  map:'M2 6L9 3L15 6L22 3V18L15 21L9 18L2 21Z M9 3V8M9 14V18M15 6V10M15 16V21 M5 14Q9 9 12 12T18 10 M17 8L20 11M20 8L17 11',
  duel:'M3 3L7 4L19 17L17 19L4 7Z M15 20L20 15M19 19L22 22 M14 8L17 4L21 3L20 7L16 11 M10 16L7 19L5 17L8 14 M4 15L9 20M5 19L2 22',
  book:'M6 21Q3 20 4 17V5Q4 3 7 3H20V17H7Q4 17 4 19 M6 21H20L19 19L20 17M9 4V13L12 11L15 13V4',
  reset:'M4 5V11H10 M4 11A8 8 0 1 1 6 18',
  arrow:'M5 12H19M13 6L19 12L13 18',
  close:'M5 5L19 19M5 19L19 5'
};
function Mark({name}:{name:keyof typeof lines}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={lines[name]}/></svg>;
}
type Point='tale'|'sea'|'quay'|'inside';
interface Props {
  wind:boolean; solo:boolean; harbor?:string; resume?:string; log?:string; muted:boolean;
  sound():void; begin(at:Point):void; play():void; settings?():void;
  chart?():void; trial():void; backup():void; chapters?:ReactNode; crew?:ReactNode; next?():void;
}
export function HarborMenu({wind,solo,harbor,resume,log,muted,sound,begin,play,settings,chart,trial,backup,chapters,crew,next}:Props){
  const [panel,open]=useState<'guide'|'restart'|null>(null);
  const modal=useRef<HTMLDialogElement>(null);
  const opener=useRef<HTMLButtonElement|null>(null);
  useLayoutEffect(()=>{
    if(!panel){
      opener.current?.focus({preventScroll:true});
      opener.current=null;
      return;
    }
    const el=modal.current!;
    el.showModal();
    return ()=>el.close();
  },[panel]);
  const island=wind?'埃俄利亞':'伊塔洛斯';
  const chapter=wind?'第二章':'第一章';
  const title=wind?'風的方向':'鐘聲之前';
  const restarting=panel==='restart';
  // Keep a normal Tab order, and let the directional keys move down the menu.
  function navigate(e:React.KeyboardEvent<HTMLDivElement>){
    if(panel||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const step=e.key==='ArrowDown'||e.key==='ArrowRight'?1:e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:0;
    if(!step)return;
    const list=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
    const at=list.indexOf(document.activeElement as HTMLButtonElement);
    if(at<0)return;
    e.preventDefault();
    list[(at+step+list.length)%list.length].focus();
  }
  const proceed=()=>{sfx.page();play()};
  const show=(page:'guide'|'restart')=>(e:React.MouseEvent<HTMLButtonElement>)=>{
    if(!panel)opener.current=e.currentTarget;
    sfx.page();
    open(page);
  };
  return <div className="harbor-cover" onKeyDown={navigate} data-sailing={!!chapters}>
    <div className="harbor-panorama" aria-hidden="true">
      {harbor?<HarborLight key={island} art={harbor}/>:<video muted autoPlay={!still()} loop playsInline poster={painting('voyage/sea.webp')} src={painting('voyage/crossing.mp4')}/>}
    </div>
    <Dust count={14}/>
    <div className="harbor-toolbar">
      <button className="guide-trigger" onClick={show('guide')} aria-haspopup="dialog"><Mark name="guide"/>航海指南</button>
      <button onClick={sound} aria-label={muted?'開啟聲音':'關閉聲音'} title={muted?'開啟聲音':'關閉聲音'}><Mark name={muted?'muted':'sound'}/></button>
      {resume&&<button onClick={show('restart')} aria-label="重新開始" title="重新開始" aria-haspopup="dialog"><Mark name="reset"/></button>}
      {settings&&<button onClick={settings} aria-haspopup="dialog" aria-label="設定" title="設定"><Mark name="helm"/></button>}
    </div>
    <div className="harbor-heading" aria-hidden="true"><i/>{island}　·　{wind?'浮島下港':'霧港'}</div>
    <section className="harbor-menu" aria-label="主選單">
      <div className="harbor-brand">
        <div className="harbor-sign">
          <img width="320" height="320" alt="" draggable={false} src={painting('voyage/beacon.webp')}/>
        </div>
        <div><Insignia/><div className="harbor-subtitle">專科護理師的臨床推理之旅</div></div>
      </div>
      {chapters}
      {log?<p className="harbor-call resume-line">{log}</p>:!chapters&&<p className="harbor-call">{wind?<>老船長在床沿坐了一夜。<br/>三封委託，都只寫了一個「喘」字。</>:<>燈塔熄了，霧港的船找不到回家的路。<br/>見習專科護理師伊安，燈匠正等你靠岸。</>}</p>}
      <div className="harbor-choices">
        <button className="route-button route-main" onClick={proceed}>
          <Mark name="boat"/><span><b>{resume?'繼續旅程':'開始旅程'}</b><small>{resume||chapter+'　'+title+' · '+(wind?'喘':'胸痛')}</small></span><Mark name="arrow"/>
        </button>
        {next&&<button className="next-volume" onClick={next}>翻開第二章 · 風的方向 <Mark name="arrow"/></button>}
        {chart&&<button className="route-button route-chart" onClick={chart}>
          <Mark name="map"/><span><b>自由巡診</b><small>十二島海圖 · 自選病例練習</small></span><Mark name="arrow"/>
        </button>}
      </div>
      {crew}
      <nav className="harbor-links" aria-label="其他航程選項">
        {harbor&&<button onClick={trial}><Mark name="duel"/>{wind?'風門試煉':'劫影試煉'}</button>}
        {harbor&&<button onClick={backup} aria-haspopup="dialog"><Mark name="book"/>航程存檔</button>}
      </nav>
      <small className="harbor-note">{solo?'第二章獨立試玩':'虛構教學案例'} · 內容待審閱 · 進度僅存本機</small>
    </section>
    {panel&&<dialog ref={modal} className="harbor-letter" aria-labelledby="guide-name" onCancel={e=>{e.preventDefault();open(null)}}>
      <header><h2 id="guide-name">{restarting?'重新開始'+chapter:'航海指南'}</h2><button aria-label="關閉" onClick={()=>open(null)}><Mark name="close"/></button></header>
      {restarting?<p role="alert">選擇起點後會取代這一章的進度。已收集的船伴和自由巡診紀錄會保留。</p>:<>
        <p>你是見習專科護理師伊安。{wind?'逆風把船吹回了浮島，老船長駱松喘得睡不著。':'霧港的燈匠林秋突然胸痛，今晚沒人能替船隊點燈。'}</p>
        <p>巡診三位病人，從問診和身體評估找線索，決定如何照護。把反思寫進手記，再帶著手記挑戰{wind?'風袋蛙':'獨眼蛾'}，為船隊帶路。</p>
        {chart&&<p><b>想專練一種主訴？</b> 在「自由巡診」選島和病人，練習進度與主線分開保存。</p>}
      </>}
      <button className="it-primary" onClick={()=>restarting?begin('tale'):proceed()}>{restarting?'確定重開 · 翻開航海日誌':resume?'繼續旅程':'翻開航海日誌'}</button>
      {harbor&&(!resume||restarting)&&<div id="entry-choices">
        <span>或選擇起點</span>
        <button id="from-sea" onClick={()=>begin('sea')}>從出航開始</button>
        {!wind&&<button id="from-quay" onClick={()=>begin('quay')}>沿石階上岸</button>}
        <button id="inside" onClick={()=>begin('inside')}>直接進屋</button>
      </div>}
      {resume&&!restarting&&<button className="guide-cancel" onClick={show('restart')}>重新開始本章</button>}
      {restarting&&<button className="guide-cancel" onClick={()=>open(null)}>取消</button>}
    </dialog>}
  </div>;
}
