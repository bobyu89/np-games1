// Run on a normal clock, without video capture or scripted animation timing.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pages} from './assets.mjs';
import {beats} from '../../src/ui/moth.ts';
const dir=tmpdir()+'/ithaca-clips/boss/';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 const questions=beats(pages);
 const p=await b.newPage({offline:true,viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true,isMobile:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(4500);
 await p.addInitScript(run=>localStorage.setItem('ithaca.demo.silk.v1',JSON.stringify(run)),{scene:'cave',step:6,events:questions.slice(0,6).map((q,step)=>({step,pick:q.answer}))});
 await p.goto(pathToFileURL('../handoff/preview/歸航記-金絲之劫.html').href);
 await p.waitForTimeout(800);
 await p.evaluate(()=>{
  const host=document.querySelector('.moth-performance');
  window.times=[[],[],[],[]];
  const obs=new MutationObserver(()=>window.times[+host.dataset.cue]?.push(+host.dataset.time));
  obs.observe(host,{attributes:true,attributeFilter:['data-time']});
 });
 const sample=async(k,times)=>{
  const stage=p.locator('.moth-performance');
  for(const t of times){
   await p.waitForFunction(t=>Number(document.querySelector('.moth-performance').dataset.time)>=t,t);
   await p.screenshot({path:dir+'speed'+k+'-'+t+'.jpg',quality:94});
  }
  const frames=await p.evaluate(i=>window.times[i],k);
  console.log(k,'times',frames.length,'frames in',frames.at(-1),'seconds. peak gaps',frames.slice(1).map((f,n)=>f-frames[n]).sort((a,b)=>b-a).slice(0,3).map(f=>f.toFixed(3)),'s');
  assert.equal(await stage.getAttribute('data-cue'),String(k));
 };
 await p.getByRole('button',{name:/提燈走近/}).tap();
 await sample(0,[.83,1.54,2.15,3.9]);
 await p.getByRole('button',{name:/撈起四張/}).tap();
 for(let i=6;i<=14;i++){
  await p.locator('[data-pick="'+questions[i].answer+'"]').tap();
  await p.waitForTimeout(329);
  if(i===10||i===12||i===14){
   const k=(i-8)/2;
   await sample(k,[[0],[.38,.72,1.77],[.41,.8,2.14],[.56,.94,2.7]][k]);
   await p.locator('.silk-page footer .it-primary').tap();
  }
 }
 await p.getByText('一隻小小的船伴').waitFor();
 assert.deepEqual(errors,[]);
}finally{await b.close()}
