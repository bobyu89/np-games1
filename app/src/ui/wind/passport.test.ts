import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CASES,caseById,FINALE_ID} from '../../data/index.ts';
import {createSession} from '../../core/engine.ts';
import {startRun} from '../moth.ts';
import type {Trip} from '../Ithaca.tsx';
import {ITHACA_KEY,SILK_PRACTICE,wipe} from '../store.ts';
import {openPassport,pack,restore,limit} from './passport.ts';

class Local {
 data=new Map<string,string>();
 fail='';
 get length(){return this.data.size}
 key(i:number){return [...this.data.keys()][i]??null}
 getItem(k:string){return this.data.get(k)??null}
 setItem(k:string,v:string){
  if(this.fail===k){this.fail='';throw Error('full')}
  this.data.set(k,v);
 }
 removeItem(k:string){this.data.delete(k)}
}
function fresh(id:string):Trip{
 const session=createSession(caseById(id));
 return {session,page:'port',consent:false,group:'open',board:session.board,lines:[],requests:[],assessment:'',explain:[],plans:{},note:'',stage:0,strikes:0,feedback:'',solved:false};
}
const key=ITHACA_KEY;
function both(){
 const local=new Local();
 local.setItem(key,JSON.stringify(fresh('c01a')));
 local.setItem(key+'.moth','1');
 local.setItem(key+'.chapter','2');
 local.setItem(key+'.aeolia',JSON.stringify(fresh('c02a')));
 local.setItem(key+'.aeolia.trial',JSON.stringify(startRun()));
 return local;
}
test('匯出和匯入兩章與十二島的四十八份練習，排除帳號和其他遊戲',()=>{
 const local=both(),target=new Local();
 for(const c of CASES.filter(c=>c.id!==FINALE_ID)){
  local.setItem(key+'.practice.'+c.id,JSON.stringify({...fresh(c.id),page:'approach',practice:true}));
 }
 local.setItem(key+'.island','11');
 local.setItem('mist-guild.v1','original');
 local.setItem(key+'.unknown','else');
 const {data,summary}=pack(local,key,false);
 assert(!data.includes('original')&&!data.includes('else"'));
 assert(summary.label.some(t=>t.includes('48 份')));
 assert.throws(()=>openPassport(data,true),/edition/);
 const solo=pack(local,key,true);
 assert.deepEqual(Object.keys(solo.summary.items),['.aeolia','.aeolia.trial']);
 assert.throws(()=>openPassport(solo.data,false),/edition/);
 target.setItem('outside','other');target.setItem(key+'.frog','1');
 restore(target,key,false,openPassport(data,false));
 assert.equal(target.getItem('outside'),'other');
 assert.equal(target.getItem(key+'.frog'),'1');
 for(const [k,v] of Object.entries(summary.items))assert.equal(target.getItem(key+k),v);
});
test('沿用舊版獨眼蛾的獨立試煉欄位，與主線和第二章隔離',()=>{
 const a=new Local(),b=new Local();
 a.setItem(SILK_PRACTICE,JSON.stringify(startRun()));
 const {summary}=pack(a,key,false);
 assert.deepEqual(summary.label,['獨眼蛾獨立試煉']);
 assert.throws(()=>pack(a,key,true),/empty/);
 restore(b,key,false,summary);
 assert.deepEqual(b.data,a.data);
 wipe(b);assert.equal(b.length,0);
});
test('檔案格式、病例次序、選項或航線不相符時不得移入',()=>{
 const local=both(),{data}=pack(local,key,false);
 const mutate=(patch:Record<string,string>)=>{
  const pkg=JSON.parse(data);
  Object.assign(pkg.items,patch);
  assert.throws(()=>openPassport(JSON.stringify(pkg),false));
 };
 for(const text of ['[]','{',' '.repeat(limit+1),data.replace('"items":{','"items":{"__proto__":"x",')])assert.throws(()=>openPassport(text,false));
 for(const props of [
   fresh('c01a'),fresh('c02b'),{...fresh('c02a'),page:'sail'},
   {...fresh('c02a'),oral:[88]},{...fresh('c02a'),lines:[{}]},
   {...fresh('c02a'),requests:['ghost']},{...fresh('c02a'),debriefed:true},
   {...fresh('c02a'),plans:{'fake':'現在'}},{...fresh('c02a'),wind:startRun()}
 ])mutate({'.aeolia':JSON.stringify(props)});
 mutate({'.practice.c01a':JSON.stringify({...fresh('c02a'),practice:true})});
 mutate({'.aeolia.trial':JSON.stringify({...startRun(),scene:'won'})});
 mutate({'.aboard':'other'});mutate({'.island':'12'});mutate({'.unknown':'1'});
 assert.throws(()=>pack(new Local(),key,false),/empty/);
});
test('中途寫滿時還原每個舊值，刪掉本次新寫入的欄位',()=>{
 const {summary}=pack(both(),key,false);
 for(const failed of Object.keys(summary.items)){
  const destination=new Local();
  destination.setItem(key,'first');
  destination.setItem(key+'.aeolia','second');
  destination.setItem('other','outside');
  const before=new Map(destination.data);
  destination.fail=key+failed;
  assert.throws(()=>restore(destination,key,false,summary),/full/);
  assert.deepEqual(destination.data,before);
 }
});
test('確認重置後只清除這一份公會、小隊與自由巡診，保留其他版',()=>{
 const local=both();
 for(const k of ['.frog','.practice.c02b','.island','.aboard'])local.setItem(key+k,'old');
 for(const k of ['mist-guild.v1','mist-guild.run'])local.setItem(k,'classic');
 const kept=[key+'0','ithaca.aeolia.sample.v1.aeolia','other','mist-guild.preferences'];
 for(const k of kept)local.setItem(k,'kept');
 const blank=wipe(local);
 assert.deepEqual(blank.cases,{});
 assert.deepEqual([...local.data.keys()],kept);
});
