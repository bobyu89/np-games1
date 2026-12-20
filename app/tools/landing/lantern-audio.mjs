// Listen only to the test game's audio graph. No operating system capture.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {writeFileSync,mkdirSync} from 'node:fs';
import {capture} from './sound-capture.mjs';
import assert from 'node:assert/strict';

const cpu=process.argv.includes('--cpu');
const web=process.argv.includes('--pwa');
const url=pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href;
const dir=tmpdir()+'/ithaca-clips/island/sound/';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:cpu?['--disable-webgl']:['--enable-gpu']});
const errors=[];
try{
 const p=await b.newPage({offline:!web,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>errors.push(e.message.slice(0,190)));
 await capture(p);
 if(web)await (await import('./offline-web.mjs')).installedGame(p);
 else await p.goto(url);
 const wait=ms=>p.waitForTimeout(ms);
 const tap=sel=>p.locator(sel).first().tap();
 const go=()=>tap('#from-quay');
 const at=t=>p.waitForFunction(t=>+document.getElementById('landing-camera').dataset.elapsed>=13+t,t,{timeout:16000});
 const level=async(name,ms)=>{
  const n=await p.evaluate(ms=>window.monitorScore(ms),ms);
  console.log(name,n.toFixed(5));return n;
 };
 const again=async label=>{
  await p.getByRole('button',{name:/首頁/}).first().tap();
   if(web)await p.getByRole('button',{name:label}).tap();
  await p.getByRole('button',{name:/重新開始/}).tap();
   if(!web)await p.getByRole('button',{name:label}).tap();
 };
 await p.locator('.it-home').waitFor();
 await p.evaluate(()=>window.recordScore());
 if(web)await tap('.guide-trigger');
 await go();await at(.9);
 assert(await level('stair',590)>.005);
 const visibility=hidden=>p.evaluate(v=>{
  Object.defineProperty(document,'hidden',{value:v,configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
 },hidden);
 await visibility(true);await wait(270);
 assert(await level('inactive',360)<.00005);
 await visibility(false);
 assert(await level('back',685)>.005);
 await tap('#walk-skip');await wait(410);
 assert(await level('skip',400)<.00005);
 await again(/關閉聲音/);
 await go();await at(.88);assert(await level('quiet',655)<.00005);
 await tap('#walk-skip');await again(/開啟聲音/);
 await go();await at(2);assert(await level('restart',710)>.005);
 await at(8.24);assert(await level('knock',830)>.027);
 await p.locator('#landing').waitFor({state:'hidden',timeout:6000});
 await wait(440);assert(await level('stopped',400)<.00005);
 await p.getByRole('button',{name:/洗手.*1\s*\/\s*3/}).tap();
 await wait(430);assert(await level('basin',760)>.003);
 await wait(740);assert(await level('dry',420)<.00005);
 const stream=await p.evaluate(()=>window.endScore());
 writeFileSync(dir+'guild.webm',Buffer.from(stream.split(',')[1],'base64'));
 assert.deepEqual(errors,[]);console.log('audio ok');
}finally{await b.close()}
