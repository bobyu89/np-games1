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

 await click(/今天是哪裡/);await click(/身體評估/);await snap('start');
 await click(/量生命/);await snap('vital');
 await click(/取得同意/);await click(/整體外觀/);await snap('look');
 const time=await p.locator('.watch>span').innerText();
 await click(/回看/);assert.equal(await p.locator('.watch>span').innerText(),time);
 await click(/手記/);await snap('notes');await click(/闔上/);
 await p.locator('.regions button').nth(2).click();await snap('chest');
 for(const [w,h] of [[320,568],[844,390],[1120,630],[390,844]]){await fit(w,h);await snap(w)}
 await click(/胸廓與按壓/);await snap('read');
 await p.locator('.exchange .it-grid button').first().click();
 await click(/鑑別星圖/);await p.locator('.scene-stars').waitFor();
 console.log('Exam to stars OK');
}finally{await b.close()}
