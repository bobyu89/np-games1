import {useLayoutEffect,useRef,useState} from 'react';
import {drawBook} from './folioArt.js';
import ink from './chapter-ink.json';
import opening from './chapter.json';
import westWind from './wind/journal.json';
import {sound,still} from './sound.ts';
import './chapter.css';

export function Chapter({home,sail,asset,wind=false}:{wind?:boolean;home:()=>void;sail:()=>void;asset:(p:string)=>string}){
 const story=wind?westWind:opening;
 const title=wind?'風神的皮袋':'霧港傳說';
 const view=useRef<HTMLImageElement>(null);
 const ref=useRef<HTMLCanvasElement>(null);
 const tall=useRef<HTMLImageElement>(null);
 const plate=useRef<HTMLImageElement>(null);
 const track=useRef<HTMLAudioElement>(null);
 const [replay,restart]=useState(0);
 const [end,setEnd]=useState(still);
 const legend=useRef<HTMLDialogElement>(null);
 const [music,setMusic]=useState(sound.on);
 function resume(){
  const audio=track.current;
  if(!audio||end||document.hidden||legend.current?.open)return;
  const at=Number(ref.current?.dataset.elapsed||0);
  if(Math.abs(at-audio.currentTime)>.04)audio.currentTime=at;
  void audio.play().catch(()=>{});
 }
 useLayoutEffect(()=>{
  const audio=track.current!,screen=ref.current!,img=plate.current!,portrait=tall.current!,frame=drawBook(screen,img,portrait,story,view.current);
  let id=0,start=0,elapsed=0,heard=-1;
  const draw=(t:number)=>{frame(t);screen.dataset.elapsed=t.toFixed(2)};
  const tick=(now:number)=>{
   if(document.hidden||legend.current?.open){start=0;id=requestAnimationFrame(tick);return}
   const next=elapsed+(start?(now-start)/1000:0);
   // Follow the actual score while it is playing. A slow decoder, muted
   // device or blocked autoplay must never prevent the player turning pages.
   const drift=next-audio.currentTime;
   const scored=!audio.paused&&!audio.ended&&!audio.seeking&&audio.readyState>=2&&audio.currentTime!==heard;
   heard=audio.currentTime;
   if(scored&&Math.abs(drift)>.26&&next<story.seconds)audio.currentTime=next;
   elapsed=scored&&Math.abs(drift)<.26?Math.max(elapsed,audio.currentTime):next;start=now;
   draw(elapsed);
   if(elapsed>=story.seconds)setEnd(true);
   else id=requestAnimationFrame(tick);
  };
  const play=()=>{if(!end&&!legend.current?.open&&sound.on)resume()};
  const visibility=()=>{start=0;if(document.hidden)audio.pause();else play()};
  const resize=()=>draw(end?story.seconds:elapsed);
  let alive=true;
  const begin=()=>{
   if(!alive)return;
   resize();
   if(!end){audio.currentTime=0;play();id=requestAnimationFrame(tick)}
  };
  const plates=view.current?[img,portrait,view.current]:[img,portrait];
  if(plates.every(layer=>layer.complete))begin();else Promise.allSettled(plates.map(layer=>layer.decode())).then(begin);

  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',visibility);
  return ()=>{alive=false;audio.pause();cancelAnimationFrame(id);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility)};
 },[replay,end,story]);
 return <main className="ith manuscript">
  <img hidden ref={tall} alt="" src={asset('voyage/journal-tall.webp')}/>
  <img hidden ref={plate} alt="" src={asset('voyage/journal.webp')}/>
  {wind&&<img hidden ref={view} alt="" src={asset('voyage/aeolia/west-wind.webp')}/>}
  <audio ref={track} src={asset('voyage/lantern/pages.mp3')} preload="auto"/>
  <div className="chapter-tools"><button onClick={home}>‹ 首頁</button><button onClick={()=>{track.current?.pause();legend.current?.showModal()}}>{title}</button>
  <button onClick={()=>{sound.on=!music;setMusic(!music);if(music)track.current?.pause();else resume()}}>{music?'靜音':'開啟聲音'}</button></div>
  <dialog ref={legend} onClose={()=>{if(sound.on)resume()}} aria-label={title}>
   <h2>{title}</h2>
   {wind?<><p>《奧德賽》裡，風神送了一只皮袋給急著回家的旅人。船員以為裡頭是財寶，趁旅人睡著解開銀線。逆風一齊竄出，把船吹回浮島。</p>
   <p>伊安接到三封委託，紙上都寫著一個「喘」字。第一封來自老船長駱松，他昨晚坐在床沿，等了整夜的天亮。</p>
   <p>孟拓說「一件一件來。聽他們怎麼說，看看你手上的安排，哪一項是為了誰？」</p></>:<><p>《奧德賽》裡，一位旅人漂泊多年，只想回到故鄉。他曾受困於獨眼巨人的洞穴，最後靠著巨人看不見的死角逃了出來。</p>
   <p>在霧港，巨人的獨眼化成了「劫影」。它讓人盯著第一個答案，忘了別的可能。</p>
   <p>孟拓說「先聽林秋怎麼說。今晚有三位病人等你巡診。每次交班都留下一頁手記，最後再循著金絲去找劫影。」</p></>}
   <details><summary>書頁字形與授權</summary><small>{ink.credit} 字形不附保證，可按下列授權再散布。</small><pre style={{whiteSpace:'pre-wrap'}}>{ink.license}</pre></details>
   <button onClick={()=>legend.current?.close()}>回到書頁</button>
  </dialog>
  <canvas ref={ref} aria-label={[story.chapter,story.title,...story.lines].join(' ')} role="img"/>
  <footer><button onClick={()=>{if(end){setEnd(false);restart(replay+1)}else setEnd(true)}}>{end?'重新翻閱':'顯示全文'}</button>
  <button className="it-primary" onClick={sail}>開船前往{wind?'埃俄利亞':'霧港'}　→</button></footer>
 </main>
}
