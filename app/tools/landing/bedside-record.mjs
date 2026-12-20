import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
const dir='../handoff/preview/';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try {
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,hasTouch:true,isMobile:true,offline:true});
 p.on('pageerror',e=>{process.exitCode=1;console.error(e.message.slice(-200))});
 p.setDefaultTimeout(6500);
 await p.goto(pathToFileURL(dir+'歸航記-霧港公會.html').href);
 const tap=name=>p.getByRole('button',{name}).first().tap();
 await p.locator('#inside').tap();
 for(let i=1;i<=3;i++)await tap(new RegExp(i+'/3'));
 await tap(/開始床邊問診/);
 await p.waitForFunction(()=>document.querySelector('.vista canvas')?.style.opacity==='1');
 await p.waitForTimeout(550);
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-','-vf','scale=540:-2','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-maxrate','1600k','-bufsize','3200k','-movflags','+faststart',dir+'霧港公會-床邊問診.mp4'],{stdio:['pipe','ignore','inherit']});
 const actions=new Map([[29,/今天是哪裡/],[83,/手記/],[121,/闔上/],[137,/問診手冊/],[184,/收起手冊/],[204,/什麼時候開始/]]);
 try{
  for(let j=0;j<285;j++){
   if(actions.has(j))await tap(actions.get(j));
   if(j===64)await p.screenshot({path:dir+'霧港公會-林秋問診.png'});
   if(j===263)await p.screenshot({path:dir+'霧港公會-線索判讀.png'});
   const buf=await p.screenshot({type:'jpeg',quality:94});
   if(!ff.stdin.write(buf))await once(ff.stdin,'drain');
  }
 }finally{ff.stdin.end();if((await once(ff,'exit'))[0])throw Error('encoding failed')}
}finally{await b.close()}
