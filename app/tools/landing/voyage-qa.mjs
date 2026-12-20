// Offline walkthrough. Uses simulated input in a disposable browser profile.
import {beats,endings} from '../../src/ui/moth.ts';
import {pages} from '../moth/assets.mjs';
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const folder=tmpdir()+'/ithaca-clips/qa/';
mkdirSync(folder,{recursive:true});
const errors=[];
try{
 for(const width of process.argv.slice(2).map(Number)){
  const p=await b.newPage({offline:true,viewport:{width,height:({320:568,390:844,844:390,1280:720})[width]||844}});
  p.setDefaultTimeout(5400);
  p.on('pageerror',e=>errors.push(e.message.slice(0,200)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,190))});
  let prefix='';
  const click=async(...names)=>{for(const name of names)await p.getByRole('button',{name}).first().click()};
  const first=css=>p.locator(css).first().click();
  const settle=async()=>{for(let i=0;i<6&&await p.locator('.it-grid button:visible').count();i++)await first('.it-grid button')};
  const shot=async name=>{
   await p.waitForTimeout(prefix?250:500);
   const bad=await p.evaluate(()=>[...document.querySelectorAll('.it-body,.it-home,.exam-scroll,.sky-table,.exchange,.brief-page,.plan-slots button,.ceramics button,.it-tabs,.watch,.spoken,header,nav,.scroll-live,.notes-live,.banner-live')].filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>e.className+':'+e.scrollWidth+'/'+e.clientWidth));
   if(bad.length)errors.push([width,name,'overflow',bad]);
   await p.screenshot({path:folder+width+'-'+prefix+name+'.jpg',quality:92});
  };
  try{
   await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
   await shot('home');await click(/開始試玩/,/顯示全文/);await shot('book');
   await click(/開船前往/);await p.locator('#landing-camera').waitFor();
   await p.waitForFunction(()=>document.getElementById('landing-camera').style.opacity==='1',null,{timeout:18000});
   await shot('sea');await click(/略過動畫/);
   const patients=width===390?['林秋','簡晴','莫桐']:['林秋'];
   for(const [i,patient] of patients.entries()){
    prefix=i?'guest'+i+'-':'';
    await shot('port');
    for(let j=1;j<=3;j++)await click(new RegExp(j+'/3'));
    await click(/開始床邊問診/);await shot('ask');
    await first('.utterance');await settle();
    if(!i){await click(/問診手冊/);await shot('manual');await click(/收起手冊/,/手記/);await shot('journal');await click(/闔上/)}
    await click(/身體評估/,/量生命/);await settle();await click(/取得同意/);
    await first('button[data-exam]');await settle();await shot('exam');
    await click(/鑑別星圖/);await settle();await shot('stars');
    await click(/思考提示/,/看評分方向/);await first('.proof-card');
    await first('.sky-node');await p.locator('.sky-node').nth(1).click();await shot('nodes');
    await click(/證據天秤/);await p.locator('canvas[data-ready=yes]').waitFor({timeout:13000});await click(/左秤盤/);await shot('balance');
    await click(/問題摘要/);await first('.balance-summary button[aria-pressed]');await shot('summary');
    await click(/提交判斷/);await settle();await shot('plan');
    await click(/12 導程心電圖/,/現在/);await shot('placed');
    if(!i){await click(/12 導程心電圖/,/移除陶牌/,/12 導程心電圖/,/現在/)}
    await click(/確認安排/);await settle();await click(/向醫師回報/);
    for(let n=0;n<3;n++){
     await first('.brief-page button');if(!i||n===2)await shot('report'+n);
     if(n<2)await click(/繼續 ·/);
    }
    await click(/送出短報/);await settle();
    await first('.it-body button[aria-pressed]');await shot('hand');await click('向'+patient+'說明');await settle();await shot('handoff');
    await click(/確認交班/);await shot('deck');await click(/翻開手記/);await shot('reflect');
    await first('.it-body button[aria-pressed]');
    await click(width===390?/寫進手記/:/單案試玩/);
    await p.waitForFunction(()=>Number(document.querySelector('#harbor3d,#landing:not([hidden]) #landing-camera')?.dataset.elapsed)>.45,null,{timeout:12000});await shot('leg');if(prefix!=='guest2-'&&width===390){await p.waitForFunction(()=>Number(document.querySelector('#landing-camera').dataset.elapsed)>6.4,null,{timeout:14000});await shot('underway')}await click(/略過動畫/);
   }
   prefix='';await shot('sail');
   if(width===390){
    const choose=async n=>p.locator('[data-pick="'+n+'"]').click();
    for(const [i,q] of beats(pages).entries()){
     if(i===0){await choose(0);await p.locator('.silk-hint').waitFor();await shot('retry')}
     if(i===6){await shot('cave');await click(/提燈走近/);await p.waitForTimeout(1950);await shot('reveal');await click(/撈起四張/)}
     await p.locator('.silk-question h2').filter({hasText:q.ask}).waitFor();
     await choose(q.answer);
     if(endings.includes(i)){
      await p.locator('.silk-passed').waitFor();
      await shot('cut'+i);
      await first('.silk-page footer .it-primary');
      if(i===10){await p.reload();await click(/繼續試玩/);await p.getByText('70 / 100').waitFor()}
     }
    }
   }else{
    await click(/靠近洞口/);await shot('cave');await click(/提燈走近/);await shot('reveal');await p.waitForTimeout(1950);
    for(const [i,choice] of [1,0,2].entries()){
     await shot('duel'+i);
     if(i===0){await click(/職業/);await shot('retry')}
     await p.locator('.it-body>button:has(small)').nth(choice).click();await shot('hit'+i);
     await click(i===2?/解開金繭/:/迎接下一擊/);
     if(i===0){await p.reload();await click(/繼續試玩/);await p.getByText(/70 \/ 100/).waitFor()}
    }
   }
   await p.waitForTimeout(650);await shot('won');
   assert.match(await p.locator('body').innerText(),/補練 1 次/);
   assert.equal(await p.evaluate(()=>localStorage.getItem('mist-guild.run')),null);
   const key='ithaca.gangway.c01a.v1';
   let main=await p.evaluate(k=>localStorage.getItem(k),key);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k+'.moth'),key),width===390?'1':null);
   if(width===390)writeFileSync(folder+'qa-won.json',main);
   await click(/提燈回港/);
   if(width===390){
    await p.locator('.ledger').waitFor();await shot('ledger');
    main=await p.evaluate(k=>localStorage.getItem(k),key);
    assert.equal(JSON.parse(main).silk.events.length,16);
    await click(/回到港口/);
    await p.locator('#landing').waitFor({state:'hidden',timeout:22000});
   }
   await shot('return');
   if(width===390){await click(/莫桐/);await shot('return-c')}
   await click(/打開海圖/);await shot('route');
   await first('[data-slot=c02a]');await click(/走進診間/);
   for(let j=1;j<=3;j++)await click(new RegExp(j+'/3'));
   await click(/開始床邊問診/);await first('.utterance');await settle();
   await click(/身體評估/,/量生命/);await settle();await click(/取得同意/);
   await first('button[data-exam]');await settle();await click(/鑑別星圖/);await settle();
   assert.equal(await p.locator('.moth-notebook').count(),Number(width===390));
   if(width===390){
    for(const [j,idea] of ['假設甲','假設乙'].entries()){
     await p.locator('.proof-card').nth(j).click();
     await p.getByLabel('我的診斷假設').fill(idea);
     await click(/點星/);
    }
    await first('.moth-notebook summary');await shot('companion');
    assert.equal(await p.locator('.moth-notebook li').count(),2);
   }
   await click(/海圖/,/回主線/);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),main);
   assert.equal(await p.locator(width===390?'.ledger':'.scene-won').count(),1);
   console.log(width,'passed');
  }catch(e){
   await shot('fail');console.error(errors, (await p.locator('body').innerText()).slice(-850));throw e;
  }finally{await p.close()}
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
