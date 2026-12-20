// Frame cadence at the game's canvas, measured from shipping HTML with
// no screenshots, dev server or screen capture. Not a phone GPU benchmark.
// A small mutation observer reads the stamps already set after each draw.
import {chromium} from 'playwright';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {tmpdir,cpus} from 'node:os';
import assert from 'node:assert/strict';
import {challenges} from '../../src/ui/wind/trial.ts';
const root=tmpdir()+'/ithaca-clips/island/';
const out=root+'wind-pace/';
mkdirSync(out,{recursive:true});
const cpu=process.argv.includes('--cpu');
const coast=process.argv.includes('--coast');
const rate=Number(process.env.WIND_THROTTLE||1);
const runs=Number(process.env.WIND_REPEATS||3);
const label=(process.env.WIND_BASE||'main')+(coast?'-port':'')+(cpu?'-2d':'-gpu')+'-x'+rate;
const edition=(process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-'+(coast?'隨身巡診':'風的方向')+'.html';
const url=pathToFileURL(edition).href;
const trial=readFileSync(root+'wind-quick/q14.json','utf8');
const record=JSON.parse(trial);
assert.equal(record.wind.step,14);
const solution=challenges([...record.previous,record])[14].answer;
const browser=await chromium.launch({channel:'chrome',args:cpu?['--disable-webgl','--disable-webgpu']:['--enable-gpu']});
const host=await browser.newBrowserCDPSession();
const info=await host.send('SystemInfo.getInfo');
const gpu=info.gpu.auxAttributes.glRenderer;
const settings={name:label,cpu:cpus()[0].model,gpu,browser:browser.version(),width:390,height:844,dpr:2,rate,software:cpu,bytes:readFileSync(edition).length};
console.log(settings);
const report={settings,runs:[]};
const pct=(values,p=.5)=>values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*p)-1];
const fix=n=>Number(n.toFixed(2));
function measure(frames,from,to){
 const deltas=[];
 for(let i=1;i<frames.length;i++){
  const a=frames[i-1],b=frames[i];
  if(a[0]>=from&&b[0]<=to&&a[1]===b[1]&&b[0]>a[0])deltas.push((b[0]-a[0])*1000);
 }
 assert(deltas.length>=14,'not enough animation updates');
 return {count:deltas.length,median:fix(pct(deltas)),p95:fix(pct(deltas,.95)),max:fix(Math.max(...deltas)),avgFPS:fix(1000*deltas.length/deltas.reduce((a,b)=>a+b,0)),over50ms:deltas.filter(t=>t>50.5).length};
}
async function scene(name){
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,offline:true});
 try{
  const page=await ctx.newPage();
  const problems=[];
  page.on('pageerror',e=>problems.push(e.message.slice(0,120)));
  page.setDefaultTimeout(30000);
  const c=await ctx.newCDPSession(page);
  await c.send('Emulation.setCPUThrottlingRate',{rate});
  await page.addInitScript(({trial})=>{
   if(trial)localStorage.setItem('ithaca.aeolia.sample.v1.aeolia',trial);
   const stats=window.scenePace={frames:[],buttons:[],long:[]};
   let lastTouch=0,skip=0;
   document.addEventListener('pointerdown',e=>{lastTouch=e.timeStamp},true);
   document.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    const name=btn.innerText.trim().slice(0,15);
    const touched=lastTouch;
    const item={name,touched,click:performance.now()};
    stats.buttons.push(item);
    if(name==='暫停'||name==='繼續')skip++;
    requestAnimationFrame(()=>{item.next=performance.now()});
   },true);
   if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(items=>{
    for(const e of items.getEntries())stats.long.push([e.startTime,e.duration]);
   }).observe({type:'longtask'});
   const seen=new MutationObserver(records=>{
    for(const item of records){
     const el=item.target;
     if(el.nodeName!=='CANVAS'||!el.matches('.ae-cel,.wind-passage canvas,#landing-camera'))continue;
     const beat=el.dataset.beat;
     if(beat&&beat!=='third')continue;
     stats.frames.push([+el.dataset.elapsed,skip,performance.now(),el.width,el.dataset.mode||el.dataset.rig||(el.id==='landing-camera'?'passage':'')]);
    }
   });
   seen.observe(document,{subtree:true,attributes:true,attributeFilter:['data-elapsed']});
  },{trial:name==='third'?trial:null});
  const tap=re=>page.getByRole('button',{name:re}).first().tap();
  await page.goto(url);
  await page.locator('.it-home').waitFor();
  const startup=await page.evaluate(()=>performance.now());
  if(name==='port'){
   await tap(/從出航/);
   await page.waitForFunction(()=>window.scenePace.frames.at(-1)?.[0]>12.55);
   await tap(/略過動畫/);await page.locator('.scene-port').waitFor();
  }else if(name==='voyage'){
   await tap(/從出航/);
   await page.waitForFunction(()=>window.scenePace.frames.at(-1)?.[0]>5.25);
   await tap(/^暫停$/);
   await page.getByRole('button',{name:'繼續',exact:true}).waitFor();
   const stopped=await page.evaluate(()=>window.scenePace.frames.at(-1)?.[0]);
   await page.waitForTimeout(370);
   assert.equal(stopped,await page.evaluate(()=>window.scenePace.frames.at(-1)?.[0]));
   await tap(/^繼續$/);
   await page.locator('.scene-port').waitFor();
  }else{
   await tap(/繼續(?:旅程|試玩)/);await page.waitForFunction(()=>document.querySelector('canvas.ae-cel')?.dataset.beat==='awake');
   await page.waitForTimeout(490);
   await page.locator('[data-pick="'+solution+'"]').tap();
   await page.waitForFunction(()=>window.scenePace.frames.at(-1)?.[0]>=4.08);
   assert.equal(await page.locator('.ae-meter').getAttribute('aria-valuenow'),'0');
  }
  assert.deepEqual(problems,[]);
  const raw=await page.evaluate(()=>window.scenePace);
  const {frames,buttons}=raw;
  const first=coast?frames.find(f=>f[0]>0):frames[0],last=frames.at(-1);
  assert.equal(last[4],coast?'passage':cpu?'software':'webgl');
  const interaction=buttons[name==='third'?1:0];
  const wall=last[2]-first[2]-(name==='voyage'?buttons[2].click-buttons[1].click:0);
  if(!coast)assert(!buttons.slice(1).some(x=>!Number.isFinite(x.next)||x.next<x.touched));
  const summary={name,boot:Math.round(startup),firstFrame:Math.round(first[2]-interaction.touched),
   elapsed:fix(wall/1000),clock:fix(last[0]),processing:buttons.slice(1).filter(x=>x.next).map(x=>Math.round(x.next-x.touched)),
   size:[...new Set(frames.map(a=>a[3]))],...measure(frames,.28,name==='third'?4.05:12.45)};
  console.log(JSON.stringify(summary));
  return {summary,raw};
 }finally{await ctx.close()}
}
try{
 for(let i=0;i<runs;i++){
  if(coast)report.runs.push({port:await scene('port')});
  else report.runs.push({voyage:await scene('voyage'),third:await scene('third')});
  writeFileSync(out+label+'.json',JSON.stringify(report));
 }
 for(const key of Object.keys(report.runs[0])){
  const rows=report.runs.map(r=>r[key].summary);
  const pairs=['boot','firstFrame','elapsed','median','p95','avgFPS','over50ms'].map(k=>[k,pct(rows.map(r=>r[k]))]);
  console.log(key,JSON.stringify(Object.fromEntries(pairs)));
 }
}finally{await browser.close()}
