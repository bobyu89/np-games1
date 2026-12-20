// A paired take from two real, offline illustration books. The cut-outs in
// the viewer are just viewports onto the actual drawings. No copied game
// state, generated intermediates, character interpolation or camera zoom.
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {ink} from './lettering.mjs';
import {screenTake,takeArgs} from './screen-take.mjs';

const dir=tmpdir()+'/ithaca-clips/island/compare/';
const draft=process.argv.includes('--draft');
const file='../handoff/preview/歸航記-07-動態校樣.mp4';
const read=s=>readFileSync(s,'utf8');
mkdirSync(dir,{recursive:true});
const cuts=[
 ['entry','lin','入室　·　林秋','伊安把手記收好，\n到窗旁的瓷盆洗手。',4.9],
 ['talk','jian','問診　·　簡晴','袖子挽到肘上，背帶還沒解開。\n簡晴往床沿靠了些。',4.3],
 ['talk','tong','問診　·　莫桐','莫桐的手停在被沿，\n想了一陣子才開口。',4.6],
 ['exam','jian','身評　·　掌心的線軸','線從伊安手裡慢慢抽出來。\n桌上還放著聽診器和手記。',4.2],
 ['talk','chun','斯克里亞　·　龔椿','釀酒師閉著眼睛，\n一手攥著棉被。',4.0],
 ['talk','yun','法羅斯　·　喬芸','公會的書記把手貼在額頭，\n掌心跟著呼吸微微起伏。',3.9],
 ['talk','c08d','卡律布狄斯　·　包梨','遠洋商船的管事上了岸，\n手裡還抱著一本帳冊。',4.0],
 ['talk','c10c','埃埃亞　·　麥萱','繡娘把草帽放在膝上。\n帽簷繫著一條暗紅的緞帶。',4.0],
 ['talk','c11a','歐吉吉亞　·　晏梅','畫帆的晏梅抬手拭汗，\n圍裙上還留著顏料。',4.0],
 ['hall','lin','交班　·　先聽伊安說','夕陽落在拱廊外。\n說到林秋時，醫師停下手邊的事。',4.2],
 ['hall','jian','交班　·　翻回那一頁','伊安翻回那一頁，\n醫師順著指尖看去。',4.2],
 ['hall','tong','交班　·　燈下的筆尖','細雨落在水面。\n醫師低頭記下莫桐的事。',4.2],
 ['deck','lin','夜談　·　月光','孟拓靠著船舷，\n望著伊安等一個答案。',4.1],
 ['deck','jian','夜談　·　船廠暮色','風翻起半頁紙，\n孟拓伸手壓住書角。',4.3],
 ['deck','tong','夜談　·　船艙裡的花','雨珠滑過舷窗。\n伊安把一朵小花夾進手記裡。',5.6],
].map(([page,actor,title,note,length])=>({page,actor,title,note,length}));
if(!process.argv.includes('--export')){
 const doc=read('tools/landing/paint-reel.html');
 const {font}=await ink(doc+JSON.stringify(cuts));
 const albums=[read('../assets/lantern/history/album-early.html'),read('../handoff/preview/歸航記-07-燈火圖冊.html')];
 const b=await chromium.launch({channel:'chrome',args:takeArgs});
 let rec;
 const faults=[],chapters=[];
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  p.on('pageerror',e=>faults.push(e.message.slice(0,180)));
  p.on('console',e=>{if(e.type()==='error'||e.text().includes('GL_INVALID'))faults.push(e.text().slice(0,135))});
  p.on('request',r=>{if(r.url().startsWith('http'))faults.push(r.url().slice(0,85))});
  await p.setContent(doc.replace('/*FONT*/',()=>font));
  await p.evaluate(arr=>document.querySelectorAll('iframe').forEach((f,i)=>{f.srcdoc=arr[i]}),albums);
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('iframe')).every(f=>f.contentDocument?.querySelector('.plate.talk')));
  assert.equal(await p.evaluate(()=>innerWidth),390);
  const wait=ms=>p.waitForTimeout(ms);
  const init=async i=>{
   await p.evaluate(data=>window.stage(data),[cuts[i],i,cuts.length]);
   await p.evaluate(()=>document.fonts.ready);
  };
  const curtain=on=>p.evaluate(show=>document.querySelector('#veil').classList.toggle('seen',show),on);
  await init(0);await wait(770);await curtain(true);await wait(350);
  if(!draft)rec=await screenTake(p,dir);
  const start=Date.now();
  for(const [i,shot] of cuts.entries()){
   if(i){
    await curtain(false);await wait(draft?10:190);
    await init(i);
    await wait(draft?80:200);
    await curtain(true);
   }
   chapters.push([i?(Date.now()-start)/1000:0,shot.title]);
   const tick=Date.now();
   await wait(draft?290:710);
   await p.evaluate(both=>window.cue(both),shot.page!=='entry');
   await wait(shot.page==='entry'?832:515);
   const bad=await p.evaluate(()=>{
    const items=Array.from(document.querySelectorAll('p,h1,section,header,small,footer'));
    const hits=items.filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>el.tagName);
    if(document.querySelector('p').offsetHeight>80)hits.push('caption');
    for(const el of document.querySelectorAll('iframe')){
     const box=el.contentDocument.querySelector('.painting').getBoundingClientRect();
     if(Math.abs(box.top+parseFloat(el.style.top))>1||Math.abs(box.left+parseFloat(el.style.left))>1)hits.push('window');
    }
    return hits;
   });
   if(bad.length)faults.push([i,bad]);
   if(draft)await p.screenshot({path:dir+'shot'+i+'.jpg',quality:96});
   if(!draft)await wait(Math.max(0,shot.length*1000-(Date.now()-tick)-(i<cuts.length-1?410:0)));
   console.log(i,shot.actor,shot.page,faults.length);
  }
  if(!draft){await rec.stop();writeFileSync(dir+'chapters.json',JSON.stringify(chapters))}
  assert.deepEqual(faults,[]);
 }finally{try{await rec?.stop()}finally{await b.close()}}
}
if(draft)process.exit(0);
const {seconds}=JSON.parse(read(dir+'frames.json')),story=JSON.parse(read(dir+'chapters.json'));
const meta=[';FFMETADATA1','title=歸航記｜動態校樣'];
for(const [i,[t,name]] of story.entries())meta.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(t*1000),
 'END='+Math.round((story[i+1]?.[0]??seconds)*1000),'title='+name);
writeFileSync(dir+'motion.txt',meta.join('\n')+'\n');
writeFileSync(dir+'rhythm.json',JSON.stringify([[0,story[3][0]],[1,story[6][0]],[3,story[9][0]],[5,story[12][0]],[11,seconds]]));
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
execFileSync('python',['tools/marina-soft/lantern-score.py',dir+'rhythm.json',dir+'piano.wav'],{stdio:'inherit'});
ff('-i',dir+'source.mp4','-i',dir+'piano.wav','-f','ffmetadata','-i',dir+'motion.txt','-map','0:v:0','-map','1:a:0',
 '-map_metadata','2','-map_chapters','2','-vf','scale=390:844:flags=lanczos,setsar=1','-c:v','libx264','-crf','18','-preset','slow',
 '-maxrate','528k','-bufsize','765k','-g','45','-pix_fmt','yuv420p',
 '-af','volume=.84,alimiter=limit=.82:level=false:latency=1,apad','-c:a','aac','-b:a','94k','-t',String(seconds),'-movflags','+faststart',file);
ff('-xerror','-i',file,'-f','null','-');
console.log(file,statSync(file).size,seconds,'seconds');
