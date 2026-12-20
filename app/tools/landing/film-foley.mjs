// Isolate the effects for the cut with a different piano performance.
// Use exactly the game's instruments and contact times in Web Audio. The
// full film stays untouched. Its isolated attack transients are the clock.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {contact,settle} from '../../src/ui/mothStage.js';

function impulse(file,expected){
 const lead=.145,start=expected-lead;
 const pcm=execFileSync('ffmpeg',['-v','error','-ss',start.toFixed(6),'-i',file,'-t','0.29',
  '-vn','-ac','1','-af','highpass=f=2550,highpass=f=2200','-ar','24000','-f','f32le','pipe:1']);
 const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.byteLength/4);
 const power=[];
 for(let i=0;i+120<=samples.length;i+=120){
  let sum=0;
  for(let x=i;x<i+120;x++)sum+=samples[x]**2;
  power.push(Math.sqrt(sum/120));
 }
 const top=Math.max(...power);
 // The third strike has two distinct attacks. Lock to the first.
 const peak=power.findIndex(v=>v>=top*.76);
 assert.ok(top>.012&&peak>=0,'No silk cue near '+expected);
 return start+peak*.005;
}

export async function printCocoon({dir,source,acts,starts,end,marks}){
 const instruments=await build({bundle:true,format:'iife',entryPoints:['src/ui/mothFoley.ts'],globalName:'effects',write:false,
  plugins:[{name:'isolated-mix',setup(b){
    b.onResolve({filter:/^\.\/sound\.ts$/},()=>({path:'sound',namespace:'score'}));
    b.onLoad({filter:/.*/,namespace:'score'},()=>({contents:
     'export const sound={on:true};export const gameAudio=()=>window.foley;'}));
  }}]});
 const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']});
 const rate=48000,fx=new Float32Array(Math.ceil(end*rate));
 const clips=acts.flatMap(([name,seq])=>seq.map(s=>({name,t:s[0],span:s[1]})));
 const centers=[];
 try{
  const tab=await browser.newPage({offline:true});
  await tab.addScriptTag({content:instruments.outputFiles[0].text});
  for(const [i,mark] of ['wings','solved10','solved12','solved14'].entries()){
   const k=clips.findIndex(c=>c.name==='storm'&&c.t<marks[mark]&&c.t+c.span>marks[mark]);
   assert.notEqual(k,-1);
   const hit=impulse(source,marks[mark]+contact[i]);
   const cut=clips[k];
   const offset=starts[k]+hit-cut.t-contact[i];
   const finish=starts[k+1]??end;
   assert.ok(offset>=starts[k]&&offset+contact[i]<finish,mark);
   // Render the short effect into memory. A fixed seed gives identical fibre
   // texture on successive exports while leaving the game free to vary it.
   const bytes=await tab.evaluate(async({i,rate,length,t})=>{
    const ctx=window.foley=new OfflineAudioContext(1,Math.ceil(rate*length),rate);
    let seed=73186+i;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    window.effects.playCocoon(i,t);
    const pcm=(await ctx.startRendering()).getChannelData(0);
    const data=new Uint8Array(pcm.buffer);
    let raw='';
    for(let j=0;j<data.length;j+=24576)raw+=String.fromCharCode(...data.subarray(j,j+24576));
    return btoa(raw);
   },{i,rate,length:settle[i]+.12,t:contact[i]});
   const data=Buffer.from(bytes,'base64'),samples=new Float32Array(data.buffer,data.byteOffset,data.length/4);
   const first=Math.round(offset*rate),len=Math.min(samples.length,Math.floor((finish-offset)*rate));
   const gain=i===0?1.01:.85;
   for(let n=0;n<len;n++)fx[first+n]+=gain*samples[n]*Math.min(1,(len-n)/(rate*.085));
   centers.push({cue:mark,source:+hit.toFixed(3),mix:+(offset+contact[i]).toFixed(3)});
  }
 }finally{await browser.close()}
 writeFileSync(dir+'wings.f32',new Uint8Array(fx.buffer));
 writeFileSync(dir+'impulses.json',JSON.stringify(centers,null,2));
 console.log('Contacts',centers);
}
