import { useState, useEffect, useRef, type ReactNode, type CSSProperties } from 'react';
import {Archipelago, Homecoming, Approach, type Anchorage} from './Archipelago.tsx';
import { caseById } from '../data/index.ts';
import { createSession, perform, clueOf, formOf } from '../core/engine.ts';
import { SAFETY_LABEL, scoreSession, takeaways } from '../core/scoring.ts';
import { shuffled } from '../core/order.ts';
import type { Action, Session, Board, QuestionGroup } from '../core/types.ts';
import { sfx, sound, still } from './sound.ts';
import { warmVoyage } from './pwa.ts';
import { toYou } from './progress.ts';
import { ITHACA_KEY as KEY } from './store.ts';
import {Chapter} from './Chapter.tsx';
import {MothDemo,MothTrial,checkSilk} from './MothTrial.tsx';
import {startRun, type Run as SilkRun} from './moth.ts';
import { Arrival } from './Arrival.tsx';
import './ithaca.css';
import './storyboard.css';
import './polish.css';
import {conditions} from './SeaWeather.tsx';
import {MemoryPage,Orders,Council,Crossings,LogSlip} from './StationArt.tsx';
import {LanternRoom} from './LanternRoom.tsx';
import {painted,layer,viewFromWindow,painting as image} from './lantern.ts';
import {HarborLight,Insignia} from './HarborLight.tsx';
import {Dust,TileMark,sendTile,ThreadSeal} from './HarborArt.tsx';
import './bedside.css';
import './assessment.css';
import {Balance,type Weights} from './Balance.tsx';
import {AssessmentDeck,playCard} from './AssessmentDeck.tsx';
import {StarMap, type SkyDraft, type Recall} from './StarMap.tsx';

import {coast,heights,secondIsland,aeolian,windowViews,tides,stops,reminders as islandNotes,prompts,type Stop} from './wind/course.ts';
import {challenges,validWind} from './wind/trial.ts';
import {WindTrial,WindDemo,WindReturn} from './wind/WindTrial.tsx';
import {Passbook} from './wind/Passbook.tsx';
import {WindVoyage} from './wind/WindVoyage.tsx';
import {Crew,Followup,ReplayTiles,loadCrew,type Shipmate} from './wind/Crew.tsx';
import './wind/wind.css';
// Carry back only words the player heard, including on older saves.
function remembered(s:Session){
 const story=caseById(s.caseId);
 const ask=['q-concern','q-cc'].find(id=>s.asked.includes(id));
 return ask?story.questions.find(q=>q.id===ask)?.answer:undefined;
}
const reminders=[
 '林秋提到守燈的女兒時，我要問他想怎麼安排交班。',
 '簡晴惦記明天的工作，我要留時間聽她說完擔心的事。',
 '莫桐想自己先聽結果，說明前我要先問他希望誰在場。'
];

const pages = {
  approach:'登島', tale: '霧海的歸航燈', port: '燈匠的委託', ask: '床邊問診', exam: '身體評估',
  stars: '鑑別星圖', scale: '證據天秤', plan: '照護調度台', report: '向醫師回報',
  hand: '床邊說明', reflect: '甲板手記', sail: '循金絲出航', cave: '金絲繭室', duel: '獨眼蛾', won: '多元之眼',
};
type Page = keyof typeof pages;
export interface Trip {
  silk?:SilkRun; wind?:SilkRun; oral?:number[]; debriefed?:boolean;
  practice?:boolean; finished?:boolean; previousNote?:string;
  previous?:Stop[];
  page: Page; session: Session; group: QuestionGroup; consent: boolean; board: Board;
  lines: string[]; requests: string[]; assessment: string; evidence?: string; explain: string[]; note: string;
  weights?:Record<string,Weights>; recall?:Recall; sky?:SkyDraft; proofId?:string; engraved?:boolean; draft?: Record<string,string>; plans: Record<string, string>; stage: number; strikes: number; feedback: string; solved: boolean;
}
function fresh(id=coast[0]): Trip {
  const session = createSession(caseById(id));
  return { session, page:'tale', group:'open', consent:false, board:session.board, lines:[],
    requests:[], assessment:'', explain:[], plans:{}, note:'', stage:0, strikes:0, feedback:'', solved:false };
}
function saved(key=KEY,practiceId?:string,wind=false): Trip | null {
  const route=wind?heights:coast;
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    if(!v||!Object.hasOwn(pages,v.page)||![0,1,2].includes(v.stage)||!Array.isArray(v.session?.clues))return null;
    if(v.silk&&!checkSilk(v.silk))delete v.silk;
    if(practiceId)return v.practice===true&&v.session.caseId===practiceId&&!['tale','sail','cave','duel','won'].includes(v.page)?v:null;
    if(v.practice||v.page==='approach'||!route.includes(v.session.caseId))return null;
    const prev=v.previous??[];
    if(!Array.isArray(prev)||prev.length!==route.indexOf(v.session.caseId)||
       prev.some((r,i)=>r?.session?.caseId!==route[i]||!Array.isArray(r.session.clues)))return null;
    if(wind){
      if(['cave','duel'].includes(v.page))return null;
      if(['sail','won'].includes(v.page)){
        if(prev.length!==2||!v.note)return null;
        if(!validWind(v.wind,challenges(stops(prev,v))))v.wind=startRun();
        v.page=['won','log'].includes(v.wind.scene)?'won':'sail';
      }
    }
    return v;
  } catch { return null; }
}
const toggle = (ids:string[], id:string) => ids.includes(id) ? ids.filter(i=>i!==id) : [...ids,id];
const time = (t:number) => [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');
const groups = {cc:'主訴',hx:'病史與擔心',ros:'系統'};
const lex: Record<string,string> = {'q-location':'L 位置','q-character':'Q 性質','q-severity':'Q 程度','q-onset':'O 起始','q-factors':'P / E 加重與緩解','q-radiate':'R 放射','q-assoc':'A 伴隨症狀'};

// Selected art is a painted storyboard, including obsolete option labels.
// Place the live controls over those areas, keeping the illustration at its native ratio.
const frames: Partial<Record<Page,string>>={port:'E',plan:'QP',report:'J',hand:'S1',reflect:'S4',won:'W'};
const artPath=(name:string)=>image('voyage/frames/'+name+'.webp');

const slots=['現在','同步','再評估'];
const names:Record<string,string>={ 't-ecg':'心電圖','t-blood':'抽血','t-cxr':'胸部 X 光','t-glucose':'血糖',
 't-us':'超音波','t-urine':'驗尿','t-ct':'頭部斷層','t-lp':'腰椎穿刺','t-img':'腰椎影像',
 't-doppler':'血管超音波','t-xray':'X 光','t-stool':'糞便潛血','t-swab':'皮膚檢體' };
function Picture({name,setting,children}:{name:string;setting?:ReactNode;children:ReactNode}){
  return <div className={'paint frame-'+name}>
    {setting??<img className="paint-base" src={artPath(name)} alt={'伊塔洛斯分鏡 '+name}/>}
    {children}
  </div>;
}

function battle(s: Session, stage:number) {
  const c=caseById(coast[0]);
  const clue = (id:string) => clueOf(c,id).text;
  const first = s.clues.includes('c-onset') ? 'c-onset' : s.clues.includes('c-factors') ? 'c-factors' : 'c-onset';
  const counter = first==='c-factors'||s.clues.includes('c-chest-touch') ? 'c-chest-touch' : 'c-factors';
  const source = (id:string) => s.clues.includes(id) ? '你的手記' : '孟拓補充';
  return [
    {name:'辨認變化', story:'「傍晚搬燈時發作。你只需要記得這件事。」', hint:'從林秋的說法中，找出休息或動作對症狀的影響。',
      choices:[['時間', '傍晚，同伴扶他進公會。'],[source(first),clue(first)],['職業','他是港口的燈匠。']],
      answer:1, why:'時間和工作是背景。比較誘發與緩解，才看得出症狀的變化。'},
    {name:'拆穿偏見',story:'「他搬了重物，一定是胸壁拉傷。還用再查嗎？」',
      hint:'選一條最能反駁「搬重物就是拉傷」的證據。',
      choices:[[source(counter),clue(counter)],['現場','他當時正在搬起銅燈。'],['身分','他今年五十八歲。']],
      answer:0,why:clueOf(c,counter).why!+' 這是一條反證，還不能單憑它定案。'},
    {name:'換一雙眼睛',story:'另一位旅人說：「我跟林秋一樣，搬完箱子胸口就痛。」',
      hint:'你還沒問他其他問題。怎麼避免再次落入獨眼蛾的陷阱？',
      choices:[['沿用','他和林秋一樣，直接抄下上次的判斷。'],['忽略','他沒提到其他症狀，就記作全部沒有。'],['重查','先聽他描述變化，重新評估，找出與原先猜想不符的地方。']],
      answer:2, why:'沒問過的事仍是未知。把假設留給證據驗證，別讓上一位病人替下一位作答。'},
  ][stage];
}

export function Ithaca({hero, onClassic, onSettings, landing}: {hero:string; landing?:{replay:(start?:number,weather?:number)=>void; storageKey:string; harbor:string; atlas:Anchorage[]; windOnly?:boolean}; onClassic?():void; onSettings?():void}) {
  const saveKey=landing?.storageKey??KEY;
  const preview=!!landing?.windOnly;
  const windKey=saveKey+'.aeolia';
  const [lastCoast,setCoast]=useState(()=>saved(saveKey));
  const [lastWind,setWind]=useState(()=>saved(windKey,undefined,true));
  const [chart,showChart]=useState<number|null>(null);
  const [rehearsal,rehearse]=useState<Shipmate|null>(null);
  const [passbook,carry]=useState(false);
  const [flight,fly]=useState<number|null>(null);
  const [returning,returnHome]=useState(false);
  const practiceKey=(id:string)=>saveKey+'.practice.'+id;
  const memory=useRef(new Map<string,Trip>());
  const readPractice=(id:string)=>memory.current.get(id)??saved(practiceKey(id),id);
  const complete=(v:Trip|null)=>v?.page==='won'&&v.previous?.length===2;
  const [friend,befriend]=useState(()=>complete(lastCoast)||loadCrew(saveKey+'.moth')==='1');
  const [frog,rescue]=useState(()=>complete(lastWind)||loadCrew(saveKey+'.frog')==='1');
  const [mate,assign]=useState<Shipmate>(()=>frog&&(preview||loadCrew(saveKey+'.aboard')==='frog')?'frog':'moth');
  const [windMenu,chooseCoast]=useState(()=>preview||!!landing&&friend&&loadCrew(saveKey+'.chapter')==='2');
  const last=windMenu?lastWind:lastCoast;
  function boardShip(who:Shipmate){
    if(who==='frog'?!frog:!friend)return;
    assign(who);sfx.clue();try{localStorage.setItem(saveKey+'.aboard',who)}catch{fail(true)}
  }
  function selectChapter(wind:boolean){
    if(wind?!friend&&!preview:preview)return;
    clearPanels();showChart(null);chooseCoast(wind);sfx.page();
    try{localStorage.setItem(saveKey+'.chapter',wind?'2':'1')}catch{fail(true)}
  }
  function openWind(){
    if(!friend&&!preview)return;
    selectChapter(true);
    store(lastWind??fresh(heights[0]));
  }
  const [trip,setTrip]=useState<Trip|null>(()=>
    landing&&location.hash==='#record'?{...fresh(),page:'port'}:null
  );
  const [muted,mute]=useState(!sound.on);
  const [book,openBook]=useState(false);
  const [restart,confirmRestart]=useState(false);
  const [failed,fail]=useState(false);
  const [spot,setSpot]=useState('');
  // Visual cues are ephemeral. Never store an unfinished reaction in a case.
  const [cue,react]=useState({id:0,signal:'',line:'',page:''});
  function signal(signal:string,line=''){
    react(prev=>({signal,line,page:trip?.page??'',id:prev.id+1}));
  }
  const [flashes,setFlashes]=useState(()=>!still());
  const [film,showFilm]=useState(false);
  const [reveal,setReveal]=useState(false);
  const [part,choosePart]=useState('整體');
  const [manual,showManual]=useState(false);
  const [brief,setBrief]=useState(0);
  const [test,selectTest]=useState('');
  const body=useRef<HTMLDivElement>(null);
  const loom=useRef<HTMLDivElement>(null);
  const methods=useRef<HTMLDivElement>(null);
  const glint=useRef<HTMLSpanElement>(null);
  function tapFeedback(event:React.MouseEvent<HTMLElement>){
      // Questions can disappear on selection. Keep the feedback on the room layer.
      const button=event.target instanceof Element && event.target.closest('button:enabled');
      const spark=glint.current;
      if(!button||!spark?.animate||still())return;
      const rect=button.getBoundingClientRect();
      const x=event.detail?event.clientX:rect.left+rect.width/2;
      const y=event.detail?event.clientY:rect.top+rect.height/2;
      // Animate in viewport space. An invisible, absolutely positioned
      // ring left in the page can shrink the viewport after a rotation.
      const here='translate('+x+'px,'+y+'px) ';
      spark.getAnimations().forEach(a=>a.cancel());
      spark.animate([
        {transform:here+'scale(.15)',opacity:0.95},
        {transform:here+'scale(.69)',opacity:.88,offset:.32},
        {transform:here+'scale(1)',opacity:0}
      ],{duration:480,easing:'ease-out'});
    }
  const page=trip?.page;
  useEffect(()=>{
    if(!reveal)return;
    const timer=setTimeout(()=>setReveal(false),2300);
    return ()=>clearTimeout(timer);
  },[reveal]);
  useEffect(()=>{body.current?.scrollTo(0,0);},[page,book,trip?.stage,trip?.debriefed,trip?.oral?.length,trip?.session.pending[0],trip?.session.needCommit,trip?.solved,brief,trip?.engraved,trip?.session.explained]);
  // Mobile scrollbars disappear. A small point on the brass rule stays lit
  // while more questions or cards are still below the visible pane.
  useEffect(()=>{
    const el=body.current;
    if(!el||(page!=='ask'&&page!=='exam'))return;
    const indicate=()=>{el.toggleAttribute('data-below',el.scrollHeight-el.clientHeight-el.scrollTop>6)};
    const observer=new ResizeObserver(indicate);
    observer.observe(el);
    for(const child of el.children)observer.observe(child);
    el.addEventListener('scroll',indicate,{passive:true});
    indicate();
    return ()=>{observer.disconnect();el.removeEventListener('scroll',indicate)};
  },[trip,page,book,manual,part,brief]);
  function persist(t:Trip){
    const id=t.session.caseId;
    const wind=secondIsland(id);
    // Old ledgers can predate the separate shipmate flag. Preserve an earned
    // companion before replacing the only copy of a completed voyage.
    if(!t.practice&&!complete(t)&&(wind?frog:friend))localStorage.setItem(saveKey+(wind?'.frog':'.moth'),'1');
    localStorage.setItem(t.practice?practiceKey(id):wind?windKey:saveKey,JSON.stringify(t));
    if(!t.practice){
      localStorage.setItem(saveKey+'.chapter',wind?'2':'1');
      if(complete(t))localStorage.setItem(saveKey+(wind?'.frog':'.moth'),'1');
    }
    fail(false);
  }
  function store(t:Trip){
    setTrip(t);
    const id=t.session.caseId;
    if(t.practice)memory.current.set(id,t);
    else if(secondIsland(id)){setWind(t);chooseCoast(true);if(complete(t))rescue(true)}
    else {setCoast(t);chooseCoast(false);if(complete(t))befriend(true)}
    try{persist(t)}catch{fail(true)}
  }
  function clearPanels(){
    signal('');
    setBrief(0);setSpot('');selectTest('');choosePart('整體');showManual(false);
    openBook(false);confirmRestart(false);setReveal(false);returnHome(false);fly(null);
  }
  function imported(){
    const c1=saved(saveKey),c2=saved(windKey,undefined,true);
    const moth=complete(c1)||loadCrew(saveKey+'.moth')==='1';
    const frog=complete(c2)||loadCrew(saveKey+'.frog')==='1';
    memory.current.clear();clearPanels();setTrip(null);showChart(null);
    setCoast(c1);setWind(c2);befriend(moth);rescue(frog);
    assign(frog&&(preview||loadCrew(saveKey+'.aboard')==='frog')?'frog':'moth');
    chooseCoast(preview||!!landing&&moth&&loadCrew(saveKey+'.chapter')==='2');fail(false);
  }
  function enterChart(i?:number){
    if(trip&&failed){ // Permit a retry without ever discarding the active case.
      try{persist(trip)}
      catch{return}
    }
    clearPanels();setTrip(null);sfx.page();
    let index=i??0;
    if(i===undefined)try{index=Number(localStorage.getItem(saveKey+'.island'))||0}catch{}
    showChart(landing?.atlas[index]?index:0);
  }
  function practice(id:string,repeat=false){
    const index=landing?.atlas.findIndex(a=>a.ids.includes(id))??-1;
    if(index<0)return;
    const old=readPractice(id);
    clearPanels();showChart(null);sfx.page();
    try{localStorage.setItem(saveKey+'.island',String(index))}catch{}
    store(old&&(!repeat||!old.finished)?old:{...fresh(id),page:'approach',practice:true,previousNote:old?.note});
  }
  function resumeMain(){
    clearPanels();showChart(null);
    if(last)store(last);else start('tale');
  }
  const endRehearsal=()=>{rehearse(null);mute(!sound.on)};
  if(flight!==null)return <WindVoyage leg={flight} flashes={flashes} finish={()=>{fly(null);mute(!sound.on)}}/>;
  if(landing&&rehearsal==='frog')return <WindDemo exit={endRehearsal} storageKey={windKey+'.trial'}/>;
  if(landing&&rehearsal==='moth')return <MothDemo exit={endRehearsal}/>;
  if(landing&&chart!==null)return <Archipelago atlas={landing.atlas} image={image}
    initial={chart} depart={id=>practice(id)} home={()=>showChart(null)} main={resumeMain} hasMain={!!last}
    companion={friend} frog={frog} mate={mate} choose={boardShip} inspect={id=>{
      const item=readPractice(id);
      return item?{step:item.page==='port'?'診間準備':pages[item.page],finished:!!item.finished,complete:!!(item.finished||item.previousNote)}:null;
    }}/>;
  const audio=<button onClick={()=>{sound.on=!sound.on; mute(!sound.on);sfx.tap();}}>{muted?'開啟聲音':'關閉聲音'}</button>;
  function start(at:'tale'|'sea'|'quay'|'inside'){
    confirmRestart(false);setBrief(0);setSpot('');selectTest('');choosePart('整體');showManual(false);openBook(false);
    store({...fresh(windMenu?heights[0]:coast[0]),page:at==='tale'?'tale':'port'});
    if(at==='sea'||at==='quay'){
      if(windMenu)fly(0);else landing?.replay(at==='sea'?0:13);
    }
  }
  if(!trip||!page) return <main className="ith it-home" data-wind={windMenu} onClickCapture={tapFeedback}>
    <span ref={glint} className="tap-glint" aria-hidden="true"/>
    <div className="it-harbor" aria-hidden="true">
      {landing?<HarborLight art={windMenu?aeolian('zephyr'):landing.harbor}/>:<video muted autoPlay loop playsInline poster={image('voyage/sea.webp')} src={image('voyage/crossing.mp4')}/>}
    </div>
    {/* Decode the two page paintings before the cover opens, including on rotation. */}
    <img hidden src={image('voyage/journal-tall.webp')} alt="" decoding="async"/>
    <img hidden src={image('voyage/journal.webp')} alt="" decoding="async"/>
    <Dust count={16}/><div className="it-welcome">
      {landing&&friend&&!preview&&!restart?<nav className="volumes" aria-label="切換主線章節">
       <button aria-pressed={!windMenu} onClick={()=>selectChapter(false)}>一　伊塔洛斯</button>
       <button aria-pressed={windMenu} onClick={()=>selectChapter(true)}>二　埃俄利亞</button>
      </nav>:<div className="it-kicker">{windMenu?'埃俄利亞　✦　第二章':'伊塔洛斯　✦　第一章'}</div>}
      <Insignia/>
      {windMenu?<><div className="it-route">風的方向　·　喘</div>
       <p>老船長在床沿坐了一夜。岸邊的帆全鼓著，桅頂的旗子卻一動也沒動。</p>
       <p>帶著伊安的巡診包，走過風車原和雲橋。三封委託都只寫了一個「喘」字。</p></>:<>
      <div className="it-route">鐘聲之前　·　胸痛巡診</div>
      <p>鐘響了，霧港的燈塔卻一片漆黑。唯一能點燈的林秋，正喘著氣等你靠岸。</p>
      <p>你是見習專科護理師伊安。照顧三位病人，帶著手記出海，找出讓人只看見一個答案的劫影。</p></>}
      {last&&!restart?<><button className="it-primary" onClick={()=>store(last)}>繼續試玩 · {windMenu?last.page==='won'?last.wind?.scene==='log'?'回港手記':'聽風':last.page==='sail'?'風門試煉':last.page==='port'?'診間準備':last.page==='tale'?'風的方向':pages[last.page]:pages[last.page]}　→</button>
        <div className="last-stop">✧　{windMenu&&last.wind?'風門試煉　·　'+(last.page==='won'?'已破劫':'第 '+(last.wind.step+1)+' 步'):caseById(last.session.caseId).patient.name+'　·　已記錄 '+last.session.clues.length+' 條線索'}</div></>:<>
        {restart&&<p role="alert">選擇起點後會取代這一章的進度。已收集的船伴會保留。</p>}
        <button className="it-primary" onClick={()=>start('tale')}>{restart?'確定重開':'開始試玩'} · 翻開航海日誌　→</button>
        {landing&&<div id="entry-choices"><button id="from-sea" onClick={()=>start('sea')}>從出航開始</button>
          {!windMenu&&<button id="from-quay" onClick={()=>start('quay')}>沿石階上岸</button>}
          <button id="inside" onClick={()=>start('inside')}>直接進屋</button></div>}
      </>}
      {landing&&friend&&!windMenu&&!restart&&!lastWind&&<button className="it-primary" onClick={openWind}>翻開第二章 · 風的方向　→</button>}
      {landing&&!restart&&!preview&&<button className="chart-open" onClick={()=>enterChart()}><b>✧　自由巡診</b><span>十二島海圖　›</span></button>}
      {!restart&&friend&&frog&&<Crew mate={mate} choose={boardShip}/>}
      {onClassic&&<button onClick={onClassic}>原版公會與練習</button>}
      <div className="it-tools">{landing&&!restart&&<button onClick={()=>rehearse(windMenu?'frog':'moth')}>{windMenu?'風門試煉':'劫影試煉'}</button>}{last&&<button onClick={()=>confirmRestart(!restart)}>{restart?'取消':'重新開始'}</button>}{landing&&!restart&&<button onClick={()=>{sfx.page();carry(true)}}>航程存檔</button>}{onSettings&&<button onClick={onSettings}>設定</button>}{audio}</div>
      {passbook&&<Passbook storageKey={saveKey} solo={preview} restored={imported} close={()=>carry(false)}/>}
      <small>{preview?'第二章獨立試玩 · 進度另存本機':'虛構教學試演 · 進度僅存本機'} · 內容待審閱</small>
    </div>
  </main>;

  const t=trip,b=t.board,previous=t.previous??[];
  const wind=!t.practice&&secondIsland(t.session.caseId);
  const route=wind?heights:coast;
  const lair=page==='duel'||page==='cave';
  const first=previous[0]?.session??t.session;
  const s=lair?first:t.session,c=caseById(s.caseId),patient=c.patient.name;
  const islandIndex=t.practice&&landing?landing.atlas.findIndex(a=>a.ids.includes(s.caseId)):-1;
  const island=landing?.atlas[islandIndex];
  const leg=island?island.ids.indexOf(s.caseId):route.indexOf(t.session.caseId);
  const exitLabel=island?'‹ 海圖':'‹ 首頁';
  function leave(){
    if(island)enterChart(islandIndex);
    else{clearPanels();setTrip(null)}
  }
  if(landing&&wind&&(page==='sail'||page==='won')){
    const records=stops(previous,t);
    const run=t.wind??startRun();
    const save=(next:SilkRun)=>{
      store({...t,wind:next,page:['log','won'].includes(next.scene)?'won':'sail'});
    };
    if(run.scene==='log')return <WindReturn records={records} run={run} failed={failed} mate={mate} choose={boardShip}
      preview={preview} home={leave} chart={()=>enterChart(2)} replay={()=>save({...run,scene:'won'})}/>;
    return <WindTrial records={records} run={run} save={save} failure={failed}
      exit={()=>{mute(!sound.on);leave()}} back={()=>{save({...run,scene:'log'});fly(4)}}/>;
  }
  if(landing&&returning&&page==='won')return <Homecoming
    earned={friend} onBack={()=>returnHome(false)} onSail={()=>enterChart(1)}
     continueWind={friend?openWind:undefined} windStarted={!!lastWind}
    records={[...previous,{session:s,note:t.note}].map(r=>({
     name:caseById(r.session.caseId).patient.name,look:caseById(r.session.caseId).patient.look,note:r.note,quote:remembered(r.session),
     asked:r.session.asked.length,examined:r.session.examined.length
    }))}/>;
  // Keep old one-case shortcuts and pre-existing duels playable. The full
  // three-case run enters the new gates directly after its storm crossing.
  if(landing&&previous.length===2&&(page==='sail'||(page==='won'&&t.silk))){
    return <>
      <div className="silk-main" inert={film}>
       <MothTrial arriving={film} run={t.silk??startRun(false)} failure={failed}
        notes={[...previous,{session:s,note:t.note}].map(r=>({id:r.session.caseId,clues:r.session.clues,note:r.note}))}
        save={(silk,strikes=0)=>store({...t,silk,strikes,page:['won','log'].includes(silk.scene)?'won':'sail'})}
        exit={()=>{mute(!sound.on);leave()}} home={()=>{
          mute(!sound.on);returnHome(true);
          if(!still())landing.replay(0,3);
        }}/>
      </div>
      {film&&<div className="ith silk-crossing"><Arrival leg={3} flashes={flashes} asset={image} done={()=>showFilm(false)}/></div>}
    </>;
  }
  if(island&&page==='approach')return <Approach entry={island} leg={leg} image={image}
    back={leave} failed={failed} arrive={()=>{sfx.page();store({...t,page:'port'})}}/>;
  const look=c.patient.look;
  const weather=conditions(look,c.scene.endsWith('-rain'));
  const roomKey=painted(look)||['zhang','pu'].includes(look)?look:c.shadow.look??'lin';
  const cast={actor:look,patient,place:island?.island??(wind?'埃俄利亞':'伊塔洛斯'),location:roomKey,wet:c.scene.endsWith('-rain')};
  const moment=cue.page===page?{cue:cue.signal,line:cue.line,eventId:cue.id}:{};
  const scene=page==='port'||page==='hand'?<LanternRoom {...cast} mode={page==='port'?'entry':'hand'} {...moment}/>:undefined;
  function depart(boss=false){
    setBrief(0);choosePart('整體');selectTest('');setSpot('');openBook(false);showManual(false);
    if(wind){
      sfx.page();fly(leg+1);
      if(leg===2)patch({page:'sail',wind:startRun(),lines:[]});
      else store({...fresh(route[leg+1]),previous:stops(previous,t),page:'port'});
      return;
    }
    if(!boss&&leg<2&&landing)landing.replay(0,leg+1);
    else showFilm(true);
    if(boss||leg===route.length-1)go('sail');
    else store({...fresh(route[leg+1]),previous:[...previous,{session:s,note:t.note}],page:'port'});
  }
  const draft=t.draft??{};
  const setDraft=(value:Record<string,string>)=>patch({draft:value});
  const patch=(p:Partial<Trip>)=>store({...t,...p});
  function go(next:Page){signal('');sfx.page();openBook(false);patch({page:next,lines:[]});}
  function act(a:Action,extra:Partial<Trip>={}){
    const {session,events}=perform(c,s,a);
    const lines:string[]=[];
    for(const e of events){
      if(e.type==='say')lines.push((e.who==='patient'?patient+'　':e.who==='mentor'?'孟拓　':e.who==='doctor'?'醫師　':e.who==='you'?'你　':'')+toYou(e.text,hero));
      if(e.type==='reject'||e.type==='toast')lines.push(e.text);
      if(e.type==='vitals')lines.push('體溫 '+e.v.bt+' °C　呼吸 '+e.v.rr+' 次／分');
      if(e.type==='bell')sfx.bell();
      if(e.type==='worsen')sfx.alarm();
      if(e.type==='read') (e.ok?sfx.key:sfx.miss)();
    }
    if(a.type!=='read')sfx.tap();
    if(['ask','exam','explain','vitals','call','advance'].includes(a.type)&&!events.some(e=>e.type==='reject')){
      const said=lines.find(x=>x.startsWith(patient+'　'))?.slice(patient.length+1);
      signal('id' in a?a.id:a.type,said);
    }
    patch({session,lines,...(events.some(e=>e.type==='reject')?{}:extra)});
  }
  const next=(label:string,dest:Page,disabled=false)=><button className="it-primary" disabled={disabled} onClick={()=>go(dest)}>{label}　→</button>;
  const clinic=['port','ask','exam','stars','scale','plan','report','hand'].includes(page);
  const pending=s.pending.length?clueOf(c,s.pending[0]):null;
  const v=s.vitalsSeen?.v;
  const game=page==='duel'?battle(first,t.stage):null;
  const proof=s.clues.filter(id=>clueOf(c,id).tell||id==='c-vitals'||id==='c-look');
  const hp=[100,70,30,0][t.stage+Number(t.solved)];
  const score=scoreSession(c,s);
  const notes=takeaways(c,s,score);
  if(!island&&s.asked.includes('q-concern')&&reminders[leg])notes.unshift((wind?islandNotes:reminders)[leg]);
  const forms=(choose:(id:string)=>void,selected:string[]=[],label='選擇診斷')=><div className="it-grid" role="group" aria-label={label}>{c.forms.map(f=><button key={f.id} disabled={label==='待排除'&&b.likely===f.id} aria-pressed={selected.includes(f.id)} onClick={()=>choose(f.id)}>{f.name}</button>)}</div>;
  const journal=<><h3>手記 · {s.clues.length} 條線索</h3><div className="case-journal">
    <div className="journal-meta">{patient}　·　{time(s.time)}　{v?'血壓 '+v.bp+'　心跳 '+v.hr:''}</div>
    {!lair&&t.recall?.ideas.map((idea,i)=><p key={i}>✦ {idea.title}　·　{clueOf(c,idea.clue).text}</p>)}
    {!s.clues.length&&<p>問診與評估取得的線索會寫在這裡。</p>}
    {s.clues.map(id=><p key={id}>✧ {clueOf(c,id).text}</p>)}
    {s.ordered.map(o=><p key={o.id}>{c.tests.find(k=>k.id===o.id)?.label} · {s.results.includes(o.id)?c.tests.find(k=>k.id===o.id)?.result:c.tests.find(k=>k.id===o.id)?.pending||'已提出，尚無結果'}</p>)}</div></>;
  let panel:ReactNode;

  if(book)panel=<>{journal}<button className="it-primary" onClick={()=>openBook(false)}>回到當前步驟</button></>;
  else if(pending||s.needCommit) panel=<>
    <h3>{pending?'判讀線索':'孟拓的追問'}</h3>
    <p>{pending?pending.text:'到目前為止，你最擔心哪一個？'}</p>
    {pending&&<p>這讓哪個診斷{pending.tell!.dir===1?'更有可能':'比較不像'}？</p>}
    {forms(form=>act(pending?{type:'read',clue:pending.id,form}:{type:'commit',form}))}</>;
  else switch(page){
    case 'tale':return <Chapter wind={wind} asset={image} home={()=>{mute(!sound.on);setTrip(null)}} sail={()=>{mute(!sound.on);warmVoyage();patch({page:'port',lines:[]});if(wind)fly(0);else if(landing)landing.replay();else showFilm(true)}}/>;
    case 'port': {
      const opening=c.questions.filter(q=>q.group==='open');
      const todo=opening.find(q=>!s.asked.includes(q.id));
      panel=<>{t.lines.length&&!spot?
        <div className="first-words" role="status" key={t.lines.join('')}>{t.lines.map((line,i)=><p key={i}>{line}</p>)}</div>:
        <p className={t.lines.length&&!spot?'port-context':''}>{spot||c.reading.lines.join('')}</p>}
        <div className="it-tabs">
          {todo?<button className="it-primary" onClick={()=>{setSpot('');act({type:'ask',id:todo.id});}}>{todo.label} · {opening.indexOf(todo)+1}/3</button>:
          <button className="it-primary" onClick={()=>{showManual(false);patch({page:'ask',group:'cc',lines:[]});}}>開始床邊問診　→</button>}
          <button onClick={()=>{signal('window');setSpot(wind?windowViews[leg]:island?island.travel[leg]:painted(look)?viewFromWindow[look]:'海風吹過窗簾，金絲沿著窗框一路纏到碼頭。')}}>看窗外</button>
          {island?<button onClick={()=>go('approach')}>重看登島</button>:<button onClick={()=>wind?fly(leg):landing?landing.replay(0,leg):showFilm(true)}>{wind&&leg?'重走來路':'重看入港'}</button>}
        </div></>;break;
    }
    case 'ask': panel=null;break;
    case 'exam':panel=null;break;
    case 'stars':panel=null;break;
    case 'scale':panel=<>
      <small>未問或未查的資料仍是未知，不能當成反證。</small>
      <details><summary>回看星圖與先前判讀</summary>
        {t.proofId&&<p>連線依據　{clueOf(c,t.proofId).text}</p>}
        {[1,-1].map(dir=>{
          const reads=s.reads.filter(r=>r.form===b.likely&&clueOf(c,r.clue).tell?.dir===dir);
          return <div key={dir}><b>{dir===1?'支持':'反對'} · 先前的線索判讀</b>
            {reads.length?reads.map(r=><p key={r.clue}>{clueOf(c,r.clue).text}{!r.ok&&'（待複核）'}</p>):<p>尚無紀錄</p>}</div>;
        })}
      </details>
      {!!t.recall?.ideas.length&&<details><summary>回看我的假設與線索（不計分）</summary>
        {t.recall.ideas.map((idea,i)=><p key={i}>{idea.title}　·　{clueOf(c,idea.clue).text}</p>)}
      </details>}
      <h3>選一句問題摘要</h3>
      {shuffled(c.id,c.summaries).map(x=><button key={x.id} aria-pressed={b.summary===x.id} onClick={()=>patch({board:{...b,summary:x.id}})}>{x.text}</button>)}
      <button className="it-primary" disabled={!b.summary} onClick={()=>act({type:'board',board:b},{page:'plan'})}>提交判斷，安排計畫　→</button></>;break;
    case 'plan': {
      const pendingTests=c.tests.filter(k=>draft[k.id]&&!s.ordered.some(o=>o.id===k.id)).sort((a,b)=>slots.indexOf(draft[a.id])-slots.indexOf(draft[b.id]));
      panel=<>
        <div className="rubric"><b>檢查陶牌</b><span>{s.ordered.length} 已提出　·　{pendingTests.length} 待確認</span></div>
        <div className="ceramics">{c.tests.map(k=>{
          const sent=s.ordered.some(o=>o.id===k.id);
          return <button key={k.id} aria-label={k.label+' '+(sent?'已提出':draft[k.id]||'未安排')} aria-pressed={test===k.id} disabled={sent} onClick={()=>{selectTest(test===k.id?'':k.id);sfx.tap()}}>
            <TileMark id={k.id}/><b>{names[k.id]}</b><small>{sent?'✓ 已提出':draft[k.id]||'未安排'}</small>
          </button>;
        })}</div>
        <p className="slot-tip" aria-live="polite">{test?c.tests.find(k=>k.id===test)?.label+'　·　請點上方時機':pendingTests.length?'點已排好的陶牌可改排或移除。確認後才會提出計畫。':s.ordered.length?'可繼續安排，或帶著現有資料回報。':'先選陶牌，再點安排時機。這裡只提出計畫，不會執行治療。'}</p>
        <div className="it-tabs">
          {test&&draft[test]&&<button onClick={()=>{setDraft({...draft,[test]:''});selectTest('')}}>移除陶牌</button>}
          {pendingTests.length>0&&<button className="it-primary" onClick={()=>{
            let state=s;const lines:string[]=[];const plans={...t.plans};
            for(const k of pendingTests){
              const result=perform(c,state,{type:'test',id:k.id});
              state=result.session;
              if(state.ordered.some(o=>o.id===k.id))plans[k.id]=draft[k.id];
              for(const e of result.events){
                if(e.type==='say')lines.push(e.text);
                if(e.type==='bell')sfx.bell();
                if(e.type==='worsen')sfx.alarm();
              }
              if(state.pending.length||state.needCommit||state.worsenedAt!==s.worsenedAt)break;
            }
            selectTest('');sfx.clue();patch({session:state,plans,lines});
          }}>確認安排</button>}
          {next(s.report?'回到交班':'向醫師回報',s.report?'hand':'report',!s.ordered.length||pendingTests.length>0)}
        </div>
        {s.ordered.map(o=>{const k=c.tests.find(x=>x.id===o.id)!;return <p key={o.id}>{k.label} · {s.results.includes(o.id)?k.result:k.delay===undefined?'本案無檢驗回覆':'等待回覆'}</p>})}
        {frog&&(mate==='frog'||preview)&&s.ordered.length>0&&<ReplayTiles stop={t}/>}
        <div className="it-tabs"><button onClick={()=>act({type:'vitals'})}>重測生命徵象</button><button onClick={()=>act({type:'watch'})}>觀察 30 秒</button><button onClick={()=>go('stars')}>修改鑑別診斷</button></div>
      </>;break;
    }
    case 'report':{
      const parts=['判斷','請求','依據'];
      const filled=[!!t.assessment,!!t.requests.length,!!t.evidence];
      panel=<>
        <div className="brief-tabs">{parts.map((label,i)=><button key={label} aria-pressed={brief===i} onClick={()=>{setBrief(i);sfx.page()}}>{filled[i]?'✓':i+1}　{label}</button>)}</div>
        <div className="brief-page" key={brief}>
          <h3>{['用一句話說明你的判斷','希望醫師做什麼？你會如何跟進？','選出最讓你擔心的一項發現'][brief]}</h3>
          {brief===0?shuffled(c.id,c.sbar.assessments).map(k=><button key={k.id} aria-pressed={t.assessment===k.id} onClick={()=>patch({assessment:k.id})}>{k.text}</button>):
           brief===1?<><small>可複選　·　已選 {t.requests.length} 項</small>{shuffled(c.id,c.sbar.requests).map(k=><button key={k.id} aria-pressed={t.requests.includes(k.id)} onClick={()=>patch({requests:toggle(t.requests,k.id)})}>{k.text}</button>)}</>:
           proof.map(id=><button key={id} aria-pressed={t.evidence===id} onClick={()=>patch({evidence:id})}>{clueOf(c,id).text}</button>)}
        </div>
        <div className="it-tabs"><button onClick={()=>brief?setBrief(brief-1):go('plan')}>{brief?'上一步':'返回調度台'}</button>
        {brief<2?<button className="it-primary" disabled={!filled[brief]} onClick={()=>{setBrief(brief+1);sfx.page()}}>繼續 · {parts[brief+1]} →</button>:
        <button className="it-primary" disabled={!filled.every(Boolean)} onClick={()=>act({type:'report',a:t.assessment,r:t.requests},{page:'hand'})}>送出短報　→</button>}</div>
      </>;break;
    }
    case 'hand':panel=wind&&!t.debriefed&&!s.explained?<Followup stage={leg} asked={s.asked} attempts={t.oral??[]}
      answer={choice=>patch({oral:[...t.oral??[],choice],lines:[]})} next={()=>patch({debriefed:true,lines:[]})}/>:s.explained?<><div className="rubric"><b>交班前核對</b><span>已向病人說明</span></div>
      <p>已回報 · {formOf(c,s.board.likely)?.name}　／　已向{patient}說明 {s.explained.length} 項</p>
      {t.evidence&&<blockquote>回報依據　{clueOf(c,t.evidence).text}</blockquote>}
      <details><summary>核對病歷與待回覆項目</summary>{journal}</details><button className="it-primary"  onClick={()=>act({type:'close'},{page:'reflect',lines:[]})}>確認交班，{weather==='rain'?'回船艙':'回甲板'}　→</button></>:<>
      <div className="rubric"><b>向{patient}說明接下來的安排</b><span>{t.explain.length} / 4 句</span></div>
      {shuffled(c.id,c.explain.filter(e=>!e.needsClue||s.clues.includes(e.needsClue))).map(k=><button key={k.id} disabled={t.explain.length>=4&&!t.explain.includes(k.id)} aria-pressed={t.explain.includes(k.id)} onClick={()=>patch({explain:toggle(t.explain,k.id)})}>{k.text}</button>)}
      <button onClick={()=>go('plan')}>回看檢查與計畫</button>
      <button className="it-primary" disabled={!t.explain.length} onClick={()=>act({type:'explain',ids:t.explain})}>向{patient}說明</button></>;break;
    case 'reflect':panel=!t.engraved?<><p>{s.calledBy==='mentor'?'你記得孟拓接過值班鐘的那一刻嗎？':s.calledAt===null?'回頭看看，這次是什麼讓你決定回報？':'你在 '+time(s.calledAt)+' 第一次通知了醫師。回頭看看，當時是什麼讓你做了決定？'}</p>
      {t.evidence&&s.clues.includes(t.evidence)&&<LogSlip number={s.clues.indexOf(t.evidence)+1} patient={patient} text={clueOf(c,t.evidence).text}/>}
      {!island&&<Crossings caseOrder={leg} names={route.map(id=>caseById(id).patient.name)}/>}
      <button className="it-primary" onClick={()=>{sfx.page();patch({engraved:true})}}>翻開手記</button></>:<>
      {!island&&remembered(s)?<blockquote className="heard-voice">{patient}「{remembered(s)}」</blockquote>:<p>{patient}的窗燈漸漸遠了。孟拓攤開你的手記。</p>}
      <div className="it-tile">巡診紀錄　{score.total} 分　·　安全{SAFETY_LABEL[score.safety]}<p>{score.safetyNote}</p></div>
      <p>你問了 {s.asked.length} 題，做了 {s.examined.length} 項身評。{s.calledBy==='mentor'?'孟拓代為通報。':s.calledAt!==null?'首次通知醫師在 '+time(s.calledAt)+'。':''}</p>
      <details><summary>查看評分與回饋</summary>{score.rows.map(r=><div className="score-line" key={r.id}><b>{r.name}　{r.got}/{r.max}</b><meter min={0} max={r.max||1} value={r.got}/><p>{r.notes.join(' ')}</p></div>)}</details>
      <h3>{t.finished?'寫給自己的提醒':'再來一次，你想提醒自己什麼？'}</h3>
      {t.previousNote&&<blockquote>上次的提醒　{t.previousNote}</blockquote>}
      {t.finished?<blockquote>{t.note}</blockquote>:notes.map(n=><button key={n} aria-pressed={t.note===n} onClick={()=>{
        patch({note:n});
        if(!island)requestAnimationFrame(()=>body.current?.querySelector('.next-tide + button')?.scrollIntoView({block:'nearest',behavior:still()?'instant':'smooth'}));
      }}>{n}</button>)}
      {island?<>{t.finished?<><p role="status">✧　手記已收好　·　{island.island}　{patient}</p>
        <div className="it-tabs"><button onClick={()=>practice(c.id,true)}>再練一次</button><button onClick={leave}>換個主訴</button></div>
        <button className="it-primary" onClick={()=>practice(island.ids[(leg+1)%island.ids.length])}>同島下一位 · {caseById(island.ids[(leg+1)%island.ids.length]).patient.name}　→</button>
        <button onClick={resumeMain}>回主線</button></>:<button className="it-primary" disabled={!t.note} onClick={()=>{sfx.done();patch({finished:true})}}>收進巡診手記　→</button>}
      </>:wind?<>{leg===2&&<label><input type="checkbox" checked={flashes} disabled={still()} onChange={e=>setFlashes(e.target.checked)}/> 雷雨閃光</label>}
        {t.note&&<div className="next-tide" role="status"><b>{tides[leg].title}</b><p>{tides[leg].line}</p></div>}
        <button className="it-primary" disabled={!t.note} onClick={()=>depart()}>寫進手記，{tides[leg].action}　→</button>
      </>:<>{leg!==1&&<label><input type="checkbox" checked={flashes} disabled={still()} onChange={e=>setFlashes(e.target.checked)}/> 雷雨閃光</label>}
      {t.note&&<div className="next-tide" role="status"><b>{['雲起　·　第二站','細雨　·　第三站','雷雨　·　島末試煉'][leg]}</b>
       <p>{['碼頭送來另一封委託。簡晴也說胸口痛，還特別提到林秋那天的事。','雨落在甲板上。船塢有人一直等著你，莫桐說這次已經拖了一個多月。','三頁手記被金絲纏在一起。提起船燈，沿著金絲找到海蝕洞。'][leg]}</p>
      </div>}
      <button className="it-primary" disabled={!t.note} onClick={()=>depart()}>寫進手記，開船前往{leg===2?'巢穴':caseById(route[leg+1]).patient.name+'身邊'}　→</button>
      {leg===0&&<button disabled={!t.note} onClick={()=>depart(true)}>單案試玩 · 直接前往巢穴</button>}</>}</>;break;
    case 'sail':panel=<>{[...previous,{session:s,note:t.note}].map(r=><blockquote key={r.session.caseId}>{caseById(r.session.caseId).patient.name}　·　{r.note}</blockquote>)}
      <p>繫船的纜繩上，金絲一根根亮了起來。船穿過霧牆，海浪的聲音忽然停了。</p>
      <p>孟拓「那隻蛾最愛說『一定是這樣』。帶上林秋的手記，我們去找牠。」</p>
      <button onClick={()=>showFilm(true)}>重看雷雨航程</button>{next('靠近洞口','cave')}</>;break;
    case 'cave':panel=<><p>燈芯向洞裡斜去。繭裡有個聲音，正一遍遍重複你寫下的判斷。</p>
      <blockquote>「{formOf(c,s.board.likely)?.name}……你確定只剩這個可能？」</blockquote>
      <p>三次交鋒，找出證據、反駁偏見、轉用到新情境。失手時可以翻手記，再試這一段。</p>
      <button className="it-primary" onClick={()=>{sfx.alarm();setReveal(!still());go('duel');}}>提燈走近　→</button></>;break;
    case 'duel':if(!game)break;panel=<>

      <div className="trial-progress">
        <h3>第{['一','二','三'][t.stage]}擊 · {game.name}</h3>
        <span aria-label={'完成 '+(t.stage+Number(t.solved))+' 擊'}>{[0,1,2].map(i=><i key={i} data-cut={i<t.stage+Number(t.solved)}/>)}</span>
      </div>
      <p>{game.hint}</p>
      {t.feedback&&<div role="status" className="it-tile">{t.feedback}</div>}
      {!t.solved?game.choices.map(([label,line],i)=><button key={line} onClick={()=>{
        setReveal(false);const ok=i===game.answer;
        (ok?sfx.key:sfx.miss)();
        patch({solved:ok,feedback:ok?'金絲斷裂！'+game.why:'孟拓「'+['先找出症狀隨時間或動作改變的那句話。','哪個發現會讓你懷疑拉傷這個解釋？','新病人有自己的故事。你知道哪些，又有哪些還沒問？'][t.stage]+'」再選一次。',strikes:t.strikes+Number(!ok)});
      }}><small>{label}　</small>{line}</button>):<button className="it-primary" onClick={()=>{
        if(t.stage===2){sfx.done();go('won');}
        else {sfx.page();patch({stage:t.stage+1,solved:false,feedback:''});}
      }}>{t.stage===2?'解開金繭':'迎接下一擊'}　→</button>}</>;break;
    case 'won':panel=<><p>巨翅落下，獨眼蛾縮成一個小小的船伴，輕輕停在提燈上。遠方，港口終於有了光。</p>
      <blockquote>「我只有一隻眼，你願意幫我多看一個可能嗎？」</blockquote>
      <div className="it-tile">獨眼蛾 · 三擊通過　／　補練 {t.strikes} 次<p>你的提醒　{t.note}</p></div>
      {landing?<button className="it-primary" onClick={()=>{sfx.page();returnHome(true)}}>提燈回港，翻開航海手記　→</button>:<small>本次試玩不影響經典模式成績。</small>}
      <button onClick={()=>patch({page:'duel',stage:0,solved:false,feedback:'',strikes:0})}>再戰獨眼蛾</button>
      <button onClick={()=>setTrip(null)}>回到首頁</button></>;break;
  }
  const setting=page==='reflect'?t.engraved?
    <MemoryPage patient={c.patient} location={roomKey} records={s} note={t.note} total={score.total}/>:<Council deck step={leg} sky={weather}/>:
    page==='plan'?<Orders sky={weather}/>:page==='report'?<Council step={brief} sky={weather}/>:scene;
  const art=page==='duel'?(reveal?'U':t.solved&&t.stage===0?'V1':['V3','V4','V5'][t.stage]):page==='reflect'&&t.engraved?'S3':frames[page];
  const blocked=!!pending||s.needCommit||book;
  const bell=<button className="it-call" disabled={s.bell} onClick={()=>act({type:'call'})}>{s.bell?'已通報':'緊急通報'}</button>;
  const top=clinic?<div className="live-status">{patient} {c.patient.age} 歲 · {time(s.time)}　{v?'血壓 '+v.bp+'　心跳 '+v.hr+'　SpO₂ '+v.spo2+'%':c.complaintName}{s.worsenedAt!==null&&' ⚠ 病況變化'}</div>:null;
  const onboard=s.asked.includes('q-explain');
  const hasFrameTitle=page==='plan'||page==='report'||page==='hand';
  const sent=(id:string)=>s.ordered.some(o=>o.id===id);
  if(page==='scale'){
    const likely=b.likely??'';
    return <main key="balance" className="ith bedside scene-scale" onClickCapture={tapFeedback} data-panel={book?'book':blocked?'read':'weigh'}>
      <span ref={glint} className="tap-glint" aria-hidden="true"/>
      <div className="watch">
        <button onClick={leave}>{exitLabel}</button>
        <span>{patient}　{c.patient.age} 歲　<span>{time(s.time)}</span></span>{bell}
      </div>
      <Balance key={likely} model={image('voyage/balance.glb')} sky={weather} sea={layer((weather==='sun'?'':weather+'-')+'terrace')}
        spec={c} session={s} likely={likely} proof={t.proofId} weights={t.weights?.[likely]??{}}
        save={weights=>patch({weights:{...t.weights,[likely]:weights}})}
        stars={()=>go('stars')} book={book} toggleBook={()=>openBook(!book)}
        summary={panel} overlay={blocked?panel:null} alert={failed?'本機無法寫入':s.worsenedAt!==null?'⚠ 病況變化':''}/>
    </main>;
  }
  if(page==='stars'){
    return <main className="ith bedside scene-stars" onClickCapture={tapFeedback} data-panel={book?'book':blocked?'read':'stars'}>
      <span ref={glint} className="tap-glint" aria-hidden="true"/>
      <div className="watch">
        <button onClick={leave}>{exitLabel}</button>
        <span>{patient}　{c.patient.age} 歲　<span>{time(s.time)}</span></span>{bell}
      </div>
      <StarMap companion={!!(island||wind)&&friend&&mate==='moth'} art={layer('astral')} spec={c} session={s} board={b} proof={t.proofId} draft={t.sky}
        recall={t.recall} remember={recall=>patch({recall,board:{...b,written:recall.ideas.map(x=>x.title)}})}
        save={(sky,likely,exclude,proofId)=>patch({sky,proofId,board:{...b,likely,exclude}})}
        back={()=>go('exam')} next={()=>go('scale')} book={book} toggleBook={()=>openBook(!book)}
        overlay={blocked?panel:null} alert={failed?'本機無法寫入':s.worsenedAt!==null?'⚠ 病況變化':''}/>
    </main>;
  }
  if(page==='exam'){
    const revealMethods=()=>requestAnimationFrame(()=>{
      const node=methods.current;
      if(!node)return;
      const long=node.offsetHeight>(body.current?.clientHeight??0)*.72;
      node.scrollIntoView({block:long?'start':'nearest',behavior:still()?'instant':'smooth'});
    });
    const findings=t.lines.filter(l=>!l.startsWith('你　')).map(l=>{
      const exam=c.exams.find(e=>l===e.label+'：'+e.finding);
      const entry=exam&&s.log.find(k=>k.type==='exam'&&k.id===exam.id);
      return entry?time(entry.t)+'　'+l:l;
    });
    // Bringing the hand back after reading a clue must not deal it again.
    // Keep each region in the same hit area after the first examination.
    const firstLook=!v&&!t.consent&&!s.examined.length;
    return <main key="exam" className="ith bedside scene-exam" onClickCapture={tapFeedback}
      data-first-look={firstLook?'':undefined} data-panel={book?'book':blocked?'read':'exam'}>
      <span ref={glint} className="tap-glint" aria-hidden="true"/>
      <LanternRoom mode="exam" {...cast} thread={loom} {...moment}/>
      <div className="watch">
        <button onClick={leave}>{exitLabel}</button>
        <span>{patient}　{c.patient.age} 歲　<span>{time(s.time)}</span></span>{bell}
      </div>
      <section className="exam-desk" aria-label="身體評估">
        <div className="exam-scroll" ref={body} key={book?'notes':blocked?'read':'exam'}>
          {(failed||s.worsenedAt!==null)&&<div className="observation" role="alert">{failed&&'本機無法寫入 '}{s.worsenedAt!==null&&'⚠ 病況變化'}</div>}
          <div className="exam-heading"><b>身體評估</b><span>已完成 {s.examined.length} / {c.exams.length}</span></div>
          {v&&<div className="measurements" key={s.vitalsSeen?.at} aria-live="polite">
            {Object.entries({'血壓':v.bp,'心跳':v.hr,'呼吸':v.rr,'血氧':v.spo2+'%','體溫':v.bt+'°C'}).map(([label,value])=><div key={label}>{label}<strong>{value}</strong></div>)}
          </div>}
          {!book&&findings.length>0&&<div className="exam-result" role="status" key={findings.join('')}>{findings.map((line,i)=><p key={i}>{line}</p>)}</div>}
          {blocked?<div className="exchange">{panel}</div>:<>
            <div className="prep">
              <button className={!v?'it-primary':''} onClick={()=>act({type:'vitals'})}>{v?'重測':'量'}生命徵象</button>
              <button className={v&&!t.consent?'it-primary':''} aria-pressed={t.consent} onClick={()=>{patch({consent:!t.consent,lines:[]});signal(t.consent?'':'consent');if(!t.consent)revealMethods()}}>{t.consent?'✓ 已取得同意':'說明並取得同意'}</button>
            </div>
            <AssessmentDeck exams={c.exams} examined={s.examined} consent={t.consent} part={part} methods={methods}
              select={(area,button)=>{
                playCard(button,loom.current);choosePart(area);sfx.tap();
                if(t.consent)revealMethods();
              }}
              perform={(e,button,done)=>{
                if(done)patch({lines:[e.label+'：'+e.finding]});
                else {
                  playCard(button,loom.current,e.label);
                  act({type:'exam',id:e.id,explain:t.consent});
                }
                body.current?.scrollTo(0,0);
              }}/>
          </>}
        </div>
        <nav aria-label="評估工具">
          <button disabled={blocked} onClick={()=>go('ask')}><Mark kind="feather"/>補問</button>
          <button aria-expanded={book} onClick={()=>openBook(!book)}><Mark kind="book"/>{book?'闔上':<>手記 <span className="note-count" key={s.clues.length}>{s.clues.length}</span></>}</button>
          <button disabled={blocked||!v||!s.examined.length} onClick={()=>s.phase===2?act({type:'advance'},{page:'stars'}):go('stars')}><Mark kind="sun"/>鑑別星圖</button>
        </nav>
      </section>
    </main>;
  }
  if(page==='ask'){
    const group=t.group==='open'?'cc':t.group;
    const list=c.questions.filter(q=>q.group===group);
    const rest=list.filter(q=>!s.asked.includes(q.id));
    const choice=(q:typeof list[number],full=false)=>{
      const heard=s.asked.includes(q.id);
      function ask(){
        showManual(false);
        if(heard){signal(q.id,q.answer);patch({lines:['你　'+toYou(q.ask,hero),patient+'　'+q.answer]})}
        else act({type:'ask',id:q.id});
      }
      return <button key={q.id} className="utterance" onClick={ask}>
        <span className="bead" aria-hidden>{heard?'✓':'✧'}</span>
        <span>{full&&<small>{heard?'重聽 · ':''}{lex[q.id]||q.label}</small>}{toYou(q.ask,hero)}</span>
      </button>;
    };
    const lastQuestion=t.lines.find(l=>l.startsWith('你　'))?.slice(2);
    const lines=t.lines.filter(l=>!l.startsWith('你　'));
    const drawer=manual&&!blocked;
    return <main className="ith bedside scene-talk" onClickCapture={tapFeedback} data-panel={book?'book':drawer?'manual':blocked?'read':'talk'}>
      <span ref={glint} className="tap-glint" aria-hidden="true"/>
      <LanternRoom mode="talk" {...cast} {...moment}/>
      <div className="watch">
        <button onClick={leave}>{exitLabel}</button>
        <span>{patient}　{c.patient.age} 歲　<span>{time(s.time)}</span></span>
        {bell}
      </div>
      {(s.worsenedAt!==null||failed||v)&&<div className="observation" role="alert">
        {s.worsenedAt!==null&&'⚠ 病況變化　'}{v&&('血壓 '+v.bp+'　心跳 '+v.hr+'　SpO₂ '+v.spo2+'%')}{failed&&'本機無法寫入'}
      </div>}
      <section className="conversation" aria-label="床邊問診">
        <div className="spoken" role="status" key={t.lines.join('')}>
          {lastQuestion&&!drawer&&!book&&!blocked&&lastQuestion.length<=24&&<p className="last-question">{lastQuestion}</p>}
          <div className="speaker"><span>✦</span>{!lines.length?patient+' · 床邊':lines[0].includes('　')?lines[0].split('　')[0]:'床邊紀錄'}</div>
          {!lines.length?<p>{c.reading.lines[2]}</p>:lines.map((l,i)=><p key={i}>{i?l:l.startsWith(patient+'　')?l.slice(patient.length+1):l.replace(/^(孟拓|醫師)　/,'')}</p>)}
        </div>
        <div className="exchange" ref={body} key={drawer?'manual':book?'notes':blocked?'read':'talk'}>
          {blocked?panel:drawer?<><div className="chapters" role="group" aria-label="問診分類">{(['cc','hx','ros'] as const).map(g=><button key={g} aria-pressed={group===g} onClick={()=>{body.current?.scrollTo(0,0);patch({group:g});}}>{groups[g]}</button>)}</div>
          {group==='cc'&&<div className="manual-label">LQQOPERA</div>}
          {list.map(q=>choice(q,true))}</>:rest.length?rest.slice(0,3).map(q=>choice(q)):<button onClick={()=>showManual(true)}>翻開問診手冊，換個方向或重聽</button>}
        </div>
        <nav aria-label="床邊工具">
          <button aria-expanded={drawer} disabled={blocked} onClick={()=>showManual(!manual)}><Mark kind="feather"/>{drawer?'收起手冊':'問診手冊'}</button>
          <button aria-expanded={book} onClick={()=>{showManual(false);openBook(!book);}}><Mark kind="book"/>{book?'闔上':<>手記 <span className="note-count" key={s.clues.length}>{s.clues.length}</span></>}</button>
          <button disabled={blocked||!s.asked.includes('q-cc')} onClick={()=>{showManual(false);s.phase===1?act({type:'advance'},{page:'exam'}):go('exam');}}><Mark kind="sun"/>身體評估</button>
        </nav>
      </section>
    </main>;
  }
  const floatingPort=page==='port'&&!pending&&!s.needCommit;
  const portBackground=floatingPort?layer('room-'+roomKey):null;
  return <main className={'ith folio scene-'+page+(lair||page==='sail'?' it-dark':'')+(floatingPort?'':' illuminated')} data-frame={art} data-book={book} data-solved={t.solved} onClickCapture={tapFeedback}>
    <span ref={glint} className="tap-glint" aria-hidden="true"/>
    <div className={'folio-inner'+(floatingPort?' port-overlay':'')} inert={film}
      style={portBackground?{'--port-art':'url("'+portBackground+'")'} as CSSProperties:undefined}>
    <header><button onClick={leave}>{exitLabel}</button>
      <span>{page==='port'&&!island?(leg+1)+' / 3　'+patient+'的委託':page==='port'?patient+'的委託':page==='reflect'&&weather==='rain'?'船艙手記':pages[page]}</span>
      {(clinic||lair)?<button onClick={()=>openBook(!book)}>{book?'返回':'手記 '+s.clues.length}</button>:audio}
      {clinic&&bell}</header>
    {floatingPort&&<div className="port-condition">{top}</div>}
    <section key={page} className="theatre">
      {art?<Picture key={art} name={art} setting={setting}>
        {!hasFrameTitle&&top}
        {(lair||page==='won'||page==='sail')&&<Dust/>}
        {page==='port'&&<>
          <button className="hot bed" onClick={()=>{openBook(false);if(onboard)patch({page:'ask',group:'cc',lines:[]});else setSpot(patient+'正望著你。先洗手、核對身分，說明今天的流程。');}}>{onboard?'開始問診':'到床邊'}</button>
          <button className="hot desk" onClick={()=>openBook(!book)}>翻閱手記</button>
          <button className="hot ring" disabled={s.bell} onClick={()=>act({type:'call'})}>{s.bell?'已通報':'呼叫支援'}</button>
        </>}
        {page==='plan'&&<>
          <div className="qp-title">✧　{patient}　·　安排時機　✧</div>
          <div className="plan-slots" data-active={!!test}>{slots.map((slot,i)=>{
            const assigned=c.tests.filter(x=>(t.plans[x.id]||draft[x.id])===slot);
            return <button key={slot} disabled={blocked||!test} onClick={e=>{
              sendTile(e.currentTarget,names[test]);setDraft({...draft,[test]:slot});selectTest('');sfx.clue()
            }}>
              <b>{slot}</b><span>{assigned.length?assigned.map(k=><em key={k.id}>{sent(k.id)?'✓ ':''}{names[k.id]}</em>):test?'＋ 放入':['Ⅰ','Ⅱ','Ⅲ'][i]}</span>
            </button>
          })}</div>
        </>}
        {page==='report'&&<><div className="banner-live" key={brief}>醫師　「{['目前，你怎麼看這位病人的情況？','接下來，需要我做什麼？','哪一項發現讓你最擔心？'][brief]}」</div></>}
        {page==='hand'&&<div className="scroll-live"><b>交班手記</b><span>現況　{c.complaintName}</span><span>背景　問診 {s.asked.length} 項</span><span>評估　{formOf(c,b.likely)?.name}</span><span>建議　{s.report?.r.length} 項</span><strong key={s.explained?'check':'prepare'}>{s.explained?'待交班':'待說明'}</strong></div>}
        {art==='S4'&&<div className="banner-live">孟拓　「{wind?prompts[leg]:island||leg===0?'哪一刻，你決定不能再等？':leg===1?'聽完簡晴的話，你改了想法嗎？':'莫桐說的哪句話，你還記得？'}」</div>}
        {game&&<><div className="hp-live">獨眼蛾　<span className="life-bar" role="meter" aria-label="劫影" aria-valuenow={hp} aria-valuemin={0} aria-valuemax={100}><i style={{width:hp+'%'}}/></span>　{hp} / 100</div>
          <ThreadSeal stage={t.stage} strikes={t.strikes} solved={t.solved}/><div className="banner-live">{reveal?'獨眼蛾　·　只看見一個答案':t.solved?'金絲斷裂　✦　'+game.name:game.story}</div></>}
        {page==='won'&&<div className="reward-live">✧　劫影解咒　✧<b>多元之眼</b><span>多看一個可能</span></div>}
      </Picture>:<div className="it-lair"><Dust/><img src={image('voyage/moth-0.webp')} alt="海蝕洞裡懸著一枚金繭"/><i/><i/><i/></div>}
    </section>
    {hasFrameTitle&&top}
    {clinic&&t.lines.length>0&&!floatingPort&&<div className="story-lines" role="status" key={t.lines.join('')}>{t.lines.map((x,i)=><p key={i}>{x}</p>)}</div>}
    <section className="it-sheet" key={page+String(book)+String(t.engraved)+t.stage}>
      {failed&&<p role="alert">本機無法寫入，重新整理將失去進度。</p>}
      <div className="it-body" ref={body} data-blocked={blocked}>
        {!blocked&&!floatingPort&&<div className="folio-cap"><span>{lair||page==='won'||page==='sail'?'終章　·　金絲之劫':island?island.symptom+'　·　自由巡診　·　'+patient:'巡診 '+(leg+1)+' / 3　·　'+patient}</span><i/>{page==='report'?<span className="provisional">暫擬　{formOf(c,b.likely)?.name}</span>:'✧'}</div>}
        {panel}</div>
    </section>
    </div>
    {film&&<Arrival leg={page==='sail'?3:leg} flashes={flashes} asset={image} done={()=>showFilm(false)}/>}
  </main>;
}

function Mark({kind}:{kind:'book'|'feather'|'sun'}){
  const strokes={
    book:'M12 6Q7 3 2 4V19Q7 18 12 21Q17 18 22 19V4Q17 3 12 6V21M5 8L9 9M5 12L9 13M15 9L19 8M15 13L19 12',
    feather:'M3 22L17 7M6 19Q5 4 22 2L19 10L14 12L18 12Q15 18 6 19Z',
    sun:'M12 2L14 9L22 12L14 15L12 22L10 15L2 12L10 9ZM5 5L7 7M17 17L19 19M5 19L7 17M17 7L19 5'
  };
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" strokeLinecap="round"><path d={strokes[kind]}/></svg>;
}
