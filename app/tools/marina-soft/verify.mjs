import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const dir=tmpdir()+'/ithaca-clips/';
mkdirSync(dir,{recursive:true});
try{
 const p=await b.newPage({offline:true});
 p.on('pageerror',e=>{console.error(e.message.slice(-160));process.exitCode=1});
 p.setDefaultTimeout(6000);
 await p.goto(pathToFileURL('../handoff/preview/港城晨市鋼琴版/歸航記-港城晨市鋼琴版.html').href);
 const btn=p.locator('#start'),range=p.locator('input');
 await btn.click();
 await p.waitForFunction(()=>+document.querySelector('input').value>.5);
 await p.mouse.click(380,270);
 const paused=await range.inputValue();
 await p.waitForTimeout(120);
 assert.equal(await range.inputValue(),paused);
 for(const [width,height] of [[848,478],[390,844]]){
  await p.setViewportSize({width,height});
  for(const t of [0,13]){
   await range.evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t);
   await p.keyboard.press('Home');
   await p.locator('#view').click();
   let sign=t?1:-1;
   await p.mouse.move(width*.75,height*(.5+.32*sign));await p.mouse.down();
   await p.mouse.move(width*.1,height*(.5-.32*sign));await p.mouse.up();
   assert.ok(await p.evaluate(()=>document.querySelector("nav").scrollWidth<=innerWidth));
   await p.screenshot({path:dir+'drag'+width+'_'+t+'.jpg'});
  }
 }
 await btn.click();await p.waitForFunction(()=>+document.querySelector('input').value<2);
 console.log('offline playback, pause, scrub, drag, restart passed');
}finally{await b.close()}
