// Test the standalone comparison book with no network and no game saves.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const out=tmpdir()+'/ithaca-clips/island/proof-book/';
mkdirSync(out,{recursive:true});
const file=pathToFileURL('../handoff/preview/歸航記-07-畫面校樣.html').href;
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--disable-webgl']});
const faults=[];
try{
 for(const [width,height] of [[390,844],[1280,720],[320,568],[568,320],[844,390],[768,1024],[1024,768],[1440,900]]){
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width,height},deviceScaleFactor:1,isMobile:width<900,reducedMotion:width===390?'no-preference':'reduce'});
  p.on('pageerror',e=>faults.push(e.message.slice(0,136)));
  p.on('request',r=>{if(r.url().startsWith('http'))faults.push(r.url().slice(0,80))});
  p.setDefaultTimeout(4700);
  await p.goto(file);
  await p.evaluate(()=>document.fonts.ready);
  const tap=id=>p.locator('#'+id).tap();
  const index=()=>p.locator('#counter').innerText();
  const choose=i=>p.selectOption('#list',String(i));
  const inspect=async (id,save=true)=>{
   if(save&&width===390)await p.waitForTimeout(250);
   const issues=await p.evaluate(async()=>{
    const notes=[];
    await Promise.all(Array.from(document.images).map(i=>i.decode()));
    const frame=document.querySelector('.frame').getBoundingClientRect();
    const equal=(l,r)=>Math.abs(l-r)<1.5;
    for(const q of ['main','header','h1','.tools','.ribbon','label','button','footer']){
     for(const el of document.querySelectorAll(q)){
      const r=el.getBoundingClientRect();
      if(r.width&&el.scrollWidth>el.clientWidth+4)notes.push([q,el.scrollWidth-el.clientWidth]);
      if(!r.width||!['button','label'].includes(q))continue;
      const x=r.left+r.width/2,y=r.top+r.height/2;
      if(y>0&&y<innerHeight&&!el.contains(document.elementFromPoint(x,y)))notes.push(['covered',el.textContent.slice(0,12)]);
     }
    }
    for(const img of document.images){
     const image=img.getBoundingClientRect(),box=img.closest('.frame').getBoundingClientRect();
     if(image.top>box.top+1||image.bottom<box.bottom-2||image.left>box.left+1||image.right<box.right-2)notes.push(['clip',img.id]);
     if(!equal(frame.width,box.width)||!equal(frame.height,box.height))notes.push(['scale',img.id]);
    }
    if(document.body.scrollWidth>innerWidth+1)notes.push('overflow');
    return notes;
   });
   if(issues.length)faults.push([width,id,issues]);
   if(save)await p.screenshot({path:out+width+'-'+id+'.jpg',fullPage:true,quality:94});
  };
  await inspect('start');
  await tap('next');assert.equal(await index(),'02 ／ 12');
  await tap('extent');await inspect('full');
  await tap('extent');await choose(11);
  await inspect('cabin');
  await tap('swap');await inspect('wipe');
  const bounds=await p.locator('#wipe').boundingBox();
  await p.touchscreen.tap(bounds.x+.26*bounds.width,bounds.y+.55*bounds.height);
  assert(Math.abs(Number(await p.inputValue('#wipe'))-26)<3);
  await p.locator('#wipe').focus();await p.keyboard.press('End');
  assert.equal(await p.locator('#pages').evaluate(n=>n.style.getPropertyValue('--wipe')),'100%');
  await tap('swap');await tap('faces');
  assert.equal(await p.locator('optgroup').count(),12);
  assert.equal(await p.locator('option').count(),45);
  await choose(13);await inspect('face');
  await tap('next');await p.keyboard.press('ArrowLeft');
  assert.equal(await index(),'14 ／ 45');
  if(width===390||width===1280){
   for(let i=0;i<45;i++){await choose(i);await inspect('person'+i,i===0||i===35)}
   await tap('places');
   for(let i=0;i<12;i++){await choose(i);await inspect('place'+i,true)}
  }
  assert.equal(await p.evaluate(()=>localStorage.length),0);
  await p.close();
  console.log(width,'folio inspect',faults.length);
 }
 if(faults.length)console.log(JSON.stringify(faults.slice(0,6)));
 assert.equal(faults.length,0);
}finally{await b.close()}
