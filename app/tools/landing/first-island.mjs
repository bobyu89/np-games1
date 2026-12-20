// Exercise the first adventure from a clean profile using only game controls.
// The default pass is an inspection. --film captures a second, unbroken run.
import {screenTake,takeArgs} from './screen-take.mjs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {CASES} from '../../src/data/index.ts';
import {visit} from './visit.mjs';
import {beats,endings} from '../../src/ui/moth.ts';
import {pages} from '../moth/assets.mjs';

const {chromium,webkit,firefox}=process.env.PW_CORE?await import(pathToFileURL(process.env.PW_CORE).href):await import('playwright');
const film=process.argv.includes('--film'),quick=!film&&process.argv.includes('--quick');
const pocket=process.argv.includes('--pocket');
const edition=process.argv.includes('--edition8')||process.argv.includes('--both');
const dev=process.argv.includes('--dev'),web=dev||process.argv.includes('--pwa');
const cpu=process.argv.includes('--cpu');
const browser=process.argv.includes('--webkit')?webkit:process.argv.includes('--firefox')?firefox:chromium;
const engine=browser===chromium?'':browser.name();
if(engine&&(cpu||film))throw Error('The capture and forced graphics flags require Chrome');
const prefix=(edition?'v08-':'')+(engine?engine+'-':'')+(cpu?'cpu-':'')+(web?(dev?'dev-':'pwa-'):pocket?'pocket-':'');
const dir=tmpdir()+'/ithaca-clips/island/' +prefix+(film?'lantern-film/':quick?'lantern-quick/':'lantern-review/');
mkdirSync(dir,{recursive:true});
const key=web?'mist-guild.ithaca.preview.1':'ithaca.gangway.c01a.v1';
const url=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-'+ (edition?(pocket?'08-隨身巡診':'08-霧港公會'):pocket?'07-隨身巡診':'霧港公會')+'.html').href;
const b=engine?await browser.launch({executablePath:process.env['PW_'+engine.toUpperCase()]}):await chromium.launch({channel:'chrome',args:cpu?['--disable-webgl','--disable-webgpu']:film?takeArgs:['--enable-gpu']});
console.log(browser.name(),b.version());
const box={width:390,height:844};
const p=await b.newPage({offline:!web,viewport:box,isMobile:browser!==firefox,hasTouch:true,deviceScaleFactor:film?2:1.5});
p.setDefaultTimeout(8500);
const faults=[],times={},origin=Date.now();
let take;
const mark=tag=>{times[tag]=(Date.now()-origin)/1000;console.log(tag,times[tag]);writeFileSync(dir+'marks.json',JSON.stringify(times,null,2))};
// Editing uses the physical tap for the highlight cuts. The chapter menu
// should instead land on the incoming picture after the transition.
const arrived=key=>{if(film)mark('picture-'+key)};
p.on('pageerror',e=>faults.push(e.message.slice(0,160)));
p.on('console',m=>{if(m.type()==='error'||m.text().includes('航行已中止'))faults.push(m.text().slice(0,160))});
const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const wait=ms=>p.waitForTimeout(ms);
const rest=ms=>wait(film?ms:quick?45:Math.min(ms,220));
const button=name=>p.getByRole('button',{name}).first();
const touch=async(el,ms=540)=>{await el.tap();await rest(ms)};
const tap=(name,ms)=>touch(button(name),ms);
const opt=(selector,text,ms)=>touch(p.locator(selector).filter({hasText:text}).first(),ms);
const shot=async tag=>{
 if(film)return;
 await wait(quick?70:135);
 const bad=await p.evaluate(()=>[...document.querySelectorAll('header,.exam-scroll,.it-body,.watch,.sky-table,.exchange,.spoken,.balance-desk,.silk-body,.landfall section,.silk-shell,.it-home,.it-tabs,.brief-page,.plan-slots button,nav')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+3).map(n=>[n.className,n.scrollWidth-n.clientWidth]));
 if(bad.length)faults.push([tag,bad]);
 await p.screenshot({path:dir+tag+'.jpg',quality:94});
 if((quick||pocket||web)&&(/^[0-2]-/.test(tag)||tag==='ledger'))writeFileSync(dir+tag+'.json',JSON.stringify(await state()));
};
const atSea=async (tag,night=false)=>{
 const el=night?'#harbor3d':'#landing-camera';
 await p.waitForFunction(el=>Number(document.querySelector(el)?.dataset.elapsed)>.17,el,{timeout:18000});
 const videoCount=await p.locator('video.harbor-reel').count();
 if(engine){
  assert.ok(videoCount<=1);
  console.log(tag,videoCount?'harbor reel':'3D');
 }else assert.equal(videoCount,cpu?1:0,tag+' playback path');
 if(videoCount)assert(await p.locator('video.harbor-reel').evaluate(v=>!v.paused&&v.videoHeight>v.videoWidth));
 mark(tag);
 if(film){
  await p.waitForFunction(selector=>Number(document.querySelector(selector)?.dataset.elapsed)>=.85,el);
  arrived(tag);
 }
 if(quick){await tap(/略過動畫/);return}
 if(!film){
  for(const at of night?[3,6.5]:tag==='sun'?[2,8,12,15,21]:tag==='homeward'?[.7,2,4.5,6,8,9.7]:[3.7,10.2]){
   await p.waitForFunction(([el,t])=>Number(document.querySelector(el)?.dataset.elapsed)>=t,[el,at],{timeout:18000});
   await shot(tag+at);
  }
 }
 await p.locator(night?'#passage':'#landing').waitFor({state:'hidden',timeout:47000});
 assert.equal(await p.locator('video.harbor-reel').count(),0,tag+' release');
};
const names=['林秋','簡晴','莫桐'];
// These are choices from the fictional game script, not a medical walkthrough.
const play=[
 {ask:['cc','onset','duration','character','assoc','factors','pmh','habits','concern'],exam:['look','chest-touch','chest-listen','heart','botharms','perfusion'],evidence:'assoc',other:'onset',alt:'vascular',tests:['ecg','blood']},
 {ask:['cc','onset','location','duration','character','assoc','factors','pmh','family','concern','ros-gen'],exam:['look','chest-touch','chest-listen','botharms'],evidence:'chest-touch',other:'cc',alt:'cardiac',tests:['ecg']},
 {ask:['cc','onset','location','character','assoc','factors','habits','work','concern','ros-gen'],exam:['look','head','chest-touch','chest-listen','legs'],evidence:'head',other:'cc',alt:'cardiac',tests:['cxr','ecg']}
];

try{
 if(film)await (await import('./sound-capture.mjs')).capture(p);
 if(web)await (await import('./offline-web.mjs')).installedGame(p,{dev});
 else await p.goto(url);
 await p.locator('.it-home').waitFor();
 if(film){
  take=await screenTake(p,dir);
  // Put a sync leader before the walkthrough so the recorder can drop the
  // variable page-load time. Discard it in the export.
  const leader=await p.addStyleTag({content:'html:after{content:"";position:fixed;inset:0;z-index:2147483647;background:#00fe00}'});
  await wait(1170);await p.evaluate(()=>window.recordScore());
  await leader.evaluate(el=>el.remove());
 }else await rest(710);
 mark('home');await shot('home');await rest(2180);
 await tap(/開始(?:旅程|試玩)/,100);mark('book');
 if(quick)await tap(/顯示全文/);
 await button(/重新翻閱/).waitFor({timeout:27500});
 await rest(720);await shot('book');
 await tap(/開船前往/,95);await atSea('sun');
 for(const [i,c] of CASES.slice(0,3).entries())await visit(c,i,{names,play,shot,opt,state,mark,rest,tap,p,touch,arrived,atSea});
 mark('gates');
 for(const [i,q] of beats(pages).entries()){
  if(i===6){
   mark('cave');await rest(1550);arrived('cave');await shot('cave');
   await tap(/提燈走近/,0);mark('wings');
   if(!quick)await wait(4050);await shot('wings');
   await tap(/撈起四張/,220);
  }
  await p.locator('.silk-question h2').filter({hasText:q.ask}).waitFor();
  if(i===0)arrived('gates');
  if(i===3){
   await tap(/翻閱手記/,920);await shot('evidence');
   if(film){
    await p.locator('.silk-record section').nth(1).evaluate(el=>el.scrollIntoView({block:'center',behavior:'smooth'}));
    await wait(1390);
   }
   await tap(/回到試煉/,320)
  }
  await rest(i>=6&&i<=9?1060:1380);
  await touch(p.locator('[data-pick="'+q.answer+'"]'),50);
  if(endings.includes(i)){
   await p.locator('.silk-passed').waitFor();
   mark('solved'+i);
   if(i>=10&&!quick)await wait(i===14?3150:2060);else await rest(1020);
   await shot('hit'+i);
   await touch(p.locator('.silk-page footer .it-primary'),160);
  }
 }
 mark('won');await rest(2100);await shot('won');
 await tap(/提燈回港/,180);
 if(await p.locator('#landing:visible').count())await atSea('homeward');
 await p.locator('.ledger').waitFor();mark('ledger');await rest(1280);await shot('ledger');
 await tap(/回到港口/,180);
 if(await p.locator('#landing:visible').count())await atSea('homeward');
 await p.locator('.landfall').waitFor();mark('port');await rest(1560);await shot('port');
 if(!quick){await wait(4040);await shot('perched')}
 assert.equal(await p.locator('.rail-landing .light-moth').count(),1);
 const trip=await state(),records=[...trip.previous,trip];
 assert.equal(trip.page,'won');assert.equal(trip.silk.events.length,15);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k+'.moth'),key),'1');
 for(const [i,r] of records.entries()){
  await tap(names[i],1770);
  assert.match(await p.locator('.harbor-entry').innerText(),new RegExp(CASES[i].questions.find(q=>q.id==='q-concern').answer.slice(0,6)));
  assert.equal(await p.locator('.landfall-notes blockquote').innerText(),r.note);
 }
 await shot('return');await rest(1680);
 assert.deepEqual(faults,[]);
 if(!quick&&!film)(await import('./surface-check.mjs')).checkScreens(dir);
 mark('end');
 if(film){
  const sound=p.evaluate(()=>window.endScore());
  await take.stop();const score=await sound;
  writeFileSync(dir+'score.webm',Buffer.from(score.split(',')[1],'base64'));
  await p.close();
 }
 console.log('first island passed');
 if(edition)writeFileSync(dir+'complete.json',JSON.stringify(trip));
 if(process.argv.includes('--both')){
  if(film)throw Error('Use --wind to film the second part separately');
  await tap(/翻開第二章/);
  const {adventure}=await import('../wind/adventure.mjs');
  await adventure({p,key,dir:dir+'wind/',quick,film,engine,cpu,faults});
 }
}catch(e){
 console.error((await p.locator('body').innerText()).slice(-580),faults);
 await p.screenshot({path:dir+'fail.jpg'});
 throw e;
}finally{
 try{await take?.stop()}finally{await b.close()}
}
