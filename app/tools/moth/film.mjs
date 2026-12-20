// Film a real offline rehearsal in a fresh Chrome profile. Only the game's
// Web Audio and media elements are routed to this recording. No microphone.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pages} from './assets.mjs';
import {beats,endings} from '../../src/ui/moth.ts';
const fight=process.argv.includes('--fight');
const dir=tmpdir()+'/ithaca-clips/boss/'+(fight?'fight/':'');
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const viewport={width:390,height:844};
const p=await b.newPage({offline:true,viewport,deviceScaleFactor:1.5,hasTouch:true,isMobile:true,recordVideo:{dir,size:viewport}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,160)));
p.setDefaultTimeout(6500);
const clip=p.video(),wait=t=>p.waitForTimeout(t);
const tap=async name=>p.getByRole('button',{name}).first().tap();
const select=async n=>p.locator('[data-pick="'+n+'"]').tap();
const times={};
const start=Date.now();
const mark=k=>{times[k]=(Date.now()-start)/1000};
try{
 await p.addInitScript(()=>{
   const ctx=new AudioContext(),out=ctx.createMediaStreamDestination();
   const chunks=[],rec=new MediaRecorder(out.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:144000});
   rec.ondataavailable=e=>chunks.push(e.data);
   window.recordScore=async()=>{await ctx.resume();rec.start()};
   window.endScore=()=>new Promise(resolve=>{
    rec.onstop=()=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(new Blob(chunks))};
    rec.stop();
   });
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(to,...rest){
    if(to===ctx.destination)connect.call(this,out);
    return connect.call(this,to,...rest)
   };
   const create=window.Audio;
   window.AudioContext=function(){return ctx};
   window.Audio=function(src){const a=new create(src);ctx.createMediaElementSource(a).connect(ctx.destination);return a};
 });
 await p.goto(pathToFileURL('../handoff/preview/歸航記-金絲之劫.html').href);
 await p.getByRole('button',{name:/提燈出海/}).waitFor();
 await wait(550);mark('trim');
 await p.evaluate(()=>window.recordScore());mark('audio');
 await wait(2200);await tap(/提燈出海/);
 await p.waitForFunction(()=>Number(document.querySelector('#harbor3d')?.dataset.elapsed)>.15,null,{timeout:16000});
 mark('storm');
 await p.locator('#passage').waitFor({state:'detached',timeout:22000});
 mark('bridge');
 for(const [i,q] of beats(pages).entries()){
  if(i===6){
   mark('cave');await wait(2250);
   await tap(/提燈走近/);mark('wing');await wait(4960);await tap(/撈起四張/);
  }
  await p.locator('.silk-question h2').filter({hasText:q.ask}).waitFor();
  await wait(i===0?2380:i>=6&&i<=9?1460:1920);
  if(i===3){
   await select(2);await p.locator('.silk-hint').waitFor();mark('miss');await wait(1780);
   await tap(/翻閱手記/);await wait(900);
   const chest=p.locator('.silk-record section').nth(1);
   await chest.evaluate(n=>n.scrollIntoView({behavior:'smooth',block:'center'}));
   await wait(1820);await tap(/回到試煉/);await wait(950);
  }
  await select(q.answer);mark('beat'+i);
  if(endings.includes(i)){
   await p.locator('.silk-passed').waitFor();
   await wait(i===14?3670:i>5?2570:1580);
   await p.locator('.silk-page footer .it-primary').tap();
  }
 }
 mark('dawn');
 await wait(2920);await tap(/提燈回港/);await wait(1960);
 const row=p.locator('.ledger details').nth(1);
 await row.locator('summary').tap();
 await wait(620);
 await row.locator('.silk-attempt').nth(1).evaluate(n=>n.scrollIntoView({behavior:'smooth',block:'center'}));
 await wait(3120);
 assert.match(await row.innerText(),/補練 1 次/);
 assert.deepEqual(errors,[]);
 const url=await p.evaluate(()=>window.endScore());
 writeFileSync(dir+'score.webm',Buffer.from(url.split(',')[1],'base64'));
 mark('end');await p.close();await clip.saveAs(dir+'play.webm');
 writeFileSync(dir+'time.json',JSON.stringify(times,null,2));console.log(times);
}catch(e){
 console.error(errors);if(!p.isClosed())await p.screenshot({path:dir+'film-fail.jpg'});throw e;
}finally{if(!p.isClosed())await p.close();try{await clip.delete()}finally{await b.close()}}
