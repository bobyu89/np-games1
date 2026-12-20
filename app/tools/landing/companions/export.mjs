// Portable art book. Keep it separate from the campaign, saves and exam logic.
import {readFileSync,writeFileSync,statSync,existsSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {ink} from '../lettering.mjs';
import {webp} from '../../moth/assets.mjs';
import {islands} from '../../../../prototypes/atlas/islands.mjs';
import {home} from './notes.js';

const dir='tools/landing/companions/',raw='../assets/companions/';
const cache=tmpdir()+'/ithaca-clips/island/crew/source/';
mkdirSync(cache,{recursive:true});
const images={};
function use(id,path,w,q){
 const sum=createHash('sha256').update(readFileSync(path)).update(' '+w+' '+q).digest('hex');
 const temp=cache+sum+'.txt';
 if(!existsSync(temp))writeFileSync(temp,webp(path,w,q));
 images[id]=readFileSync(temp,'utf8');
}
const chart=islands.map(({key,no,island,lair,gift,boss,quiet,enter})=>{
 assert(home[key]);
 for(let step=0;step<2;step++)use(key+step,'../prototypes/atlas/art/'+key+'-'+step+'.webp',1024,78);
 return {key,no,island,lair,gift,boss,quiet,enter};
});
const manifest=JSON.parse(readFileSync(raw+'prompts.json'));
for(const [key,info] of Object.entries(manifest)){
 for(const ref of info.referenced_image_paths)assert(existsSync('../'+ref),ref);
 const sprite=info.transparent_background;
 use(key,raw+key+'.png',sprite?864:1250,sprite?82:78);
}
use('moth','../assets/lantern/friend.png',930,83);
use('lamp','../assets/lantern/lantern.png',366,84);
for(const {key} of chart)assert(images[key]&&images[home[key].scene],key);
const code=await build({entryPoints:[dir+'album.js'],format:'iife',minify:true,write:false,bundle:true,target:'es2020'});
const text=file=>readFileSync(dir+file,'utf8');
const {font,license}=await ink(['index.html','style.css','album.js','notes.js'].map(text).join('')+JSON.stringify(chart));
const setup=JSON.stringify({chart,images}).replaceAll('<','\\u003c');
const doc=text('index.html')
 .replace('<!--LICENSE-->',()=>'<!--'+license+'-->')
 .replace('/*CSS*/',()=>font+'\n'+text('style.css'))
 .replace('/*JS*/',()=>'const storyBook='+setup+';\n'+code.outputFiles[0].text.replaceAll('</script','<\\/script'));
const out='../handoff/preview/歸航記-07-船伴圖鑑.html';
writeFileSync(out,doc);
console.log('12 lairs and 12 companions,',Object.keys(images).length,'images,',statSync(out).size,'bytes');
