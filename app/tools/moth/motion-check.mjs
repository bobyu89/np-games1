// Frame-by-frame visual inspection. Advance the game clock without touching user saves.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pages} from './assets.mjs';
import {beats} from '../../src/ui/moth.ts';
const dir=tmpdir()+'/ithaca-clips/boss/';
mkdirSync(dir,{recursive:true});
const key='ithaca.demo.silk.v1',questions=beats(pages);
const full=pathToFileURL('../handoff/preview/歸航記-金絲之劫.html').href;
const errors=[];
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const width=Number(process.argv[2]||390),height=({390:844,1280:720,320:568,844:390})[width];
try{
 const p=await b.newPage({offline:true,viewport:{width,height},deviceScaleFactor:width<=390?1.5:1,isMobile:width<500,hasTouch:true});
 p.setDefaultTimeout(4000);
 p.on('pageerror',e=>errors.push(e.message.slice(0,200)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
 await p.addInitScript(([key,data])=>localStorage.setItem(key,data),
   [key,JSON.stringify({scene:'cave',step:6,events:questions.slice(0,6).map((q,step)=>({step,pick:q.answer}))})]);
 await p.clock.install({time: new Date('2026-12-01T00:00:00Z')});
 await p.goto(full);
 await p.clock.pauseAt(new Date('2026-12-01T00:00:05Z'));
 const stage=p.locator('.moth-performance');
 const click=async target=>{await target.evaluate(el=>el.click());await p.clock.runFor(30)};
 const button=name=>p.getByRole('button',{name}).first();
 const large=width===390;
 const shot=async (tag,all=false)=>{
  const rect=await stage.boundingBox();
  await p.screenshot({clip:all?undefined:rect,path:dir+'m'+width+'-'+tag+'.jpg',quality:96});
 };
 const sample=async(k,times)=>{
  await stage.locator('canvas').first().waitFor({state:'visible'});
  for(const t of times){
   const old=+(await stage.getAttribute('data-time'))*1000;
   if(old+2<t)await p.clock.fastForward(Math.ceil(t-old));
   await shot(k+'-'+t);
  }
  await shot('full'+k,true);
  assert.equal(await p.locator('.ith').getAttribute('data-contact'),'hit');
  const record=await p.evaluate(key=>localStorage.getItem(key),key);
  await click(p.locator('.silk-replay'));
  await p.clock.fastForward(380);
  await click(p.locator('.silk-replay'));
  await p.clock.fastForward(4_000);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),record);
 };
 await click(button(/提燈走近/));
 await sample(0,large?[180,580,800,1090,1320,1470,1630,1870,2150,2610,3620,4600]:[1630,3300]);
 await click(button(/撈起四張/));
 for(let i=6;i<=14;i++){
  await click(p.locator('[data-pick="'+questions[i].answer+'"]'));
  await p.clock.fastForward(265);await p.clock.runFor(20);
  if(i===10||i===12||i===14){
   const k=(i-8)/2,hit=[0,430,480,580][k];
   await sample(k,large?[160,hit-60,hit+24,hit+108,hit+260,hit+500,hit+880,hit+1800,hit+2600]:[hit+60,hit+1200]);
   assert.equal(await p.locator('[role=meter]').getAttribute('aria-valuenow'),String([100,70,30,0][k]));
   await click(p.locator('.silk-page footer .it-primary'));
  }
 }
 assert.equal(await p.locator('.moth-performance').count(),0);
 assert.deepEqual(errors,[]);console.log(width,'motion passed');
}finally{console.log(errors);await b.close()}
