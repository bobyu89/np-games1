import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSession} from '../../core/engine.ts';
import {answer,advance,solved,startRun,errors,life,endings,type Run} from '../moth.ts';
import {validWind,challenges,folios,matched} from './trial.ts';
import {detail,callOf,sequence,heights,handover} from './course.ts';

test('四頁出自原案，對照叩聽與三人追問都有唯一答案',()=>{
 assert.deepEqual(folios.map(p=>p.id),[...heights,'c02d']);
 const qs=challenges([]);
 assert.equal(qs.length,15);
 for(const q of qs){
  assert(q.ask&&q.line&&q.hint&&q.reason&&q.options[q.answer]);
  assert(q.options.every(Boolean));assert.equal(new Set(q.options).size,q.options.length);
 }
 for(const [i,c] of folios.entries()){
  const q=qs[6+i];assert.equal(q.answer,matched.indexOf(i));assert.equal(q.options[q.answer],detail(c.id,'chest-listen'));
  if(i<3)assert(callOf(c.id,handover[i].source)&&handover[i].choices[handover[i].correct]);
 }
});
test('每張起首陶牌都能改變回憶題，回放只認已送出的順序',()=>{
 const a=folios[0];
 for(const t of a.tests){
  const session=createSession(a);
  session.ordered=[{id:t.id,at:0} as typeof session.ordered[number]];
  const record={session,plans:{[t.id]:'同步'},note:'已記錄'};
  const before=JSON.stringify(record);
  assert.deepEqual(sequence(record),[{id:t.id,slot:'同步',label:t.label}]);
  const qs=challenges([record]);
  assert.equal(qs[11].options[qs[11].answer],t.label);
  assert(qs[12].line.includes(t.label));
  assert.equal(JSON.stringify(record),before);
 }
});
test('從三道門到收帆，逐題走每個選項與每一種失手後重載',()=>{
 const qs=challenges([]);
 let r=startRun(false);
 const legal=(x:Run)=>assert.ok(validWind(JSON.parse(JSON.stringify(x)),qs),JSON.stringify(x));
 legal(startRun());legal(r);
 for(const [i,q] of qs.entries()){
  assert.equal(r.step,i);
  for(const [choice] of q.options.entries()){
   const probe=answer(r,choice,qs);
   if(choice!==q.answer&&probe!==r){
    assert.equal(probe.step,i);legal(probe);
    assert.equal(answer(probe,choice,qs),probe);
    assert(!validWind({...probe,events:[...probe.events,probe.events.at(-1)]},qs));
    assert.equal(advance(probe,qs),probe);
    r=probe;
   }
  }
  r=answer(r,q.answer,qs);legal(r);
  if(endings.includes(i)){
   assert.ok(solved(r,qs));assert.equal(answer(r,q.answer,qs),r);
   if(i>5)assert.equal(life(r,qs),i===10?70:i===12?30:0);
   r=advance(r,qs);legal(r);
   if(i===5){
    assert.equal(r.scene,'cave');legal({...r,scene:'reveal'});
    r={...r,scene:'play'};legal(r);
   }
  }
 }
 assert.equal(r.scene,'won');assert.ok(errors(r,qs).length>15);legal({...r,scene:'log'});
 assert(!validWind({...r,events:[]},qs));
 assert(!validWind({...r,step:0},qs));
 assert(!validWind({...startRun(),scene:'play',events:[{step:0,pick:-1}]},qs));
});
