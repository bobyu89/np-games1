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
 for(const action of [/今天是哪裡/,/身體評估/,/量生命/,/取得同意/,/整體外觀/])await tap(action);
 for(const action of [/鑑別星圖/,/思考提示/,/看評分方向/,/血壓偏低/,/^心因性/,/^血管急症/])await tap(action);
 await p.waitForTimeout(850);
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-','-vf','scale=540:-2','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-maxrate','1600k','-bufsize','3200k','-movflags','+faststart',dir+'霧港公會-WebGPU天秤.mp4'],{stdio:['pipe','ignore','inherit']});
 const actions=new Map([[17,/證據天秤/],[44,/查來源/],[85,/左秤盤/],[122,/查來源/],[166,/右秤盤/],[202,/查來源/],[240,/尚難判斷/],[274,/復原/],[302,/問題摘要/]]);
 try{
  for(let j=0;j<348;j++){
   if(actions.has(j))await tap(actions.get(j));
   if(j===17)await p.locator('canvas[data-ready=yes][data-backend=webgpu]').waitFor();
   if(j===156)await p.screenshot({path:dir+'霧港公會-WebGPU天秤.png'});
   if(j===338)await p.screenshot({path:dir+'霧港公會-WebGPU天秤摘要.png'});
   const buf=await p.screenshot({type:'jpeg',quality:94});
   if(!ff.stdin.write(buf))await once(ff.stdin,'drain');
  }
 }finally{ff.stdin.end();if((await once(ff,'exit'))[0])throw Error('encoding failed')}
}finally{await b.close()}
