// Deterministic frames from the same scene functions as play. Run the Vite
// development server first, or set WIND_SERVER to its loopback address.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {mkdirSync,writeFileSync} from 'node:fs';
const arg=k=>process.argv.includes('--'+k),cpu=arg('cpu'),wide=arg('wide');
const addr=process.env.WIND_SERVER||'http://127.0.0.1:3178';
const dir=tmpdir()+'/ithaca-clips/island/wind-proofs/'+(cpu?'cpu-':'')+(wide?'wide':'phone')+'/';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:cpu?['--disable-webgl','--disable-webgpu']:['--enable-gpu']});
const p=await b.newPage();
const errors=[];
p.on('pageerror',e=>errors.push(e.message.slice(0,320)));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,512))});
p.on('requestfailed',r=>errors.push(r.url().slice(0,140)));
const w=wide?1280:660,h=wide?720:1428;
try{
 await p.route('**/studio-swatch',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><canvas width="'+w+'" height="'+h+'"></canvas>'}));
 await p.goto(addr+'/studio-swatch');
 if(!arg('boss'))for(const leg of [...(process.env.WIND_LEGS||'01234')].map(Number)){
  const stats=await p.evaluate(async leg=>{
   const {prepare}=await import('/src/ui/wind/windJourney.js');
   const display=document.querySelector('canvas'),art=['aeolia/zephyr','aeolia/highland','aeolia/cumulus','aeolia/cumulus','lantern/home'][leg];
   const t=performance.now();
   window.show=await prepare(display,leg,'voyage/'+art+'.webp',true,new AbortController().signal);
   return [display.dataset.mode,Math.round(performance.now()-t)];
  },leg);
  const len=[12.6,10.8,10.5,10.5,11.8][leg];
  for(const u of [.05,.29,.54,.77,.941]){
    const data=await p.evaluate(([u,len])=>{
     const display=document.querySelector('canvas');
     window.show.draw(u*len,len,display.width,display.height);
     return display.toDataURL('image/jpeg',.96).split(',')[1];
    },[u,len]);
    writeFileSync(dir+'leg'+leg+'-'+Math.floor(u*100)+'.jpg',Buffer.from(data,'base64'));
  }
  await p.evaluate(()=>window.show.dispose());console.log(leg,...stats);
 }
 if(arg('boss')){
  await p.evaluate(async()=>{
    const {theatre}=await import('/src/ui/wind/arena.js');
    const keys=['cumulus','dais','frog','bellows','props','railDay'],images={};
    for(const key of keys){const img=new Image();img.src='voyage/aeolia/'+key+'.webp';await img.decode();images[key]=img}
    const view=document.querySelector('canvas');view.style='width:992px;height:558px';
    window.player=theatre(view,images);
  });
  for(const [tag,beats] of Object.entries({stair:[.3,4],dais:[1],arrival:[.48,1.01,1.23,1.78,2.37,2.82,3.4],awake:[1],first:[.58,.82,1.6],second:[.63,.89,1.9],third:[.78,1.1,1.59,2.21,2.93,3.8],aboard:[.4,1.64,2.72,4.1]})){
    for(const t of beats){
      const data=await p.evaluate(([cue,t])=>{
       const display=document.querySelector('canvas');
       window.player.draw(cue,t,17+t,['stair','dais','arrival','first','second','third'].indexOf(cue));
       return display.toDataURL('image/jpeg',.97).split(',')[1];
      },[tag,t]);
      writeFileSync(dir+tag+t+'.jpg',Buffer.from(data,'base64'));
    }
  }
  await p.evaluate(()=>window.player.dispose());
 }
 if(errors.length)throw Error(JSON.stringify(errors.slice(-4)));
 console.log('ok',dir);
}finally{await b.close()}
