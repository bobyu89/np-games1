// Browser walkthrough for the campaign. Interactions use the same controls as the
// player. Reading the save after each milestone makes attribution mistakes visible.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {caseById} from '../../src/data/index.ts';
import {endings} from '../../src/ui/moth.ts';
import {handover,heights,sequence} from '../../src/ui/wind/course.ts';
import {challenges,validWind} from '../../src/ui/wind/trial.ts';
import {visit} from '../landing/visit.mjs';

const cases=heights.map(caseById),names=cases.map(c=>c.patient.name);
const play=[
 {ask:['cc','onset','duration','character','assoc','factors','radiate','pmh','habits','concern'],exam:['look','jvp','chest-touch','chest-listen','heart','legs'],evidence:'onset',other:'cc',alt:'airway',tests:['ecg','cxr','blood']},
 {ask:['cc','onset','character','assoc','factors','radiate','surgery','habits','concern'],exam:['look','chest-touch','chest-listen','heart','legs'],evidence:'character',other:'cc',alt:'cardiac',tests:['cxr','blood']},
 {ask:['cc','onset','character','assoc','factors','radiate','pmh','habits','concern'],exam:['look','jvp','chest-touch','chest-listen','heart','legs'],evidence:'chest-listen',other:'cc',alt:'cardiac',tests:['cxr','blood']}
];
export async function adventure({p,key,dir,quick,film,engine,cpu,faults,solo=false,startAt=0,tries=false}){
 mkdirSync(dir,{recursive:true});
 const times={},origin=Date.now();
 const mark=tag=>{times[tag]=(Date.now()-origin)/1000;console.log(tag,times[tag]);writeFileSync(dir+'marks.json',JSON.stringify(times,null,2))};
 const arrived=k=>{if(film)mark('picture-'+k)};
 const state=(k=key+'.aeolia')=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const original=await state(key);
 const wait=ms=>p.waitForTimeout(ms);
 const rest=ms=>wait(film?ms:quick?46:Math.min(ms,290));
 const button=name=>p.getByRole('button',{name}).first();
 const touch=async(el,ms=540)=>{await el.tap();await rest(ms)};
 const tap=(name,ms)=>touch(button(name),ms);
 const opt=(selector,text,ms)=>touch(p.locator(selector).filter({hasText:text}).first(),ms);
 const shot=async tag=>{
   if(film)return;
   await wait(quick?60:145);
   const wide=await p.evaluate(()=>[...document.querySelectorAll('header,.it-home,.it-body,.ae-scroll,.ae-sheet,.ae-journey,.exam-scroll,.exchange,.spoken,.wind-leaf,.ae-return section,.wind-passage,.ae-cards button,.ae-theatre,.it-tabs,.wind-oral,.wind-people,.wind-people button')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(n=>[n.className,n.scrollWidth-n.clientWidth]));
   if(wide.length)faults.push([tag,wide]);
   await p.screenshot({path:dir+tag+'.jpg',quality:93});
   if(!/^(jetty|barley|arches|gust|sail)\d/.test(tag))writeFileSync(dir+tag+'.json',JSON.stringify(await state()));
 };
 const atSea=async(tag)=>{
   const path='.wind-passage canvas';
   const there=t=>p.waitForFunction(([path,t])=>+document.querySelector(path)?.dataset.elapsed>=t,[path,t],{timeout:18000});
   await there(.19);
   const mode=await p.locator(path).getAttribute('data-mode');
   console.log(tag,mode);
   if(!engine)assert.equal(mode,cpu?'software':'webgl');else assert.ok(['software','webgl'].includes(mode));
   mark(tag);
   if(film){await there(.8);arrived(tag)}
   if(quick){await touch(p.locator('.wind-skip'));return}
   if(!film){
    for(const t of [.6,3.15,5.75,7.9,9.65,...(['jetty','sail'].includes(tag)?[11.1]:[])]){
     await there(t);await shot(tag+t);
    }
   }
   await p.locator('.wind-passage').waitFor({state:'hidden',timeout:42000});
 };
 const followup=async(i)=>{
   await p.locator('.wind-oral').waitFor();mark('oral'+i);
   const before=(await state()).session;
   await rest(1030);await shot(i+'-oral');
   const choose=j=>touch(p.locator('.wind-oral>button').nth(j),1030);
   if(i===0&&tries){
    await choose(0);await shot('oral-hint');assert.ok(await p.locator('.wind-oral>button').first().isDisabled());
   }
   await choose(handover[i].correct);
   await shot(i+'-reply');
   assert.deepEqual(before,(await state()).session);
   await rest(1100);await tap('回到'+names[i]+'身邊',640);
 };
 if(!startAt){
  if(await p.locator('.it-home').count()){
   mark('home');await shot('home');await rest(2230);await tap(/開始(?:旅程|試玩)/,95);
  }
  mark('book');
  if(quick)await tap(/顯示全文/);
  else if(!film){
   for(const t of [.72,2.65,7.1,12.2,17]){await p.waitForFunction(t=>+document.querySelector('.manuscript canvas')?.dataset.elapsed>t,t);await shot('ink'+t)}
  }
  await button(/重新翻閱/).waitFor({timeout:30000});await rest(860);await shot('book');
  await tap(/開船前往/,95);await atSea('jetty');
 }
 for(let i=startAt;i<3;i++)await visit(cases[i],i,{names,play,shot,opt,state,mark,rest,tap,p,touch,arrived,atSea,followup});
 const last=await state(),records=[...last.previous,last];
 for(const [j,record] of records.entries()){
  assert.equal(record.session.caseId,heights[j]);
  assert.equal(sequence(record).length,play[j].tests.length);
 }
 const qs=challenges(records);
 const scene=async(cue,t=.01)=>p.waitForFunction(([cue,t])=>{
   const el=document.querySelector('canvas.ae-cel');
   return el?.dataset.beat===cue&&+el.dataset.elapsed>=t;
 },[cue,t],{timeout:12000});
 await scene('stair',.15);mark('gates');await rest(1810);await shot('intro');
 await tap(/讀出診信/,1120);await shot('letter');await rest(1210);await tap(/闔上/,410);
 await tap(/登上試煉之階/,675);
 for(const [i,q] of qs.entries()){
   if(i===6){
    mark('cave');await rest(1470);await shot('cave');
    await tap(/提燈走近/,0);mark('shadow');await scene('arrival',.14);
    if(!quick){
     if(!film)for(const t of [.46,1.2,1.75,2.59,3.21]){await scene('arrival',t);await shot('leap'+t)}
     await scene('arrival',4.36);
    }
    await shot('arrival');await tap(/接住四張/,260);
   }
   await p.locator('.ae-beat h2').filter({hasText:q.ask}).waitFor();mark('q'+i);
   if(i===6){
     await scene('awake',.06);
     const rig=await p.locator('.ae-cel').getAttribute('data-rig');
     console.log('character rig',rig);
     if(engine)assert.ok(['software','webgl'].includes(rig));
     else assert.equal(rig,cpu?'software':'webgl');
   }
   if(!quick||[0,3,6,10,11,13,14].includes(i))await shot('q'+i);
   if(i===11){
    await tap(/四頁手記/,1060);await shot('revisit');
    await tap(/重播安排/,420);mark('rewind');
    if(!quick)await wait(2430);
    await shot('tiles');
    const tiles=await p.locator('.ae-retrace li').allTextContents();
    const actual=sequence(records[0]);
    assert.deepEqual(tiles,actual.map((item,n)=>String(n+1)+item.slot+item.label));
    assert.equal(q.options[q.answer],actual[0].label);
    console.log('Recall checked',tiles);
    await tap(/闔上/,320);
   }
   const pick=j=>touch(p.locator('[data-pick="'+j+'"]'),44);
   if(tries&&i===3){
    const wrong=(q.answer+1)%q.options.length;
    await pick(wrong);await p.locator('.ae-help').waitFor();await rest(1920);await shot('mistake');
   }
   await rest(i>=6&&i<=9?1210:1770);await pick(q.answer);
   if(endings.includes(i)){
    await p.locator('.ae-clear').waitFor();mark('solved'+i);
    if(i>=10){
      const cue=({10:'first',12:'second',14:'third'})[i];
      await scene(cue);
      if(!quick&&!film){
        for(const t of [.36,.82,1.34,...(i===14?[2.03,2.92]:[])]){await scene(cue,t);await shot(cue+t)}
      }
      await scene(cue,quick?.95:i===14?4.18:2.42);
      assert.equal(await p.locator('.ae-meter').getAttribute('aria-valuenow'),String(({10:70,12:30,14:0})[i]));
    }else await rest(1080);
    await shot('hit'+i);await touch(p.locator('.ae-scroll footer .it-primary'),165);
   }
 }
 mark('won');await scene('aboard',quick?.05:3.35);await shot('won');
 assert.equal(await p.evaluate(k=>localStorage.getItem(k+'.frog'),key),'1');
 await tap(/張帆回港/,90);await atSea('sail');
 await p.locator('.ae-return').waitFor();mark('port');await rest(1790);await shot('port');
 for(const [i,name] of names.entries()){
   await tap(name,1530);await shot('record'+i);
   if(film&&i===1){await tap(/聽風.*重播安排/,2640);mark('shipmate')}
   assert.equal(await p.locator('.harbor-entry blockquote').innerText(),records[i].note);
 }
 mark('history');await tap(/破劫紀錄/,740);
 await touch(p.locator('.ae-history summary').first(),1300);await shot('record');
 await tap(/闔上/,290);
 if(!solo)await tap(/風袋蛙.*重播安排/,680);
 mark('title');await tap(/回到?首頁/,film?2370:790);await shot('returned');
 const final=await state();
 assert.equal(final.wind.scene,'log');
 assert.equal(final.wind.events.length,tries?16:15);
 assert(validWind(final.wind,qs));
 assert.deepEqual(original,await state(key));
 if(!film){
   await p.reload();await tap(/繼續(?:旅程|試玩)/,410);
   await p.locator('.ae-return').waitFor();await shot('restart');
   await p.evaluate(async()=>{for(const img of document.images)if(!img.complete)await img.decode().catch(()=>{})});
 }
 mark('end');
 assert.deepEqual(faults,[]);
 console.log('second island passed');
}
