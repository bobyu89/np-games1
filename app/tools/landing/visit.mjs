// Shared real-control playthrough, with a case-specific handover when supplied.
import assert from 'node:assert/strict';
import {scoreSession} from '../../src/core/scoring.ts';

export async function visit(c,i,controls){
 const {names,play,shot,opt,state,mark,rest,tap,p,touch,arrived,atSea,followup}=controls;
 const patient=names[i],route=play[i];
 const clue=k=>c.clues.find(a=>a.id==='c-'+k).text;
 const form=id=>c.forms.find(f=>f.id===id).name;
 const dx=c.answer.truth;
 const photo=tag=>shot(i+'-'+tag);
 const textOption=(selector,x,ms)=>opt(selector,x.text,ms);
 async function settle(){
  for(let j=0;j<6;j++){
   const s=(await state()).session;
   if(!s.pending.length&&!s.needCommit)return;
   const target=s.needCommit?dx:c.clues.find(l=>l.id===s.pending[0]).tell.form;
   await opt('.it-grid button',form(target),650);
  }
  throw Error('Unanswered interpretation');
 }
 mark('patient'+i);await rest(1530);await photo('port');
 assert.equal((await state()).session.caseId,c.id);
 for(let j=1;j<=3;j++){
  await tap(new RegExp(j+'/3'),j===1?2090:j===2?970:670);
  if(j===2)await photo('identity');
 }
 await tap(/開始床邊問診/,1460);await photo('talk');mark('ask'+i);
 const qs=c.questions;
 for(const k of route.ask){
  const q=qs.find(q=>q.id==='q-'+k);
  const item=p.locator('.utterance').filter({hasText:q.ask});
  if(!await item.count()){
   await tap(/問診手冊/,305);
   await touch(p.locator('.chapters button').nth(['cc','hx','ros'].indexOf(q.group)),300);
   if(k==='pmh')await photo('manual');
  }
  if(k==='concern')mark('voice'+i);
  // The optional question carries a different line and cadence for each person.
  // Hold the close shot long enough to let the painted reply finish.
  await touch(item,k==='concern'?Math.min(5800,Math.max(3600,q.answer.length*214)):k==='cc'?1840:1120);
  if(['cc','assoc','concern'].includes(k))await photo(k);
  await settle();
  if(followup?k==='onset'&&!(await state()).session.bell:!i&&k==='duration')await tap(/緊急通報/,865);
 }
 if(!i){await tap(/手記/,1270);await photo('notes');await tap(/闔上/,420)}
 mark('exam'+i);
 await tap(/身體評估/,730);arrived('exam'+i);await tap(/量生命/,770);await settle();await tap(/取得同意/,520);
 let part='整體';
 for(const k of route.exam){
  const e=c.exams.find(e=>e.id==='x-'+k);
  if(e.part!==part){
   await opt('.regions button',e.part,510);part=e.part;
  }
  if(k==='chest-touch')await photo('deck');
  await touch(p.locator('[data-exam="'+e.id+'"]'),745);
  if(k==='chest-touch'||k==='look')await photo(k);
  await settle();
 }
 await photo('exam');
 mark('stars'+i);
 await tap(/鑑別星圖/,820);arrived('stars'+i);await settle();await photo('stars');
 for(const [id,text] of [[route.evidence,form(dx)],[route.other,form(route.alt)]]){
  await opt('.proof-card',clue(id),410);
  await p.getByLabel('我的診斷假設').fill(text);
  await rest(340);await tap(/點星/,535);
 }
 await photo('ideas');
 mark('connect'+i);await tap(/對照題庫/,530);
 await opt('.proof-card',clue(route.evidence),560);
 for(const id of [dx,route.alt,...Object.keys(c.answer.exclude).filter(id=>id!==route.alt&&c.answer.exclude[id]>=2)]){
  await opt('.sky-node',form(id),625);
 }
 await photo('nodes');
 mark('balance'+i);
 await tap(/證據天秤/,380);await p.locator('canvas[data-ready=yes]').waitFor({timeout:15000});
 await rest(660);arrived('balance'+i);await tap(/左秤盤/,810);
 await opt('.weigh-card',clue('cc'),355);await touch(p.locator('.weigh-actions button').filter({hasText:'尚難判斷'}),670);
 await opt('.weigh-card',clue(followup?route.evidence:i===1?'factors':'onset'),320);await tap(/左秤盤/,870);
 await photo('balance');
 await tap(/問題摘要/,570);await textOption('.balance-summary button',c.summaries.find(x=>x.id==='s-best'),790);await photo('summary');
 await tap(/提交判斷/,520);await settle();mark('plan'+i);
 for(const [index,id] of route.tests.entries()){
  await tap(c.tests.find(t=>t.id==='t-'+id).label,480);
  await opt('.plan-slots button',index?'同步':'現在',620);
 }
 await photo('tiles');await tap(/確認安排/,620);await settle();
 // Let delayed results arrive through the game's own controls.
 if(i===1&&!followup){
  for(let n=0;n<4&&!(await state()).session.results.includes('t-ecg');n++){
   await tap(/觀察 30 秒/,450);await settle();
  }
 }
 await tap(/重測生命徵象/,710);await settle();
 await photo('plan');mark('report'+i);
 await tap(/向醫師回報/,730);arrived('report'+i);
 await textOption('.brief-page button',c.sbar.assessments.find(x=>x.score===2),675);
 await tap(/繼續 ·/,445);
 for(const x of c.sbar.requests.filter(x=>x.ok))await textOption('.brief-page button',x,475);
 await photo('requests');await tap(/繼續 ·/,445);
 await opt('.brief-page button',clue(route.evidence),655);await photo('proof');
 await tap(/送出短報/,690);await settle();
 if(followup)await followup(i);
 for(const x of c.explain.filter(x=>x.ok))await textOption('.it-body button[aria-pressed]',x,510);
 await photo('explain');
 mark('explain'+i);await tap('向'+patient+'說明',1360);await settle();await photo('hand');
 await tap(/確認交班/,510);mark('reflect'+i);await rest(2370);await photo('reflect');
 assert((await p.locator('.handover-slip').innerText()).includes(clue(route.evidence)));
 await tap(/翻開手記/,640);mark('page'+i);await rest(2070);await photo('score');
 const notes=p.locator('.it-body button[aria-pressed]');
 await touch(notes.first(),1420);
 await photo('note');
 const t=await state(),s=t.session;
 assert.ok(s.report&&s.explained&&t.note&&s.examined.length===route.exam.length);
 assert.equal(s.asked.length,route.ask.length+3);
 assert.equal(t.recall.ideas.length,2);
 assert.equal(s.board.likely,dx);
 console.log(c.id,scoreSession(c,s).total,s.asked.length,s.examined.length,t.note);
 await tap(/寫進手記/,120);
 await atSea((followup?['barley','arches','gust']:['cloud','rain','storm'])[i],i===2);
}
