// Return from a clue, then reach immediately for a neighbour on the fan.
// Compare the actual touch targets and selected region. No retries on misses.
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {caseById} from '../../src/data/index.ts';
const path=tmpdir()+'/ithaca-clips/island/';
const saved=readFileSync(path+'wind-quick/1-chest-touch.json','utf8');
const key='ithaca.aeolia.sample.v1.aeolia',c=caseById('c02b');
const form=c.forms.find(f=>f.id===c.clues.find(l=>l.id==='c-chest-listen').tell.form).name;
const file=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-風的方向.html').href;
const browser=await chromium.launch({channel:'chrome'});
const errors=[];
const position=process.argv.includes('--same-spot');
try{
 const p=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:1.5,viewport:{width:390,height:844},offline:true});
 p.setDefaultTimeout(6500);
 p.on('pageerror',e=>errors.push(e.message.slice(0,190)));
 await p.addInitScript(()=>{
   window.events=[];
   for(const type of ['pointerdown','pointercancel','pointerup','click'])document.addEventListener(type,e=>{
    const target=e.target.closest('.regions button,.it-grid button');
    if(!target)return;
    window.events.push([Math.round(performance.now()),type,target.textContent.slice(0,6),e.clientX,e.clientY]);
   },true);
 });
 await p.goto(file);
 await p.evaluate(([k,s])=>localStorage.setItem(k,s),[key,saved]);
 const cases=Number(process.env.DECK_TRIES)||18;
 for(let i=0;i<cases;i++){
  const width=[390,320,390,430,390,844][i%6],height=({320:568,390:844,430:932,844:390})[width];
  await p.setViewportSize({width,height});
  await p.reload();
  await p.getByRole('button',{name:/繼續(?:旅程|試玩)/}).first().tap();
  await p.waitForFunction(()=>!!document.querySelector('.regions'));
  await p.locator('.regions button').filter({hasText:'胸部'}).tap();
  await p.locator('[data-exam=x-chest-listen]').tap();
  const row=p.locator('.it-grid button').filter({hasText:form}).first();
  await row.tap();
  const delay=(position?[107,145,187,201,245,297]:[10,46,72,127,166,241])[(i+Math.floor(i/6))%6];
  await p.waitForTimeout(delay);
  const target=p.locator('.regions button').filter({hasText:'心臟'});
  const deal=await target.evaluate(el=>el.getAnimations().some(a=>a.animationName==='draw-hand'));
  assert(!deal,'A clue should not cause the fan to be dealt a second time');
  if(position){
   // Exercise muscle memory. Touch the slot where the button normally
   // rests, independent of the animation's current transform.
   const coords=await target.evaluate(el=>{
     const fan=el.parentElement.getBoundingClientRect();
     return [fan.left+el.offsetLeft+el.offsetWidth/2,fan.top+el.offsetTop+el.offsetHeight/2];
   });
   if(coords[1]>=height-55)await target.tap();else await p.touchscreen.tap(...coords);
  }else await target.tap();
  await p.waitForTimeout(82);
  const selected=await target.getAttribute('aria-pressed')==='true';
  console.log(width,delay,deal?'deal':'stable',selected?'selected':'missed');
  if(!selected){
   const events=await p.evaluate(()=>window.events.slice(-9));
   console.log(events);errors.push({width,delay,deal,events});
  }else{
   assert(await p.locator('[data-exam=x-heart]').count());
  }
  await p.evaluate(([k,s])=>localStorage.setItem(k,s),[key,saved]);
 }
 assert.equal(errors.length,0);
}finally{await browser.close()}
