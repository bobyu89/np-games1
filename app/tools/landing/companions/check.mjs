// Browser-only acceptance test. No app state injected and no network.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {islands} from '../../../../prototypes/atlas/islands.mjs';
import {home} from './notes.js';
import assert from 'node:assert/strict';
const out=tmpdir()+'/ithaca-clips/island/crew/';
mkdirSync(out,{recursive:true});
const url=pathToFileURL('../handoff/preview/歸航記-07-船伴圖鑑.html');
const errors=[];
const b=await chromium.launch({channel:'chrome'});
async function test(width,height,staticView=false,tour=false){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,isMobile:width<900,
  hasTouch:true,reducedMotion:staticView?'reduce':'no-preference'});
 p.setDefaultTimeout(5100);
 p.on('pageerror',e=>errors.push(e.message.slice(0,168)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,85))});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,124))});
 await p.goto(url.href);
 await p.waitForSelector('#view[data-key="moth"]');
 await p.evaluate(()=>document.fonts.ready);
 const wait=ms=>p.waitForTimeout(ms),tap=sel=>p.locator(sel).tap();
 const check=async name=>{
  const bad=await p.evaluate(()=>[...document.querySelectorAll('html,body,main,header,.scene,.actions,.caption,button,aside')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+3).map(e=>[e.id||e.tagName,e.clientWidth,e.scrollWidth]));
  if(bad.length)errors.push({name,width,bad});
  const box=await p.locator('canvas').boundingBox();
  if(!box||Math.abs(box.width/box.height-16/9)>.02)errors.push({name,width,box});
  if(await p.locator('body.focus').count()&&(Math.abs(box.x*2+box.width-width)>3||box.y<0||box.y+box.height>height+1))errors.push({name,width,box});
  if(name)await p.screenshot({path:out+name+'-'+width+'.jpg',fullPage:true,quality:90});
 };
 const at=async(i,s)=>{
  const key=islands[i].key;
  await p.waitForSelector('#view[data-key="'+key+'"][data-step="'+s+'"]',{timeout:9500});
  assert.equal(await p.locator('#count').innerText(),islands[i].no+' / 12');
  assert.equal(await p.locator('#words').innerText(),[islands[i].quiet,islands[i].enter,home[key].line][s]);
  assert.equal(await p.locator('nav [aria-pressed="true"]').innerText(),['巢穴','劫影','船伴'][s]);
  assert.equal(await p.locator('#islands button').nth(i).getAttribute('aria-pressed'),'true');
 };
 if(tour){
  await tap('#sound');await tap('#run');
  for(let i=0;i<12;i++)for(let j=0;j<3;j++){
   await at(i,j);await wait(j===2?2240:1350);
   await check('auto'+i+'-'+j);
   console.log(i,j,await p.locator('#name').textContent());
  }
  await p.waitForSelector('#run[aria-pressed="false"]',{timeout:8500});
  await at(11,2);await tap('#sound');await p.close();return;
 }
 await check('cover');await at(0,0);
 // A user can request a second picture before the island has finished loading.
 await p.evaluate(()=>{
  document.querySelector('#islands button:last-child').click();
  document.querySelector('nav button:last-child').click();
 });
 await at(11,2);
 await p.evaluate(()=>{
  document.querySelector('nav button:first-child').click();
  document.querySelector('#next').click();
 });
 await at(0,0);
 if(staticView){
  assert.equal(await p.locator('#play').getAttribute('aria-label'),'播放動畫');
  for(let j=0;j<3;j++){
   await p.locator('nav button').nth(j).tap();
   for(let i=0;i<12;i++){
    await p.locator('#islands button').nth(i).tap();await at(i,j);
    await check('still'+i+'-'+j);
   }
  }
  const still=await p.locator('canvas').evaluate(c=>c.toDataURL());
  await wait(353);
  assert(still===await p.locator('canvas').evaluate(c=>c.toDataURL()));
  await tap('#run');await at(11,0);await tap('#run');
  await tap('#next');await at(0,0);
 }
 await tap('#sound');await tap('#act');await at(0,1);
 await tap('#act');await at(0,2);
 await tap('#prev');await at(11,2);
 await p.keyboard.press('ArrowRight');await at(0,2);
 await p.keyboard.press('ArrowLeft');await at(11,2);
 await tap('#replay');await at(11,0);
 await p.keyboard.press('ArrowDown');await at(11,1);
 await wait(760);await check('lair');
 await tap('#play');
 const snap=async()=>p.locator('canvas').evaluate(c=>c.toDataURL('image/jpeg',.69));
 const still=await snap();await wait(310);assert(still===await snap());
 await tap('#play');await wait(185);assert(still!==await snap());
 await tap('#act');await at(11,2);
 await tap('#expand');await wait(621);await check('cinema');
 await tap('#back');await at(10,2);
 await tap('#leave');await at(10,2);await wait(221);await check('mouse');
 await tap('#sound');
 await p.evaluate(()=>{if(localStorage.length||sessionStorage.length)throw Error('Unexpected progress')});
 await p.close();console.log(width,height,staticView?'reduced':'motion','complete');
}
try{
 if(process.argv.includes('--tour'))await test(390,844,false,true);
 else {
  for(const size of [[390,844,true],[1280,720],[320,568],[360,740],[844,390],[1024,768],[768,1024],[1600,1000]])await test(...size);
 }
 assert.deepEqual(errors,[]);console.log('Companion book passed.');
}finally{await b.close()}
