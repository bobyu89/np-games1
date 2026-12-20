import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {caseById} from '../data/index.ts';
import {sceneName} from '../data/places.ts';
import {HarborLight,Companion} from './HarborLight.tsx';
import {layer,painted,portraitFor} from './lantern.ts';
import {Dust} from './HarborArt.tsx';
import {sfx,still} from './sound.ts';
import './archipelago.css';
import {Crew,type Shipmate} from './wind/Crew.tsx';
import {chapterReady,previewAll} from './construction.ts';

export type Anchorage={
  key:string;island:string;symptom:string;chapter:number;no:string;travel:string[];ids:string[];
};
type Status={step:string;finished:boolean;complete:boolean};
type Props={
  atlas:Anchorage[];image:(path:string)=>string;initial:number;
  inspect:(id:string)=>Status|null;depart:(id:string)=>void;home:()=>void;
  main:()=>void;hasMain:boolean;companion:boolean;frog:boolean;mate:Shipmate;choose:(mate:Shipmate)=>void;
};
const chapters=['一','二','三','四','五'];
// A winding itinerary, in percent of the water area. The same geometry
// anchors the HTML controls, the plotted course and the moving boat.
const waypoints=[[17,16],[50,13],[82,19],[84,42],[53,38],[18,40],
 [15,65],[47,63],[80,66],[84,88],[51,87],[18,89]];
const pathBetween=(a:number[],b:number[])=>{
 const [x,y]=a,[u,v]=b;
 return 'M'+x+','+y+' Q'+((x+u)/2+(v-y)*.2)+','+((y+v)/2-(u-x)*.2)+' '+u+','+v;
};
function Compass(){
 return <svg className="atlas-compass" viewBox="-100 -100 200 200" aria-hidden="true">
  <g fill="none" stroke="currentColor" strokeWidth=".8">
   {[50,56,61,79,86].map(r=><circle key={r} r={r}/>)}
   <circle r="82" strokeDasharray="1 2" strokeWidth="4"/>
   {Array.from({length:32},(_,i)=><path key={i} d="M0 -85V-73" transform={'rotate('+i*11.25+')'}/>)}
   {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+i*45+') scale('+(i%2 ? .71 : 1)+')'}>
    <path d="M0 -96L13 -12 0 0 -13 -12Z"/><path d="M0 -96V0L-13 -12Z" fill="currentColor"/>
   </g>)}
   <circle r="11" fill="#0a383f"/><circle r="6" fill="currentColor"/>
  </g>
 </svg>;
}
function ChartWater({atlas,at,from,pick,counts,sea,ready}:{
  atlas:Anchorage[];at:number;from:number;pick:(i:number)=>void;counts:number[];sea:string;ready:boolean[];
}){
 const port=(i:number)=>{
   const [x,y]=waypoints[i];
   return [x+(x>52?-13:13),y-2];
 };
 const ship=useRef<HTMLSpanElement>(null);
 const [x,y]=port(at);
 useLayoutEffect(()=>{
   const el=ship.current;
   if(!el||still()||at===from)return;
   const [u,v]=port(from);
   const frames=Array.from({length:33},(_,i)=>{
     const t=i/32,bend=2*t*(1-t)*.2;
     return {left:(u+(x-u)*t+(y-v)*bend)+'%',top:(v+(y-v)*t-(x-u)*bend)+'%'};
   });
   const track=el.animate(frames,{duration:1020,easing:'cubic-bezier(.25,.1,.12,1)'});
   return ()=>track.cancel();
 },[x,y,from,at]);
 return <section className="chart-water" aria-label="十二座島嶼" style={{'--water':'url("'+sea+'")'} as CSSProperties}>
  <div className="chart-boundary">
   <Compass/>
   <svg className="atlas-tracks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id="az-grid" width="10" height="10" patternUnits="userSpaceOnUse">
     <path d="M10 0H0V10" fill="none" stroke="#c7ede2" strokeWidth=".13" opacity=".38"/>
    </pattern></defs>
    <rect width="100" height="100" fill="url(#az-grid)"/>
    {Array.from({length:16},(_,i)=><path key={i} transform={'rotate('+i*22.5+' 33 51)'} d="M33 51V-62" stroke="#eac382" strokeWidth=".12" opacity=".32"/>)}
    {waypoints.slice(1).map((point,i)=><path key={i} d={pathBetween(waypoints[i],point)} stroke="#f4d6a1" fill="none" strokeWidth=".29" strokeDasharray=".36 1" strokeLinecap="round" opacity=".67"/>)}
    {at!==from&&<path key={at+'-'+from} className="atlas-gold" d={pathBetween(port(from),port(at))} pathLength="1" fill="none" stroke="#ffe09a" strokeWidth=".38"/>}
   </svg>
   <Dust count={21}/>
   {atlas.map((a,i)=><button key={a.key} className={'chart-isle'+(ready[i]?'':' building')}
     style={{left:waypoints[i][0]+'%',top:waypoints[i][1]+'%'}}
     aria-pressed={i===at} aria-label={a.symptom+' · '+a.island+(ready[i]?' · 已練 '+counts[i]+' 案':' · 施工中')}
     onClick={()=>pick(i)}>
      <span className="chart-lens">
       <span className="chart-cut" aria-hidden="true"><img alt="" src={layer(i<6?'isles-west':'isles-east')}
         style={{left:-(i%3)*100+'%',top:-(Math.floor(i/3)%2)*100+'%'}}/></span>
       <i aria-hidden="true">{counts[i]===4?'✓':a.no}</i>
      </span>
      <span className="chart-ribbon">{ready[i]?a.symptom:'施工中'}</span>
    </button>)}
   <span ref={ship} className="chart-sloop" aria-hidden="true" style={{left:x+'%',top:y+'%'}}>
    <svg viewBox="0 0 48 48" fill="#fff3c7" stroke="#735333" strokeWidth="1.3">
      <path d="M2 33Q23 40 46 32L37 42H11Z" fill="#d59046"/>
      <path d="M21 35V4L33 6 21 10M19 11Q7 18 5 32L19 30ZM24 12Q37 19 41 29L24 31Z"/>
      <path d="M4 44Q14 41 24 44T45 44" stroke="#afddd5" fill="none"/>
    </svg>
   </span>
  </div>
 </section>;
}

export function Archipelago({atlas,initial,inspect,depart,home,main,hasMain,companion,image,frog,mate,choose}:Props){
 const [at,setAt]=useState(initial);
 const [from,castOff]=useState(initial);
 const [ledger]=useState(()=>Object.fromEntries(atlas.flatMap(a=>a.ids.map(id=>[id,inspect(id)]))));
 const book=useRef<HTMLDivElement>(null);
 const island=atlas[at];
 const [preview]=useState(previewAll);
 const opened=atlas.map(a=>chapterReady(a.chapter,preview));
 const open=opened[at];
 const [draft,setDraft]=useState('');
 const openPage=(i:number)=>{castOff(at);setAt(i);book.current?.scrollTo(0,0);sfx.page()};
 const pick=(i:number)=>{
   setDraft('');openPage(i);
   if(book.current&&book.current.getBoundingClientRect().top>innerHeight*.54)
     book.current.scrollIntoView({block:'nearest',behavior:still()?'instant':'smooth'});
 };
 const counts=atlas.map(a=>a.ids.filter(id=>ledger[id]?.complete).length);
 const total=counts.reduce((a,b)=>a+b,0);
 const caseTotal=atlas.filter((_,i)=>opened[i]).reduce((n,a)=>n+a.ids.length,0);
 const cards=useRef<Record<string,HTMLButtonElement|null>>({});
 useEffect(()=>{
   if(!draft)return;
   const target=cards.current[draft];
   target?.focus({preventScroll:true});
   target?.scrollIntoView({block:'nearest',behavior:still()?'instant':'smooth'});
 },[draft]);
 function draw(){
   const all=atlas.filter((_,i)=>opened[i]).flatMap(a=>a.ids);
   const ready=all.filter(id=>!ledger[id]);
   const pending=all.filter(id=>!ledger[id]?.finished);
   const pool=ready.length?ready:pending.length?pending:all;
   const others=pool.filter(id=>!island.ids.includes(id));
   const choices=others.length?others:pool.length>1?pool.filter(id=>id!==draft):pool;
   const chosen=choices[Math.floor(Math.random()*choices.length)];
   setDraft(chosen);openPage(atlas.findIndex(a=>a.ids.includes(chosen)));
 }
 return <main className="ith chart-room">
  <header className="chart-head">
   <button onClick={home}>‹ 首頁</button><h1>霧海群島</h1>
   <button onClick={main}>{hasMain?'回主線':'開啟主線'} ›</button>
  </header>
  <ChartWater atlas={atlas} at={at} from={from} pick={pick} counts={counts} ready={opened} sea={image('voyage/sea.webp')}/>
  <div className="chart-book" ref={book}>
   <div className="chart-picture" key={island.key}>
    <img src={image('voyage/'+island.key+'-0.webp')} alt=""/>
    <Dust/>
    <div>
     <small>第{chapters[island.chapter-1]}章　 /　{island.no}　{island.island}</small>
     <h2>{island.symptom}<span>{open?'已練 '+counts[at]+' / 4':'施工中'}</span></h2>
    </div>
   </div>
   <div className="chart-index">
    <div className="chart-caption"><b>自由巡診</b><span>✦　{total} / {caseTotal}</span><button onClick={draw}>跨島抽案</button></div>
    <p aria-live="polite">{!open?'第'+chapters[island.chapter-1]+'章的故事還在寫，這座島施工中，之後開放。':draft?'抽到'+island.island+'的'+caseById(draft).patient.name+'。點選金色委託出發。':'點一位病人開始練習。每案獨立保存，主線進度不變。'}</p>
    {open&&<div className="chart-cases" key={island.key}>
     {island.ids.map((id,i)=>{
      const c=caseById(id),save=ledger[id];
      return <button key={id} ref={b=>{cards.current[id]=b}} data-drawn={draft===id}
        onClick={()=>depart(id)} data-slot={id}>
       <span className="chart-number">{save?.finished?'✓':'甲乙丙丁'[i]}</span>
       <span><b>{c.patient.name}</b>　{c.patient.age} 歲<small>{save&&!save.finished?save.step:sceneName(c.scene).replace('（下雨天）',' · 雨').replace('（出診）','')}</small></span>
       <em>{save?.finished?'回顧':save?'續練':'前往'} ›</em>
      </button>;
     })}
    </div>}
    {frog?<Crew mate={mate} choose={choose}/>:companion&&<div className="chart-friend"><Companion/>獨眼蛾隨行　·　可在星圖對照假設</div>}
   </div>
  </div>
 </main>;
}

export function Homecoming({records,onSail,onBack,earned,continueWind,windStarted}:{
 continueWind?:()=>void;windStarted?:boolean;
 records:{name:string;look:string;note:string;quote?:string;asked:number;examined:number}[];onSail:()=>void;onBack:()=>void;earned:boolean;
}){
 const [leaf,turn]=useState(0);
 return <main className="ith landfall">
  <div className="landfall-view" role="img" aria-label={earned?'暮色中的霧港，燈塔亮起，獨眼蛾停在船燈上。':'燈塔重新點亮，暮色下的漁船回到霧港。'}>
   <HarborLight art={layer('home')} evening friend={earned}/>
   <Dust count={16}/>
  </div>
  <section>
   <small>第 一 章　✦　伊塔洛斯</small>
   <h1>燈又亮了</h1>
   <p>霧裡亮起一點金光。接著是第二點、第三點。林秋的燈塔把船一艘艘領回港裡。</p>

   <div className="landfall-notes">
    <div>{records.map((r,i)=><button key={i} aria-pressed={i===leaf} onClick={()=>{turn(i);sfx.page()}}>{painted(r.look)&&<span className="landfall-face"><img src={layer(r.look)} alt=""/></span>}{r.name}</button>)}</div>
    <section className="harbor-entry" key={leaf} aria-live="polite">
     <small>問診 {records[leaf].asked} 項　·　身評 {records[leaf].examined} 項</small>
     {records[leaf].quote&&<p>「{records[leaf].quote}」</p>}
     <blockquote>{records[leaf].note}</blockquote>
    </section>
   </div>
   <p className="landfall-hint">{earned?'獨眼蛾登船了。自由巡診時，牠能幫你對照兩個假設的線索。':'這趟走的是單案捷徑。走完三位病人的主線再破劫，就能帶獨眼蛾一起巡診。'}</p>
   {continueWind&&<button className="it-primary next-volume" onClick={continueWind}>{windStarted?'繼續第二章':'翻開第二章'}　·　風的方向　→</button>}
   <button className={continueWind?'landfall-back':'it-primary'} onClick={onSail}>打開海圖，前往埃俄利亞　→</button>
   <button className="landfall-back" onClick={onBack}>返回破劫紀錄</button>
  </section>
 </main>;
}


// Coordinates on the original 16:9 illustrations. The lamp is at the
// traveller's hand. The second glow belongs to the local landmark.
const horizon:Record<string,[number,number,number,number,string]>={
 moth:[18.8,76,61,65,'#ffc058'],frog:[21.8,76,56,20,'#c6fcff'],
 crab:[20.2,76,29,9,'#ffc678'],newt:[18.1,75,26,39,'#ffb54f'],
 bird:[19.6,73,69,28,'#ffe899'],tortoise:[17.7,75,54,24,'#ffce87'],
 heron:[18.3,78,27,32,'#ffe39a'],puffer:[22.4,80,59,69,'#87faff'],
 otter:[19.3,78,28,69,'#f6c5f9'],squid:[19.7,80,56,33,'#b8ff98'],
 mouse:[21.4,79,64,33,'#a5d7ff'],eel:[20.1,79,54,53,'#f396e9']
};
function Outlook({entry,wet}:{entry:Anchorage;wet:boolean}){
 const [x,y,a,b,colour]=horizon[entry.key];
 return <div className="outlook" data-rain={wet} aria-hidden="true">
  <span className="distant-fire" style={{left:a+'%',top:b+'%',color:colour}}/>
  <span className="traveller-lamp" style={{left:x+'%',top:y+'%'}}/>
  {wet&&<svg viewBox="0 0 1000 563" preserveAspectRatio="none">
   {Array.from({length:3},(_,i)=><path key={i} d={Array.from({length:39},(_,j)=>{
    const n=37*i+73*j;
    return 'M'+((n*191)%1360-110)+' '+((n*239)%920-286)+'l-'+(4+i)+' '+(11+5*i);
   }).join(' ')}/>)}
  </svg>}
 </div>;
}

export function Approach({entry,leg,image,back,arrive,failed}:{
 entry:Anchorage;leg:number;image:Props['image'];back:()=>void;arrive:()=>void;failed:boolean;
}){
 const c=caseById(entry.ids[leg]),look=c.patient.look;
 const portrait=portraitFor(look);
 const i=Number(entry.no)-1;
 return <main className="ith atlas-arrival">
  <div className="atlas-panorama">
   <div className="arrival-plate">
    <img src={image('voyage/'+entry.key+'-0.webp')} alt={entry.island+'的風景'}/>
    <Outlook entry={entry} wet={c.scene.endsWith('-rain')}/>
    <Dust count={18}/>
   </div>
  </div>
  <section>
   <div className="arrival-post">
    <div><small>第{chapters[entry.chapter-1]}章　✧　自由巡診</small>
     <h1>{entry.island}</h1>
    </div>
    <span className="chart-cut" aria-hidden="true"><img alt="" src={layer(i<6?'isles-west':'isles-east')}
     style={{left:-(i%3)*100+'%',top:-(Math.floor(i/3)%2)*100+'%'}}/></span>
   </div>
   <p>{entry.travel[leg]}</p>
   <div className="arrival-letter">
    <div className="arrival-engraving" aria-hidden="true"><img alt="" src={portrait}/></div>
    <span>{sceneName(c.scene)}</span>
    <b>{c.patient.name}　{c.patient.age} 歲　·　{c.complaintName}</b>
   </div>
   {failed&&<p role="alert">尚未寫入本機。請保留這個視窗。</p>}
   <button className="it-primary" onClick={arrive}>走進診間　→</button>
   <button className="atlas-back" onClick={back}>‹ 返回海圖</button>
  </section>
 </main>;
}
