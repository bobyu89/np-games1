import {createServer} from 'vite';
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const vite=await createServer({configFile:false,server:{host:'127.0.0.1',port:5635}});
await vite.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 const p=await browser.newPage({viewport:{width:1152,height:648}});
 p.on('pageerror',e=>console.log(e.message.slice(0,300)));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,720))});
 await p.goto(vite.resolvedUrls.local[0]+'tools/gale.html');
 await p.waitForFunction(()=>window.renderGale,undefined,{timeout:9000});
 if(process.argv.includes('--record')){
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','25','-i','-','-i','tools/rain.mp3','-c:v','libx264','-preset','fast','-crf','21','-maxrate','3500k','-bufsize','4500k','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','../handoff/preview/雷雨視角-v2.mp4'],{stdio:['pipe','ignore','inherit']});
  for(let i=0;i<200;i++){
   await p.evaluate(t=>window.renderGale(t),i/25);
   if(!ff.stdin.write(await p.screenshot({type:'jpeg',quality:94})))await once(ff.stdin,'drain');
  }
  ff.stdin.end();const [exit]=await once(ff,'exit');if(exit)throw Error('ffmpeg');
 }else for(const t of [0,1.85,3.5,5.36,7]){
  await p.evaluate(t=>window.renderGale(t),t);await p.screenshot({path:tmpdir()+'/ithaca-clips/gale'+t+'.jpg',quality:90});
 }
}finally{await browser.close();await vite.close()}
