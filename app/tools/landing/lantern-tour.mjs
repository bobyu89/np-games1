// A continuous game capture of all twelve landfalls. Each portrait belongs to
// an actual case. The tour uses a piano variation on the original quay theme.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {CASES} from '../../src/data/index.ts';
import {screenTake,takeArgs} from './screen-take.mjs';
import assert from 'node:assert/strict';

const dir=tmpdir()+'/ithaca-clips/island/tour/';
const url=pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href;
const movie='../handoff/preview/歸航記-07-十二島巡診.mp4';
const ids=['c01d','c02a','c03b','c04d','c05a','c06b','c07a','c08b','c09a','c10c','c11a','c12d'];
mkdirSync(dir,{recursive:true});
if(!process.argv.includes('--export')){
 const b=await chromium.launch({channel:'chrome',args:takeArgs});
 let take;
 try{
  const p=await b.newPage({offline:true,viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  p.setDefaultTimeout(6500);
  const errors=[];
  p.on('console',e=>{if(e.type()==='error'||e.text().includes('GL_INVALID'))errors.push(e.text().slice(0,140))});
  p.on('requestfailed',e=>errors.push(e.url().slice(0,80)));
  p.on('pageerror',e=>errors.push(e.message.slice(0,115)));
  const wait=ms=>p.waitForTimeout(ms),tap=name=>p.getByRole('button',{name}).first().tap();
  const times=[];
  await p.goto(url);await tap(/自由巡診/);
  await p.locator('.chart-isle').first().waitFor();await wait(480);
  take=await screenTake(p,dir);
  const start=Date.now();
  await wait(750);
  for(const [i,id] of ids.entries()){
   const c=CASES.find(v=>v.id===id);
   const index=p.locator('.chart-isle').nth(i);
   const title=(await index.getAttribute('aria-label')).split(' · ')[1];
   assert(title);
   times.push({id,title,sec:i?(Date.now()-start)/1000:0});
   await index.tap();await wait(920);
   assert.equal(await index.getAttribute('aria-pressed'),'true');
   await p.locator('[data-slot='+id+']').tap();
   await p.locator('.arrival-plate img').evaluate(im=>im.decode());
   assert.equal(await p.locator('.arrival-post h1').innerText(),title);
   await wait(1650);
   await tap(/走進診間/);await p.locator('.set-entry canvas[data-lit=true]').waitFor();
   assert.equal(await p.locator('.set-entry').getAttribute('data-actor'),c.patient.look);
   assert.equal(await p.locator('.set-entry').getAttribute('data-region'),c.shadow.look);
   await wait(1100);
   for(let q=1;q<=3;q++){await tap(new RegExp(q+'/3'));await wait(q===1?2020:460)}
   await tap(/開始床邊/);
   await p.locator('.set-talk canvas[data-lit=true]').waitFor();await wait(700);
   await p.locator('.utterance').first().tap();
   await p.locator('.set-talk .cast-patient[data-actor='+c.patient.look+']').waitFor();
   await wait(2310);
   assert.ok((await p.locator('.spoken').innerText()).includes(c.patient.name));
   await tap(/海圖/);await wait(250);
   console.log(id,title,c.patient.name);
  }
  await wait(1740);
  await take.stop();
  assert.equal(await p.evaluate(()=>localStorage.getItem('ithaca.gangway.c01a.v1')),null);
  assert.deepEqual(errors,[]);
  writeFileSync(dir+'route.json',JSON.stringify(times,null,2));
 }finally{try{await take?.stop()}finally{await b.close()}}
}
const {seconds}=JSON.parse(readFileSync(dir+'frames.json'));
const segments=JSON.parse(readFileSync(dir+'route.json'));
const metadata=[';FFMETADATA1','title=歸航記｜十二島巡診'];
for(const [i,{title,sec}] of segments.entries()){
 metadata.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(sec*1000),
  'END='+Math.round((segments[i+1]?.sec??seconds)*1000),'title='+title);
}
writeFileSync(dir+'tour.txt',metadata.join('\n')+'\n');
const structure=segments.map((_,i)=>[i,segments[i+1]?.sec??seconds]);
writeFileSync(dir+'structure.json',JSON.stringify(structure));
execFileSync('python',['tools/marina-soft/lantern-score.py',dir+'structure.json',dir+'ports.wav'],{stdio:'inherit'});
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
ff('-i',dir+'source.mp4','-i',dir+'ports.wav','-f','ffmetadata','-i',dir+'tour.txt',
 '-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2',
 '-af','volume=1.06,alimiter=limit=.82:level=false:latency=1,apad',
 '-vf','scale=390:844:flags=lanczos,setsar=1','-c:v','libx264','-crf','19','-preset','slow',
 '-maxrate',Math.round(Math.min(470,60500/seconds-94))+'k','-bufsize','660k','-g','60','-pix_fmt','yuv420p','-c:a','aac','-b:a','88k',
 '-t',String(seconds),'-movflags','+faststart',movie);
ff('-i',movie,'-xerror','-f','null','-');
ff('-i',movie,'-vf','fps='+(35.95/seconds)+',scale=138:-2,tile=6x6:padding=2','-frames:v','1','-q:v','2',dir+'tour.jpg');
console.log('Tour',segments.length,'locations',seconds,'seconds',statSync(movie).size,'bytes');
