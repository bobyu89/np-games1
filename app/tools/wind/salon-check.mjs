import {chromium} from 'playwright';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {existsSync,copyFileSync,mkdirSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const dir=join(tmpdir(),'ithaca-clips','island','wind-film');
mkdirSync(dir,{recursive:true});
const target=join(process.env.PORTABLE_GAME||'../handoff/preview','歸航記-08-觀映室.html');
const url=pathToFileURL(target).href;
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
try{
 for(const [name,width,height]of [['desktop',1440,900],['phone',390,844],['compact',320,568],['wide',844,390],['tiny',568,320],['tablet',820,1180]]){
  const ctx=await browser.newContext({offline:true,hasTouch:true,isMobile:width<900,viewport:{width,height}});
  const p=await ctx.newPage();
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message.slice(0,195)));
  p.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))errors.push(r.url().slice(0,125))});
  const taps=p.locator('#editions button'),list=p.locator('#list button'),v=p.locator('video');
  const shot=tag=>p.screenshot({path:join(dir,'salon-'+name+tag+'.jpg'),quality:92});
  const videoReady=()=>p.waitForFunction(()=>document.querySelector('video').readyState>0);
  const videoAt=t=>p.waitForFunction(t=>{const v=document.querySelector('video');return !v.paused&&!v.seeking&&v.currentTime>=t-.02&&v.currentTime<t+3},t);
  const check=async()=>{
   const fail=await p.evaluate(()=>{
     const q=s=>document.querySelector(s),nav=q('#list'),bounds=nav.getBoundingClientRect(),errors=[];
     if(document.documentElement.scrollWidth>window.innerWidth+1)errors.push('page width');
     const screen=q('#theatre').getBoundingClientRect();
     if(screen.top<0||screen.bottom>innerHeight+1||q('footer').getBoundingClientRect().bottom>innerHeight+1)errors.push('body height '+document.body.scrollHeight);
     const active=nav.querySelector('[aria-current=true]').getBoundingClientRect();
     if(active.bottom<bounds.top||active.top>bounds.bottom)errors.push('active row hidden');
     if(nav.scrollWidth>nav.clientWidth+1)errors.push('nav width');
     if(bounds.height<75)errors.push('nav height '+bounds.height);
     if(!q('#notice').hidden)errors.push('failed load');
     for(const e of document.querySelectorAll('button,a')){
      if(e.hidden||!e.offsetHeight)continue;
      const r=e.getBoundingClientRect();
      if(r.width<31||r.height<31||r.left<0||r.right>window.innerWidth+2||e.scrollWidth>e.clientWidth+2)errors.push([e.textContent,r.width,r.height,e.scrollWidth-e.clientWidth]);
     }
     return errors;
   });
   if(fail.length)errors.push([name,fail.slice(0,5)]);
  };
  await p.goto(url);await videoReady();await p.evaluate(()=>document.fonts.ready);
  for(const link of await p.locator('a').evaluateAll(aa=>aa.map(a=>a.href)))assert(existsSync(fileURLToPath(link)),link);
  assert.equal(await list.count(),7);
  await shot('');await check();
  await list.nth(2).tap();await videoAt(48.367);
  await taps.nth(1).tap();await videoReady();
  assert.equal(await list.count(),45);
  const last=await p.evaluate(()=>cuts.films[1].parts[44].t);
  await list.last().tap();await videoAt(last);
  await v.evaluate(el=>el.pause());await check();
  await taps.nth(2).tap();
  assert.equal(await list.count(),15);
  await list.nth(10).tap();
  await p.locator('.still').evaluate(el=>el.decode());
  assert.match(await p.locator('.still').getAttribute('alt'),/風袋蛙/);
  await shot('-frames');await check();
  await p.locator('#inspect').tap({position:{x:54,y:110}});
  await p.locator('#lightbox img').evaluate(el=>el.decode());
  await shot('-zoom');await p.locator('#lightbox button').nth(1).tap();
  assert.match(await p.locator('#lightbox small').innerText(),/銀結/);
  await p.locator('#lightbox button').first().tap();
  await p.locator('#lightbox button').last().tap();
  const mark=await p.evaluate(()=>cuts.images[10].t);
  await p.locator('#resume').tap();await videoAt(mark);
  assert.equal(await list.count(),45);
  await v.evaluate(el=>el.pause());
  await shot('-playing');
  await taps.nth(0).tap();await videoReady();
  await p.waitForFunction(()=>document.querySelector('video').currentTime>48);
  assert.equal(await list.count(),7);
  assert.equal(await list.nth(2).getAttribute('aria-current'),'true');
  await ctx.close();console.log(name,'7 + 45 parts and 15 stills. Last clip',last,'s, still resume',mark,'s.');
 }
 const alone=mkdtempSync(join(dir,'no-videos-'))+'/觀映室.html';
 copyFileSync(target,alone);
 const p=await browser.newPage({offline:true,viewport:{width:390,height:844}});
 p.setDefaultTimeout(4000);
 await p.goto(pathToFileURL(alone).href);
 await p.locator('#notice').waitFor();
 await p.locator('#editions button').last().click();await p.locator('#list button').last().click();
 await p.locator('.still').evaluate(el=>el.decode());
 assert.match(await p.locator('.still').getAttribute('alt'),/手記/);
 assert(await p.locator('#notice').isHidden());
 console.log('No video fallback OK');assert.deepEqual(errors,[]);
}finally{await browser.close()}
