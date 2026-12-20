import {createServer} from 'vite';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
const dir='../handoff/preview/港城晨市鋼琴版/';
import {mkdirSync} from 'node:fs';
mkdirSync(dir,{recursive:true});
mkdirSync(tmpdir()+'/ithaca-clips',{recursive:true});
const vite=await createServer({configFile:false,server:{host:'127.0.0.1',port:5693},optimizeDeps:{include:['three','three/examples/jsm/objects/Water.js','three/examples/jsm/loaders/GLTFLoader.js','three/examples/jsm/geometries/RoundedBoxGeometry.js','three/examples/jsm/utils/BufferGeometryUtils.js']}});
await vite.listen();
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const air=process.argv.includes('--air');
const record=process.argv.includes('--record');
try{
 const p=await browser.newPage();
 p.on('pageerror',e=>{process.exitCode=1;console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error'){process.exitCode=1;console.error(m.text().slice(-950))}});
 await p.goto(vite.resolvedUrls.local[0]+'tools/marina-soft/index.html?capture'+(air?'&air':''));
 await p.waitForFunction(()=>window.renderGale,undefined,{timeout:18000});
 for(const [width,height] of (record?(air?[[960,540]]:[[540,960],[1280,720]]):[[848,478],[360,680]])){
  await p.setViewportSize({width,height});
  const ff=record&&spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','25','-i','-','-i','tools/marina-soft/piano.mp3','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-maxrate',width>600?'3300k':'1750k','-bufsize','3800k','-c:a','aac','-movflags','+faststart',dir+'港城晨市鋼琴版-'+width+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const times=record?Array.from({length:325},(_,i)=>i/25):[0,3,6,9,13];
  for(const t of times){
   await p.evaluate(t=>window.renderGale(t),t);
   const jpg=await p.screenshot({type:'jpeg',quality:94,...(!record?{path:tmpdir()+'/ithaca-clips/p'+width+'_'+t+'.jpg'}:{})});
   if(ff&&!ff.stdin.write(jpg))await once(ff.stdin,'drain');
  }
  if(ff){ff.stdin.end();if((await once(ff,'exit'))[0])throw Error('encode')}
 }
}finally{await browser.close();await vite.close()}
