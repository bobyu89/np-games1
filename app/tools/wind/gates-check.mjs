// No titles are unlocked by opening a free case or by rehearsing an encounter.
// This profile is created only for this run. Inputs come from a real 07 ledger
// and a fresh chapter 2 run. Nothing reads the player's browser profile.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {readFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {sequence} from '../../src/ui/wind/course.ts';
import {SILK_PRACTICE} from '../../src/ui/store.ts';
import {openPassport} from '../../src/ui/wind/passport.ts';
const root=tmpdir()+'/ithaca-clips/island/',dir=root+'wind-gates/';
mkdirSync(dir,{recursive:true});
const url=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-隨身巡診.html').href;
const key='ithaca.gangway.c01a.v1',wind=key+'.aeolia',free=key+'.practice.c02a';
const fixture=id=>readFileSync(root+id+'.json','utf8');
const plan=fixture('wind-quick/0-plan'),ledger=fixture('lantern-quick/ledger');
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:1.5,offline:true,viewport:{width:360,height:720}});
const errors=[];
p.setDefaultTimeout(8600);p.on('pageerror',e=>errors.push(e.message.slice(0,320)));
const btn=name=>p.getByRole('button',{name}).first();
const tap=name=>btn(name).tap();
const state=k=>p.evaluate(k=>localStorage.getItem(k),k);
const seed=kv=>p.evaluate(kv=>{for(const [k,v]of Object.entries(kv))if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)},kv);
async function shot(id){await p.waitForTimeout(560);await p.screenshot({path:dir+id+'.jpg',quality:94})}
const locked=async()=>{await p.locator('.it-home').waitFor();assert.equal(await p.locator('.volumes').count(),0)};
const fresh=async()=>{await p.reload();await p.locator('.it-home').waitFor()};
try{
 await p.goto(url);await locked();await tap(/劫影試煉/);await tap(/直接走上石橋/);await tap(/首頁/);
 assert(await state(SILK_PRACTICE));assert.equal(await state(key),null);
 await locked();await tap(/自由巡診/);
 const isles=p.locator('.chart-isle');
 assert.equal(await isles.count(),12);
 const slots=[];
 for(let i=0;i<12;i++){
   await isles.nth(i).tap();
   await p.locator('[data-slot="c'+String(i+1).padStart(2,'0')+'a"]').waitFor();
   slots.push(...await p.locator('.chart-cases button:enabled').evaluateAll(btn=>btn.map(el=>el.dataset.slot)));
 }
 assert.equal(new Set(slots).size,48);
 await isles.nth(1).tap();await p.locator('[data-slot=c02a]').tap();
 await tap(/走進診間/);await tap(/1\/3/);const record=await state(free);assert(record);
 await tap(/海圖/);await tap(/首頁/);await locked();
 assert.equal(await state(wind),null);assert.equal(await state(key),null);
 console.log('12 islands, 48 commissions. No unlock via practice or rehearsal.');
 // A local 07 ledger is sufficient, even when there is no separate .moth flag.
 await seed({[key]:ledger,[wind]:'{"page":0}',[key+'.moth']:null});
 await fresh();await tap(/二 埃俄利亞/);await tap(/風門試煉/);await tap(/登上試煉之階/);await tap(/首頁/);
 assert.equal(await state(key),ledger);assert.equal(await state(key+'.frog'),null);assert(await state(wind+'.trial'));
 await tap(/航海指南/);await tap(/直接進屋/);await tap(/首頁/);
 assert.equal(await state(free),record);assert.equal(JSON.parse(await state(wind)).session.caseId,'c02a');
 await tap(/一 伊塔洛斯/);await tap(/重新開始/);await tap(/直接進屋/);await tap(/首頁/);
 await fresh();assert.equal(await state(key+'.moth'),'1');await tap(/二 埃俄利亞/);
 await seed({[wind]:plan});await fresh();await tap(/繼續(?:旅程|試玩)/);
 assert.equal(await p.locator('.ae-retrace').count(),0);await tap(/首頁/);
 console.log('First win, restart and second rehearsal remain distinct.');
 await seed({[wind]:fixture('wind-quick/port'),[key+'.frog']:null});await fresh();
 await tap(/風袋蛙.*重播/);await shot('crew');
 await tap(/重新開始/);await tap(/直接進屋/);await tap(/首頁/);await fresh();
 assert.equal(await state(key+'.frog'),'1');assert.equal(await state(key+'.aboard'),'frog');
 await seed({[wind]:plan});await fresh();await tap(/繼續(?:旅程|試玩)/);
 const before=await state(wind);
 await tap(/聽風.*重播安排/);await p.locator('.ae-retrace li[data-step=now]').waitFor();await shot('replay');
 const focused=await p.locator('.ae-retrace li[data-step=now]').first().evaluate(el=>{
   const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 });
 assert(focused,'current tile should be inside the scroll pane');
 const tiles=await p.locator('.ae-retrace li').allInnerTexts();
 const expected=sequence(JSON.parse(before));
 assert.equal(tiles.length,expected.length);assert(tiles.length>1);
 for(let i=0;i<tiles.length;i++)assert(tiles[i].includes(expected[i].label)&&tiles[i].includes(expected[i].slot));
 await p.locator('.ae-retrace li:last-child[data-step=past]').waitFor();
 assert.equal(await state(wind),before);await tap(/首頁/);await fresh();
 await tap(/獨眼蛾.*對照/);await tap(/繼續(?:旅程|試玩)/);
 assert.equal(await p.locator('.ae-retrace').count(),0);assert.equal(await state(wind),before);
 await tap(/首頁/);await tap(/航程存檔/);const file=p.waitForEvent('download');await tap(/存成檔案/);
 const check=openPassport(readFileSync(await (await file).path(),'utf8'),false);
 assert.equal(check.items['.silk.trial'],await state(SILK_PRACTICE));
 assert.equal(check.items['.aeolia.trial'],await state(wind+'.trial'));
 assert.equal(check.items['.practice.c02a'],record);
 assert.equal(check.items['.aeolia'],before);
 assert.deepEqual(errors,[]);
 console.log('Shipmates retained. Replay tracks submitted order without changing assessment. All four routes packaged.');
}catch(e){await shot('fail');console.error((await p.locator('body').innerText()).slice(-420),errors);throw e}
finally{await b.close()}
