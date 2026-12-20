// A small, offline director's book. Reuse the shipping theater and its motion,
// with thinner image layers. No scoring code, storage or calls to a backend.
import {ink} from './lettering.mjs';
import {build} from 'esbuild';
import {webp} from '../moth/assets.mjs';
import {islands} from '../../../prototypes/atlas/islands.mjs';
import {CASES,FINALE_ID} from '../../src/data/index.ts';
import {readFileSync,readdirSync,statSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';

const source=tmpdir()+'/ithaca-clips/island/album/';
mkdirSync(source,{recursive:true});
const roster=CASES.filter(c=>c.id!==FINALE_ID);
const atlas=islands.map(({island,key,no,symptom,travel})=>({
 island,key,no,symptom,travel,cases:roster.filter(c=>c.shadow.look===key).map(c=>{
  const {name,job,look}=c.patient;
  return {name,look,job,wet:c.scene.endsWith('-rain'),quote:c.questions.find(q=>q.id==='q-concern')?.answer??c.questions.find(q=>q.id==='q-cc')?.answer};
 })
}));
const images={};
function add(key,w,quality,path='public/'+key){
 const id=createHash('sha256').update(readFileSync(path)).update(w+'-'+quality).digest('hex').slice(0,28);
 const file=source+id+'.txt';
 if(!existsSync(file))writeFileSync(file,webp(path,w,quality));
 images[key]=readFileSync(file,'utf8');
}
for(const file of readdirSync('public/voyage/lantern').filter(f=>f.endsWith('.webp'))){
 const id=file.split('.')[0];
 if(id==='gate')continue; // only used by the 3D approach
 const small={attendant:530,cot:358,weave:465,washstand:192,lin:471,jian:471,tong:471,pillow:490,spinner:450,yian:460,desk:630,tiles:455,'other-tiles':620,friend:512,lantern:236,gate:540};
 const w=small[id]??(id.startsWith('room-')?676:id.startsWith('isles-')?530:790);
 add('voyage/lantern/'+file,w,small[id]?75:64,'../assets/lantern/'+id+'.png');
}
for(const item of roster){
 if(!['lin','jian','tong'].includes(item.patient.look))add('voyage/cast/'+item.patient.look+'.webp',338,74);
}
add('day',798,66,'tools/painted/original.png');
for(const {key} of atlas)add(key,640,61,'../prototypes/atlas/art/'+key+'-0.webp');
const js=await build({entryPoints:['tools/landing/lantern-album.jsx'],format:'iife',
 bundle:true,jsx:'automatic',minify:true,write:false,loader:{'.css':'empty'},
 define:{'process.env.NODE_ENV':'"production"','import.meta.env':'{}'}});
// Keep the Chinese labels and dialogue legible on phones without a local Kai face.
const {font,license:copyright}=await ink(readFileSync('tools/landing/lantern-album.jsx','utf8')+JSON.stringify(atlas));
const styles=['starmap','balance','assessment','lantern','station','harbor-light'].map(id=>readFileSync('src/ui/'+id+'.css','utf8'));
const css=font+styles.join('\n')+readFileSync('tools/landing/lantern-album.css','utf8');
const setup=JSON.stringify({ithacaImages:images,atlas}).replaceAll('<','\\u003c');
const html='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>歸航記｜燈火圖冊</title><!--'+copyright+'--><style>'+css+'</style><body><div id="app"></div><script>Object.assign(window,'+setup+');'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></body></html>';
const out='../handoff/preview/歸航記-07-燈火圖冊.html';
writeFileSync(out,html);
console.log(statSync(out).size,'bytes',atlas.length,'ports',roster.length,'cases',Object.keys(images).length,'images');
