import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
const base='../handoff/preview/',dir=tmpdir()+'/ithaca-clips/';
mkdirSync(dir,{recursive:true});
const rec=process.argv.includes('--record'),browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
for(let [width,height] of rec?[[1152,720],[540,984]]:[[1024,640],[400,790]]){
 const p=await browser.newPage({viewport:{width,height}});
 p.on('pageerror',e=>console.log(e.message.slice(0,150)));
 await p.goto(pathToFileURL(base+'歸航記-鐘聲之前.html').href);
 const hit=name=>p.getByRole('button',{name}).first().click();
 await p.clock.install({time:new Date('2026-12-16T04:00Z')});await p.clock.pauseAt(new Date('2026-12-16T04:01Z'));
 await hit('開始試玩');await p.waitForSelector('.manuscript canvas[data-elapsed]');await p.clock.runFor(35);await p.mouse.move(0,0);
 if(!rec){
  let last=0;
  for(let i of [0,.75,1.4,4.2,10,16.6,20.3]){
   await p.clock.runFor(Math.round((i-last)*1000));last=i;
   await p.screenshot({path:dir+width+'page'+i+'.jpg',quality:94})
  }
 }else{
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','25','-i','-','-i','public/voyage/chapter.mp3','-i','public/voyage/arrival.mp3','-filter_complex','[1:a]apad=whole_dur=20.6[a];[a][2:a]concat=n=2:v=0:a=1[m]','-map','0:v','-map','[m]','-c:v','libx264','-preset','fast','-crf','21','-maxrate','2350k','-bufsize','3600k','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',base+'航程-v3/歸航書頁-'+width+'.mp4'],{stdio:['pipe','ignore','inherit']});
  for(let i=0;i<825;i++){
   if(i===515){
    await hit('開船前往');
    for(let j=0;j<40;j++){await p.clock.runFor(32);await p.waitForTimeout(50);if(await p.locator('#harbor3d[data-elapsed]').count())break}
    await p.mouse.move(0,0);
   }
   if(!ff.stdin.write(await p.screenshot({type:'jpeg',quality:95})))await once(ff.stdin,'drain');
   await p.clock.runFor(40);
  }
  ff.stdin.end();const [exit]=await once(ff,'exit');if(exit)throw Error('ffmpeg');
 }
 await p.close();
}
}finally{await browser.close()}
