// Browse the actual offline album through the visual cast index.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const album=pathToFileURL('../handoff/preview/歸航記-07-燈火圖冊.html').href;
const folder=tmpdir()+'/ithaca-clips/island/company/';
mkdirSync(folder,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--disable-webgl','--disable-webgpu','--disable-gpu']});
const faults=[];
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true,deviceScaleFactor:1,
   reducedMotion:process.argv.includes('--live')?'no-preference':'reduce'});
 p.setDefaultTimeout(3700);
 p.on('pageerror',err=>faults.push(err.message.slice(0,120)));
 p.on('requestfailed',r=>faults.push(r.url().slice(0,80)));
 await p.goto(album);
 await p.locator('[data-page="talk"]').waitFor();
 const items=await p.evaluate(async()=>{await document.fonts.ready;return window.atlas.flatMap(p=>p.cases)});
 assert.equal(items.length,48);
 const enter=async ()=>{
  await p.locator('.cast-open').tap();
  await p.locator('dialog[open]').waitFor();
  await p.evaluate(async()=>{
   await Promise.all([...document.querySelectorAll('dialog img')].map(im=>im.decode()));
   await Promise.all(document.querySelector('dialog').getAnimations().map(a=>a.finished));
  });
 };
 const shot=async name=>{
  const err=await p.evaluate(()=>{
   const bad=[];
   for(const el of document.querySelectorAll('html,body,.mast,.mast>div,h2,dialog,.company-head,.company-title,.company-grid,.company-coast h3,.company-name')){
    if(el.scrollWidth>el.clientWidth+2)bad.push(el.className||el.tagName);
   }
   for(const el of document.querySelectorAll('dialog button, dialog input')){
    const {x,y,width,height}=el.getBoundingClientRect();
    const menu=el.hasAttribute('data-sitter');
    const bounds=el.closest(menu?'.company-grid':'dialog').getBoundingClientRect();
    if(menu&&Math.min(width,height)<44)bad.push('small '+el.dataset.sitter);
    if(y+height/2>=bounds.bottom||y+height/2<bounds.top)continue;
    if(!el.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push('blocked '+(el.dataset.sitter||el.className));
   }
   return bad;
  });
  if(err.length)faults.push([name,...err]);
  await p.screenshot({path:folder+name+'.jpg',quality:95});
 };
 for(const [width,height] of [[390,844],[320,568],[380,740],[568,320],[638,390],[760,800],[844,390],[1024,768],[1280,720],[1440,1120]]){
   await p.setViewportSize({width,height});
   await shot(width+'-cover');
   await enter();
   assert.equal(await p.locator('[data-sitter]').count(),48);
   await shot(width+'-index');
   await p.locator('.company-grid').evaluate(e=>{e.scrollTop=e.scrollHeight});
   await shot(width+'-end');
   await p.locator('input[type=search]').fill('晏梅');
   assert.equal(await p.locator('[data-sitter]').count(),1);
   await shot(width+'-search');
   await p.locator('input[type=search]').fill('找不到這個人');
   await p.locator('.company-empty button').tap();
   assert.equal(await p.locator('[data-sitter]').count(),48);
   await p.keyboard.press('ArrowRight');
   await p.keyboard.press('Escape');
   await p.locator('dialog').waitFor({state:'detached'});
   assert.equal(await p.locator('[data-page="talk"]').getAttribute('aria-pressed'),'true');
   console.log(width,'ok');
 }
 await p.setViewportSize({width:390,height:844});
 await p.locator('[data-page="star"]').tap();
 await enter();
 const search=p.locator('input[type=search]');
 await search.fill('伊塔洛斯');
 assert.equal(await p.locator('[data-sitter]').count(),4);
 await search.fill('伊塔洛斯 簡晴');
 assert.equal(await p.locator('[data-sitter]').count(),1);
 await search.fill(items[5].job);
 assert.ok(await p.locator('[data-sitter]').count()>0);
 await p.locator('.company-close').tap();
 for(const c of items){
  await enter();
  await p.locator('[data-sitter="'+c.look+'"]').tap();
  await p.locator('.set-talk').waitFor();
  assert.equal(await p.locator('.people [aria-pressed=true]').textContent(),c.name);
  assert.ok((await p.locator('.cover-title').textContent()).includes(c.name));
  await p.locator('.ribbon .play').tap();
  assert.ok((await p.locator('blockquote').textContent()).includes(c.quote));
 }
 assert.equal(await p.evaluate(()=>localStorage.length),0);
 assert.deepEqual(faults,[]);
 console.log('48 correct portraits and replies. No requests, exceptions or saved progress.');
}finally{await b.close()}
