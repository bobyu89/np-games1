import test from 'node:test';
import assert from 'node:assert/strict';
import {poseAt,contact,settle} from './mothStage.js';
import {CASES} from '../data/index.ts';
import {advance,answer,beats,endings,errors,life,solved,startRun,validRun,type Run} from './moth.ts';

const pages=CASES.slice(0,4).map(c=>({
 id:c.id,name:c.patient.name,quote:c.questions.find(q=>q.id==='q-cc')!.answer,
 clues:Object.fromEntries(c.clues.map(clue=>[clue.id,clue.text]))
}));
const qs=beats(pages);
test('金絲之劫採用首島四份手記，每次配對只有一個對應',()=>{
 assert.deepEqual(pages.map(p=>p.name),['林秋','簡晴','莫桐','阮舟']);
 assert.equal(qs.length,15);
 for(const q of qs){
  assert.ok(q.options.every(Boolean));
  assert.equal(q.options.length,new Set(q.options).size);
  assert.ok(q.options[q.answer]);
 }
 assert.equal(new Set(qs.slice(6,10).map(q=>q.answer)).size,4);
});
test('錯誤留在原步，重複送出和跨步紀錄都不生效',()=>{
 const start=startRun(false),miss=answer(start,0,qs);
 assert.equal(errors(miss,qs).length,1);
 assert.equal(miss.step,0);
 assert.equal(answer(miss,0,qs),miss);
 assert.equal(answer(miss,-1,qs),miss);
 assert.equal(advance(miss,qs),miss);
 assert.ok(validRun(miss,qs));
 for(const invalid of [null,{}, {...miss,step:1},{...miss,scene:'won'},{...miss,scene:'intro'},
    {...miss,events:[null]},{...miss,events:[{step:0,pick:99}]},{...miss,events:[{step:3,pick:1}]}]){
  assert.equal(validRun(invalid,qs),false);
 }
 assert.equal(answer(miss,1,qs).step,1);
 assert.deepEqual(start.events,[]);
});
test('三門和三擊可以逐步續玩，開繭前須完成十五步',()=>{
 let run:Run=startRun(false);
 const hp=[];
 for(const [i,q] of qs.entries()){
  assert.equal(run.step,i);
  assert.equal(validRun(JSON.parse(JSON.stringify(run)),qs),true);
  if(i===6){
   assert.equal(run.scene,'cave');
   assert.equal(answer(run,q.answer,qs),run);
   assert.ok(validRun({...run,scene:'reveal'},qs));
   run={...run,scene:'play'};
  }
  if(i===7)assert.equal(answer(run,qs[6].answer,qs),run);
  run=answer(run,q.answer,qs);
  assert.ok(validRun(run,qs));
  if(endings.includes(i)){
   assert.equal(solved(run,qs),true);
   assert.equal(answer(run,0,qs),run);
   hp.push(life(run,qs));
   run=advance(run,qs);
  }
 }
 assert.equal(run.scene,'won');
 assert.equal(run.events.length,15);
 assert.deepEqual(hp,[100,100,100,70,30,0]);
 assert.equal(errors(run,qs).length,0);
 assert.ok(validRun({...run,scene:'log'},qs));
 assert.equal(validRun({...run,events:run.events.slice(0,-1)},qs),false);
});

test('展翅先收後放，拍翼過後讓玩家看清眼睛',()=>{
 for(const height of [440,640]){
  const folded=poseAt(.97,0,height),rush=poseAt(contact[0],0,height),rest=poseAt(settle[0],0,height);
  assert.ok(folded.fold>.7&&rush.fold<.1);
  assert.ok(folded.open===0&&rush.open>.9&&rest.open>.9);
  assert.ok(rush.scale>rest.scale*1.4&&Math.abs(rush.x-400)<28);
 }
});
test('三擊停格期間鎖住翅膀，最後一擊會留下小船伴',()=>{
 for(const k of [1,2,3]){
  const hit=poseAt(contact[k],k,640),frozen=poseAt(contact[k]+.079,k,640);
  const recoil=poseAt(contact[k]+.28,k,640),rest=poseAt(settle[k],k,640);
  assert.equal(hit.clock,frozen.clock);
  assert.equal(hit.fold,frozen.fold);
  assert.ok(recoil.open<.25&&recoil.scale<hit.scale);
  assert.ok(Math.abs(rest.dx)<.01&&Math.abs(rest.dy)<.01);
  assert.equal(rest.friend,Number(k===3));
  assert.ok(k===3?rest.scale<.32:rest.scale>.7);
  for(let n=0;n<320;n++){
   const pose=poseAt(n/60,k,440);
   assert.ok(pose.scale>0&&1270/pose.scale<19000);
  }
 }
});
