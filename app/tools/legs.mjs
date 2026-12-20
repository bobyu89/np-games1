import {createServer} from 'vite';
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const vite=await createServer({configFile:false,server:{host:'127.0.0.1',port:5636}});
await vite.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const rec=process.argv.includes('--record');
try{
for(const [width,height] of [[480,900],[1088,612]]){
 const out='../handoff/preview/航程-v4/船頭航程-'+width+'.mp4';
 const ff=rec&&spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','25','-i','-','-i','public/voyage/arrival.mp3','-i','public/voyage/rain.mp3','-i','public/voyage/drizzle.mp3','-filter_complex','[1:a]asplit=2[s][c];[s]atrim=0:5.08,afade=t=out:st=4.7:d=0.38[a];[c]atrim=0:5.8,afade=t=out:st=5.4:d=0.4[b];[a][b][3:a][2:a]concat=n=4:v=0:a=1[m]','-map','0:v','-map','[m]','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','21','-maxrate','1590k','-bufsize','2800k','-c:a','aac','-movflags','+faststart',out],{stdio:['pipe','ignore','inherit']});
 for(let j=0;j<4;j++){
 const p=await browser.newPage({viewport:{width,height}});
 p.on('pageerror',e=>console.log(e.message.slice(0,300)));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,720))});
 await p.goto(vite.resolvedUrls.local[0]+'tools/gale.html?leg='+j);
 await p.waitForFunction(()=>window.renderGale,undefined,{timeout:9000});
 if(rec){
  await p.evaluate(label=>{const d=document.createElement('div');d.textContent=label;d.style.cssText='position:absolute;left:5%;top:5%;color:#fff2c9;padding:8px 16px;background:#10221fc9;border-left:2px solid #ebba65;font:19px serif;letter-spacing:2px';document.body.append(d)},['一　林秋　·　晴','二　簡晴　·　雲起','三　莫桐　·　細雨','四　獨眼蛾　·　雷雨'][j]);
  for(let i=0;i<([127,145,150,200][j]);i++){
   await p.evaluate(t=>window.renderGale(t),i/25);
   if(!ff.stdin.write(await p.screenshot({type:'jpeg',quality:92})))await once(ff.stdin,'drain');
  }
 }else{
  for(const [label,t] of [['start',.36],['leg',2.45],['end',[4.96,5.65,5.88,7.87][j]]]){
    await p.evaluate(t=>window.renderGale(t),t);await p.screenshot({path:tmpdir()+'/ithaca-clips/'+label+width+j+'.jpg',quality:92});
  }
 }
 await p.close();
 }
 if(ff){ff.stdin.end();const [exit]=await once(ff,'exit');if(exit)throw Error('ffmpeg')}
}
}finally{await browser.close();await vite.close()}
