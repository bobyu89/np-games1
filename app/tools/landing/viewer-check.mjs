import {tmpdir} from 'node:os';
import {mkdirSync,existsSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const {chromium,webkit,firefox}=process.env.PW_CORE?await import(pathToFileURL(process.env.PW_CORE).href):await import('playwright');
const host=process.argv.includes('--webkit')?webkit:process.argv.includes('--firefox')?firefox:chromium;
const base=process.env.PORTABLE_GAME||'../handoff/preview';
const stamp=(movie,index)=>{
 const file=base+'/歸航記-07-'+movie+'.mp4';
 const probe=execFileSync('ffprobe',['-v','error','-show_entries','chapter=start_time','-of','json',file]);
 return Number(JSON.parse(probe.toString()).chapters[index].start_time);
};
const storm=stamp('霧港燈火精華',4),guest=stamp('十二島巡診',11);
const crests=stamp('十二船伴',6),wake=stamp('十二船伴',11);
const [exam,moth,port]=[5,29,33].map(id=>stamp('第一島手機全程',id));

const stitch=stamp('動態校樣',3),cabin=stamp('動態校樣',14);
const dir=tmpdir()+'/ithaca-clips/island/viewer/'+(host===chromium?'':host.name()+'/');
mkdirSync(dir,{recursive:true});
const b=await host.launch(host===chromium?{channel:'chrome'}:{executablePath:process.env['PW_'+host.name().toUpperCase()]});
console.log(host.name(),b.version());
const faults=[];
try{
for(const [width,height] of [[390,844],[1280,720],[320,568],[844,390],[768,1024],[640,360]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:host!==firefox&&width<1024,offline:true,deviceScaleFactor:1});
 p.on('pageerror',e=>faults.push(e.message.slice(0,100)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url().slice(0,85))});
 p.setDefaultTimeout(8000);
 p.on('console',m=>{if(m.type()==='error')console.warn(width,m.text().slice(0,140))});
 const tap=async sel=>p.locator(sel).tap();
 const wait=ms=>p.waitForTimeout(ms);
 await p.goto(pathToFileURL(base+'/歸航記-07-觀映室.html').href);
 await p.evaluate(()=>document.fonts.ready);
 const fit=async stage=>{
  const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('body,nav,header,header .books,#groups,#meta,#chapters,.plates,#frame,button,footer'))
    .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.id||el.tagName,el.scrollWidth-el.clientWidth]));
  if(bad.length)faults.push([width,stage,bad]);
  if(await p.locator('#missing').isVisible())faults.push([width,stage,'missing']);
  for(const url of await p.locator('a').evaluateAll(nodes=>nodes.map(n=>n.href)))assert.ok(existsSync(fileURLToPath(url)),url);
  if(stage==='tour'||stage==='companions'||stage==='proof'){
   const bounds=await p.locator('video').boundingBox();
   if(!bounds||bounds.y< -2||bounds.y+bounds.height>height+3)faults.push([width,stage,'seeking scroll',bounds]);
  }
  if(width!==640)await p.screenshot({path:dir+stage+width+'.jpg',fullPage:true,quality:90});
 };
 const at=async (time,w=390)=>p.waitForFunction(([t,w])=>{
   const v=document.querySelector('video');
   return !v.paused&&!v.seeking&&v.videoWidth===w&&v.currentTime>=t-.002&&v.currentTime<t+3.5&&v.readyState>=2;
  },[time,w]);
 const go=async index=>{
  await tap('#chapters [data-index="'+index+'"]');
  await p.waitForFunction(id=>document.querySelector('#chapters [aria-current]')?.dataset.index===String(id),index);
 };
 await p.waitForFunction(()=>document.querySelector('video').readyState>0||document.querySelector('video').error);
 const failure=await p.locator('video').evaluate(v=>v.error?.code);
 assert.equal(failure,undefined,'Local MP4 playback is unavailable, media error '+failure+'. Check stills separately with print-check.mjs --linked.');
 assert.equal(await p.locator('.plates a[href$=".jpg"]').count(),2);
 await fit('cover');
 await go(4);await at(storm);
 await tap('nav button:nth-child(2)');
 await tap('#groups button:nth-child(2)');
 await go(5);await at(exam);
 await tap('#quality');await at(exam,780);
 await fit('exam');
 await tap('#view-mode');await p.locator('#zoom').waitFor();
 assert.ok(await p.locator('video').evaluate(v=>v.paused));
 await p.locator('#still').evaluate(im=>im.decode());
 await tap('#zoom');await tap('#following');
 await p.locator('#position').filter({hasText:'7 / 34'}).waitFor();
 await tap('#shut');await tap('[data-index="5"]');
 await tap('#view-mode');await at(exam,780);
 await tap('#quality');await at(exam);
 await tap('#groups button:nth-child(5)');await go(29);await at(moth);
 await tap('#groups button:nth-child(6)');await go(33);await at(port);
 await tap('nav button:nth-child(3)');await go(11);await at(guest);
 await wait(550);await fit('tour');
 await tap('nav button:nth-child(4)');await go(6);await at(crests,840);
 await go(11);await at(wake,840);
 await wait(635);await fit('companions');
 await tap('nav button:nth-child(5)');await go(3);await at(stitch);
 await go(14);await at(cabin);await wait(575);await fit('proof');
 await tap('nav button:first-child');await go(4);await at(storm);
 await p.close();console.log(width,'passed');
}
assert.deepEqual(faults,[]);
}finally{await b.close()}
