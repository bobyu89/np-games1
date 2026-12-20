// Seeded snapshots are collected by tools/wind/run.mjs --quick. This pass
// exercises rotation and interruptions and measures each visible hit target.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const root=tmpdir()+'/ithaca-clips/island/',dir=root+'wind-phone-layout/';
mkdirSync(dir,{recursive:true});
const key='ithaca.aeolia.sample.v1.aeolia';
const url=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-風的方向.html').href;
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const p=await b.newPage({offline:true,hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:1});
const errors=[],issues=[],samples={};
p.on('pageerror',e=>errors.push(e.message.slice(0,196)));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
p.setDefaultTimeout(8600);
const wait=t=>p.waitForTimeout(t);
const tap=v=>p.getByRole('button',{name:v}).first().tap();
const shot=name=>p.screenshot({path:dir+name+'.jpg',quality:96});
const set=async(w,h)=>{await p.setViewportSize({width:w,height:h});await wait(210)};
const saved=tag=>readFileSync(root+'wind-quick/'+tag+'.json','utf8');
async function check(tag){
 const data=await p.evaluate(()=>{
   const probes=['body','main','.ae-sheet','.ae-scroll','.it-body','.wind-leaf','.harbor-menu','.it-tabs','.ae-return>section','.ae-theatre','.ae-cards','.wind-oral','header'];
   const over=probes.flatMap(s=>[...document.querySelectorAll(s)].filter(el=>el.offsetHeight>0&&el.clientWidth+4<el.scrollWidth).map(n=>[s,n.scrollWidth-n.clientWidth]));
   const hands=[...document.querySelectorAll('main button:not([disabled])')].filter(el=>el.offsetWidth&&!el.closest('[inert]')&&(!document.querySelector('dialog:modal')||el.closest('dialog:modal')));
   const clipped=[],sizes=[];
   for(const e of hands){
      const r=e.getBoundingClientRect(),cx=r.x+r.width*.5,cy=r.y+r.height*.5;
      if(cy<0||cy>=innerHeight||cx<0||cx>=innerWidth)continue;
      const label=e.textContent.slice(0,7);
      if(r.height<32||r.width<32)sizes.push([label,Math.round(r.width),Math.round(r.height)]);
      if(e.closest('.ae-sheet,.ae-return,.it-body,dialog'))continue;
      if(!e.contains(document.elementFromPoint(cx,cy))&&!e.closest('.it-tabs')){
        const pane=e.closest('.exam-scroll,.exchange'),view=pane?.getBoundingClientRect();
        // Test genuine occlusion now. Items outside their scroll viewport are
        // exercised by the touchscreen walk below, including the 568px layout.
        if(view&&pane.scrollHeight>pane.clientHeight&&(cy<view.top||cy>view.bottom))continue;
        clipped.push([label,document.elementFromPoint(cx,cy)?.className]);
      }
   }
   const overlap=[];
   const label=document.querySelector('.port-condition');
   if(label?.offsetHeight){
    const a=label.getBoundingClientRect();
    for(const el of document.querySelectorAll('.hot')){
      const b=el.getBoundingClientRect();
      if(a.bottom>b.top&&a.top<b.bottom&&a.right>b.left&&a.left<b.right)overlap.push(el.textContent);
    }
   }
   return {over,clipped,sizes,overlap};
 });
 if(Object.values(data).some(v=>v.length))issues.push([tag,data]);
 samples[tag]=data;
}
try{
 await p.goto(url);await tap(/從出航/);
 const canvas=p.locator('.wind-passage canvas');
 await p.waitForFunction(()=>+document.querySelector('.wind-passage canvas')?.dataset.elapsed>.63);
 await tap(/暫停/);
 const elapsed=()=>canvas.getAttribute('data-elapsed');
 const t=await elapsed();
 await set(844,390);await wait(550);await shot('suspended');
 assert.equal(await elapsed(),t);
 await tap(/靜音/);assert.equal(await elapsed(),t);
 await tap(/繼續/);await wait(360);assert.ok(+(await elapsed())>+t);
 await tap(/開聲音/);await wait(520);
 await p.emulateMedia({reducedMotion:'reduce'});await wait(320);
 assert(await p.getByText(/繼續前進/).isVisible());await tap(/繼續前進/);
 await tap(/重看入港/);await wait(570);
 assert.equal(await canvas.getAttribute('data-mode'),'still');
 await p.emulateMedia({reducedMotion:'no-preference'});
 await p.waitForFunction(()=>+document.querySelector('.wind-passage canvas')?.dataset.elapsed>.13);
 await tap(/略過動畫/);
 await p.locator('.scene-port').waitFor();await tap(/首頁/);
 await set(390,844);await tap(/風門試煉/);
 await tap(/讀出診信/);await tap(/闔上/);await tap(/登上試煉/);
 await p.locator('[data-pick="0"]').tap();await p.locator('.ae-help').waitFor();
 await tap(/首頁/);await p.reload();await tap(/風門試煉/);
 assert(await p.locator('[data-pick="0"]').isDisabled());
 assert.equal(await p.evaluate(()=>localStorage.getItem('ithaca.aeolia.sample.v1.frog')),null);
 await tap(/首頁/);
 console.log('interruptions, resume, solo rehearsal OK');
 const layouts=[[320,568],[360,640],[390,844],[430,932],[768,1024],[568,320],[844,390],[1366,768]];
 const list=process.argv.includes('--touch')?[]:process.argv.includes('--fast')?['1-port','1-reply','q6','won','port']:['0-port','1-port','2-port','1-talk','0-exam','2-oral','0-note','intro','letter','q3','q6','q11','hit14','won','port'];
 for(const tag of list){
   await set(390,844);
   await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,saved(tag)]);
   await p.reload();await tap(/繼續(?:旅程|試玩)/);await wait(410);
   if(tag==='letter')await tap(/讀出診信/);
   if(tag==='q6'){
     await tap(/放大畫面/);await set(844,390);await shot('immersive');
     await tap(/返回操作/);await set(390,844);
   }
   for(const [w,h] of layouts){
     await set(w,h);
     const k=tag+'-'+w;
     await check(k);
     if([320,360,390,568,768,844,1366].includes(w))await shot(k);
   }
   console.log(tag,'done, issues',issues.length);
 }
 const device=await p.context().newCDPSession(p);
 for(const [tag,w,h,selector,option] of [
   ['1-talk',568,320,'.conversation .exchange','.utterance:last-child'],
   ['0-exam',568,320,'.exam-scroll','.prep button:first-child'],
   ['0-exam',360,640,'.exam-scroll','.methods button:first-of-type']
 ]){
   await set(w,h);await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,saved(tag)]);await p.reload();await tap(/繼續(?:旅程|試玩)/);await wait(620);
   const list=p.locator(selector),target=list.locator(option);
   await list.locator('xpath=self::*[@data-below]').waitFor();
   const rect=await list.boundingBox();
   const x=rect.x+rect.width*.53;
   const gesture=async(type,y)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
   await gesture('touchStart',rect.y+rect.height-8);
   for(let i=1;i<=12;i++){await gesture('touchMove',rect.y+rect.height-8-(rect.height-20)*i/12);await wait(21)}
   await gesture('touchEnd',0);await wait(490);
   const visible=await target.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
   assert(visible,'touch-scroll '+tag+'-'+w);
   const before=await p.evaluate(k=>localStorage.getItem(k),key);
   await target.tap();await wait(445);
   assert.notEqual(await p.evaluate(k=>localStorage.getItem(k),key),before,'touch '+tag+'-'+w);
   console.log('touch-scroll and select',tag,w);
 }
 assert.deepEqual(errors,[]);console.log('checked',Object.keys(samples).length);
 assert.deepEqual(issues,[]);
}catch(e){await shot('fail');console.error((await p.locator('body').innerText()).slice(-245),errors);throw e}
finally{writeFileSync(dir+'report.json',JSON.stringify({issues,errors,samples},null,2));await b.close()}
