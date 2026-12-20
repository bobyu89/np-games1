import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pages} from './assets.mjs';
import {beats,endings} from '../../src/ui/moth.ts';
const dir=tmpdir()+'/ithaca-clips/boss/';
mkdirSync(dir,{recursive:true});
const key='ithaca.gangway.c01a.v1';
const url=pathToFileURL('../handoff/preview/歸航記-金絲之劫.html').href;
const full=pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href;
const errors=[];
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 for(const width of process.argv.slice(2).map(Number)){
  const main=width===391;
  const height=({320:568,390:844,391:844,844:390,1280:720})[width];
  const p=await b.newPage({offline:true,viewport:{width,height},isMobile:width<500,hasTouch:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(4800);
  p.on('pageerror',e=>errors.push(e.message.slice(0,160)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))});
  const tap=async name=>p.getByRole('button',{name}).first().tap();
  const press=async n=>p.locator('[data-pick="'+n+'"]').tap();
  const shot=async tag=>{
   await p.waitForTimeout(115);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('.silk-page,.silk-body,.silk-choices button,.silk-health,.silk-shell,header,footer')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className));
   if(bad.length)errors.push([tag,width,bad]);
   await p.screenshot({path:dir+width+'-'+tag+'.jpg',quality:92});
  };
  try{
   if(main){
    const old=JSON.parse(readFileSync(dir+'../qa/qa-won.json','utf8'));
    delete old.silk;Object.assign(old,{page:'sail',strikes:0,solved:false,stage:0});
    await p.addInitScript(([k,s])=>{if(!localStorage.getItem(k))localStorage.setItem(k,s)},[key,JSON.stringify(old)]);
    await p.goto(full);
    const before=await p.evaluate(k=>localStorage.getItem(k),key);
    await tap(/劫影試煉/);await tap(/直接走上/);await press(0);
    await tap(/歷程/);await p.getByText(/這一趟的交鋒/).waitFor();
    await tap(/首頁/);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),before);
    await tap(/繼續試玩/);
   }else{
    await p.goto(url);await shot('intro');await tap(/直接走上/);
   }
   for(const [i,q] of beats(pages).entries()){
    if(i===0){
     await shot('gate');await press(0);await shot('miss');await tap(/翻閱手記/);await shot('notes');await tap(/回到試煉/);
     if(main){await tap(/首頁/);await tap(/繼續試玩/)}
     else await p.reload();
     await p.locator('.silk-hint').waitFor();
    }
    if(i===6){
     await shot('cave');await tap(/提燈走近/);await shot('boss');await tap(/撈起四張/);
     await press(2);await shot('wrongmatch');
    }
    if(i===11||i===13){
     if(!main)await p.reload();
     await p.getByText(i===11?'70 / 100':'30 / 100').waitFor();
    }
    await shot('p'+i);
    await press(q.answer);
    if(endings.includes(i)){
     await shot('ok'+i);
     await p.locator('.silk-page footer .it-primary').tap();
    }
   }
   await shot('won');
   assert.match(await p.locator('body').innerText(),/補練 2 次/);
   await tap(/提燈回港/);await shot('log');
   await p.locator('details').first().locator('summary').tap();await shot('trace');
   assert.match(await p.locator('details').first().innerText(),/坡道/);
   if(main){
    const status=await p.evaluate(k=>[JSON.parse(localStorage.getItem(k)).page,localStorage.getItem(k+'.moth')],key);
    assert.deepEqual(status,['won','1']);
    await tap(/回到港口/);await shot('harbor');
    await tap(/打開海圖/);await tap(/回主線/);await p.locator('.ledger').waitFor();
   }else{
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
    await tap(/再走一次/);await tap(/取消/);await tap(/再走一次/);await tap(/清除本次/);
    await p.getByRole('button',{name:/提燈出海/}).waitFor();
   }
   console.log(width,'passed');
  }catch(e){
   await shot('fail');console.error((await p.locator('body').innerText()).slice(0,410),errors);throw e
  }finally{await p.close()}
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
