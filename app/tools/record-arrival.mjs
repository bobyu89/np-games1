// Run from app/ after node tools/ithaca.mjs. Pass --stills to inspect frames.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--use-angle=d3d11']});
const url=pathToFileURL('../handoff/preview/歸航記-鐘聲之前.html').href;
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
const dir=tmpdir()+'/ithaca-clips/';mkdirSync(dir,{recursive:true});
const rec=!process.argv.includes('--stills');
try{
for(let [width,height] of rec?[[480,900],[1120,630]]:[[400,800],[960,540]]){
const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
p.on('pageerror',e=>console.log(e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
p.setDefaultTimeout(8000);
await p.goto(url);
const hit=async (...items)=>{for(const name of items)await p.getByRole('button',{name}).first().click()};
await hit('開始試玩');
await p.clock.install({time:new Date('2026-12-16T04:00Z')});await p.clock.pauseAt(new Date('2026-12-16T04:01Z'));
await hit('開船前往');
for(let i=0;i<40;i++){
 await p.clock.runFor(40);await p.waitForTimeout(60);
 if(await p.locator('#harbor3d[data-elapsed]').count())break;
}
console.log(width,await p.locator('#harbor3d').getAttribute('data-elapsed'));
if(rec){
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','25','-i','-','-i','public/voyage/arrival.mp3','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','21','-maxrate','2900k','-bufsize','4800k','-c:a','aac','-movflags','+faststart','../handoff/preview/霧港-'+width+'.mp4'],{stdio:['pipe','ignore','inherit']});
 for(let i=0;i<320;i++){
  const buf=await p.screenshot({type:'jpeg',quality:94});
  if(!ff.stdin.write(buf))await once(ff.stdin,'drain');
  await p.clock.runFor(40);
 }
 ff.stdin.end();const [status]=await once(ff,'exit');if(status!==0)throw Error('ffmpeg export failed');
}
if(!rec){
let last=0;
for(let [i,t] of [0,2.4,4.4,4.89,5.16,5.7,6.8,8.7,10,11.3].entries()){
 await p.clock.runFor(Math.round((t-last)*1000));last=t;
 await p.screenshot({path:dir+width+'har'+i+'.jpg',quality:90});
}
await p.clock.runFor(800);
await hit('洗手','介紹與核對','說明流程','開始床邊問診','今天是哪裡不舒服');await p.mouse.move(0,0);
await p.waitForTimeout(600);await p.screenshot({path:dir+width+'small.jpg',quality:94});
}
await p.close();
}
}finally{await browser.close()}
