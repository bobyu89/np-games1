// Exercise all four patient buttons on every island, including the chart
// re-entry path and a save containing every free-practice slot.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {caseById} from '../../src/data/index.ts';
import {openPassport} from '../../src/ui/wind/passport.ts';
import assert from 'node:assert/strict';

const root=tmpdir()+'/ithaca-clips/island/wind-rounds/';
mkdirSync(root,{recursive:true});
const entry=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-隨身巡診.html').href;
const key='ithaca.gangway.c01a.v1';
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({hasTouch:true,isMobile:true,offline:true,viewport:{width:360,height:720},deviceScaleFactor:1.5,acceptDownloads:true});
const errors=[];
page.setDefaultTimeout(8500);
page.on('pageerror',e=>errors.push(e.message.slice(0,220)));
const tap=name=>page.getByRole('button',{name}).first().tap();
const shot=tag=>page.screenshot({path:root+tag+'.jpg',quality:93});
const loaded=async id=>{
 const broken=await page.evaluate(async()=>{
  const all=[...document.images].filter(img=>img.offsetWidth>0);
  await Promise.all(all.map(img=>img.decode().catch(()=>{})));
  return all.filter(img=>!img.naturalWidth).map(img=>img.className);
 });
 assert.deepEqual(broken,[],id);
};
const seen=new Set();
let current='';
try{
 await page.goto(entry);await tap(/自由巡診/);
 for(let i=0;i<12;i++){
  const base='c'+String(i+1).padStart(2,'0');
  for(const last of 'abcd'){
   const id=base+last,c=caseById(id);
   current=id;
   await page.locator('.chart-isle').nth(i).tap();
   const slot=page.locator('[data-slot='+id+']');
   await slot.waitFor();
   assert.equal(await slot.locator('b').innerText(),c.patient.name);
   await slot.tap();
   await page.locator('.arrival-letter').waitFor();
   await loaded(id);
   const label=await page.locator('.arrival-letter b').innerText();
   assert(label.includes(c.patient.name)&&label.includes(c.complaintName),id+' arrival');
   await tap(/走進診間/);
   await page.locator('.scene-port').waitFor();await loaded(id);
   assert((await page.locator('main').innerText()).includes(c.patient.name),id+' room');
   if(last==='a'){await page.waitForTimeout(560);await shot(base)}
   for(const step of [1,2,3])await tap(new RegExp(step+'/3'));
   await tap(/開始床邊問診/);
   await page.locator('.utterance').first().tap();
   await page.waitForTimeout(320);
   await loaded(id);
   const v=await page.evaluate(k=>localStorage.getItem(k),key+'.practice.'+id);
   const record=JSON.parse(v);
   assert.equal(record.session.caseId,id);
   assert(record.practice&&record.session.asked.length>=4,id+' asked');
   assert(!seen.has(id));seen.add(id);
   await tap(/海圖/);
   await page.locator('.chart-isle').first().waitFor();
   assert((await slot.innerText()).includes('續練'),id+' resume');
  }
  console.log(base,'four rooms, interviews and separate saves');
 }
 assert.equal(seen.size,48);
 await tap(/首頁/);await page.reload();
 await page.locator('.it-home').waitFor();
 assert.equal(await page.locator('.volumes').count(),0);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
 await tap(/航程存檔/);
 const downloaded=page.waitForEvent('download');await tap(/存成檔案/);
 const raw=readFileSync(await (await downloaded).path(),'utf8');
 const {items}=openPassport(raw,false);
 for(const id of seen)assert.equal(JSON.parse(items['.practice.'+id]).session.caseId,id);
 // Import in a separate profile at a different phone size. Reopen
 // every consultation in reverse order so a stale active key cannot pass.
 const target=await browser.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width:320,height:568}});
 target.setDefaultTimeout(8400);
 target.on('pageerror',e=>errors.push(e.message.slice(0,220)));
 const pick=re=>target.getByRole('button',{name:re}).first().tap();
 try{
  await target.goto(entry);await pick(/航程存檔/);
  await target.locator('input[type=file]').setInputFiles({name:'自由巡診.json',mimeType:'application/json',buffer:Buffer.from(raw)});
  await pick(/確認接續/);await pick(/闔上/);
  await target.reload();await pick(/自由巡診/);
  for(const id of [...seen].reverse()){
   current=id;
   await target.locator('.chart-isle').nth(Number(id.slice(1,3))-1).tap();
   await target.locator('[data-slot='+id+']').tap();
   await target.locator('.scene-talk').waitFor();
   assert((await target.locator('.watch').innerText()).includes(caseById(id).patient.name));
   const persisted=await target.evaluate(k=>localStorage.getItem(k),key+'.practice.'+id);
   assert.deepEqual(JSON.parse(persisted).session,JSON.parse(items['.practice.'+id]).session);
   await pick(/海圖/);
  }
  await pick(/首頁/);await target.locator('.it-home').waitFor();
  assert.equal(await target.locator('.volumes').count(),0);
 }catch(e){await target.screenshot({path:root+'restoring.jpg'});throw e}
 finally{await target.close()}
 assert.deepEqual(errors,[]);console.log('All 48 slots,',Buffer.byteLength(raw),'save bytes, 48 interviews restored, no story unlock');
}catch(e){
 console.error(current,(await page.locator('body').innerText()).slice(-286),errors);
 await shot('fail');throw e;
}finally{await browser.close()}
