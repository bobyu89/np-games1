import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync} from 'node:fs';
const base='../handoff/preview/',folder=tmpdir()+'/ithaca-clips/';
mkdirSync(folder,{recursive:true});
const rec=process.argv.includes('--record');
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 for(const [width,height] of (rec?[[540,960],[1120,630]]:[[390,844],[848,478]])){
  const p=await b.newPage({viewport:{width,height},offline:true});
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>{process.exitCode=1;console.error(e.message.slice(-224))});
  p.on('console',m=>{if(m.type()==='error'){process.exitCode=1;console.log(m.text().slice(-190))}});
  await p.goto(pathToFileURL(base+'歸航記-霧港公會.html').href+'#record');
  await p.waitForFunction(()=>window.sampleWalk);
  const ff=rec&&spawn('ffmpeg',['-loglevel','error','-y','-framerate','25','-f','image2pipe','-i','-','-i','tools/marina-soft/piano.mp3','-c:a','aac','-b:a','160k','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-maxrate',width>600?'3100k':'1650k','-bufsize','3500k','-movflags','+faststart',base+'霧港公會-'+width+'.mp4'],{stdio:['pipe','ignore','inherit']});
  for(const t of rec?Array.from({length:325},(_,i)=>i/25):[1,3,5,8,9.5,10.9]){
   await p.evaluate(t=>window.sampleWalk(t),t);
   const shot=await p.screenshot({type:'jpeg',quality:94,...(!rec?{path:folder+'guild'+width+'_'+t+'.jpg'}:{})});
   if(ff&&!ff.stdin.write(shot))await once(ff.stdin,'drain');
  }
  if(ff){ff.stdin.end();if((await once(ff,'exit'))[0])throw Error('ffmpeg')}
  const buttons=()=>p.locator('#app button:visible').allTextContents();
  console.log(width,(await buttons()).join(' ').slice(0,220));
  if(!rec){
   for(let j=1;j<=3;j++)await p.getByRole('button',{name:new RegExp(j+'/3')}).first().click();
   await p.getByRole('button',{name:/開始床邊問診/}).click();
   await p.locator('.bedside').waitFor();await p.screenshot({path:folder+'ask'+width+'.jpg'});
   console.log((await buttons()).join(' ').slice(0,180));
  }
  await p.close();
 }
}finally{await b.close()}
