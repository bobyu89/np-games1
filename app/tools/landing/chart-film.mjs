// Run voyage-qa.mjs 390 first to create an isolated playthrough, never read personal saves.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const folder=tmpdir()+'/ithaca-clips/chart/';
mkdirSync(folder,{recursive:true});
const url=pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href;
const key='ithaca.gangway.c01a.v1';
const won=readFileSync(folder+'../qa/qa-won.json','utf8');
assert.equal(JSON.parse(won).page,'won');
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const box={width:390,height:844};
const p=await b.newPage({viewport:box,deviceScaleFactor:1.5,offline:true,hasTouch:true,isMobile:true,recordVideo:{dir:folder,size:box}});
p.setDefaultTimeout(5000);
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,110)));
const wait=t=>p.waitForTimeout(t);
const tap=async(name,t=560)=>{await p.getByRole('button',{name}).first().tap();await wait(t)};
const first=async(sel,t=550,i=0)=>{await p.locator(sel).nth(i).tap();await wait(t)};
const shot=async name=>p.screenshot({path:folder+'view-'+name+'.jpg',quality:94});
const v=p.video();
const start=Date.now();
let trim=0;
try{
 await p.addInitScript(([key,data])=>localStorage.setItem(key,data),[key,won]);
 await p.goto(url);await tap(/繼續試玩/,400);
 trim=(Date.now()-start)/1000;
 await wait(1600);await tap(/提燈回港/,1850);
 if(JSON.parse(won).silk){await tap(/回到港口/,1200);await p.locator('#landing').waitFor({state:'hidden',timeout:23000})}
 const saved=await p.evaluate(k=>localStorage.getItem(k),key);
 await shot('return');
 await tap(/簡晴/,1120);await tap(/莫桐/,1250);
 await tap(/打開海圖/,1860);await shot('map');
 await tap(/體重減輕 ·/,1170);await tap(/發燒 ·/,1200);await tap(/腹痛 ·/,1580);
 await shot('chosen');
 await first('[data-slot=c03a]',1800);await shot('arrival');await tap(/走進診間/,1540);
 for(let i=1;i<=3;i++)await tap(new RegExp(i+'/3'),550);
 await tap(/開始床邊問診/,950);await first('.utterance',1240);await shot('ask');
 await tap(/身體評估/,680);await tap(/量生命/);await tap(/取得同意/);await first('[data-exam]',1150);
 await tap(/鑑別星圖/,750);
 for(const [i,idea] of ['膽道','腸胃'].entries()){
   await first('.proof-card',420,i);await p.getByLabel('我的診斷假設').fill(idea);
   await tap(/點星/,650);
 }
 await first('.moth-notebook summary',1270);await shot('friend');
 await tap(/對照題庫/,470);await first('.proof-card');await first('.sky-node',680);await first('.sky-node',1040,1);
 await tap(/證據天秤/,450);await p.locator('canvas[data-ready=yes]').waitFor({timeout:13000});
 await tap(/左秤盤/,1250);await tap(/問題摘要/,350);await first('.balance-summary button[aria-pressed]',480);
 await tap(/提交判斷/,680);await tap(/腹部超音波/,640);await tap(/現在/,1250);
 await tap(/海圖/,1120);await shot('resume');
 await first('[data-slot=c03a]',1400);
 assert.equal(await p.locator('.scene-plan').count(),1);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
 assert.deepEqual(errors,[]);
}finally{
 await p.close();await v.saveAs(folder+'new.webm');await v.delete();await b.close();
}
const dur=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',folder+'new.webm']))-trim;
execFileSync('ffmpeg',['-y','-v','error','-ss',String(trim),'-i',folder+'new.webm','-stream_loop','-1','-i','tools/marina-soft/piano.mp3',
 '-af','volume=0.55,afade=t=out:st='+(dur-1.4)+':d=1.35','-t',String(dur),'-c:v','libx264','-preset','slow','-crf','20',
 '-maxrate','850k','-bufsize','1700k','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart',
 '../handoff/preview/歸航記-03-回港與自由巡診.mp4']);
console.log('film passed',dur);
