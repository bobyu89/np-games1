import {useEffect,useRef,useState,type ReactNode} from 'react';
import {SILK_PRACTICE as rehearsal} from './store.ts';
import {Arrival} from './Arrival.tsx';
import {Dust,ThreadSeal} from './HarborArt.tsx';
import {Companion} from './HarborLight.tsx';
import {MothPerformance} from './MothPerformance.tsx';
import {buzz,sfx,sound,still} from './sound.ts';
import {advance,answer,beats,endings,errors,life,section,sections,solved,startRun,usedPage,validRun,
 type Run,type RecordPage,type CarriedNote} from './moth.ts';
import './moth.css';

const art=(key:string)=>(globalThis as {ithacaImages?:Record<string,string>}).ithacaImages?.[key]??key;
const pages=(globalThis as {silkPages?:RecordPage[]}).silkPages??[];
const questions=pages.length===4?beats(pages):[];
export const checkSilk=(run:unknown)=>questions.length===15&&validRun(run,questions);
const chapterNames=['第一門','第二門','第三門','第一擊','第二擊','第三擊'];
const prompts=['走向第二扇門','走向第三扇門','踏進金絲繭室','迎戰第二擊','迎戰第三擊','解開金繭'];
const summary=['林秋的胸悶，這次有什麼不同？','同樣的按壓，誰重現了疼痛？','兩位病人的病程能合併嗎？','四張手記，各有自己的聲音。','你找到了牠藏起來的反證。','你讓新旅人自己說完了。'];
const pictures=['T','T','T','V2','V4','V5'];
const positions=[['27%','62%'],['51%','47%'],['72%','34%']];
type Panel='notes'|'record'|null;
type Props={
 run:Run;save:(next:Run,strikes?:number)=>void;exit?:()=>void;failure:boolean;
 arriving?:boolean;notes?:CarriedNote[];home?:()=>void;demo?:boolean;
};
function loadDemo():Run{
 try{
  const item=JSON.parse(localStorage.getItem(rehearsal)??'null');
  if(validRun(item,questions))return item;
 }catch{/* storage may be unavailable */}
 return startRun();
}
export function MothDemo({exit}:{exit?:()=>void}){
 const [run,set]=useState(loadDemo);
 const [failed,fail]=useState(false);
 function save(next:Run){
  set(next);
  try{localStorage.setItem(rehearsal,JSON.stringify(next));fail(false)}catch{fail(true)}
 }
 return <MothTrial run={run} save={save} exit={exit} failure={failed} demo/>;
}

function useScoreTrack(track:string,muted:boolean){
 const ref=useRef<HTMLAudioElement|null>(null);
 useEffect(()=>{
  if(!track||muted)return;
  const music=new Audio(art('voyage/silk/'+track+'.mp3'));
  ref.current=music;
  music.volume=track==='wing'?.57:.64;
  music.loop=track!=='dawn';
  const play=()=>{if(!document.hidden&&!music.ended)void music.play().catch(()=>{})};
  const visible=()=>document.hidden?music.pause():play();
  document.addEventListener('visibilitychange',visible);
  document.addEventListener('pointerdown',play);
  play();
  return ()=>{
   music.pause();ref.current=null;
   document.removeEventListener('visibilitychange',visible);
   document.removeEventListener('pointerdown',play);
  };
 },[track,muted]);
 return ref;
}

function Evidence({chosen,change,notes}:{chosen:number;change:(index:number)=>void;notes:CarriedNote[]}){
 const p=pages[chosen],carry=notes.find(r=>r.id===p.id);
 return <div className="silk-record">
  <h2>四人的手記</h2>
  <div className="silk-tabs">{pages.map((r,i)=><button key={r.id} aria-pressed={i===chosen} onClick={()=>change(i)}>{r.name}</button>)}</div>
  <p className="silk-quote">「{p.quote}」</p>
  {chosen===3&&<p className="silk-fine">孟拓帶來的出診紀錄　·　第四份對照案例</p>}
  {Object.entries({'問':['c-onset','c-duration','c-factors','c-assoc'],'查':['c-chest-touch','c-chest-listen','c-perfusion','c-botharms']}).map(([k,ids])=>
   <section key={k}><h3>{k}　·　{k==='問'?'病程與變化':'身體評估'}</h3>
    {ids.map(id=><p className="silk-clue" key={id}><small>{carry?.clues.includes(id)?'你已取得':'孟拓補充'}</small>{p.clues[id]}</p>)}
   </section>)}
  <h3>推　·　回看假設</h3><p>{carry?.note||'這個人的經歷，和前一位病人有哪些不同？'}</p>
  <h3>駁　·　找出反證</h3><p>遮住職業和年齡再看一次。有哪一條紀錄，讓你想改變原先的判斷？</p>
 </div>;
}
function Ledger({run}:{run:Run}){
 const wrong=errors(run,questions);
 return <div className="silk-record ledger">
  <h2>這一趟的交鋒</h2>
  <p className="silk-fine">補練 {wrong.length} 次　·　點一段可回看當時的選擇</p>
  {sections.map((name,i)=>{
   const events=run.events.filter(e=>section(e.step)===i);
   const done=events.some(e=>e.step===endings[i]&&questions[e.step].answer===e.pick);
   const misses=wrong.filter(e=>section(e.step)===i).length;
   return <details key={name}>
    <summary>{chapterNames[i]}　{name}<span>{done?'✓ ':''}{misses?'補練 '+misses+' 次':done?'一次通過':events.length?'進行中':'未抵達'}</span></summary>
    {events.length===0&&<p>這一頁還沒有作答紀錄。</p>}
    {events.map((e,n)=>{
     const q=questions[e.step],ok=q.answer===e.pick;
     return <div key={n} className="silk-attempt" data-correct={ok}>
      <b>{q.ask}</b><p>{ok?'✓':'↻'}　{q.options[e.pick]}</p>
      <small>{ok?q.reason:'孟拓　'+q.hint}</small>
     </div>;
    })}
   </details>;
  })}
 </div>;
}

function Silks(){
 return <svg className="silk-filaments" viewBox="0 0 800 450" aria-hidden="true">
  {Array.from({length:14},(_,i)=>{
    const u=i%2===0,x=u?-20:820,y=(i*67)%470,w=500+(i%3-1)*50;
    return <path key={i} pathLength="1" style={{animationDelay:(i%7)*.093+'s'}}
      d={'M'+x+' '+y+' Q'+(u?220:680)+' '+(i%3?345:42)+' '+w+' '+(100+Math.sin(i*4)*86)+' Q'+(u?680:340)+' '+(i%2?380:126)+' '+(u?820:-20)+' '+(460-y)}
      opacity={.18+.065*(i%4)} strokeWidth={i%3===0?1.45:.75}/>;
  })}
 </svg>;
}
function StoryPlate({run,ok,miss,k,focus,children}:{run:Run;ok:boolean;miss:boolean;k:number;focus:number;children:ReactNode}){
 const {scene,step}=run;
 const final=scene==='won'||scene==='log';
 const frame=scene==='intro'?'T':scene==='cave'?'still':scene==='reveal'?'open':final?(scene==='won'?'W':'land'):ok&&k===3?'V1':pictures[k];
 const url=frame==='land'?'voyage/sea.webp':frame==='still'?'voyage/moth-0.webp':frame==='open'?'voyage/moth-1.webp':'voyage/frames/'+frame+'.webp';
 return <section className="silk-art" data-plate={frame} data-show={scene==='reveal'||scene==='play'&&ok&&k>=3} aria-label="金絲繭室">
  <img className="silk-halo" src={art(url)} alt=""/>
  <div className="silk-view" key={frame}>
   <img className="silk-paint" src={art(url)} alt={({T:'三座燈門跨過月下的石橋',still:'伊安在水邊提燈，金繭懸在洞內',open:'金繭打開，獨眼蛾展翅',V2:'四位病人的身影映在水中',V1:'劫影的第一層金甲裂開',V4:'伊安擋住獨眼蛾的低語',V5:'一位旅人來到燈下',W:'獨眼蛾停在伊安的指尖',land:'回到伊塔洛斯的海岸'} as Record<string,string>)[frame]}/>
   {frame==='T'&&scene!=='intro'&&positions.map(([left,top],i)=>
    <i key={i} className="silk-beacon" data-state={i<k||i===k&&ok?'cleared':i===k?'lit':'later'} style={{left,top}}/>)}
   {frame==='T'&&<div className="silk-plaque">{scene==='intro'?'第一章　·　島末試煉':(k+Number(ok))+' / 3　盞燈'}</div>}
   {frame==='still'&&<><Silks/><i className="silk-lamp"/></>}
   {frame==='V2'&&focus<4&&<span className="silk-marker" style={{left:[26,44,62,79][focus]+'%'}}>✦</span>}
   {frame==='W'&&<div className="silk-prize"><Companion/>✧　船伴　✧<strong>多元之眼</strong>多看一個可能</div>}
   {frame==='land'&&<span className="silk-small" role="img" aria-label="船伴獨眼蛾"><Companion/></span>}
   <Dust count={24}/>
   {scene==='play'&&(!ok||k<3)&&<ThreadSeal key={step+'-'+run.events.length} stage={k} strikes={Number(miss)} solved={ok}/>}
  </div>
  {children}
 </section>;
}


export function MothTrial({run,save:commit,exit,failure,notes=[],demo=false,home,arriving=false}:Props){
 const {scene,step,events}=run;
 const save=(next:Run)=>commit(next,errors(next,questions).length);
 const [mute,setMute]=useState(!sound.on);
 const [film,sail]=useState(false);
 const [panel,open]=useState<Panel>(null);
 const [chosen,choose]=useState(0);
 const [flashes,light]=useState(false);
 const [tapped,highlight]=useState<number|null>(null);
 const [take,play]=useState(0);
 const [held,hold]=useState(false);
 const [confirm,askRestart]=useState(false);
 const box=useRef<HTMLDivElement>(null);
 const k=section(step),q=questions[step];
 const ok=solved(run,questions);
 const wrong=errors(run,questions);
 const last=events.at(-1),miss=!!last&&last.step===step&&!ok;
 const hp=life(run,questions);
 const playing=scene==='play';
 const cue=scene==='reveal'?0:playing&&ok&&k>=3?k-2:-1;
 const shown=held&&cue>0?[100,100,70,30][cue]:hp;
 function playMotion(){hold(!still());play(n=>n+1)}
 function hit(){
  if(held&&!still()&&sound.on&&cue>=0)buzz(cue===3?[32,42,46]:cue===0?28:35);
  hold(false);
 }
 const replay=<button type="button" className="silk-replay" onClick={playMotion}>{cue===0?'↻ 重看展翅':'↻ 重看破招'}</button>;
 const focus=step<6?k:step<=9?step-6:4;
 const finish=scene==='won'||scene==='log';
 const track=film||arriving||scene==='intro'?'':finish?'dawn':k<3||scene==='cave'?'bridge':'wing';
 const music=useScoreTrack(track,mute);
 useEffect(()=>{box.current?.scrollTo(0,0)},[scene,step,ok,panel,chosen,miss]);
 function show(value:Panel){
   if(value==='notes')choose(focus<4?focus:0);
   open(panel===value?null:value);askRestart(false);sfx.page();
 }
 function to(next:Run['scene']){hold(false);sfx.page();save({...run,scene:next})}
 useEffect(()=>{
   if(tapped===null)return;
   const timer=window.setTimeout(()=>{highlight(null);pick(tapped)},240);
   return ()=>clearTimeout(timer);
 },[tapped]);
 function pick(i:number){
   const next=answer(run,i,questions);
   if(run===next)return;
   if(i!==q.answer)sfx.miss();
   else if(solved(next,questions)){
     if(k>=3){playMotion();if(still())sfx.bell();if(music.current)music.current.volume=.34}
     else sfx.key();
   }else sfx.clue();
   save(next);
 }
 function next(){
  hold(false);
  if(music.current)music.current.volume=track==='wing'?.57:.64;
  if(step===14)sfx.done();else sfx.page();
  save(advance(run,questions));
 }
 const title=scene==='intro'?'伊塔洛斯':panel==='record'?'挑戰歷程':panel==='notes'?'巡診手記':finish?'歸航':scene==='cave'?'金絲繭室':k<3?'三重試煉':'獨眼蛾';
 const countStart=k?endings[k-1]+1:0;
 return <main className="ith silk" data-stage={scene} data-contact={cue>=0&&take&&!held?'hit':held?'windup':'rest'} data-impact={ok?'cut':miss?'try':'idle'}>
  <div className="silk-shell" inert={film}>
   <header>
    {exit?<button onClick={exit}>‹ 首頁</button>:<button onClick={()=>{sound.on=!sound.on;setMute(!sound.on)}}>{mute?'開聲':'靜音'}</button>}
    <strong>{title}</strong>
    <div>
     {exit&&<button onClick={()=>{sound.on=!sound.on;setMute(!sound.on)}}>{mute?'開聲':'靜音'}</button>}
     {scene!=='intro'&&scene!=='log'&&<button onClick={()=>show('record')}>{panel==='record'?'收起':'歷程'}</button>}
    </div>
   </header>
   <div className="silk-theatre">
    <StoryPlate run={run} k={k} ok={ok} miss={miss} focus={focus}>
     {(scene==='cave'||scene==='reveal'||playing&&k>=3)&&<MothPerformance cue={cue} art={art} take={take} hit={hit} mute={mute}/>}
    </StoryPlate>
    {playing&&k>=3&&<div className="silk-health">
     <span>獨眼蛾</span><div role="meter" aria-label="劫影" aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown}><i className="silk-loss" style={{width:shown+'%'}}/><i style={{width:shown+'%'}}/></div><span>{shown} / 100</span>
    </div>}
    {playing&&<div className="silk-route" aria-label="六段挑戰">
     {sections.map((it,i)=><span key={it} data-state={i<k||i===k&&ok?'past':i===k?'now':'later'}>{['問診','身評','鑑別','比較','反駁','轉用'][i]}</span>)}
    </div>}
   </div>
   <section className="silk-page">
    <div className="silk-body" ref={box}>
     {failure&&<p role="alert">尚未存入本機，請保留這個視窗。</p>}
     {panel?<>
      {panel==='record'?<Ledger run={run}/>:<Evidence chosen={chosen} change={choose} notes={notes}/>}
     </>:scene==='intro'?<>
      <div className="silk-overline">第一章　 /　胸痛巡診</div>
      <h1>金絲之劫</h1>
      <p>三位病人都說胸口痛。今夜，有個聲音想把他們的故事寫成同一頁。</p>
      <p>你是見習專科護理師伊安。穿過三扇門，把每一句話還給說它的人。</p>
      <label><input type="checkbox" checked={flashes} onChange={e=>light(e.target.checked)} disabled={still()}/>　航行時顯示閃電</label>
      <button className="it-primary" onClick={()=>{sail(true);to('play')}}>提燈出海　→</button>
      <button className="silk-link" onClick={()=>to('play')}>直接走上石橋</button>
      <small>獨立試玩　·　虛構教學情境　·　不改主線與成績</small>
     </>:scene==='cave'?<>
      <div className="silk-overline">三門已開　 /　金絲繭室</div>
      <h1>潮聲停了</h1>
      <p>燈芯朝洞裡彎去。石柱間懸著一枚金繭，細絲一頭纏著手記，另一頭沒入水中。</p>
      <blockquote>「一樣是胸口痛……寫同一個答案就好。」</blockquote>
      <button className="it-primary" onClick={()=>{playMotion();if(still())sfx.key();save({...run,scene:'reveal'})}}>提燈走近　→</button>
     </>:scene==='reveal'?<>
      <div className="silk-overline">第一島劫影　 /　過早下結論</div>
      <div className="silk-title"><h1>獨眼蛾</h1>{replay}</div>
      <p>金繭裂開。一隻眼睛在黑暗裡睜開，四張手記隨著巨翅散落水面。</p>
      <p>孟拓「每解開一層，牠就會鬆開一些金絲。想不起來就翻手記，我在這裡。」</p>
      <button className="it-primary" onClick={()=>to('play')}>撈起四張手記　→</button>
     </>:scene==='won'?<>
      <div className="silk-overline">解咒　 /　多元之眼</div><h1>一隻小小的船伴</h1>
      <p>最後一根金絲落在水面。曾遮住月亮的翅膀，如今剛好停在你的指尖。</p>
      <blockquote>「我只有一隻眼。以後，你願意陪我多看一個可能嗎？」</blockquote>
      <p>三門通過　·　三擊破劫　·　補練 {wrong.length} 次</p>
      <button className="it-primary" onClick={()=>to('log')}>提燈回港，翻開歷程　→</button>
     </>:scene==='log'?<>
      <div className="silk-overline">伊塔洛斯　 /　回港</div>
      <p>燈塔又亮了。你把四人的手記分開收好，留下一頁給下一位旅人。</p>
      <Ledger run={run}/>
      {demo&&<small>試煉紀錄保留在這台裝置。船伴請在三案主線中取得。</small>}
     </>:playing&&<>
      <div className="silk-meta">
       <span>{chapterNames[k]}　·　{sections[k]}</span>
       <button aria-label="翻閱手記" disabled={tapped!==null} onClick={()=>show('notes')}>翻手記</button>
      </div>
      <div className="silk-question" key={step}>
       {ok?<div className="silk-passed" role="status">
        <div className="silk-title"><small>{k<3?'✦　銅燈已亮':'✦　金絲斷裂　−'+[30,40,30][k-3]}</small>{k>=3&&replay}</div>
        <h2>{summary[k]}</h2><p>{q.reason}</p>
       </div>:<>
        <blockquote>{q.line}</blockquote>
        <div className="silk-count">{step>=6&&step<10?'手記 '+(step-5)+' / 4':step===10?'兩案對照':(step-countStart===0?'選擇':'核對')+'　'+(step-countStart+1)+' / 2'}{step===9?'　·　孟拓補充':''}</div>
        <h2>{q.ask}</h2>
        {miss&&<div className="silk-hint" role="status"><b>孟拓</b>　{q.hint}</div>}
        <div className="silk-choices">
         {q.options.map((line,i)=>{
          const used=usedPage(run,i,questions);
          const tried=events.some(e=>e.step===step&&e.pick===i);
          return <button key={line} data-pick={i} disabled={used||tried} data-used={used} data-tapped={tapped===i} onClick={()=>{if(tapped===null)still()?pick(i):highlight(i)}}>
           <i>{used?'✓':tried?'↻':'甲乙丙丁'[i]}</i><span>{line}</span>
          </button>;
         })}
        </div>
        {step===0&&!miss&&<small>選出一個問題，再核對理由。答錯只需重試當前一步。</small>}
       </>}
      </div>
     </>}
    </div>
    {(panel||scene==='log'||playing&&ok)&&<footer>
     {panel?<button className="it-primary" onClick={()=>open(null)}>{finish?'回到破劫紀錄':'回到試煉'}</button>:
      scene==='log'?confirm?<><button onClick={()=>askRestart(false)}>取消</button>
       <button className="it-primary" onClick={()=>{askRestart(false);save(startRun())}}>清除本次歷程，重玩</button></>:<>
       <button className="it-primary" onClick={home??(()=>askRestart(true))}>{home?'回到港口　→':'再走一次'}</button>
       {exit&&<button onClick={exit}>回首頁</button>}</>:
      <button className="it-primary" onClick={next}>{prompts[k]}　→</button>}
    </footer>}
   </section>
  </div>
  {film&&<Arrival asset={art} leg={3} flashes={flashes} done={()=>sail(false)}/>}
 </main>;
}
