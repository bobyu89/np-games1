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
 const snap=async name=>{await p.waitForTimeout(350);await p.screenshot({path:tmpdir()+'/ithaca-clips/ward'+name+'.jpg',quality:93})};
 const fit=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(190)};
 await fit(390,844);
 await p.locator('#inside').click();
 for(let i=1;i<=3;i++)await click(new RegExp(i+'/3'));
 await click(/開始床邊問診/);await p.locator('.vista canvas').waitFor();
 await p.waitForFunction(()=>document.querySelector('.vista canvas')?.style.opacity==='1');
 for(const [w,h] of [[320,568],[768,1024],[1120,630],[844,390],[390,844]]){
  await fit(w,h);await snap(w);
 }
 await click(/今天是哪裡/);await snap('cc');
 const timeBefore=await p.locator('.watch>span').innerText();
 await click(/問診手冊/);await snap('manual');await click(/病史與擔心/);
 await click(/^主訴/);await click(/重聽.*今天是哪裡/);
 assert.equal(await p.locator('.watch>span').innerText(),timeBefore);
 await click(/手記/);await snap('book');await click(/闔上/);
 await click(/什麼時候開始/);await snap('onset');
 console.log((await p.locator('.bedside').innerText()).slice(0,280));
 for(const [w,h] of [[320,568],[390,844],[1120,630]]){await fit(w,h);await snap('read'+w)}
 assert.equal(await p.locator('.exchange .it-grid button').count(),4);
 await p.locator('.exchange .it-grid button').first().click();
 await click(/身體評估/);await p.locator('.scene-exam').waitFor();
 console.log('Replay time unchanged. Exam reachable.');
}finally{await b.close()}
