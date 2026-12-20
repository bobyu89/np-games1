// Default is the small, standalone C02 edition. --pocket, --landing and --pwa
// resume a genuine v07 final ledger so the migration path is also exercised.
import {screenTake,takeArgs} from '../landing/screen-take.mjs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {adventure} from './adventure.mjs';
const {chromium,webkit,firefox}=process.env.PW_CORE?await import(pathToFileURL(process.env.PW_CORE).href):await import('playwright');
const flag=k=>process.argv.includes('--'+k);
const film=flag('film'),quick=!film&&flag('quick'),tries=flag('retry');
const mini=flag('mini'),pocket=flag('pocket')||mini,dev=flag('dev'),web=dev||flag('pwa');
const solo=!web&&!pocket&&!flag('landing');
const cpu=flag('cpu');
const browser=flag('webkit')?webkit:flag('firefox')?firefox:chromium;
const engine=browser===chromium?'':browser.name();
if(engine&&(cpu||film))throw Error('The capture and forced graphics flags require Chrome');
const prefix=(engine?engine+'-':'')+(cpu?'cpu-':'')+(web?(dev?'dev-':'pwa-'):mini?'mini-':pocket?'pocket-':solo?'':'hd-');
const root=tmpdir()+'/ithaca-clips/island/';
const dir=root+prefix+(film?'wind-film/':quick?'wind-quick/':'wind-review/');
mkdirSync(dir,{recursive:true});
const key=web?'mist-guild.ithaca.preview.1':solo?'ithaca.aeolia.sample.v1':'ithaca.gangway.c01a.v1';
const url=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-'+ (pocket?'隨身巡診':solo?'風的方向':'霧港公會')+'.html').href;
const b=engine?await browser.launch({executablePath:process.env['PW_'+engine.toUpperCase()]}):await chromium.launch({channel:'chrome',args:cpu?['--disable-webgl','--disable-webgpu']:film?takeArgs:['--enable-gpu']});
console.log(browser.name(),b.version(),dir);
const box=flag('wide')?{width:1320,height:750}:flag('small')?{width:320,height:568}:{width:390,height:844};
const p=await b.newPage({offline:!web&&!mini,viewport:box,isMobile:browser!==firefox,hasTouch:true,deviceScaleFactor:film?2:flag('wide')?1:1.5});
p.setDefaultTimeout(engine?15000:9600);
const faults=[];
let take;
const note=issue=>{console.error(issue);faults.push(issue)};
p.on('pageerror',e=>note(e.message.slice(0,230)));
p.on('requestfailed',r=>{if(/^(?:file|https?):/.test(r.url())&&!/ABORTED|cancel/i.test(r.failure()?.errorText??''))note([r.url().slice(0,170),r.failure()])});
p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: CONTEXT_LOST|航行已中止/.test(m.text()))note(m.text().slice(0,370))});
const tap=name=>p.getByRole('button',{name}).first().tap();
try{
 if(film)await (await import('../landing/sound-capture.mjs')).capture(p);
 if(mini)await (await import('./site-host.mjs')).installedPocket(p);
 else if(web)await (await import('../landing/offline-web.mjs')).installedGame(p,{dev});
 else await p.goto(url);
 await p.locator('.it-home').waitFor();
 if(!solo){
  const coast=readFileSync(root+'lantern-quick/ledger.json','utf8');
  await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,coast]);await p.reload();
  await tap(/二 埃俄利亞/);
 }
 const startAt=Number(process.env.WIND_START||0);
 if(startAt){
  const saved=readFileSync(root+'wind-quick/'+(startAt===3?'intro':startAt+'-port')+'.json','utf8');
  await p.evaluate(([k,v])=>localStorage.setItem(k+'.aeolia',v),[key,saved]);await p.reload();
  await tap(/繼續(?:旅程|試玩)/);
 }
 if(film){
  take=await screenTake(p,dir);
  const leader=await p.addStyleTag({content:'html:after{content:"";position:fixed;inset:0;z-index:2147483647;background:#00fe00}'});
  await p.waitForTimeout(1170);await p.evaluate(()=>window.recordScore());
  await leader.evaluate(el=>el.remove());
 }else await p.waitForTimeout(570);
 await adventure({p,key,dir,quick,film,engine,cpu,faults,solo,startAt,tries});
 if(film){
  const sound=p.evaluate(()=>window.endScore());
  await take.stop();const score=await sound;
  writeFileSync(dir+'score.webm',Buffer.from(score.split(',')[1],'base64'));await p.close();
 }
}catch(e){
 console.error((await p.locator('body').innerText()).slice(-630),faults);
 await p.screenshot({path:dir+'fail.jpg'});throw e;
}finally{try{await take?.stop()}finally{await b.close()}}
