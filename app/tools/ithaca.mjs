// Run from app/ with node tools/ithaca.mjs. Offline editions: --landing (two chapters), --pocket, --wind (C02 only).
import { pages,silkPack,webp } from './moth/assets.mjs';
import { build } from 'esbuild';
import {ink} from './landing/lettering.mjs';
import { islands } from '../../prototypes/atlas/islands.mjs';
import { CASES, FINALE_ID } from '../src/data/index.ts';
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
const solo=process.argv.includes('--wind');
const mobile=solo||process.argv.includes('--pocket');
const landing=mobile||process.argv.includes('--landing');
const compiled = await build({
  format:landing?'esm':'iife',
  stdin:{contents:landing?"import './tools/landing/entry.jsx';":"import {createRoot} from 'react-dom/client'; import {Ithaca} from './src/ui/Ithaca.tsx'; createRoot(document.getElementById('app')).render(<Ithaca hero='cheng'/>);",loader:'tsx',resolveDir:process.cwd()},
  bundle:true,metafile:true,jsx:'automatic',minify:true,write:false,loader:{'.css':'empty'},
  define:{'process.env.NODE_ENV':'"production"',__BUILD__:'"ithaca"','import.meta.env':'{}'}
});
function inline(path){
  const type=path.endsWith('.jpg')?'image/jpeg':path.endsWith('.glb')?'model/gltf-binary':path.endsWith('.mp3')?'audio/mpeg':path.endsWith('.mp4')?'video/mp4':path.endsWith('.png')?'image/png':'image/webp';
  return 'data:'+type+';base64,'+readFileSync('public/'+path).toString('base64');
}
// The landing build draws the first three legs with the marina renderer.
// Only its storm uses Arrival. Keep the filmed fallback in the standalone chapter.
const classicVoyage=['prow.png','limestone.jpg','fogport.glb','arrival.mp3','clear.webp',
  'cloud.webp','mist.webp','door.webp','crossing.mp4'];
const files=[
  'voyage/beacon.webp',
  ...readdirSync('public/voyage/lantern').filter(x=>x.endsWith('.webp')&&(landing||!x.startsWith('room-')||/^room-(lin|jian|tong)\./.test(x))).map(x=>'voyage/lantern/'+x),
  ...(landing?[]:classicVoyage.map(name=>'voyage/'+name)),
  'voyage/balance.glb','voyage/rain.mp3','voyage/drizzle.mp3','voyage/night.webp',
  'voyage/journal-tall.webp','voyage/journal.webp','voyage/lantern/pages.mp3','voyage/moth-0.webp','voyage/quay.webp','voyage/sea.webp',
  // Only the older short duel still uses storyboard plates here. The Moth
  // Trial also uses these and adds T and V2 from silkPack.
  ...['U','V1','V3','V4','V5','W'].map(x=>'voyage/frames/'+x+'.webp')];
// Include only quiet, pre-encounter paintings. Don't preload the 12 boss reveals.
const atlas=landing?islands.map(({key,island,symptom,chapter,travel,no})=>{
  const ids=CASES.filter(c=>c.id!==FINALE_ID&&c.shadow.look===key).map(c=>c.id);
  if(ids.length!==4)throw Error('Unexpected roster for '+key);
  return {key,island,symptom,chapter,travel,no,ids};
}):[];
if(landing){
  files.push(...readdirSync('public/voyage/aeolia').filter(x=>/\.(webp|mp3)$/.test(x)).map(x=>'voyage/aeolia/'+x),
    'art/live/shadow-moth.webp',
    ...CASES.filter(c=>c.id!==FINALE_ID&&!['lin','jian','tong'].includes(c.patient.look)).map(c=>'voyage/cast/'+c.patient.look+'.webp'));
}
const css=['styles','ithaca','arrival','storyboard','bedside','assessment','starmap','balance','chapter','polish','archipelago','moth','lantern','station','harbor-light','wind/wind','harbor-menu'].map(name=>readFileSync('src/ui/'+name+'.css','utf8')).join('\n')
  .replace(/url\('\/(.*?)'\)/g,(_,path)=>'url("'+inline(path)+'")');
const embed=(type,file)=>'data:'+type+';base64,'+readFileSync(file).toString('base64');
const assets=landing?{
  windOnly:solo,atlas,silkPages:pages,
  paintURL:webp('tools/painted/original.png',1672,92),
  soundURL:embed('audio/mpeg','tools/marina-soft/piano.mp3'),
  isleMaps:['rough_wood','marble_cliff_02'].map(name=>embed('image/jpeg','tools/sunrise/'+name+'_Diffuse.jpg'))
}:{};
const title=solo?'風的方向':landing?'霧港公會':'鐘聲之前';
const shell=landing?readFileSync('tools/landing/shell.html','utf8'):'';
const script=landing?'<script type="module">':'<script>';
// The first-island storm also binds the quay texture in crossing.js.
const ithacaImages=Object.fromEntries([...new Set(files)].map(x=>[x,inline(x)]));
if(landing){
  Object.assign(ithacaImages,silkPack());
  if(!solo)for(const shot of ['sun','cloud','rain','return','storm'])for(const shape of ['tall','wide']){
    const name=shot+'-'+shape+'.mp4';
    ithacaImages['voyage/harbor/'+name]=embed('video/mp4',(mobile?'tools/landing/reels/':'public/voyage/harbor/')+name);
  }
}
if(solo){
  // Nothing on the demo route can sail the other islands or take the moth trial.
  delete assets.soundURL;
  for(const key of Object.keys(ithacaImages)){
    if(/^art\/live|^voyage\/(?:moth-|frames\/|quay\.|sea\.|rain\.|drizzle\.|night\.|silk\/wing)/.test(key)
     ||/^voyage\/lantern\/room-(?!frog)/.test(key)
     ||/^voyage\/cast\/(?!(?:song|zhang|pu|yang)\.)/.test(key))delete ithacaImages[key];
  }
}
if(!solo)for(const {key} of atlas){
  const path='voyage/'+key+'-0.webp';
  ithacaImages[path]??=embed('image/webp','../prototypes/atlas/art/'+key+'-0.webp');
}
let game=compiled.outputFiles[0].text;
if(mobile)game=await (await import('./landing/pocket.mjs')).pocket(assets,ithacaImages,game,atlas,css);
const setup='Object.assign(globalThis,'+JSON.stringify({...assets,ithacaImages})+');';
// Include the labels in the shipping screen modules and all dialogue. Do
// not typeset the content of local tests or unrelated classic screens.
const words=Object.keys(compiled.metafile.inputs)
 .filter(f=>f.startsWith('src/ui/')&&/\.[jt]sx?$/.test(f)).map(f=>readFileSync(f,'utf8')).join('');
const {font,license}=await ink(words+JSON.stringify([CASES,atlas,pages]));
const type=font+'.ith :is(h1,h2,h3,.map-title,.exam-heading,.spoken p,.log-dedication b,.landfall-notes blockquote,.story-line,.first-words,.handover-slip p,.silk-question h2,.harbor-entry,.ae-subtitle,.ae-history,.ae-question,.ae-opening,.wind-oral blockquote){font-family:WenkaiTC,var(--font)}';
// Send the compass in the first few KB, before the font, score and paintings.
// The React root replaces it when the first playable screen is ready.
const htmlSource=readFileSync('index.html','utf8');
const sky=htmlSource.match(/<style id="harbor-sky">[\s\S]+?<\/style>/)?.[0];
const boot=htmlSource.match(/<div id="app">[\s\S]+?<\/div><\/div>/)?.[0];
if(!sky||!boot)throw Error('missing initial compass');
const html='<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b2d30"><meta name="apple-mobile-web-app-title" content="歸航記"><title>歸航記｜'+title+'</title>'+sky+'</head><body>'+boot+'<!--'+license+'--><style>'+type+'</style><style id="pressed">'+(mobile?'':css)+'</style>'+shell+script+setup+game.replaceAll('</script','<\\/script')+'</script></body></html>';
const outputDir=process.env.ITHACA_OUTPUT||'../handoff/preview';
const destination=outputDir+'/歸航記-'+(landing?'08-':'')+(mobile&&!solo?'隨身巡診':title)+'.html';
mkdirSync(outputDir,{recursive:true});
writeFileSync(destination,html);
console.log(destination, Buffer.byteLength(html),'bytes');
