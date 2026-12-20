// Inspect art, expressions and chart landing points in a disposable offline profile.
// Call after packaging. node tools/landing/lantern-coast.mjs 390 c01d c02a c07b
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {CASES,FINALE_ID} from '../../src/data/index.ts';

const out=tmpdir()+'/ithaca-clips/island/coast/';
mkdirSync(out,{recursive:true});
const faults=[];
const width=Number(process.argv[2]??390);
const height=({320:568,390:844,430:932,568:320,768:1024,844:390,1280:720,1920:1080})[width]??844;
const reduced=process.argv.includes('--still');
const keys=process.argv.slice(3).filter(k=>/^c\d\d[a-d]$/.test(k));
const ids=keys.length?keys:['c01d','c02a','c03b','c04d','c05a','c06b','c07a','c08b','c09a','c10c','c11a','c12d'];
const b=await chromium.launch({channel:'chrome',args:process.argv.includes('--cpu')?['--disable-webgl','--disable-webgpu']:['--enable-gpu']});
const p=await b.newPage({viewport:{width,height},offline:true,reducedMotion:reduced?'reduce':'no-preference',deviceScaleFactor:1});
p.setDefaultTimeout(6800);
p.on('pageerror',e=>faults.push(e.message.slice(0,160)));
p.on('console',e=>{if(e.type()==='error'||/GL_INVALID|Shader Error/.test(e.text()))faults.push(e.text().slice(0,200))});
p.on('requestfailed',r=>faults.push(r.url().slice(0,110)));
const wait=ms=>p.waitForTimeout(ms);
const snap=async(tag,ms=780)=>{
 await wait(reduced?195:ms);
 const missing=await p.evaluate(async()=>{
  const out=[];
  for(const im of document.images)try{await im.decode()}catch{out.push(im.className)}
  const app=document.querySelector('main.ith');
  if(app.scrollWidth>app.clientWidth+3)out.push('wide '+app.scrollWidth+' for '+app.clientWidth);
  for(const e of document.querySelectorAll('header,.watch,.scene-talk nav,.exam-scroll,.plan-slots button span,.exchange,.it-body')){
   if(e.offsetWidth>0&&e.scrollWidth>e.clientWidth+3)out.push(e.className+' '+e.scrollWidth);
  }
  return out;
 });
 if(missing.length)faults.push([tag,missing]);
 await p.screenshot({path:out+width+'-'+tag+'.jpg',quality:95});
};
const tap=name=>p.getByRole('button',{name}).first().click();
const pick=sel=>p.locator(sel).first().click();
const settle=async()=>{
 for(let i=0;i<10&&await p.locator('.it-grid button').count();i++)await pick('.it-grid button');
};
try{
 await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
 await tap(/自由巡診/);
 await snap('chart');
 for(const id of ids){
   const c=CASES.find(k=>k.id===id);
   assert(c&&id!==FINALE_ID);
   await p.locator('.chart-isle').nth(Number(id.slice(1,3))-1).click();
   await snap(id+'-map',1110);
   await pick('[data-slot='+id+']');
   await snap(id+'-approach');
   await tap(/走進診間/);
   assert.equal(await p.locator('.set-entry').getAttribute('data-actor'),c.patient.look);
   assert.equal(await p.locator('.set-entry').getAttribute('data-region'),['lin','jian','tong'].includes(c.patient.look)?c.patient.look:c.shadow.look);
   assert.equal(await p.locator('.set-entry').getAttribute('data-rain'),String(c.scene.endsWith('-rain')));
   await snap(id+'-room');
   await tap(/看窗外/);await tap(/1\/3/);await tap(/2\/3/);await snap(id+'-hello',323);
   await tap(/3\/3/);await tap(/開始床邊/);await wait(reduced?60:490);
   await pick('.utterance');await settle();
   await snap(id+'-talk',570);
   await tap(/身體評估/);await tap(/量生命/);await settle();await tap(/取得同意/);
   await snap(id+'-deck',1370);
   await pick('button[data-exam]');await settle();
   await tap(/鑑別星圖/);await settle();await tap(/思考提示/);await tap(/看評分方向/);
   await pick('.proof-card');await pick('.sky-node');await p.locator('.sky-node').nth(1).click();
   await snap(id+'-stars');
   await tap(/證據天秤/);await snap(id+'-balance',1150);
   await pick('.weigh-actions button');await tap(/問題摘要/);await pick('.balance-summary button[aria-pressed]');
   await tap(/提交判斷/);await settle();
   await snap(id+'-plan');
   await tap(/海圖/);
   console.log(id,c.patient.look,c.shadow.look,c.scene);
 }
 assert.deepEqual(faults,[]);
 console.log('inspected',ids.length,'cases at',width);
}catch(e){
 console.error(faults,(await p.locator('body').innerText()).slice(0,400));
 await p.screenshot({path:out+width+'-failed.jpg',quality:95});
 throw e;
}finally{await b.close()}
