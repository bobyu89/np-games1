// Check an older three-patient save at the end of the adventure, with no
// extra optional dialogue unlocked. Only reads the isolated test profile.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=tmpdir()+'/ithaca-clips/island/home/';
mkdirSync(dir,{recursive:true});
const save=readFileSync(tmpdir()+'/ithaca-clips/qa/qa-won.json','utf8');
const key='ithaca.gangway.c01a.v1';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const faults=[];
try{
 const p=await b.newPage({offline:true,viewport:{width:390,height:844},deviceScaleFactor:1.5,isMobile:true,hasTouch:true});
 p.on('pageerror',e=>faults.push(e.message.slice(0,170)));
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('航行已中止'))faults.push(m.text().slice(0,220))});
 const shot=tag=>p.screenshot({path:dir+tag+'.jpg',quality:94});
 const tap=name=>p.getByRole('button',{name}).first().tap();
 await p.addInitScript(([k,s])=>localStorage.setItem(k,s),[key,save]);
 await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
 await tap(/繼續試玩/);await tap(/提燈回港/);await tap(/回到港口/);
 for(const t of [.5,1.5,2,3.7,5,6,7.5,8.6,9.7]){
  await p.waitForFunction(t=>+document.querySelector('#landing-camera').dataset.elapsed>=t,t,{timeout:12000});
  await shot('sea'+t);
 }
 await p.locator('#landing').waitFor({state:'hidden'});
 await shot('port');
 for(const [width,height] of [[320,568],[844,390],[1280,720]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(180);await shot('port'+width);
 }
 assert.equal(await p.locator('.harbor-entry p').innerText(),'「胸口……很悶，很不對勁。」');
 await tap(/返回破劫紀錄/);
 await tap(/回到港口/);await tap(/略過動畫/);
 await p.locator('.landfall').waitFor();
 assert.deepEqual(faults,[]);
 console.log('homeward passed');
}finally{console.log(faults);await b.close()}
