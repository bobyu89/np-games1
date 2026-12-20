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
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','20','-i','-','-vf','scale=540:-2','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-maxrate','1600k','-bufsize','3200k','-movflags','+faststart',dir+'霧港公會-自由推演.mp4'],{stdio:['pipe','ignore','inherit']});
 const actions=new Map([[15,/鑑別星圖/],[50,/血壓偏低/],[92,/點星/],[115,/主訴/],[164,/點星/],[203,/對照題庫/],[233,/血壓偏低/],[262,/^心因性/],[293,/^血管急症/]]);
 try{
  for(let j=0;j<330;j++){
   if(actions.has(j))await tap(actions.get(j));
   if(j>=66&&j<=76&&j%5===1)await p.locator('.recall-log input').fill('ACS'.slice(0,1+(j-66)/5));
   if(j>=131&&j<=151&&(j-131)%4===0)await p.locator('.recall-log input').fill('主動脈剝離'.slice(0,1+(j-131)/4));
   if(j===44)await p.screenshot({path:dir+'霧港公會-空白星圖.png'});
   if(j===197)await p.screenshot({path:dir+'霧港公會-自由推演.png'});
   const buf=await p.screenshot({type:'jpeg',quality:94});
   if(!ff.stdin.write(buf))await once(ff.stdin,'drain');
  }
 }finally{ff.stdin.end();if((await once(ff,'exit'))[0])throw Error('encoding failed')}
}finally{await b.close()}
