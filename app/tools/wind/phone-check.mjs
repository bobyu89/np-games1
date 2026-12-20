// The sharing interface is simulated by loopback. No real LAN requests.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const dir=tmpdir()+'/ithaca-clips/island/phone-share/';
mkdirSync(dir,{recursive:true});
const directory=process.env.PORTABLE_GAME||'../handoff/preview';
const helper=directory+'/phone.mjs';
// The copy inside a delivery must match this source before running it.
assert(readFileSync(helper).equals(readFileSync('tools/wind/phone.mjs')));
const {desk,names}=await import(pathToFileURL(helper).href);
const station=await desk(directory,{adapters:[{label:'Wi-Fi（測試）',address:'127.0.0.1',netmask:'255.0.0.0'}],port:0});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const p=await b.newPage({viewport:{width:1170,height:904}});
const m=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:1.5});
const errors=[];
for(const tab of [p,m]){
 tab.on('pageerror',e=>errors.push(e.message.slice(0,135)));
 tab.setDefaultTimeout(13500);
}
try{
 const origin=new URL(station.url).origin;
 assert.equal((await fetch(station.url+'/select/0',{method:'POST',headers:{Origin:'http://example.test'}})).status,404);
 assert.equal((await fetch(origin+'/')).status,404);
 await p.goto(station.url);await p.locator('button.main').click();
 await p.locator('svg.qr').waitFor();
 await p.screenshot({path:dir+'host.jpg'});
 const link=await p.locator('code').textContent();
 assert(link.startsWith('http://127.0.0.1:'));
 if(!process.argv.includes('--skip-decoder')){
  const img=dir+'generated.png';
  await p.locator('svg.qr').screenshot({path:img});
  const decoded=execFileSync('python',['-c','import sys,cv2;print(cv2.QRCodeDetector().detectAndDecode(cv2.imread(sys.argv[1]))[0])',img],{encoding:'utf8'}).trim();
  assert.equal(decoded,link);
 }
 for(const page of ['other','save','../full','second?query'])assert.equal((await fetch(link+page)).status,404);
 assert.equal((await fetch(link+'second',{method:'POST'})).status,404);
 await m.goto(link);
 await m.screenshot({path:dir+'menu.jpg',quality:93});
 for(const name of ['second','full']){
  await m.locator('section>a[href="'+name+'"]').tap();
  await m.locator('.it-home').waitFor();
  await m.locator('.guide-trigger').tap();
  await m.getByRole('button',{name:'直接進屋'}).tap();
  await m.locator('.scene-port').waitFor();
  await m.waitForTimeout(420);
  await m.screenshot({path:dir+name+'.jpg',quality:93});
  await m.goBack();await m.locator('a.main').waitFor();
 }
 await m.locator('details summary').tap();
 for(const tag of ['second','full']){
  const download=m.waitForEvent('download');
  await m.locator('a[download][href="'+tag+'"]').tap();
  const item=await download;
  assert.equal(item.suggestedFilename(),names[tag]);
  assert(readFileSync(await item.path()).equals(readFileSync((process.env.PORTABLE_GAME||'../handoff/preview')+'/'+names[tag])));
 }
 await m.locator('a.main').tap();
 await m.getByRole('button',{name:/繼續(?:旅程|試玩)/}).tap();
 await m.locator('.scene-port').waitFor();
 await p.getByRole('button',{name:/停止分享/}).click();
 await p.locator('button.main').waitFor();
 await assert.rejects(()=>fetch(link));
 for(const q of ['1/3','2/3','3/3','開始床邊問診'])await m.getByRole('button',{name:new RegExp(q)}).first().tap();
 await m.locator('.utterance').first().tap();
 await m.waitForTimeout(420);
 assert.deepEqual(errors,[]);
 const expiring=await desk(process.env.PORTABLE_GAME||'../handoff/preview',{adapters:[{label:'本機',address:'127.0.0.1',netmask:'255.0.0.0'}],port:0,idle:2200});
 try{
  await p.goto(expiring.url);await p.locator('button.main').click();await p.locator('code').waitFor();
  const old=await p.locator('code').textContent();assert.equal((await fetch(old)).status,200);
  await p.getByRole('alert').filter({hasText:'已到期'}).waitFor();
  await assert.rejects(()=>fetch(old));
  await p.locator('button.main').click();await p.locator('code').waitFor();
  const next=await p.locator('code').textContent();assert.notEqual(next,old);
  assert.equal((await fetch(next)).status,200);
 }finally{await expiring.stop()}
 console.log('Timeout and new link OK');
 console.log('QR verified. Both games open, byte-identical downloads, independent saves, shutdown and offline continuation OK');
}finally{await b.close();await station.stop()}
