import {createRoot} from 'react-dom/client';
import {useState,useEffect,useRef,useLayoutEffect} from 'react';
import {LanternRoom} from '../../src/ui/LanternRoom.tsx';
import {Council,Orders} from '../../src/ui/StationArt.tsx';
import {HarborLight} from '../../src/ui/HarborLight.tsx';
import {Astrolabe,Observatory} from '../../src/ui/StarMap.tsx';
import {EngravedBalance} from '../../src/ui/EngravedBalance.tsx';
import {BalanceGarden} from '../../src/ui/BalanceGarden.tsx';
import {conditions} from '../../src/ui/SeaWeather.tsx';
import {layer,painted,portraitFor,viewFromWindow} from '../../src/ui/lantern.ts';
import {TileMark} from '../../src/ui/HarborArt.tsx';

const ports=window.atlas;
const itinerary=[
 ['dawn','出港','霧港的清晨','海鳥乘著風，繞過還沒點燈的白塔。'],
 ['shore','登島','靠岸'],
 ['entry','入室','窗外的海','沿著窗邊的光，看看這裡是哪一座島。'],
 ['talk','問診','床邊的話','「這次不舒服，您自己最擔心的是什麼？」'],
 ['exam','身評','掌心的紅線','伊安轉動線軸，織起床邊的第一條線。'],
 ['star','星圖','鑑別星圖','星盤懸在港灣上方，遠處的燈塔閃了一下。'],
 ['balance','天秤','證據天秤','換一邊放上砝碼，看秤盤晃動，垂鍊慢慢回穩。'],
 ['orders','調度','調度台的瓷牌','細看每一枚瓷牌，釉色裡藏著不同的器具。'],
 ['hall','回報','拱廊下的交班','伊安托著手記，先說起最讓人牽掛的一句話。'],
 ['deck','夜談','夜航的茶','孟拓把茶放在桌上，等你說說今天的事。'],
 ['notes','手記','留在紙上的話'],
 ['home','回港','燈又亮了','看燈塔慢慢掃過海面。等一會兒，有一位船伴跟你回來了。']
];
const discs=['ecg','blood','cxr','glucose','us','urine','ct','lp','img','doppler','xray','stool','swab'];
const two=i=>String(i).padStart(2,'0');
const portrait=c=>portraitFor(c.look);
const backdrop=(port,c)=>painted(c.look)?c.look:port.key;
function Seal({flip=false}){
 return <svg className="rose" aria-hidden="true" viewBox="0 0 56 56" style={{transform:flip?'scaleX(-1)':''}} fill="none" stroke="currentColor" strokeWidth="1.2">
  <circle cx="28" cy="28" r="21"/><circle cx="28" cy="28" r="18" strokeDasharray="1 3"/>
  <path d="M28 2 33 23 54 28 33 33 28 54 23 33 2 28 23 23Z" fill="#103033"/>
  <path fill="#dbad61" d="M28 2V28L23 23ZM54 28H28L33 23ZM28 54V28L33 33ZM2 28H28L23 33Z"/>
  <circle cx="28" cy="28" r="4" fill="#fffac7"/>
 </svg>;
}
function Paper({c,location}){
 return <div className="chapter-log">
   <img className="open-volume" src={layer('book')} alt=""/>
   <div className="log-art" style={{backgroundImage:'url("'+layer('room-'+location)+'")'}}>
    <img alt="" src={portrait(c)}/>
   </div>
   <div className="log-dedication"><b>{c.name}</b><span>{c.job}</span></div>
   <div className="folio-voice"><b>床邊手記</b><span>{c.quote}</span></div>
   <span className="signet"><Seal/></span><span className="turn-leaf"/>
 </div>;
}
function Scene({id,port,c,raw,n}){
 const location=backdrop(port,c);
 const sky=conditions(c.look,c.wet);
 const prefix=sky==='sun'?'':sky+'-';
 const rain=c.wet?'rain-':'';
 const stage=layer('room-'+location);
 const plates={dawn:window.ithacaImages.day,shore:window.ithacaImages[port.key],
  entry:stage,talk:stage,exam:stage,star:layer('astral'),balance:layer(prefix+'terrace'),
  orders:layer(rain+'dais'),hall:layer(prefix+'court'),deck:layer(sky==='sun'?'deck-night':prefix+'deck'),
  notes:layer('book'),home:layer('home')};
 if(raw)return <img className="uncropped" src={plates[id]} alt="場景原畫"/>;
 if(id==='dawn'||id==='home')return <HarborLight art={plates[id]} evening={id==='home'} friend={id==='home'}/>;
 if(id==='shore')return <><img className="uncropped" src={plates.shore} alt={port.island}/><span className="arrival-glass"/><i className="shore-lamp"><img src={layer('lantern')} alt=""/></i></>;
 if(['entry','talk','exam'].includes(id))return <LanternRoom actor={c.look} patient={c.name} place={port.island} location={location} wet={c.wet} mode={id}
   cue={n?(id==='entry'?(n%2?'q-wash':'window'):id==='exam'?'vitals':'q-concern'):''} line={id==='talk'&&n?c.quote:''} eventId={n}/>;
 if(id==='star')return <><Observatory art={plates.star}/><Astrolabe/><i className="sky-comet"/><i className="pole-light">✦</i></>;
 if(id==='balance')return <>
    <img className="uncropped" src={plates.balance} alt=""/>
    <BalanceGarden sky={sky} actor={c.look} placed={n} arrival={{key:n,pan:(n+2)%3}}/>
    <EngravedBalance left={n%3===1?2:0} right={n%3===2?2:0}/>
  </>;
 if(id==='orders')return <><Orders sky={sky}/><div className="disc-set">{discs.map((d,i)=>
   <span style={{'--index':i}} key={d}><TileMark id={'t-'+d}/></span>)}</div></>;
 if(id==='notes')return <Paper c={c} location={location}/>;
 return <Council deck={id==='deck'} step={n} sky={sky}/>;
}
function Caption({id,n,port,c,guest}){
 const label=itinerary.find(a=>a[0]===id);
 if(id==='shore')return port.travel[guest];
 if(id==='hall'&&c.wet)return '雨聲漸密，醫師在燈下記著伊安說的每一句話。';
 if(id==='hall'&&c.look==='jian')return '伊安翻回手記的前一頁，拱廊下的貓頭鷹睡熟了。';
 if(id==='deck'&&c.wet)return '船艙裡，伊安把花夾進手記。玻璃上的雨珠慢慢滑下來。';
 if(id==='deck'&&c.look==='jian')return '海風翻起半頁紙，孟拓伸手壓住書角。對岸的船還沒裝上桅杆。';
 if((id==='talk'&&n)||id==='notes')return '「'+c.quote+'」';
 if(id==='entry'&&n%2)return '伊安放下手記，在窗邊的水盆裡洗淨雙手。';
 if(id==='entry'&&n)return viewFromWindow[c.look]??port.travel[guest];
 return label[3];
}
// A contact sheet made with the same full-height portraits as the scenes.
// The window spans all four sitters. Keep their hands in view at phone size.
function Company({isle,guest,choose,dismiss}){
 const book=useRef(null);
 const [term,find]=useState('');
 const words=term.trim().normalize('NFKC').split(/\s+/);
 const results=ports.map((port,i)=>{
  const cases=port.cases.map((who,j)=>({who,j})).filter(({who})=>{
    const text=[port.island,port.symptom,two(i+1),who.name,who.job].join(' ');
    return words.every(word=>text.includes(word));
  });
  return {port,i,cases};
 }).filter(r=>r.cases.length);
 const count=results.reduce((a,r)=>a+r.cases.length,0);
 useLayoutEffect(()=>{
  const el=book.current;
  // Keep the on-screen keyboard closed until a reader taps the search field.
  el.querySelector('.company-close').setAttribute('autofocus','');
  el.showModal();
  const active=el.querySelector('[aria-current=true]');
  if(isle&&active)active.scrollIntoView({block:'center'});
  return ()=>el.close();
 },[]);
 function pick(i,j){
  book.current.close();
  choose(i,j);
 }
 return <dialog className="company" aria-labelledby="cast-title" ref={book}
    onCancel={e=>{e.preventDefault();dismiss()}} onClick={e=>{if(e.target===book.current)dismiss()}}>
   <div className="company-volume">
    <div className="company-print"><span>歸 航 記</span><Seal/><strong>群島人物簿</strong><i>十二島　·　四十八位來訪者</i></div>
    <div className="company-head">
     <div className="company-title"><Seal/><h2 id="cast-title">群島人物簿</h2></div>
     <div className="company-search">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="8" cy="8" r="5.9"/><path d="m12.3 12.3 5.2 5.2" strokeLinecap="round"/></svg>
      <input type="search" autoComplete="off" spellCheck="false" aria-label="找島嶼、姓名或職業" placeholder="找島嶼、姓名或職業" value={term}
       onChange={e=>{find(e.target.value);book.current.querySelector('.company-grid').scrollTop=0}}/>
      <span aria-live="polite">{count} 位</span>
     </div>
     <button className="company-close" onClick={dismiss}>回到圖冊</button>
    </div>
    <div className="company-grid">
     {results.map(({port,i,cases})=>
      <section key={port.key} className="company-coast">
       <h3><span>{two(i+1)}</span><b>{port.island}</b><i/>{port.symptom}</h3>
       <div className="company-row" style={{backgroundImage:'url("'+layer('room-'+port.key)+'")'}}>
        {cases.map(({who,j})=>
         <button key={who.look} data-sitter={who.look} aria-label={who.name+'，'+who.job+'，看問診'}
           aria-current={i===isle&&j===guest?'true':undefined} onClick={()=>pick(i,j)}>
          <span className="company-figure"><img alt="" draggable="false" src={portrait(who)}/></span>
          <span className="company-name">{who.name}</span>
         </button>)}
       </div>
      </section>)}
     {!count&&<div className="company-empty"><Seal/><p>找不到這位旅人</p>
      <button className="bare" onClick={()=>find('')}>看全部人物</button></div>}
    </div>
   </div>
 </dialog>;
}
function Album(){
 const [isle,select]=useState(0),[guest,meet]=useState(0),[page,turn]=useState(3);
 const [library,openLibrary]=useState(()=>location.hash==='#cast');
 const [n,cue]=useState(0),[raw,uncover]=useState(false);
 const [focus,enlarge]=useState(false),[magnified,magnify]=useState(false);
 const frame=useRef(null),pan=useRef(null);
 function zoom(on){magnify(false);enlarge(on)}
 useLayoutEffect(()=>{
  const pic=frame.current;
  if(!pic)return;
  const center=()=>pic.scrollTo((pic.scrollWidth-pic.clientWidth)/2,(pic.scrollHeight-pic.clientHeight)*(id==='talk' ? .12 : .5));
  center();
  if(!magnified)return;
  const observer=new ResizeObserver(center);observer.observe(pic);
  return ()=>observer.disconnect();
 },[magnified,page,raw]);
 function grip(e){
  if(!magnified||e.pointerType!=='mouse'||e.button!==0)return;
  e.preventDefault();const el=e.currentTarget;
  el.setPointerCapture(e.pointerId);
  pan.current={x:e.clientX+el.scrollLeft,y:e.clientY+el.scrollTop};
 }
 function drag(e){
  if(!pan.current||!magnified||!e.buttons)return;
  const el=e.currentTarget;el.scrollLeft=pan.current.x-e.clientX;el.scrollTop=pan.current.y-e.clientY;
 }
 const controls=useRef(null);
 const [id,short,title]=itinerary[page];
 const port=ports[isle],c=port.cases[guest];
 const personal=['entry','talk','exam','notes'].includes(id);
 const local=personal||['shore','deck','hall','orders','balance'].includes(id);
 const evening=c.wet?'雨中的船艙':c.look==='jian'?'暮色裡的船廠':title;
 const display=id==='deck'?evening:personal?c.name+' · '+title:id==='shore'?port.island+' · '+title:title;
 const action=({entry:n%2?'看窗外':'洗手',talk:n?'再看回答':'看病人回答',exam:'重織紅線',star:'轉動星盤',balance:['左盤加重','右盤加重','放回中央'][n%3],orders:'重排瓷牌',hall:'再聽一次',deck:'再看一次',notes:'翻開手記',home:'船伴歸來',dawn:'再看海鳥',shore:'重看登島'})[id];
 const reset=()=>{cue(0);uncover(false)};
 function go(index){
  turn((index+itinerary.length)%itinerary.length);reset();
  if(controls.current?.getBoundingClientRect().top<0)controls.current.scrollIntoView({block:'start'});
 }
 function visit(i,j){
  select(i);meet(j);reset();
  if(!local)turn(3);
  if(controls.current?.getBoundingClientRect().top<0)controls.current.scrollIntoView({block:'start'});
 }
 useEffect(()=>{
  const handle=e=>{
   if(library||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
   if(magnified&&e.target===frame.current&&e.key.startsWith('Arrow'))return;
   if(e.key==='ArrowRight')go(page+1);
   if(e.key==='ArrowLeft')go(page-1);
   if(e.key==='Escape')zoom(false);
  };
  window.addEventListener('keydown',handle);
  return ()=>window.removeEventListener('keydown',handle);
 },[page,magnified,library]);
 const stageKey=[id,isle,guest,raw,['talk','entry','balance'].includes(id)?0:n].join(':');
 return <div ref={controls} className="ith album" data-focus={focus}>
  <header className="mast"><div><Seal/><h1>歸航記</h1><span>燈火圖冊</span></div>
    <div className="mast-actions">{!focus&&<button className="cast-open" aria-haspopup="dialog" onClick={()=>openLibrary(true)}>人物簿</button>}
    <button aria-pressed={focus} onClick={()=>zoom(!focus)} className="zoom">{focus?'回到圖冊':'放大看畫'}</button></div></header>
  <main>
   <section className="easel">
    <div className="cover-title"><span>{two(page+1)} <small>／ 12</small></span>
     <h2 aria-live="polite">{display}</h2>
     <button className="bare" aria-pressed={raw} onClick={()=>{uncover(!raw);cue(0)}}>{raw?'回到動態':'看底圖'}</button>
    </div>
    <figure className="gilded">
     <div ref={frame} data-magnified={magnified} tabIndex={magnified?0:undefined} onPointerDown={grip} onPointerMove={drag}
      onLostPointerCapture={()=>{pan.current=null}} className={'plate ith '+(raw?'raw':id)+' '+(id==='exam'?'scene-exam':id==='talk'?'scene-talk':'')} role="img" aria-label={display+(raw?'，場景底圖':'')}>
      <div className="painting" key={stageKey}><Scene port={port} c={c} id={id} raw={raw} n={n}/></div>
     </div>
    </figure>
    <div className="ribbon">
     <button onClick={()=>go(page-1)} aria-label="上一景">‹</button>
     <button className="play" onClick={()=>{if(raw)uncover(false);cue(n+1)}}>{raw?'回到動態':action}</button>
     <button onClick={()=>go(page+1)} aria-label="下一景">›</button>
    </div>
    {focus&&<div className="inspect"><button aria-pressed={magnified} onClick={()=>magnify(!magnified)}>
     {magnified?'－　看全景':'＋　放大細節'}</button>{magnified&&<span>拖動畫面看細節</span>}</div>}
    <blockquote key={stageKey+'-'+n} aria-live="polite"><Caption id={id} c={c} n={n} port={port} guest={guest}/></blockquote>
   </section>
   {!focus&&<aside>
    <div className="columns-title"><span>沿途十二景</span><i/><small>{short}</small></div>
    <nav aria-label="場景">{itinerary.map(([key,name],i)=>
     <button data-page={key} aria-pressed={page===i} key={key} onClick={()=>go(i)}>{name}</button>)}</nav>
    <div className="columns-title"><span>{port.island}</span><i/><small>{port.symptom}</small></div>
    <div className="people" role="group" aria-label="病人">{port.cases.map((item,i)=>
     <button key={item.look} aria-pressed={guest===i} data-guest={item.look} onClick={()=>visit(isle,i)}>
      <span className="cameo"><img src={portrait(item)} alt=""/></span>
      {item.name}</button>)}</div>
    <div className="columns-title"><span>霧海群島</span><i/><small>{port.no} ／ 12</small></div>
    <div className="islets" role="group" aria-label="島嶼">{ports.map(({key,island},i)=>
      <button aria-pressed={i===isle} key={key} data-isle={key} onClick={()=>visit(i,0)}>
        <span className="miniature"><img src={layer(i<6?'isles-west':'isles-east')} style={{left:-(i%3)*100+'%',top:-(Math.floor(i/3)%2)*100+'%'}} alt=""/></span>
        <span>{island}</span>
      </button>)}</div>
   </aside>}
  </main>
  {library&&<Company isle={isle} guest={guest} dismiss={()=>openLibrary(false)} choose={(i,j)=>{
    openLibrary(false);select(i);meet(j);turn(3);reset();
    requestAnimationFrame(()=>controls.current?.scrollIntoView({block:'start'}));
  }}/>}
 </div>;
}
createRoot(document.getElementById('app')).render(<Album/>);
