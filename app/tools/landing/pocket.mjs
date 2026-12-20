// Reuse the same atlas, model geometry, WebGL scene, code, score and local
// storage contract. Only the pixel density and on-disk representation change.
import {build} from 'esbuild';
import {webp} from '../moth/assets.mjs';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';

const cache='node_modules/.cache/mist-pocket/';
const compress=value=>gzipSync(value,{level:9}).toString('base64');
function image(path,width,q){
 const hash=createHash('sha256').update(readFileSync(path)).update(width+'-'+q).digest('hex');
 const f=cache+hash+'.uri';
 if(!existsSync(f))writeFileSync(f,webp(path,width,q));
 return readFileSync(f,'utf8');
}
function music(uri){
 const hash=createHash('sha256').update(uri).update('piano-mono-64').digest('hex');
 const f=cache+hash+'.uri';
 if(!existsSync(f)){
  const binary=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-ar','32000','-ac','1','-codec:a','libmp3lame','-b:a','64k','-f','mp3','pipe:1'],{input:Buffer.from(uri.split(',')[1],'base64')});
  writeFileSync(f,'data:audio/mpeg;base64,'+binary.toString('base64'));
 }
 return readFileSync(f,'utf8');
}
export async function pocket(assets,images,code,atlas,css){
 mkdirSync(cache,{recursive:true});
 if(assets.soundURL)assets.soundURL=music(assets.soundURL);
 assets.paintURL=image('tools/painted/original.png',1152,77);
 assets.isleMaps=['rough_wood','marble_cliff_02'].map(name=>image('tools/sunrise/'+name+'_Diffuse.jpg',768,78));
 const small={attendant:554,cot:362,weave:480,washstand:202,lin:504,jian:504,tong:504,pillow:504,spinner:466,yian:466,desk:716,
  tiles:482,'other-tiles':660,friend:535,lantern:265,gate:664};
 for(const key of Object.keys(images)){
  if(key.endsWith('.mp3'))images[key]=music(images[key]);
  // Wing roots and lashes are small enough to be visible only a few
  // pixels at a time. Keep the 701 x 512 painting in the phone build.
  if(!key.endsWith('.webp')||key==='art/live/shadow-moth.webp')continue;
  const name=key.split('/').at(-1).split('.')[0];
  let path='public/'+key,w=826,q=69;
  if(key==='voyage/beacon.webp'){w=224;q=82}
  else if(key.startsWith('voyage/aeolia/')){
   if(name==='bellows')continue;
   path='../assets/'+(['frog','props','railDay'].includes(name)?'companions':'aeolia')+'/'+name+'.png';
   const profile={frog:[770,84],props:[716,78],railDay:[910,74],burro:[515,81],'west-wind':[564,80],
    'room-zhang':[787,70],'room-pu':[787,70],zephyr:[1100,71],dais:[1170,77],cumulus:[973,77],highland:[984,74]};
   [w,q]=profile[name];
  }else if(key.startsWith('voyage/lantern/')){
   path='../assets/lantern/'+name+'.png';
   w=small[name]??(name.startsWith('isles-')?611:name.startsWith('room-')?768:850);
   q=small[name]?78:66;
   // The practice rooms sit behind the figures even on the large question card.
   if(name.startsWith('room-')&&!['room-lin','room-jian','room-tong'].includes(name)){
    w=name==='room-frog'?795:606;q=name==='room-frog'?71:61;
   }
  }else if(key.startsWith('voyage/cast/')){
   if(['song','zhang','pu','yang'].includes(name)){w=415;q=81}else{w=300;q=70}
  }else if(key.startsWith('art/live/')){
   w=name.startsWith('hero-')?222:name.startsWith('shadow-')?326:name.endsWith('-b')?212:255;
  }else if(key.startsWith('voyage/frames/')){
   if(['T','V2'].includes(name))path='../handoff/references/'+name+'.png';
   if(['T','V2'].includes(name)){w=930;q=72}else{w=620;q=56}
  }else if(atlas.some(a=>a.key+'-0'===name)||name==='moth-1'){
   path='../prototypes/atlas/art/'+name+'.webp';w=659;q=63;
  }else if(name.startsWith('journal')){
   w=name.endsWith('tall')?720:1088;q=74;
  }else if(name==='sea'||name==='quay'){w=name==='quay'?496:686;q=60}
  images[key]=image(path,w,q);
 }
 const model=compress(images['voyage/balance.glb']);
 delete images['voyage/balance.glb'];
 const helper=await build({stdin:{contents:`
  import {gunzipSync} from 'three/addons/libs/fflate.module.js';
  function unpack(value){
   const raw=atob(value),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return new TextDecoder().decode(gunzipSync(bytes));
  }
  window.ithacaImages['voyage/balance.glb']=unpack('__BALANCE__');
  document.getElementById("pressed").textContent=unpack("__SHEETS__");
  const adventure=document.createElement('script');
  adventure.type='module';
  adventure.textContent=unpack('__GAME__');
  document.body.append(adventure);
  adventure.remove();
 `,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',minify:true});
 const boot=helper.outputFiles[0].text;
 if(!boot.includes('__SHEETS__')||!boot.includes('__BALANCE__')||!boot.includes('__GAME__'))throw Error('Missing compressed asset slot');
 return boot.replace('__BALANCE__',model).replace('__SHEETS__',compress(css)).replace('__GAME__',compress(code));
}
