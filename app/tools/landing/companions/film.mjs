// Record the released art book's own continuous playback. The chart's
// markings and timing remain in the MP4 as 12 named chapters.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {islands} from '../../../../prototypes/atlas/islands.mjs';
import {screenTake} from '../screen-take.mjs';
import assert from 'node:assert/strict';

const root='tools/landing/companions/',folder='../handoff/preview/歸航記-07-';
const file=folder+'十二船伴.mp4';
const dir=tmpdir()+'/ithaca-clips/island/crew/film/';
mkdirSync(dir,{recursive:true});
const data=k=>JSON.parse(readFileSync(dir+k+'.json','utf8'));
const put=(k,v)=>writeFileSync(dir+k+'.json',JSON.stringify(v,null,2));
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y',...args],{stdio:'inherit'});
if(!process.argv.includes('--encode')){
 const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
 let take;
 try{
  const p=await b.newPage({offline:true,hasTouch:true,deviceScaleFactor:1.5,viewport:{width:1056,height:724}});
  const issues=[];
  p.on('pageerror',e=>issues.push(e.message.slice(0,180)));
  p.on('console',e=>{if(e.type()==='error')issues.push(e.text().slice(0,200))});
  p.on('requestfailed',r=>issues.push(r.url().slice(0,70)));
  const tap=s=>p.locator(s).tap();
  p.setDefaultTimeout(9000);
  await p.goto(pathToFileURL(folder+'船伴圖鑑.html').href);
  await p.waitForSelector('#view[data-key=moth]');await p.evaluate(()=>document.fonts.ready);
  await tap('#sound');await tap('#expand');
  await p.waitForTimeout(2770);
  const check=()=>p.locator('#focusTools').evaluate(el=>+getComputedStyle(el).opacity);
  assert.equal(await check(),0);
  await p.evaluate(()=>{
   // Log DOM transitions by the epoch time returned by the capture device.
   const c=document.querySelector('#view');
   window.cutTimes=[];
   const stamp=()=>window.cutTimes.push({key:c.dataset.key,step:+c.dataset.step,wall:Date.now()/1000});
   const observer=new MutationObserver(stamp);
   observer.observe(c,{attributes:true,attributeFilter:['data-step']});
  });
  take=await screenTake(p,dir);
  await p.keyboard.press('a');
  for(let i=0;i<12;i++){
   const {key,boss}=islands[i];
   for(let step=0;step<3;step++){
    await p.waitForSelector('#view[data-key="'+key+'"][data-step="'+step+'"]');
    assert.equal(await check(),0);
   }
   console.log(i+1,boss,new Date().toISOString());
  }
  await p.waitForSelector('#run[aria-pressed=false]',{state:'attached'});
  await p.waitForTimeout(490);
  await take.stop();
  const info=data('frames');
  const times=await p.evaluate(()=>window.cutTimes);
  assert.equal(times.length,36);
  for(const [i,cut] of times.entries()){
   cut.at=i?cut.wall-info.first:0;
   cut.index=Math.floor(i/3);
   assert.equal(cut.key,islands[cut.index].key);assert.equal(cut.step,i%3);
   if(i)assert(cut.at-times[i-1].at>2.55);
   delete cut.wall;
  }
  assert.deepEqual(issues,[]);
  put('log',{seconds:info.seconds,times});
 }finally{try{await take?.stop()}finally{await b.close()}}
}
const log=data('log'),{times,seconds}=log;
// Sound is re-rendered on a sample clock, using the actual observed onsets.
// No system, microphone or desktop tracks are used.
if(!process.argv.includes('--remix')){
 const script=await build({entryPoints:[root+'sound.js'],format:'iife',globalName:'acoustics',bundle:true,write:false});
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({offline:true});
  await p.addScriptTag({content:script.outputFiles[0].text});
  await p.evaluate(async ({times,seconds})=>{
   const rate=44100,ctx=new OfflineAudioContext(1,Math.ceil(rate*seconds),rate);
   acoustics.wash(ctx,0,seconds);
   for(const {index,step,at} of times)acoustics.cue(ctx,index,step,at);
   const audio=await ctx.startRendering();
   window.raw=new Uint8Array(audio.getChannelData(0).buffer);
  },log);
  const chunks=[];
  for(let i=0;i<Math.ceil(seconds*44100)*4;i+=512*1024){
   const x=await p.evaluate(i=>{
    let str='';for(let k=i;k<i+524288;k+=8192)str+=String.fromCharCode(...window.raw.subarray(k,k+8192));
    return btoa(str);
   },i);
   chunks.push(Buffer.from(x,'base64'));
  }
  writeFileSync(dir+'foley.f32',Buffer.concat(chunks));
 }finally{await b.close()}
 execFileSync('python',[root+'watch.py',dir+'log.json',dir+'watch.wav'],{stdio:'inherit'});
}
const chapter=[';FFMETADATA1','title=歸航記｜十二船伴'];
for(let i=0;i<12;i++){
 const {boss,island}=islands[i];
 chapter.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(times[3*i].at*1000),
  'END='+Math.round((times[3*i+3]?.at??seconds)*1000),'title='+boss);
}
writeFileSync(dir+'watch.txt',chapter.join('\n')+'\n');
const mix='[1:a]volume=.81,apad[bed];[2:a]volume=1.4,pan=stereo|c0=c0|c1=c0[effects];'+
 '[effects][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.83:level=false:latency=1[sound]';
ff('-i',dir+'source.mp4','-i',dir+'watch.wav','-f','f32le','-ar','44100','-ac','1','-i',dir+'foley.f32',
 '-f','ffmetadata','-i',dir+'watch.txt','-filter_complex',mix,
 '-map','0:v','-map','[sound]','-map_metadata','3','-map_chapters','3',
 '-vf','scale=840:576:flags=lanczos,setsar=1','-c:v','libx264','-crf','18','-preset','slow',
 '-maxrate','399k','-bufsize','872k','-g','72','-pix_fmt','yuv420p','-c:a','aac','-b:a','82k','-t',String(seconds),'-movflags','+faststart',file);
ff('-xerror','-i',file,'-f','null','-');
ff('-i',file,'-vf','fps='+(35.95/seconds)+',scale=241:-2,tile=6x6:padding=2','-frames:v','1','-q:v','2',dir+'crew.jpg');
console.log(file,seconds,'s',statSync(file).size,'bytes');
