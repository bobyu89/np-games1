// Run the real offline HTML. Exercise an intentionally short, non-ideal path,
// not a clinical answer key. Every selection goes through a rendered control.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {CASES,FINALE_ID} from '../../src/data/index.ts';
import {scoreSession} from '../../src/core/scoring.ts';
const pocket=process.argv.includes('--pocket');
const dev=process.argv.includes('--dev'),web=dev||process.argv.includes('--pwa');
const prefix=web?(dev?'dev-':'pwa-'):pocket?'pocket-':'';
const idsToCheck=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const folder=tmpdir()+'/ithaca-clips/'+prefix+'chart/';
mkdirSync(folder,{recursive:true});
const url=pathToFileURL('../handoff/preview/歸航記-'+(pocket?'07-隨身巡診':'霧港公會')+'.html').href;
const key=web?'mist-guild.ithaca.preview.1':'ithaca.gangway.c01a.v1';
const errors=[];
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const p=await browser.newPage({offline:!web,reducedMotion:'reduce',viewport:{width:390,height:844}});
p.setDefaultTimeout(4500);
p.on('pageerror',e=>errors.push(e.message.slice(0,130)));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
let step='';
const read=async id=>p.evaluate(k=>localStorage.getItem(k),id);
await p.addInitScript(()=>{
 window.caseTools=()=>{
   const tap=async pattern=>{
    const button=typeof pattern==='string'?document.querySelector(pattern):[...document.querySelectorAll('button')].find(e=>pattern.test(e.innerText));
    if(!button||button.disabled)throw Error('missing control '+String(pattern));
    button.click();await Promise.resolve();
   };
   const settle=async()=>{for(let j=0;j<7&&document.querySelector('.it-grid button');j++)await tap('.it-grid button')};
   return {tap,settle};
 };
});
const click=async(name)=>p.getByRole('button',{name}).first().click();
const shot=async label=>{await p.waitForTimeout(220);await p.screenshot({path:folder+label+'.jpg',quality:94})};
try{
 if(web)await (await import('./offline-web.mjs')).installedGame(p,{dev});
 else await p.goto(url);
 await click(/直接進屋/);await click(/1\/3/);await click(/首頁/);
 const original=await read(key);
 await click(/自由巡診/);
 const ids=await p.evaluate(()=>window.atlas.flatMap(a=>a.ids));
 assert.deepEqual(ids,CASES.filter(c=>c.id!==FINALE_ID).map(c=>c.id));
 await Promise.all([p.locator('.chart-isle img').evaluateAll(imgs=>Promise.all(imgs.map(e=>e.decode()))),
  p.evaluate(async()=>{for(const [path,src] of Object.entries(window.ithacaImages??{})){
    if(path.includes('patient-')||path.includes('/cast/')||path.includes('/room-')){const im=new Image();im.src=src;await im.decode()}
  }})]);
 for(const c of CASES.filter(c=>c.id!==FINALE_ID&&(!idsToCheck.length||idsToCheck.includes(c.id)))){
  step=c.id;
  await p.locator('.chart-isle').nth(Number(c.id.slice(1,3))-1).evaluate(el=>el.click());
  await p.locator('[data-slot='+c.id+']').evaluate(el=>el.click());
  await click(/走進診間/);
  await p.evaluate(async()=>{
   const {tap,settle}=window.caseTools();
   for(let i=1;i<=3;i++)await tap(new RegExp(i+'/3'));
   await tap(/開始床邊/);await tap('.utterance');await settle();
   await tap(/身體評估/);await tap(/量生命/);await settle();await tap(/取得同意/);
   await tap('button[data-exam]');await settle();
  });
  if(c.id==='c03a'){
   await shot('exam');await click(/海圖/);await click(/喘 ·/);await p.locator('[data-slot=c02a]').click();await click(/海圖/);
   await p.reload();await click(/自由巡診/);await click(/腹痛 ·/);await p.locator('[data-slot=c03a]').click();
   await p.locator('.scene-exam').waitFor();
  }
  await p.evaluate(async()=>{
   const {tap,settle}=window.caseTools();
   await tap(/鑑別星圖/);await settle();await tap(/思考提示/);await tap(/看評分方向/);
   await tap('.proof-card');await tap('.sky-node');await tap('.sky-node:nth-of-type(2)');
   await tap(/證據天秤/);await tap('.weigh-actions button');await tap(/問題摘要/);await tap('.balance-summary button[aria-pressed]');
   await tap(/提交判斷/);await settle();
   if([...document.querySelectorAll('.ceramics b')].some(e=>!e.textContent.trim()))throw Error('empty label');
   await tap('.ceramics button');await tap('.plan-slots button');await tap(/確認安排/);await settle();
  });
  if(['c03a','c07a','c11d'].includes(c.id))await shot(c.id+'-plan');
  await p.evaluate(async()=>{
   const {tap,settle}=window.caseTools();
   await tap(/向醫師回報/);await tap('.brief-page button');await tap(/繼續 ·/);await tap('.brief-page button');
   await tap(/繼續 ·/);await tap('.brief-page button');await tap(/送出短報/);await settle();
   await tap('.it-body button[aria-pressed]');await tap(/向.+說明/);await settle();
   await tap(/確認交班/);await tap(/翻開手記/);await tap('.it-body button[aria-pressed]');await tap(/收進巡診/);
  });
  const trip=JSON.parse(await read(key+'.practice.'+c.id));
  assert.equal(trip.session.caseId,c.id);assert.equal(trip.finished,true);assert(trip.note);
  const score=scoreSession(c,trip.session);
  assert((await p.locator('.it-body').innerText()).includes(score.total+' 分'));
  if(c.id==='c03a')await shot('completed');
  await click(/換個主訴/);
  assert.equal(await read(key),original);
  assert.equal(await read('mist-guild.run'),null);
  assert.equal(await read(key+'.moth'),null);
  if(idsToCheck.length)console.log(c.id,'passed');
  else if(c.id.endsWith('d'))console.log(c.id.slice(0,3),'all four passed');
 }
 await p.reload();await click(/自由巡診/);
 if(!idsToCheck.length)assert.match(await p.locator('.chart-caption').innerText(),/48 \/ 48/);
 await shot('all');
 if(!idsToCheck.length){
  await p.locator('.chart-isle').nth(2).click();
  await p.locator('[data-slot=c03a]').click();
  await click(/同島下一位/);
  assert((await p.locator('.it-body').innerText()).includes(CASES.find(c=>c.id==='c03b').patient.name));
  const second=JSON.parse(await read(key+'.practice.c03b'));
  await click(/再練一次/);
  assert.equal(JSON.parse(await read(key+'.practice.c03b')).previousNote,second.note);
  await click(/返回海圖/);
  assert.match(await p.locator('.chart-caption').innerText(),/48 \/ 48/);
  assert.match(await p.locator('[data-slot=c03b]').innerText(),/續練/);
 }
 await click(/回主線/);await p.getByText(/2\/3/).first().waitFor();
 assert.equal(await read(key),original);
 assert.deepEqual(errors,[]);console.log('independent saves and scores passed');
}catch(e){
 console.error(step,errors.slice(-4),(await p.locator('body').innerText()).slice(-450));
 await shot('fail');throw e;
}finally{await browser.close()}
