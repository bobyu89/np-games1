// Run against the actual file without a local server. Test every plate in
// full motion and again for small devices with reduced-motion preferences.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {mkdirSync,statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const path='../handoff/preview/歸航記-07-燈火圖冊.html';
const fast=process.argv.includes('--still');
const root=tmpdir()+'/ithaca-clips/island/album-check/'+(fast?'reduced/':'live/');
mkdirSync(root,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:fast?['--disable-webgl','--disable-gpu']:['--enable-gpu']});
const faults=[];
try{
 const viewport={width:390,height:844};
 const p=await b.newPage({offline:true,viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:fast?'reduce':'no-preference'});
 p.setDefaultTimeout(4600);
 p.on('pageerror',e=>faults.push(e.message.slice(0,145)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url().slice(0,85))});
 p.on('requestfailed',r=>faults.push(r.url().slice(0,85)));
 p.on('console',e=>{if(e.type()==='error'||e.text().includes('GL_INVALID'))faults.push(e.text().slice(0,125))});
 const tap=selector=>p.locator(selector).tap(),wait=ms=>p.waitForTimeout(ms);
 await p.goto(pathToFileURL(path).href);
 await p.locator('.studio.set-talk').waitFor();
 const roster=await p.evaluate(async()=>{
  await document.fonts.ready;
  for(const [key,src] of Object.entries(window.ithacaImages)){
   const pic=new Image();pic.src=src;
   await pic.decode().catch(()=>{throw Error('Undecodable image '+key)});
  }
  return window.atlas;
 });
 assert.equal(roster.length,12);assert.equal(await p.locator('[data-page]').count(),12);
 assert.equal(await p.locator('.people button').count(),4);
 async function shot(prefix,full=true){
  await p.evaluate(()=>Promise.all(Array.from(document.images).map(im=>im.decode())));
  const bad=await p.evaluate(()=>{
   const many=[];
   for(const img of document.querySelectorAll('.guide img,.small-nurse img')){
    if(img.offsetWidth&&Math.abs(img.offsetWidth-2*img.parentElement.offsetWidth)>2)many.push('pose width');
   }
   for(const el of document.querySelectorAll('body,.easel,.columns-title,aside,nav,.cover-title,button,.people,.mast,.folio-voice,.log-dedication')){
    if(el.scrollWidth>el.clientWidth+2)many.push(el.className+' '+el.innerText.slice(0,15)+' '+(el.scrollWidth-el.clientWidth));
   }
   for(const el of document.querySelectorAll('button')){
    const r=el.getBoundingClientRect();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    if(y>0&&y<innerHeight&&!el.contains(document.elementFromPoint(x,y)))many.push('hidden '+el.innerText);
   }
   return many;
  });
  if(bad.length)faults.push([prefix,bad]);
  await p.screenshot({path:root+prefix+'.jpg',quality:92,fullPage:full});
 }
 for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720],[1440,900]]){
  await p.setViewportSize({width,height});await wait(fast?85:400);
  await shot('cover-'+width);
 }
 await p.setViewportSize(viewport);
 await tap('.ribbon .play');await wait(fast?60:530);await shot('reply');
 await tap('.bare');await wait(fast?50:455);await shot('raw');
 await tap('.bare');await tap('.zoom');await wait(fast?50:440);await shot('focus');
 await tap('.inspect button');await wait(250);
 const zoom=await p.locator('.plate').evaluate(el=>{
  const center=el.scrollLeft;el.scrollLeft=1;return [el.clientWidth,el.scrollWidth,center,el.scrollLeft];
 });
 assert.ok(zoom[1]>1.7*zoom[0]&&zoom[2]>40&&zoom[3]<3);
 await shot('detail');
 await p.keyboard.press('Escape');await p.locator('aside').waitFor();
 await tap('[data-guest=tong]');
 for(const key of await p.locator('[data-page]').evaluateAll(nodes=>nodes.map(n=>n.dataset.page))){
  await tap('[data-page='+key+']');
  await tap('.ribbon .play');
  await wait(fast?92:key==='home'?5680:1360);
  await shot('plate-'+key);
  if(key==='balance'){
    const tilted=()=>p.locator('.scale-fallback').evaluate(n=>parseFloat(n.style.getPropertyValue('--beam')));
    assert.ok(await tilted()<0);
    await tap('.ribbon .play');await wait(fast?100:750);assert.ok(await tilted()>0);
  }
 }
 await tap('[data-page=talk]');
 for(const island of roster){
  assert.equal(island.cases.length,4);
  await tap('[data-isle='+island.key+']');
  for(const c of island.cases){
   await tap('[data-guest='+c.look+']');
   if(!fast)await p.locator('.studio canvas[data-lit=true]').waitFor();
   await tap('.ribbon .play');
   assert.equal(await p.locator('blockquote').innerText(),'「'+c.quote+'」');
   assert.equal(await p.locator('.studio').getAttribute('data-actor'),c.look);
   await wait(fast?42:410);
   if(c.wet)await shot('isle-'+island.no);
  }
 }
 assert.equal(await p.evaluate(()=>localStorage.length),0);
 console.log('12 scenes, 48 portraits, 5 viewports. Bytes',statSync(path).size,fast?'static':'animated');
 if(faults.length)console.error(JSON.stringify(faults.slice(0,10)));
 assert.deepEqual(faults,[]);
}finally{await b.close()}
