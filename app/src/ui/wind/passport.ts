// A portable, local-only passport for the illustrated game. The publisher's
// classic-account save has a different format and remains outside this boundary.
import {CASES,FINALE_ID,caseById} from '../../data/index.ts';
import type {Session,CaseDef,Board} from '../../core/types.ts';
import {validRun as validSession} from '../backup.ts';
import {beats,validRun} from '../moth.ts';
import {pages as silkPages} from '../../data/silk-pages.ts';
import {coast,heights,stops,handover,type Stop} from './course.ts';
import {challenges,validWind} from './trial.ts';
import {SILK_PRACTICE} from '../store.ts';
import type {Trip} from '../Ithaca.tsx';

const IDs=CASES.filter(c=>c.id!==FINALE_ID).map(c=>c.id);
const practice=IDs.map(id=>'.practice.'+id);
const soloFields=['.aeolia','.aeolia.trial','.frog'];
export const storyFields=['','.moth','.silk.trial','.chapter','.aboard','.island',...soloFields,...practice];
const chapters=['tale','port','ask','exam','stars','scale','plan','report','hand','reflect','sail','won'];
const kind='ithaca-passage';
const silk=beats(silkPages);
export const limit=2100000;
type Items=Record<string,string>;
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export type Passport={when:string;label:string[];items:Items};

function strings(v:unknown):v is string[]{
 return Array.isArray(v)&&v.every(t=>typeof t==='string'&&t.length<=12000);
}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&!Array.isArray(v)&&typeof v==='object';
function board(c:CaseDef,b:Board){
 const known=(id:string)=>c.forms.some(f=>f.id===id);
 return !!b&&strings(b.exclude)&&b.exclude.every(known)&&(!b.likely||known(b.likely))&&(!b.summary||c.summaries.some(o=>o.id===b.summary))&&
   (!b.written||strings(b.written));
}
function stop(s:Stop){
 const x:Session=s.session,c=caseById(x.caseId);
 if(!c||typeof s.note!=='string'||!board(c,x.board)||x.mode!=='quest')return false;
 if(!validSession(c,{caseId:c.id,session:x,v:1,seconds:0,at:0}))return false;
 if(new Set(x.asked).size!==x.asked.length||new Set(x.ordered.map(t=>t.id)).size!==x.ordered.length)return false;
 const vitals=x.vitalsSeen?.v;
 if(x.vitalsSeen&&(!vitals||typeof vitals.bp!=='string'||![vitals.hr,vitals.spo2,vitals.bt,vitals.rr].every(Number.isFinite)))return false;
 if(x.report&&(!c.sbar.assessments.some(a=>a.id===x.report?.a)||!strings(x.report.r)||!x.report.r.every(k=>c.sbar.requests.some(t=>t.id===k))))return false;
 if(x.explained&&(!strings(x.explained)||!x.explained.every(k=>c.explain.some(t=>t.id===k))))return false;
 if(!x.log.every(l=>!!l&&Number.isFinite(l.t)&&typeof l.type==='string')||!x.commits.every(v=>!!v&&c.forms.some(f=>f.id===v.form)))return false;
 return s.plans===undefined||obj(s.plans)&&Object.entries(s.plans).every(([k,v])=>c.tests.some(t=>t.id===k)&&['現在','同步','再評估'].includes(v));
}
function navigation(t:Trip,c:CaseDef){
 const clue=(k:string)=>!k||c.clues.some(v=>v.id===k);
 const form=(k:string)=>c.forms.some(v=>v.id===k);
 if(!board(c,t.board)||!strings(t.requests)||!strings(t.lines)||!strings(t.explain)||typeof t.assessment!=='string'||!obj(t.plans))return false;
 if(!['open','cc','hx','ros'].includes(t.group)||![0,1,2].includes(t.stage)||typeof t.feedback!=='string')return false;
 if(t.requests.some(k=>!c.sbar.requests.some(v=>v.id===k))||t.explain.some(k=>!c.explain.some(v=>v.id===k)))return false;
 if((t.proofId&&!clue(t.proofId))||(t.evidence&&!clue(t.evidence)))return false;
 if(t.weights&&(!obj(t.weights)||Object.entries(t.weights).some(([k,v])=>!form(k)||!obj(v)||Object.entries(v).some(([a,n])=>!clue(a)||!Number.isFinite(n)))))return false;
 if(t.draft&&(!obj(t.draft)||Object.entries(t.draft).some(([k,v])=>!c.tests.some(a=>a.id===k)||!['現在','同步','再評估'].includes(v))))return false;
 if(t.recall){
  const a=t.recall;
  if(typeof a.entry!=='string'||!clue(a.clue)||!Array.isArray(a.ideas)||a.ideas.some(q=>typeof q.title!=='string'||!clue(q.clue)))return false;
 }
 if(t.sky){
  const valid=(v:Pick<NonNullable<Trip['sky']>,'order'|'links'>)=>strings(v.order)&&v.order.every(form)
    &&obj(v.links)&&Object.entries(v.links).every(([k,arr])=>form(k)&&strings(arr)&&arr.every(clue))
    &&v.order.every(k=>!!v.links[k]?.length);
  if(!valid(t.sky)||!Array.isArray(t.sky.history)||t.sky.history.some(h=>!valid(h)||!strings(h.exclude)||!h.exclude.every(form)||!clue(h.proof)))return false;
 }
 if(['scale','plan','report','hand','reflect'].includes(t.page)&&!t.board.likely)return false;
 if(['hand','reflect'].includes(t.page)&&!t.session.report)return false;
 if(t.previousNote!==undefined&&typeof t.previousNote!=='string')return false;
 if(t.page==='reflect'&&!t.session.explained)return false;
 return true;
}
function travel(k:string,tr:unknown):tr is Trip{
 if(!obj(tr))return false;
 const t=tr as unknown as Trip;
 if(!stop(t)||t.session.caseId===FINALE_ID)return false;
 const c=caseById(t.session.caseId);
 if(!navigation(t,c))return false;
 if(k.startsWith('.practice.')){
   return t.practice===true&&k==='.practice.'+c.id&&
    (t.page==='approach'||chapters.includes(t.page)&&!['tale','sail','won'].includes(t.page));
 }
 const wind=k==='.aeolia',route=wind?heights:coast;
 const prior=t.previous??[],at=route.indexOf(c.id);
 if(t.practice||!Array.isArray(prior)||prior.length!==at)return false;
 if(prior.some((s,i)=>!stop(s)||s.session.caseId!==route[i]||!s.note||!s.session.report||!s.session.explained))return false;
 if(!chapters.includes(t.page)&&!(!wind&&['cave','duel'].includes(t.page)))return false;
 if(t.page==='tale'&&at!==0)return false;
 if(t.oral){
  const a=t.oral;
  if(!wind||!Array.isArray(a)||a.some((v,i)=>!Number.isInteger(v)||!handover[at].choices[v]||(v===handover[at].correct&&i!==a.length-1))||new Set(a).size!==a.length)return false;
 }
 if(wind&&t.debriefed&&!t.oral?.includes(handover[at].correct))return false;
 if(t.wind&&!wind||wind&&t.silk)return false;
 if(t.silk&&!validRun(t.silk,silk))return false;
 if(t.wind&&!validWind(t.wind,challenges(stops(prior,t))))return false;
 const battle=wind?t.wind:t.silk;
 if(battle&&!['sail','won'].includes(t.page))return false;
 if(t.page==='sail'||t.page==='won'){
   if(!t.note||!t.session.report||!t.session.explained)return false;
   if(wind&&(!battle||prior.length!==2))return false;
   if(battle&&(prior.length!==2||['won','log'].includes(battle.scene)!==(t.page==='won')))return false;
 }
 return true;
}

const entries=(solo:boolean)=>solo?soloFields:storyFields;
// Rehearsing the moth predates v08. Keep its original key on disk.
const slot=(key:string,k:string)=>k==='.silk.trial'?SILK_PRACTICE:key+k;
export function pack(storage:Store,key:string,solo:boolean){
 const items:Items={};
 for(const k of entries(solo)){
  const v=storage.getItem(slot(key,k));
  if(v!==null)items[k]=v;
 }
 const data=JSON.stringify({kind,version:1,mode:solo?'aeolia':'guild',when:new Date().toISOString(),items});
 // Fail locally before offering to share an unreadable file.
 const summary=openPassport(data,solo);
 return {data,summary};
}
function parse(text:string){
 return JSON.parse(text,(k,v)=>{
   if(['constructor','prototype','__proto__'].includes(k)||typeof v==='number'&&!Number.isFinite(v))throw Error('invalid');
   return v;
 });
}
export function openPassport(text:string,solo:boolean):Passport{
 if(text.length>limit||new TextEncoder().encode(text).length>limit)throw Error('size');
 const pkg=parse(text.trim());
 if(pkg?.kind!==kind||pkg.version!==1||!obj(pkg.items)||!Number.isFinite(Date.parse(pkg.when)))throw Error('invalid');
 if(pkg.mode!==(solo?'aeolia':'guild'))throw Error('edition');
 const label:string[]=[],items:Items={};
 let practices=0,story=false;
 for(const k of entries(solo)){
   const value=pkg.items[k];
   if(value===undefined)continue;
   if(typeof value!=='string'||!value)throw Error('invalid');
   if(['','.aeolia'].includes(k)||k.startsWith('.practice.')){
     const t=parse(value);
     if(!travel(k,t))throw Error('invalid');
     if(k.startsWith('.practice.'))practices++;
     else{
       const run=t.silk||t.wind;
       label.push((k?'第二章':'第一章')+'　'+(t.page==='won'?'已通關':run?'試煉第 '+(run.step+1)+' 步':caseById(t.session.caseId).patient.name+' · '+t.session.clues.length+' 條線索'));
     }
     story=true;
   }else if(k==='.silk.trial'){
    if(!validRun(parse(value),silk))throw Error('invalid');
    label.push('獨眼蛾獨立試煉');story=true;
   }else if(k==='.aeolia.trial'){
    if(!validWind(parse(value),challenges([])))throw Error('invalid');
    label.push('風門獨立試煉');story=true;
   }else if(k==='.island'){
     if(!/^(?:[0-9]|1[01])$/.test(value))throw Error('invalid');
   }else if(!(k==='.chapter'?['1','2']:k==='.aboard'?['frog','moth']:['1']).includes(value))throw Error('invalid');
   items[k]=value;
 }
 if(Object.keys(items).length!==Object.keys(pkg.items).length)throw Error('invalid');
 if(!story)throw Error('empty');
 if(practices)label.push('自由巡診　'+practices+' 份紀錄');
 return {when:pkg.when,label,items};
}

// Only restore the entries present in the file. Work in a fixed namespace
// and retain the previous values until every write has succeeded.
export function restore(storage:Store,key:string,solo:boolean,passport:Passport){
 const before=new Map<string,string|null>();
 try{
   for(const k of entries(solo)){
    if(!Object.hasOwn(passport.items,k))continue;
    const id=slot(key,k);
    before.set(id,storage.getItem(id));
    storage.setItem(id,passport.items[k]);
   }
 }catch(e){
   for(const [k,v] of [...before].reverse()){
    try{if(v===null)storage.removeItem(k);else storage.setItem(k,v)}catch{/* Do not skip rolling back the remaining records. */}
   }
   throw e;
 }
}
