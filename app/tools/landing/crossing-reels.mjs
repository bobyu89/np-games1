// Pre-render from the real Three.js cameras for phones lacking WebGL2.
// Each frame is drawn at its exact simulation time. No HUD, rescaling of
// still art, simulated input, screen capture, flashes or embedded audio.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';

const tmp=tmpdir()+'/ithaca-clips/island/camera-reels/';
const deliver='public/voyage/harbor/';
const small='tools/landing/reels/';
for(const d of [tmp,deliver,small])mkdirSync(d,{recursive:true});
const all=[['sun',23.43],['cloud',13],['rain',13],['return',10.6],['storm',8]];
const sizes=[['tall',450,900],['wide',800,450]];
const fps=24;
const file=k=>'data:image/'+(k.endsWith('.jpg')?'jpeg':'webp')+';base64,'+readFileSync('public/'+k).toString('base64');
const need=['voyage/lantern/gate.webp','voyage/lantern/room-lin.webp','voyage/quay.webp','voyage/night.webp'];
const source={isleMaps:['rough_wood','marble_cliff_02'].map(n=>file('voyage/harbor/'+n+'.jpg')),
 paintURL:file('voyage/harbor/morning.webp'),ithacaImages:Object.fromEntries(need.map(n=>[n,file(n)]))};
const code=await build({bundle:true,minify:true,write:false,format:'esm',target:'es2022',stdin:{resolveDir:process.cwd(),contents:`
import {draw} from './tools/marina-soft/scene.js';
import {walk} from './tools/landing/walk.js';
import {crossing} from './src/ui/crossing.js';
const view=document.getElementById('landing-camera');
const other=document.getElementById('squall');
const storm=await crossing(other,k=>window.ithacaImages[k],3,false,false);
const buffer=document.createElement('canvas'),ctx=buffer.getContext('2d');
window.setup=(w,h)=>{
 buffer.width=w;buffer.height=h;
 walk(1,w,h);draw(1,w,h);storm.draw(1,w,h);
};
window.frame=(leg,t)=>{
 const {width:w,height:h}=buffer;
 let picture=view,opacity=1;
 if(leg===4){storm.draw(t,w,h);picture=other}
 else if(leg===0&&t>=13)opacity=walk(t-13,w,h).fadeIn;
 else{
  draw(t,w,h,0,0,false,null,leg);
  if(!leg){const u=Math.max(0,Math.min(1,(13-t)/.43));opacity=u*u*(3-2*u)}
 }
 ctx.globalAlpha=1;ctx.fillStyle='#081c21';ctx.fillRect(0,0,w,h);
 ctx.globalAlpha=opacity;ctx.drawImage(picture,0,0,w,h);
 return buffer.toDataURL('image/jpeg',.958).split(',')[1];
};
`}});
writeFileSync(tmp+'reel.html','<!doctype html><meta charset=utf-8><canvas id="landing-camera"></canvas><canvas id="squall"></canvas><script>Object.assign(window,'+JSON.stringify(source)+')</script><script type="module">'+code.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>');
const encode=process.argv.includes('--encode');
const draft=process.argv.includes('--draft'),stormOnly=process.argv.includes('--storm');
const browser=encode?null:await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const errors=[];
const ff=args=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
let packed=0,full=0;
try{
 for(const [format,w,h] of sizes){
  const p=await browser?.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,offline:true});
  if(p){
   p.on('pageerror',err=>{console.error(err.message.slice(0,100));errors.push(err.message.slice(0,130))});
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))});
   await p.goto(pathToFileURL(tmp+'reel.html').href);
   await p.waitForFunction(()=>!!window.setup,undefined,{timeout:14000});
   await p.evaluate(([w,h])=>window.setup(w,h),[w,h]);await p.waitForTimeout(800);
  }
  for(const [leg,[name,duration]] of all.entries()){
   if(stormOnly&&name!=='storm')continue;
   const id=name+'-'+format,master=tmp+id+'-raw.mp4';
   if(draft){
    const moments=leg===4?[.29,1.97,3.68,4.92,6.1,7.61]:[.5,2,4,6,8,9.7];
    for(const t of moments){
     const image=await p.evaluate(([k,t])=>window.frame(k,t),[leg,t]);
     writeFileSync(tmp+id+'-'+t+'.jpg',Buffer.from(image,'base64'));
    }
    continue;
   }
   const total=Math.round(duration*fps);
   if(p){
    const proc=spawn('ffmpeg',['-v','error','-y','-nostdin','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
     '-vf','scale=iw:ih:in_range=full:out_range=tv,format=yuv420p,setsar=1','-c:v','libx264','-crf','14','-preset','veryfast','-threads','4',master],{windowsHide:true,stdio:['pipe','ignore','inherit']});
    const done=once(proc,'close');
    try{
     for(let s=0;s<total;s+=6){
      const frames=await p.evaluate(({s,leg,fps,n})=>Array.from({length:n},(_,j)=>window.frame(leg,(s+j)/fps)),{s,leg,fps,n:Math.min(6,total-s)});
      for(const bytes of frames)if(!proc.stdin.write(Buffer.from(bytes,'base64')))await once(proc.stdin,'drain');
     }
    }finally{proc.stdin.end()}
    assert.equal((await done)[0],0);
   }
   for(const lite of [true,false]){
    // The downpour and moving crests need extra headroom in the pocket cut.
    const limit=lite?(name==='storm'?171:114):399;
    const width=format==='tall'?(lite?248:384):(lite?448:704);
    const out=(lite?small:deliver)+id+'.mp4';
    const rate=lite?20:fps;
    ff(['-i',master,'-vf','fps='+rate+',scale='+width+':-2:flags=lanczos,setsar=1','-c:v','libx264',
      '-pix_fmt','yuv420p','-crf',lite?'24':'20','-maxrate',limit+'k','-bufsize',Math.round(1.45*limit)+'k','-g',String(rate),
      '-preset','slow','-movflags','+faststart','-an',out]);
    const size=statSync(out).size;
    if(lite)packed+=size;else full+=size;
    ff(['-i',out,'-vf','fps='+5.9/duration+',scale='+(format==='tall'?'156':'254')+':-2,tile=6x1:padding=1','-frames:v','1','-q:v','2',tmp+id+(lite?'-small':'')+'.jpg']);
   }
   console.log(id,total,packed,full);
  }
  await p?.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser?.close()}
console.log('total',full,packed);
