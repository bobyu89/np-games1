import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {portraitFor} from '../lantern.ts';
import {answer,advance,endings,errors,life,section,solved,startRun,usedPage,type Run} from '../moth.ts';
import {sfx,sound,still} from '../sound.ts';
import {callOf,detail,sequence,type Stop} from './course.ts';
import {challenges,folios,gates,sections,validWind,watchLine,type Beat} from './trial.ts';
import {Crew,loadCrew,ReplayTiles,type Shipmate} from './Crew.tsx';
import {WindStage,type Cue} from './WindStage.tsx';
import {useScore} from './windSound.ts';

const progress=['踏上第二道階梯','拆開孟拓的信','推開風門','迎向第二陣風','迎向最後一陣風','解開最後的銀結'];
const count=['一','二','三'];
const empty:Stop[]=[];

function Leaf({title,close,children,port=false}:{title:string;close:()=>void;children:ReactNode;port?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{
  const el=ref.current!;
  const prior=document.activeElement;
  el.showModal();
  return ()=>{el.close();if(prior instanceof HTMLElement&&prior.isConnected)prior.focus({preventScroll:true})};
 },[]);
 return <dialog className="wind-leaf" ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}>
  <header><b>{title}</b><button onClick={close}>闔上</button></header>
  {children}
  <button className="it-primary" onClick={close}>{port?'回到手記':'回到試煉'}　→</button>
 </dialog>;
}
function Study({records,initial}:{records:Stop[];initial:number}){
 const [at,turn]=useState(initial);
 const c=folios[at],id=c.id,record=records.find(r=>r.session.caseId===id);
 const owner=(k:string)=>record?.session.clues.includes('c-'+k)?'手記':'補充';
 return <section className="wind-study">
  <div className="wind-people">
   {folios.map((entry,i)=><button key={entry.id} onClick={()=>{turn(i);sfx.page()}} aria-pressed={i===at}>
     <span><img src={portraitFor(entry.patient.look)} draggable={false} alt=""/></span>{entry.patient.name}</button>)}
  </div>
  <article key={id}>
   <div className="ae-overline">{record?'你留下的手記　·　缺頁由孟拓補上':at===3?'孟拓的出診信':'試煉用抄本　·　孟拓補充'}</div>
   <h2>{c.patient.name}　<small>{c.patient.age} 歲　{c.patient.job}</small></h2>
   <blockquote>「{callOf(id,'cc')}」 <small>〔{record?.session.asked.includes('q-cc')?'親耳聽見':'孟拓補充'}〕</small></blockquote>
   {record&&<ReplayTiles inside stop={record}/>}
   {at===0&&!(record&&sequence(record).length)&&<p>孟拓的範例　·　第一張陶牌是「{c.tests.find(t=>t.id==='t-cxr')!.label}」。</p>}
   <dl>{[['起病','onset'],['姿勢','factors'],['夜裡','radiate'],['外觀','look'],['觸診','chest-touch'],['叩聽','chest-listen'],['徵象','vitals']].map(([k,f])=>
     <div key={k}><dt>{k}<small>{owner(f)}</small></dt><dd>{detail(id,f)}</dd></div>)}</dl>
   {at===3&&<p>信末　·　孟拓的回報<br/>「{watchLine}」</p>}
   {record&&<p>留給自己　{record.note}</p>}
  </article>
 </section>;
}
function History({run,qs}:{run:Run;qs:Beat[]}){
 const total=errors(run,qs);
 return <div className="ae-history">
  <p>三道門　·　三次交鋒　·　補練 {total.length} 次</p>
  {sections.map((name,i)=>{
   const events=run.events.filter(e=>section(e.step)===i);
   return <details key={name}><summary>{i<3?'第'+count[i]+'門':'第'+count[i-3]+'擊'}　{name}<small>補練 {events.filter(e=>e.pick!==qs[e.step].answer).length} 次</small></summary>
    {events.map(({step,pick},n)=>{
     const q=qs[step],ok=q.answer===pick;
     return <div key={n} data-solved={ok}><b>{q.ask}</b><p>{ok?'✓':'重試'}　{q.options[pick]}</p>{!ok&&<p>孟拓「{q.hint}」</p>}</div>;
    })}</details>;
  })}
 </div>;
}
type TrialProps={
 records:Stop[];run:Run;save:(next:Run)=>void;exit:()=>void;
 failure:boolean;back?:()=>void;
};
export function WindDemo({exit,storageKey}:{exit:()=>void;storageKey:string}){
 const [failure,fail]=useState(false);
 const [run,update]=useState<Run>(()=>{
   try{
    const r=JSON.parse(loadCrew(storageKey)??'null');
    if(validWind(r,challenges([])))return r;
   }catch{/* A trial has no campaign side effects. */}
   return startRun();
 });
 function store(next:Run){
   update(next);
   try{localStorage.setItem(storageKey,JSON.stringify(next));fail(false)}catch{fail(true)}
 }
 return <WindTrial records={empty} run={run} save={store} exit={exit} failure={failure}/>;
}

export function WindTrial({records,run,save,exit,failure,back}:TrialProps){
 const qs=challenges(records);
 const {scene,step}=run;
 const q=qs[step],ok=solved(run,qs);
 const miss=run.events.some(e=>e.step===step&&e.pick!==q.answer);
 const part=section(step),start=part===0?0:endings[part-1]+1;
 const hp=life(run,qs);
 const [panel,open]=useState<'notes'|'history'|null>(null);
 const [muted,mute]=useState(!sound.on);
 const [take,replay]=useState(0);
 const [choice,touch]=useState<number|null>(null);
 const [busy,perform]=useState(false);
 const [focus,zoom]=useState(false);
 const [confirm,verify]=useState(false);
 const scroll=useRef<HTMLDivElement>(null);
 const delay=useRef(0);
 const locked=useRef(false);
 const theatre=useRef<HTMLButtonElement>(null);
 const match=step>=6&&step<=9;
 const done=scene==='won'||scene==='log';
 const read=scene==='play';
 const boss=scene==='reveal'||read&&step>=6;
 const strike=ok&&part>=3;
 const cue:Cue=done?'aboard':scene==='cave'?'dais':scene==='reveal'?'arrival':strike?(['first','second','third'] as const)[part-3]:boss?'awake':'stair';
 const [meter,setMeter]=useState(hp);
 useScore(done?'dawn':boss?'wing':'bridge',muted);
 useLayoutEffect(()=>{
   if(!strike||!take||still())setMeter(hp);
 },[hp,strike,take]);
 useEffect(()=>{
  scroll.current?.scrollTo(0,0);
  return ()=>clearTimeout(delay.current);
 },[scene,step,ok]);
 useEffect(()=>{
  if(!focus)return;
  function key(e:KeyboardEvent){if(e.key==='Escape'){zoom(false);theatre.current?.focus()}}
  document.addEventListener('keydown',key);
  return ()=>document.removeEventListener('keydown',key);
 },[focus]);
 function animate(){
  perform(!still());replay(x=>x+1);
 }
 function change(next:Run){
  touch(null);locked.current=false;save(next);
 }
 function pick(i:number){
  if(locked.current)return;
  const next=answer(run,i,qs);
  if(next===run)return;
  locked.current=true;touch(i);
  const hit=i===q.answer;
  if(!hit)sfx.miss();else if(!endings.includes(step)||part<3)sfx.clue();
  // Keep the current option at the contact point until the finger has lifted.
  delay.current=window.setTimeout(()=>{
   if(hit&&endings.includes(step)&&part>=3)animate();
   change(next);
  },still()?18:hit?320:265);
 }
 function close(){sfx.page();open(null)}
 const initial=step===11||step===12?0:match?step-6:step>3?3:step>0?1:0;
 const stageTitle=done?'西風回來了':boss?'風袋蛙':scene==='cave'?'風眼神殿':scene==='intro'?'風門前':'試煉之階';
 const title=done?'新船伴為歸航的白帆送風':boss?'風袋蛙在風眼神殿上展開腹囊':scene==='cave'?'伊安提燈走上空無一人的祭臺':'雨雲上方的風眼神殿';
 const repeat=<button className="ae-replay" disabled={busy} onClick={()=>{sfx.page();animate()}}>{done?'請牠鼓帆':'重看演出'}</button>;
 return <main className="ith ae-trial" data-focus={focus} data-scene={scene} data-cue={cue}>
  <header inert={focus}>
    <button onClick={exit}>‹ 首頁</button>
    <strong>{stageTitle}</strong>
    <button onClick={()=>{sound.on=muted;mute(!muted);sfx.tap()}}>{muted?'開聲音':'靜音'}</button>
  </header>
  <section className="ae-theatre">
    <div className="ae-matte">
     <WindStage cue={cue} take={take} stage={part} quiet={muted} pause={!!panel} reduced={!take&&strike}
      onContact={()=>setMeter(hp)} settled={()=>perform(false)}/>
     <button ref={theatre} className="ae-enlarge" aria-label={focus?'返回操作':title+'，放大畫面'} onClick={()=>zoom(!focus)}>
       <svg aria-hidden="true" viewBox="0 0 32 32"><path d={focus?'M7 7L25 25M7 25L25 7':'M5 13V5H13M19 5H27V13M27 19V27H19M13 27H5V19'}/></svg>
     </button>
    </div>
    {boss&&<div className="ae-meter" role="meter" aria-label="劫影力量" aria-valuemin={0} aria-valuemax={100} aria-valuenow={meter}>
      <b>風袋蛙</b><span><i style={{width:meter+'%'}}/><em/><em/></span><small>{meter} / 100</small>
    </div>}
    {!boss&&!done&&scene!=='cave'&&<div className="ae-journey" aria-label="三重試驗">
     {['問診','身評','答辯'].map((s,i)=><span key={s} data-open={i<part||i===part&&ok} aria-current={read&&i===part?'step':undefined}>
      <em>{i<part||i===part&&ok?'✓':count[i]}</em>{s}</span>)}
    </div>}
  </section>
  <section className="ae-scroll" inert={focus}>
    <div ref={scroll} className="ae-sheet">
     {failure&&<p role="alert">進度暫時無法儲存，請保留這個視窗。</p>}
     {scene==='intro'?<>
       <div className="ae-overline">埃俄利亞　·　風門前</div><h1>第四封信</h1>
       <div className="ae-mail"><span><img src={portraitFor(folios[3].patient.look)} alt="" draggable={false}/></span>
        <p>「{callOf('c02d','cc')}」<small>岳楊　·　24 歲　·　索具工</small></p>
       </div>
       <p>孟拓在碼頭照顧岳楊，託人送來他的出診紀錄。風把四頁手記吹混了。</p>
       <p>依序通過問診、身評和答辯，才能進入風門。答錯時，孟拓會陪你重試那一步。</p>
       {!back&&<small>獨立試煉使用孟拓的抄本，進度另存，不會解鎖主線。</small>}
     </>:scene==='cave'?<>
       <div className="ae-overline">三重試驗通過　·　神殿深處</div>
       <h1>風往哪裡去了</h1>
       <p>白帆一面接著一面吸緊。伊安停下腳步，手裡那盞燈卻還往前晃。</p>
       <blockquote>「旗子都朝著同一塊空地飄。」</blockquote>
     </>:scene==='reveal'?<>
       <div className="ae-overline">第二島劫影　·　作為偏誤</div>
       <div className="ae-pair"><h1>風袋蛙</h1>{repeat}</div>
       <p>雲海猛然一縮。整座神殿吐出一口風，三道銀結在腹囊前繃緊。</p>
       <blockquote>「這麼多人在喘，還等什麼？把所有的陶牌都交給我！」</blockquote>
       <p>把手記還給每一位病人，再看看你安排的檢查，想回答什麼問題。</p>
     </>:done?<>
       <div className="ae-overline">解咒　·　聽風</div>
       <div className="ae-pair"><h1>借一口西風</h1>{repeat}</div>
       <p>一隻小蛙從摺起的風袋裡探出頭。牠爬上船舷，鼓起腮幫子，鬆垂的白帆一點一點張開。</p>
       <blockquote>「下回要放哪一陣風，你先告訴我。」</blockquote>
       <p>{back?'你收下了「聽風」。帶牠巡診，能在調度台重播自己送出的陶牌。':'這趟試煉已完成。走完第二章主線，就能帶牠出海。'}</p>
       <div className="ae-pair ae-summary"><span>15 步　·　補練 {errors(run,qs).length} 次</span><button onClick={()=>open('history')}>破劫紀錄</button></div>
       {confirm&&<p role="alert">重玩會取代這次獨立試煉的紀錄。</p>}
     </>:<>
       <div className="ae-pair ae-top">
        <div className="ae-overline">{part<3?'第'+count[part]+'門':'第'+count[part-3]+'擊'}　·　{sections[part]}　{step-start+1} / {endings[part]-start+1}</div>
        <button disabled={choice!==null} onClick={()=>{sfx.page();open('notes')}}>四頁手記</button>
       </div>
       <div className="ae-beat" key={step+'-'+String(ok)}>
        {ok?<div className="ae-clear" role="status">
         <div className="ae-pair"><h2>{gates[part]}</h2>{strike&&repeat}</div>
         <blockquote>{q.reason}</blockquote>
         {part<3&&<p>第{count[part]}道門打開了。</p>}
         {part===3&&<p>四張手記回到了各自的位置。</p>}
        </div>:<>
         <div className="ae-voice">{q.line}</div>
         <h2>{q.ask}</h2>
         {miss&&<aside className="ae-help" role="status">孟拓　「{q.hint}」</aside>}
         <div className="ae-cards" data-match={match}>
          {q.options.map((str,i)=>{
           const used=usedPage(run,i,qs),wrong=run.events.some(e=>e.step===step&&e.pick===i);
           return <button key={i} data-pick={i} data-burn={choice===i?i===q.answer?'yes':'no':undefined} disabled={!!(used||wrong||choice!==null)} onClick={()=>pick(i)}>
            <b aria-hidden>{used?'✓':wrong?'×':'甲乙丙丁'[i]}</b><span>{str}</span></button>
          })}
         </div>
        </>}
       </div>
     </>}
    </div>
    {(!read||ok)&&<footer>
      {scene==='intro'?<><button onClick={()=>open('notes')}>讀出診信</button><button className="it-primary" onClick={()=>{sfx.page();change(startRun(false))}}>登上試煉之階　→</button></>:
       scene==='cave'?<button className="it-primary" onClick={()=>{animate();change({...run,scene:'reveal'})}}>提燈走近　→</button>:
       scene==='reveal'?<button className="it-primary" onClick={()=>{perform(false);sfx.page();change({...run,scene:'play'})}}>接住四張手記　→</button>:
       done?back?<button className="it-primary" onClick={back}>張帆回港，翻開手記　→</button>:confirm?
        <><button onClick={()=>verify(false)}>取消</button><button className="it-primary" onClick={()=>{verify(false);change(startRun())}}>確定重玩</button></>:
        <><button onClick={()=>verify(true)}>再試一次</button><button className="it-primary" onClick={exit}>回到首頁</button></>:
       <button className="it-primary" onClick={()=>{sfx.page();perform(false);change(advance(run,qs))}}>{progress[part]}　→</button>}
    </footer>}
  </section>
  {panel&&<Leaf title={panel==='notes'?'四頁手記':'破劫紀錄'} close={close}>
    {panel==='notes'?<Study records={records} initial={scene==='intro'?3:initial}/>:<History run={run} qs={qs}/>}
  </Leaf>}
 </main>;
}

export function WindReturn({records,run,home,chart,replay,preview,mate,choose,failed}:{
 records:Stop[];run:Run;home:()=>void;chart:()=>void;replay:()=>void;
 preview:boolean;mate:Shipmate;choose:(shipmate:Shipmate)=>void;failed:boolean;
}){
 const [index,turn]=useState(0);
 const [take,puff]=useState(0);
 const [busy,act]=useState(false);
 const p=folios[index];
 const stop=records[index];
 const question=['concern','cc'].find(k=>stop.session.asked.includes('q-'+k));
 const [quiet,toggle]=useState(!sound.on);
 const [history,open]=useState(false);
 return <main className="ith landfall ae-return">
   <div className="landfall-view">
    <div className="ae-matte">
     <WindStage cue="aboard" stage={5} take={take} reduced={!take} pause={history} quiet={quiet} settled={()=>act(false)} onContact={()=>{}}/>
    </div>
    <div className="ae-hail"><button onClick={()=>{act(true);puff(take+1)}} disabled={busy}>請牠鼓帆</button>
     <button onClick={()=>{sound.on=quiet;toggle(!quiet);sfx.tap()}}>{quiet?'開聲音':'靜音'}</button>
    </div>
   </div>
   <section>
    <small>第 二 章　✦　埃俄利亞</small><h1>帆又鼓起來了</h1>
    {failed&&<p role="alert">進度暫時無法儲存，請保留這個視窗。</p>}
    <p>港口還在睡。你把三頁手記壓在羅盤下，這一回，風沒把它們吹亂。</p>
    <div className="landfall-notes">
      <div>{records.map((r,i)=><button key={r.session.caseId} aria-pressed={i===index} onClick={()=>{turn(i);sfx.page()}}>{folios[i].patient.name}</button>)}</div>
      <section className="harbor-entry" key={index} aria-live="polite">
       <small>問診 {stop.session.asked.length} 項　·　身評 {stop.session.examined.length} 項　·　檢查 {sequence(stop).length} 項</small>
       {question&&<p>「{callOf(p.id,question)}」</p>}<blockquote>{stop.note}</blockquote>
       <ReplayTiles stop={stop}/>
      </section>
    </div>
    {!preview&&<Crew mate={mate} choose={choose}/>}
    <p className="landfall-hint">{preview?'第二章試玩完成。這份手記會留在本機，與群島主線分開保存。':mate==='frog'?'風袋蛙登船了。下一次巡診時，在調度台請牠把安排再演一遍。':'獨眼蛾隨行。在星圖上可以請牠對照兩個假設。'}</p>
    <button className="it-primary" onClick={preview?home:chart}>{preview?'回到首頁':'自由巡診 · 斯克里亞'}　→</button>
    <div className="ae-pair ae-buttons"><button onClick={replay}>再看解咒</button><button onClick={()=>open(true)}>破劫紀錄</button>{!preview&&<button onClick={home}>回首頁</button>}</div>
   </section>
   {history&&<Leaf port title="破劫紀錄" close={()=>open(false)}><History run={run} qs={challenges(records)}/></Leaf>}
 </main>;
}
