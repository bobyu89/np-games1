import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 const p=await b.newPage({offline:true});p.setDefaultTimeout(7000);
 p.on('pageerror',e=>{console.log(e.message.slice(-135));process.exitCode=1});
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-460));process.exitCode=1}});
 const deny=process.argv.includes('--no-adapter');
 const gl=process.argv.includes('--webgl')||deny;
 if(deny)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:{requestAdapter:async()=>null}}));
 else
 if(gl)await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
 await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
 const click=name=>p.getByRole('button',{name}).first().click();
 const snap=async name=>{await p.waitForTimeout(350);await p.screenshot({path:tmpdir()+'/ithaca-clips/bal'+name+'.jpg',quality:93})};
 const fit=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(190)};
 await fit(390,844);
 await p.locator('#inside').click();
 for(let i=1;i<=3;i++)await click(new RegExp(i+'/3'));
 await click(/開始床邊問診/);await p.locator('.vista canvas').waitFor();
 await p.waitForFunction(()=>document.querySelector('.vista canvas')?.style.opacity==='1');

 await click(/今天是哪裡/);await click(/身體評估/);
 await click(/量生命/);await click(/取得同意/);await click(/整體外觀/);await click(/鑑別星圖/);

 p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,175))});
 await click(/思考提示/);await click(/看評分方向/);
 await click(/血壓偏低/);await click(/^心因性/);await click(/^血管急症/);await click(/證據天秤/);
 await p.locator('canvas[data-ready=yes]').waitFor();
 const backend=await p.locator('canvas[data-ready=yes]').getAttribute('data-backend');
 console.log('Balance renderer',backend);
 if(gl||process.argv.includes('--webgpu'))assert.equal(backend,gl?'webgl2':'webgpu');
 await snap('start');
 await click(/查來源/);await snap('source');
 assert.match(await p.locator('.source-slip').innerText(),/最近一次量測/);
 await click(/左秤盤/);
 await click(/查來源/);assert.match(await p.locator('.source-slip').innerText(),/病人原話/);
 await click(/收起來源/);await snap('swing');await p.waitForTimeout(1700);await snap('left');
 await snap(backend);await click(/右秤盤/);await p.waitForTimeout(1700);await snap('even');
 await click(/查來源/);assert.match(await p.locator('.source-slip').innerText(),/整體外觀/);
 await click(/^尚難判斷/);await click(/復原/);
 await click(/血壓偏低/);await click(/右秤盤/);await click(/復原/);
 assert.match(await p.locator('.weigh-card[aria-pressed=true]').innerText(),/血壓偏低/);
 await click(/左秤盤/);assert.match(await p.locator('.balance-intro').innerText(),/1 . 3/);
 await click(/復原/);
 await click(/重排假設/);await click(/證據天秤/);
 await p.locator('canvas[data-ready=yes]').waitFor();
 assert.match(await p.locator('.balance-intro').innerText(),/2 . 3/);
 for(const [w,h] of [[320,568],[844,390],[1120,630],[390,844]]){await fit(w,h);await snap(w)}
 await click(/問題摘要/);await snap('review');
 await p.locator('.balance-summary button[aria-pressed]').first().click();
 await click(/提交判斷/);await p.locator('.scene-plan').waitFor();
 console.log('Balance to plan OK');
}finally{await b.close()}
