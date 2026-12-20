// Rehearse the release with its actual images. Record corresponding moments
// in the portable and full editions rather than testing an isolated asset.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {pages} from '../moth/assets.mjs';
import {beats} from '../../src/ui/moth.ts';
const folder=tmpdir()+'/ithaca-clips/island/',key='ithaca.gangway.c01a.v1';
const before=process.argv.includes('--before'),cpu=process.argv.includes('--cpu');
const loss=process.argv.includes('--loss');
const out=folder+(before?'pre-registration/':'')+(cpu?'register-cpu/':'register/');
mkdirSync(out,{recursive:true});
const checked=process.argv.filter(s=>/^\d+$/.test(s)).map(Number);
const entry=JSON.parse(readFileSync(folder+'lantern-quick/ledger.json','utf8'));
entry.page='sail';entry.silk={scene:'cave',step:6,events:entry.silk.events.slice(0,6)};
const questions=beats(pages);
const faults=[];
const b=await chromium.launch({channel:'chrome',args:cpu?['--disable-webgl','--disable-gpu']:['--enable-gpu']});
async function compare(page,width,shots){
 const errors=await page.evaluate(async files=>{
  const test=[];
  for(const [id,[l,r]] of Object.entries(files)){
   const decode=async src=>{
    const el=new Image();el.src=src;await el.decode();
    const c=document.createElement('canvas');
    c.width=el.width;c.height=el.height;
    const g=c.getContext('2d');g.drawImage(el,0,0);
    return g.getImageData(0,0,c.width,c.height).data;
   };
   const [a,b]=await Promise.all([decode(l),decode(r)]);
   if(a.length!==b.length)throw Error(id+' has different sizes');
   let sum=0,high=0,n=0,center=0,mid=0;
   for(let k=0;k<a.length;k+=4){
    const d=(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]))/3;
    sum+=d;n++;if(d>40)high++;
    if(k>a.length*.27&&k<a.length*.73){mid+=d;center++}
   }
   test.push({id,mean:+(sum/n).toFixed(3),peak:+(high/n).toFixed(4),middle:+(mid/center).toFixed(3)});
  }
  return test;
 },shots);
 writeFileSync(out+width+'-differences.json',JSON.stringify(errors,null,1));
 const summary=kind=>errors.filter(v=>kind===v.id.startsWith('book')).sort((a,b)=>b.middle-a.middle)[0];
 console.log(width,errors.length,'pairs, highest middle delta',summary(true),summary(false));
 if(!before)for(const e of errors)if(e.middle>13||e.peak>.056)faults.push(e);
}
try{
 for(const width of checked.length?checked:[390,1280]){
  const height=({390:844,1280:720,320:568,844:390})[width];
  const large=width===390;
  const shots={};
  for(const part of ['full','pocket']){
   const file=(before?folder+'pre-registration/':'../handoff/preview/')+'歸航記-'+(part==='full'?'霧港公會':'07-隨身巡診')+'.html';
   const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:true,deviceScaleFactor:1,isMobile:width<500});
   p.setDefaultTimeout(6200);
   p.on('pageerror',e=>faults.push(e.message.slice(0,170)));
   p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))faults.push(m.text().slice(0,165))});
   await p.clock.install({time:new Date('2026-12-15T00:00:00Z')});
   await p.goto(pathToFileURL(file).href);await p.locator('.it-home').waitFor();
   await p.clock.pauseAt(new Date('2026-12-15T00:00:07Z'));
   const click=async locator=>{await locator.evaluate(el=>el.click());await p.clock.runFor(32)};
   const tap=name=>click(p.getByRole('button',{name}).first());
   const shot=async(name,node)=>{
    const clip=await node.boundingBox();
    const buffer=await p.screenshot({path:out+width+'-'+part+'-'+name+'.jpg',quality:95,clip,timeout:3500});
    (shots[name]??=[]).push('data:image/jpeg;base64,'+buffer.toString('base64'));
   };
   const at=async(el,name,sec)=>{
    const now=Number(await el.getAttribute(name))||0;
    if(now<sec-.003)await p.clock.fastForward(Math.round((sec-now)*1000));
    const value=Number(await el.getAttribute(name));
    if(Math.abs(value-sec)>.001)console.log(width,part,name,sec,'got',value,'from',now);
   };
   await p.evaluate(()=>document.fonts.ready);
   await tap(/關閉聲音/);await tap(/開始試玩/);
   const canvas=p.locator('.manuscript canvas');
   await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('.manuscript img')).map(i=>i.decode())));
   await p.clock.runFor(32);
   await p.clock.fastForward(28);
   for(const t of [110,610,1250,2100,5500,9200,13500,17200]){
    await at(canvas,'data-elapsed',t/1000);
    await shot('book'+t,canvas);
   }
   await p.evaluate(([k,d])=>localStorage.setItem(k,d),[key,JSON.stringify(entry)]);
   await p.reload();await p.locator('.it-home').waitFor();
   await tap(/繼續試玩/);
   const stage=p.locator('.moth-performance');
   await stage.waitFor({state:'attached'});await tap(/提燈走近/);
   const sample=async(k,clock)=>{
    await stage.locator('canvas').first().waitFor({state:'visible'});
    // A fresh requestAnimationFrame starts on the next refresh. Take a
    // timing sample before the hit so both sheets land on the exact cue.
    await p.clock.fastForward(55);
    if(!before)assert.equal(await stage.getAttribute('data-rig'),cpu?'software':'webgl');
    for(const t of clock){
     await at(stage,'data-time',t/1000);
     await shot(k+'-'+t,stage);
    }
    assert.equal(await p.locator('.silk').getAttribute('data-contact'),'hit');
    const record=await p.evaluate(k=>localStorage.getItem(k),key);
    await click(p.locator('.silk-replay'));
    await p.clock.fastForward(4100);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),record);
   };
   await sample(0,large?[180,800,1090,1320,1470,1630,1870,2150,2610,3620,4600]:[1630,3600]);
   if(large&&loss&&!before&&!cpu){
    // Lose the device in an actual cue. The unbound sprite must never take
    // over for the articulated model, even while the GPU is being restored.
    const local=await p.evaluate(k=>localStorage.getItem(k),key);
    const model=stage.locator('canvas').nth(1);
    await model.evaluate(cv=>new Promise(ok=>{
     cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok()},{once:true});
     window.recoverMoth=cv.getContext('webgl2').getExtension('WEBGL_lose_context');
     window.recoverMoth.loseContext();
    }));
    await p.clock.fastForward(145);
    assert.equal(await stage.getAttribute('data-rig'),'software');
    await shot('lost',stage);
    await model.evaluate(cv=>new Promise(ok=>{
     cv.addEventListener('webglcontextrestored',()=>ok(),{once:true});
     window.recoverMoth.restoreContext();
    }));
    await p.clock.fastForward(118);
    assert.equal(await stage.getAttribute('data-rig'),'webgl');
    await shot('resumed',stage);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),local);
   }
   await tap(/撈起四張/);
   for(let i=6;i<=14;i++){
    await click(p.locator('[data-pick="'+questions[i].answer+'"]'));
    await p.clock.fastForward(265);await p.clock.runFor(20);
    if(i===10||i===12||i===14){
     const k=(i-8)/2,hit=[0,430,480,580][k];
     await sample(k,large?[160,hit-60,hit+24,hit+108,hit+260,hit+500,hit+880,hit+1800,hit+2600]:[hit+60,hit+1200]);
     assert.equal(await p.locator('[role=meter]').getAttribute('aria-valuenow'),String([100,70,30,0][k]));
     await click(p.locator('.silk-page footer .it-primary'));
    }
   }
   assert.equal(await stage.count(),0);
   console.log(width,part,'registered',Object.keys(shots).length);
   if(part==='pocket')await compare(p,width,shots);
   await p.close();
  }
 }
 if(faults.length)console.log('faults',faults.slice(0,6));
 assert.equal(faults.length,0);
}finally{await b.close()}
