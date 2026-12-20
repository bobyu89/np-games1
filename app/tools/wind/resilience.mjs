// Real browser GPU interruption and a deliberate storage failure, offline in
// a disposable browser context. These hooks are never bundled with the game.
import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const root=tmpdir()+'/ithaca-clips/island/',dir=root+'wind-resume/';
mkdirSync(dir,{recursive:true});
const key='ithaca.aeolia.sample.v1.aeolia';
const url=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-風的方向.html').href;
const chrome=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const p=await chrome.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1.5,offline:true});
const errors=[];
p.setDefaultTimeout(12500);
p.on('pageerror',e=>errors.push(e.message.slice(0,280)));
const tap=name=>p.getByRole('button',{name}).first().tap(),wait=t=>p.waitForTimeout(t);
const save=()=>p.evaluate(k=>localStorage.getItem(k),key);
const shot=name=>p.screenshot({path:dir+name+'.jpg',quality:92});
const lose=()=>p.evaluate(()=>{
 const ctx=window.seen.filter(c=>!c.isContextLost()).at(-1);
 if(!ctx||!ctx.getExtension('WEBGL_lose_context'))throw Error('WebGL context not found');
 ctx.getExtension('WEBGL_lose_context').loseContext();
});
const from=async tag=>{
 const raw=readFileSync(root+'wind-quick/'+tag+'.json','utf8');
 await p.evaluate(([k,value])=>localStorage.setItem(k,value),[key,raw]);
 await p.reload();await tap(/繼續(?:旅程|試玩)/);
};
try{
 await p.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  window.seen=[];
  HTMLCanvasElement.prototype.getContext=function(type,...others){
   const result=original.call(this,type,...others);
   if(type==='webgl2'&&result&&!window.seen.includes(result))window.seen.push(result);
   return result;
  };
 });
 await p.goto(url);await tap(/從出航/);
 const sail=p.locator('.wind-passage canvas');
 await p.waitForFunction(()=>Number(document.querySelector('.wind-passage canvas')?.dataset.elapsed)>1.5);
 assert.equal(await sail.getAttribute('data-mode'),'webgl');
 const t=Number(await sail.getAttribute('data-elapsed'));
 await lose();await p.locator('.wind-passage canvas[data-mode="software"]').waitFor();
 await wait(620);assert(Number(await sail.getAttribute('data-elapsed'))>t);
 await shot('port');await tap(/略過動畫/);
 await p.locator('.scene-port').waitFor();
 await from('q6');
 const boss=p.locator('.ae-cel');
 await p.locator('.ae-cel[data-rig="webgl"]').waitFor();
 const previous=await save();
 await lose();await p.locator('.ae-cel[data-rig="software"]').waitFor();
 await tap(/放大畫面/);await p.setViewportSize({width:844,height:390});await wait(650);await shot('frog');
 await tap(/返回操作/);assert.equal(await save(),previous);
 console.log('Projection survives WebGL loss in the middle of travel and combat');
 await p.setViewportSize({width:320,height:568});
 await from('q14');await p.locator('.ae-cel[data-rig="webgl"]').waitFor();
 const btn=p.locator('[data-pick="0"]');
 await btn.evaluate(el=>{el.click();el.click();el.click()});
 await p.locator('.ae-trial[data-cue=third]').waitFor();
 await p.emulateMedia({reducedMotion:'reduce'});await wait(410);
 assert.equal(await p.locator('.ae-meter').getAttribute('aria-valuenow'),'0');
 const elapsed=await boss.getAttribute('data-elapsed');
 assert(Number(elapsed)>3);await wait(280);assert.equal(await boss.getAttribute('data-elapsed'),elapsed);
 const q=JSON.parse(await save());
 assert.equal(q.wind.events.filter(e=>e.step===14).length,1);
 await tap(/解開最後/);await p.locator('.ae-trial[data-cue=aboard]').waitFor();
 await shot('reduced');await tap(/張帆回港/);await tap(/繼續前進/);await p.locator('.ae-return').waitFor();
 assert.equal(JSON.parse(await save()).wind.scene,'log');
 console.log('Repeated tap, reduced motion at impact, home even with motion disabled');
 await from('0-port');
 const before=await save();
 await p.evaluate(()=>{window.write=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}});
 await tap(/1\/3/);await wait(300);assert.equal(await save(),before);
 await shot('quota');assert.match(await p.locator('body').innerText(),/儲存|寫入|存檔|暫存/);
 await p.evaluate(()=>{Storage.prototype.setItem=window.write});await tap(/2\/3/);await wait(320);
 assert.notEqual(await save(),before);assert.deepEqual(errors,[]);
 console.log('Quota warning followed by successful retry without resetting the active case.');
}catch(e){console.error((await p.locator('body').innerText()).slice(-260),errors);await shot('fail');throw e}
finally{await chrome.close()}
