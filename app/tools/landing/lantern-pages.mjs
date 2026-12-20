import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const out=tmpdir()+'/ithaca-clips/island/pages/';
mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const faults=[];
try{
 for(const [width,height] of [[390,844],[1280,720]]){
  const p=await b.newPage({offline:true,viewport:{width,height},deviceScaleFactor:1});
  p.on('pageerror',e=>faults.push(e.message.slice(0,160)));
  const tap=name=>p.getByRole('button',{name}).first().click();
  await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
  await p.evaluate(async()=>{
   await document.fonts.ready;
   window.idleFrames=[];
   const listen=()=>{if(!document.querySelector('.it-home,.manuscript'))window.idleFrames.push(document.body.innerText.slice(0,35));requestAnimationFrame(listen)};
   listen();
  });
  await tap(/開始試玩/);
  let worst=0;

  for(const t of [.2,.63,.94,1.22,2.73,4.68,6.6,8.6,11.98,14.48,16.5,18.96,20]){
   await p.waitForFunction(t=>+document.querySelector('.manuscript canvas')?.dataset.elapsed>=t,t,{timeout:6000});
   const audio=await p.evaluate(()=>{
    const a=document.querySelector('.manuscript audio');
    const stamp=Number(document.querySelector('.manuscript canvas').dataset.elapsed);
    return {duration:a.duration,stamp,skew:Math.abs(a.currentTime-stamp)};
   });
   if(t>1&&t<19){
    assert.ok(Math.abs(audio.duration-20)<.1,JSON.stringify(audio));
    worst=Math.max(worst,audio.skew);
   }
   await p.screenshot({path:out+width+'-'+t+'.jpg',quality:94});
  }
  console.log(width,'largest book sync delta',worst);
  assert.ok(worst<.16);
  assert.deepEqual(await p.evaluate(()=>window.idleFrames),[]);
  await tap(/重新翻閱/);await tap(/霧港傳說/);
  const time=async()=>p.locator('.manuscript canvas').getAttribute('data-elapsed');
  const at=await time();await p.waitForTimeout(250);assert.equal(await time(),at);
  await tap(/回到書頁/);await p.waitForTimeout(275);assert.notEqual(at,await time());
  await tap(/靜音/);await p.waitForTimeout(905);
  assert.ok(await p.locator('audio').evaluate(a=>a.paused));
  await tap(/開啟聲音/);await p.waitForTimeout(540);
  const retry=await p.evaluate(()=>Math.abs(document.querySelector('audio').currentTime-Number(document.querySelector('.manuscript canvas').dataset.elapsed)));
  console.log(width,'after mute/resume',retry);
  assert.ok(retry<.16);
  await tap(/顯示全文/);await p.getByRole('button',{name:/重新翻閱/}).waitFor();
  await p.close();console.log(width,'turns, pen and plate');
 }
 assert.deepEqual(faults,[]);
}finally{await b.close()}
