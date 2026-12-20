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
 await p.waitForTimeout(1200);
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-','-vf','scale=540:-2','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-maxrate','1600k','-bufsize','3200k','-movflags','+faststart',dir+'霧港公會-星圖推演.mp4'],{stdio:['pipe','ignore','inherit']});
 const actions=new Map([[20,/鑑別星圖/],[55,/血壓偏低/],[87,/^心因性/],[121,/^血管急症/],[159,/②/],[180,/^胸腔腫瘤/],[216,/上移心因性/],[252,/^1.*心因性/]]);
 try{
  for(let j=0;j<287;j++){
   if(actions.has(j))await tap(actions.get(j));
   if(j===153)await p.screenshot({path:dir+'霧港公會-鑑別星圖.png'});
   if(j===246)await p.screenshot({path:dir+'霧港公會-假設排序.png'});
   const buf=await p.screenshot({type:'jpeg',quality:94});
   if(!ff.stdin.write(buf))await once(ff.stdin,'drain');
  }
 }finally{ff.stdin.end();if((await once(ff,'exit'))[0])throw Error('encoding failed')}
}finally{await b.close()}
