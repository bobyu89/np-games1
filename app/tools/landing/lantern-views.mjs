// Inspect multiple shots at a time using real saves written by first-island --quick.
// Example: node tools/landing/lantern-views.mjs 390,1280 0-port,0-talk,1-deck,2-hand
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const folder=tmpdir()+'/ithaca-clips/island/';
const key='ithaca.gangway.c01a.v1';
const prev=process.argv.includes('--baseline');
const root=prev?folder+'ink-baseline/':'../handoff/preview/';
const url=pathToFileURL(root+'歸航記-霧港公會.html').href;
const folio=process.argv.includes('--folio');
const dir=folder+(prev?'ink-baseline/':'')+(folio?'folio/':'proof/');
mkdirSync(dir,{recursive:true});
const quiet=process.argv.includes('--still');
const timed=process.argv.includes('--motion');
const closed=process.argv.includes('--lids');
const b=await chromium.launch({channel:'chrome',args:process.argv.includes('--cpu')?['--disable-webgl','--disable-webgpu']:['--enable-gpu']});
const faults=[];
const phones={320:568,360:740,375:667,390:844,393:852,412:915,430:932,568:320,660:412,768:1024,812:375,844:390,896:414,980:688,1024:768,1280:720,1440:900,1920:1080,2560:1080};
const turn=process.argv[2].split(',').map(Number);
const box=width=>({width,height:phones[width]??width});
try{
 const p=await b.newPage({offline:true,viewport:box(turn[0]),deviceScaleFactor:timed||closed||folio&&turn[0]<701?2:1,reducedMotion:quiet?'reduce':'no-preference'});
 p.setDefaultTimeout(9000);
 if(process.argv.includes('--cpu'))await p.addInitScript(()=>{
  Object.defineProperty(navigator,'gpu',{value:undefined});
 });
 const wait=ms=>p.waitForTimeout(ms);
 p.on('pageerror',e=>faults.push(e.message.slice(0,230)));
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))faults.push(m.text().slice(0,230))});
 const tap=async name=>p.getByRole('button',{name}).first().click();
 const press=folio?await (await import('./folio-shot.mjs')).proofPress(p):null;
 const shot=async name=>{
  const problems=await p.evaluate(poses=>{
   const errors=[];
   const areas='header,.plan-slots button span,.landfall-notes button,.chapter-log,.log-totals,.exam-scroll,.it-body,.watch,.sky-table,.exchange,.spoken,.balance-desk,.silk-body,.landfall section,.silk-shell,.it-home,.it-tabs,.brief-page,.plan-slots button,nav';
   for(const e of document.querySelectorAll(areas))if(e.clientWidth&&e.scrollWidth>e.clientWidth+3)errors.push([e.className,'overflow',e.scrollWidth-e.clientWidth]);
   for(const img of document.querySelectorAll('.guide img,.small-nurse img')){
    if(img.offsetWidth&&Math.abs(img.offsetWidth-poses*img.parentElement.offsetWidth)>2)errors.push(['pose width',img.offsetWidth,img.parentElement.offsetWidth]);
   }
   for(const img of document.images)if(img.complete&&!img.naturalWidth&&img.src)errors.push([img.className,'image missing']);
   for(const e of document.querySelectorAll('.watch button,.hot,.it-tabs button,.it-home button.it-primary,.scene-talk nav button,.scene-exam nav button')){
    if(!e.offsetWidth||e.disabled)continue;
    const rect=e.getBoundingClientRect();
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    if(y>0&&y<innerHeight&&!e.contains(document.elementFromPoint(x,y)))errors.push([e.innerText,'button covered',document.elementFromPoint(x,y)?.className]);
   }
   return errors;
  },prev?1:2);
  if(problems.length)faults.push([name,...problems]);
  if(press)await press(dir+name+'.webp');
  else await p.screenshot({path:dir+name+'.jpg',quality:95});
 };
 await p.goto(url);
 for(const page of process.argv[3].split(',')){
  const name=['return','perch','short','prize'].includes(page)?'ledger':page==='stack'?'0-tiles':page;
  let scene=name==='ledger'||name.includes('-')?readFileSync(folder+'lantern-quick/'+name+'.json','utf8'):'';
  if(page==='short'){
   const record=JSON.parse(scene);
   scene=JSON.stringify({...record,previous:[],...record.previous[0],silk:undefined});
  }
  if(page==='prize'){
   const record=JSON.parse(scene);record.silk.scene='won';scene=JSON.stringify(record);
  }
  await p.evaluate(([k,s])=>{
   localStorage.clear();
   if(s)localStorage.setItem(k,s);
  },[key,scene]);
  await p.reload();
  if(scene)await tap(/繼續試玩/);
  if(['return','perch'].includes(page))await tap(/回到港口/);
  if(page==='short')await tap(/提燈回港/);
  if(page==='chart')await tap(/自由巡診/);
  if(['return','perch'].includes(page)&&await p.locator('#walk-skip:visible').count())await tap(/略過動畫/);
  await p.evaluate(()=>Promise.all(Array.from(document.images).map(x=>x.decode().catch(()=>{}))));
  if(page==='stack'){
   const selected=p.locator('.ceramics button[aria-pressed=true]');
   if(await selected.count())await selected.click();
   for(const tile of await p.locator('.ceramics button').all()){
    if(!await tile.isEnabled())continue;
    await tile.click();await p.locator('.plan-slots button').first().click();
   }
   assert.equal(await p.locator('.plan-slots button:first-child em').count(),4);
  }
  await wait(quiet?330:page==='perch'?6100:1180);
  if(['return','perch','short'].includes(page))assert.equal(await p.locator('.light-moth').count(),page==='short'?0:1);
  if(page==='prize')assert.equal(await p.locator('.silk-prize .light-moth').count(),1);
  if(process.argv.includes('--cpu')&&name.endsWith('-balance')){
   const needle=p.locator('.scale-fallback');
   await needle.waitFor();
   const angle=()=>needle.evaluate(e=>parseFloat(e.style.getPropertyValue('--beam')));
   const check=async predicate=>{for(let i=0;i<20;i++){if(predicate(await angle()))return;await wait(100)}assert.fail('pan did not follow the weight')};
   const start=await angle();assert(start<0);
   await tap(/右秤盤/);await check(x=>x>start);
   await tap(/復原/);await check(x=>x===start);
   await tap(/左秤盤/);await check(x=>x>start);
   await tap(/復原/);await check(x=>x===start);
  }
  for(const width of turn){
   await p.setViewportSize(box(width));await wait(225);
   const prefix=width+'-'+page;
   if(closed)await p.addStyleTag({content:'.review-blink,.owl-blink,.entry-lids,.spool-lids{opacity:1!important}'});
   await shot(prefix+(closed?'-closed':''));
   if(timed){
    if(page.endsWith('talk'))await p.locator('.utterance').first().click();
    if(page.endsWith('port'))await tap(/看窗外/);
    if(page.endsWith('balance'))await tap(/右秤盤/);
    if(page.endsWith('deck'))await p.locator('.fate-card').nth(2).click();
    for(let i=0;i<14;i++){await wait(45);await shot(prefix+'-'+i)}
   }
  }
  if(process.argv.includes('--wash')&&page.endsWith('port')){
   const wash=p.locator('.set-entry .small-stage');
   await tap(/洗手.*1\/3/);
   await p.locator('.wash-cel').waitFor();
   await wait(550);
   // Hold this real instant for responsive and contact-point verification.
   await wash.evaluate(box=>box.getAnimations({subtree:true}).forEach(a=>a.pause()));
   for(const width of turn){
    await p.setViewportSize(box(width));await wait(170);
    await shot(width+'-'+page+'-wash');
   }
   await wash.evaluate(box=>box.getAnimations({subtree:true}).forEach(a=>a.play()));
  }
  console.log(page,turn.join('/'));
 }
 if(faults.length)console.error(JSON.stringify(faults));
 assert.deepEqual(faults,[]);
}finally{await b.close()}
