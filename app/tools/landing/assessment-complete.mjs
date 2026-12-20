import {caseById} from '../../src/data/index.ts';
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 const p=await b.newPage({offline:true});p.setDefaultTimeout(7000);
 p.on('pageerror',e=>{console.log(e.message.slice(-135));process.exitCode=1});
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-460));process.exitCode=1}});
 await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
 const click=name=>p.getByRole('button',{name}).first().click();
 const snap=async name=>{await p.waitForTimeout(350);await p.screenshot({path:tmpdir()+'/ithaca-clips/exam'+name+'.jpg',quality:93})};
 const fit=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(190)};
 await fit(390,844);
 await p.locator('#inside').click();
 for(let i=1;i<=3;i++)await click(new RegExp(i+'/3'));
 await click(/開始床邊問診/);await p.locator('.vista canvas').waitFor();
 await p.waitForFunction(()=>document.querySelector('.vista canvas')?.style.opacity==='1');

 await click(/今天是哪裡/);await click(/身體評估/);
 await click(/量生命/);await click(/取得同意/);
 await p.emulateMedia({reducedMotion:'reduce'});
 const c=caseById('c01a');
 for(const part of new Set(c.exams.map(e=>e.part))){
   await p.locator('.regions button').filter({hasText:part}).click();
   for(const exam of c.exams.filter(e=>e.part===part)){
     await p.locator('[data-exam="'+exam.id+'"]').click();
     while(await p.locator('.exchange .it-grid button').count())await p.locator('.exchange .it-grid button').first().click();
     assert.equal(await p.locator('[data-exam="'+exam.id+'"]').getAttribute('data-done'),'true');
   }
 }
 assert.match(await p.locator('.exam-heading').innerText(),/10 . 10/);
 assert.equal(await p.locator('.regions [data-complete=true]').count(),6);
 await snap('complete');
 await click(/鑑別星圖/);await p.locator('.scene-stars').waitFor();
 console.log('Lin Qiu 10/10 completed, stars reachable');
}finally{await b.close()}
