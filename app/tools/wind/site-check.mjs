import {chromium} from 'playwright';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {siteHost} from './site-host.mjs';

const here=join(tmpdir(),'ithaca-clips','island','pocket-install');
mkdirSync(here,{recursive:true});
const host=await siteHost();
// A nested Windows TEMP can push Chrome's CacheStorage filenames past
// its path limit. Keep the reusable profile separate from screenshots.
const tempRoot=resolve(tmpdir());
const folder=mkdtempSync(join(tempRoot,'np08-'));
const key='ithaca.gangway.c01a.v1';
const errors=[];
const open=async(offline=false)=>{
 const context=await chromium.launchPersistentContext(folder,{
   channel:'chrome',offline,viewport:{width:390,height:844},hasTouch:true,isMobile:true,
   deviceScaleFactor:1.5,args:['--enable-gpu']
 });
 const p=context.pages()[0]??await context.newPage();
 p.on('pageerror',e=>errors.push(e.message.slice(0,214)));
 p.setDefaultTimeout(14200);
 return {context,p};
};
const tap=(p,name)=>p.getByRole('button',{name}).first().tap();
const home=async(p,to)=>{
 await p.goto(to);
 await p.locator('.it-home').waitFor({timeout:27000});
 await p.evaluate(()=>document.fonts.ready);
};
const snap=(p,tag)=>p.screenshot({path:join(here,tag+'.jpg'),quality:93});
let ctx;
try{
 // A first-time visitor has enough space for this browser profile.
 {
  const {context,p}=await open();ctx=context;
  await home(p,host.url);
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  await snap(p,'ready');
  assert.equal(host.events.filter(v=>v===host.chapter).length,1);
  const active=await p.evaluate(async()=>{
   const list=await caches.keys();
   const name=list.find(n=>n.startsWith('zephyr@'));
   const entries=await (await caches.open(name)).keys();
   return {name,urls:entries.map(r=>new URL(r.url).pathname),count:entries.length};
  });
  assert(active.name.endsWith(host.version));assert.equal(active.count,9);
  assert(active.urls.every(u=>u.startsWith('/games/trial-08/')));
  await tap(p,/航海指南/);await tap(p,/直接進屋/);await tap(p,/1\/3/);
  await p.getByRole('button',{name:/2\/3/}).waitFor();
  const before=await p.evaluate(k=>localStorage.getItem(k),key);
  assert(before);
  // The first update is incomplete. The old version must remain usable,
  // and an unrelated site's cache must survive both attempts.
  await p.evaluate(async()=>{
    await caches.open('unrelated-test-cache');
    window.staging=await navigator.serviceWorker.getRegistration();
    window.initial=navigator.serviceWorker.controller;
  });
  host.fail();host.update();
  await p.evaluate(()=>window.staging.update().then(()=>{}));
  await p.waitForFunction(()=>!window.staging.installing&&!window.staging.waiting);
  const rollback=await p.evaluate(async name=>{
    const cache=await caches.open(name);
    return [navigator.serviceWorker.controller===window.initial,(await cache.keys()).length,await caches.keys()];
  },active.name);
  assert.equal(rollback[0],true);assert.equal(rollback[1],9);
  assert(!rollback[2].includes(active.name+'rev1'));
  await p.getByRole('button',{name:/2\/3/}).waitFor();
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),before);
  console.log('Partial update kept previous release and open visit');
  host.restore();host.update();
  await p.evaluate(()=>window.staging.update().then(()=>{}));
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==window.initial&&
    navigator.serviceWorker.controller?.state==='activated');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),before);
  assert.equal(await p.locator('body').getAttribute('data-revision'),null);
  const fresh=await p.evaluate(async([name,url])=>{
    const names=await caches.keys();
    const response=await (await caches.open(name)).match(url);
    return {name,url,names,requested:(await (await caches.open(name)).keys()).map(r=>r.url),correct:response&&(await response.text()).includes('data-revision="2"')};
  },[active.name+'rev2',host.url]);
  assert(fresh.correct,'New offline entry missing '+JSON.stringify(fresh));
  assert(!fresh.names.includes(active.name)&&fresh.names.includes('unrelated-test-cache'));
  await p.getByRole('button',{name:/2\/3/}).waitFor();
  console.log('One chapter download, successful update with no play interruption',fresh.names);
  const blank=await context.newPage();await p.close();await home(blank,host.url);
  const diagnostic=await blank.evaluate(async()=>{
    const reg=await navigator.serviceWorker.getRegistration();
    return {build:document.body.dataset.revision,names:await caches.keys(),waiting:reg?.waiting?.state,active:reg?.active?.state};
  });
  console.log('Fresh navigation',diagnostic);
  assert.equal(diagnostic.build,'2');
  const cacheNames=await blank.evaluate(()=>caches.keys());
  assert(cacheNames.includes('unrelated-test-cache'));
  assert(!cacheNames.includes(active.name));assert(cacheNames.includes(active.name+'rev2'));
  assert.equal(await blank.evaluate(k=>localStorage.getItem(k),key),before);
  await context.close();ctx=null;
 }
 await host.stop();
 const traffic=host.events.length;
 {
  const {context,p}=await open(true);ctx=context;
  await home(p,host.url+'index.html?source=offline');
  await tap(p,/繼續(?:旅程|試玩)/);
  await p.getByRole('button',{name:/2\/3/}).waitFor();
  await snap(p,'restored');
  await tap(p,/2\/3/);await tap(p,/3\/3/);await tap(p,/開始床邊問診/);
  await p.locator('.utterance').first().tap();
  await p.waitForTimeout(550);
  await snap(p,'offline');
  assert.equal(host.events.length,traffic);
  console.log('Persistent context restarted disconnected, web server gone, first case resumed and interviewed');
  await context.close();ctx=null;
 }
}finally{
 await ctx?.close();
 await host.stop();
 // Only the new, private test profile is disposable. Keep the screenshots.
 assert.equal(dirname(folder),tempRoot);
 rmSync(folder,{recursive:true,maxRetries:5,retryDelay:150});
}

// If the cache fails partway through, still serve the game directly online.
const second=await siteHost();
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const failure of ['missing-icon','unavailable']){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const page=await ctx.newPage();page.setDefaultTimeout(14000);
  page.on('pageerror',e=>errors.push(e.message.slice(0,210)));
  if(failure==='missing-icon')second.fail();
  else{
   second.restore();
   await page.addInitScript(()=>Object.defineProperty(Navigator.prototype,'serviceWorker',{get(){return undefined},configurable:true}));
  }
  await home(page,second.url);await tap(page,/航海指南/);await tap(page,/直接進屋/);
  await page.locator('.scene-port').waitFor();
  console.log('online-only fallback',failure);
  await ctx.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await second.stop()}
