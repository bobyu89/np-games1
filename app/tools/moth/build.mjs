// Run with node tools/moth/build.mjs from app/. Single-file offline side trip.
import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import {pages,pack,webp,silkPack} from './assets.mjs';
const compiled=await build({entryPoints:['tools/moth/start.jsx'],bundle:true,format:'esm',jsx:'automatic',minify:true,write:false,loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const images=silkPack();
for(const key of ['voyage/moth-0','voyage/night','art/live/shadow-moth','voyage/lantern/friend'])
 images[key+'.webp']=pack('image/webp','public/'+key+'.webp');
for(const frame of ['V1','V4','V5','W']){
 const k='voyage/frames/'+frame+'.webp';
 images[k]=webp('public/'+k,1104);
}
for(const [key,w] of [['voyage/quay.webp',640],['voyage/sea.webp',824],['voyage/limestone.jpg',768],['voyage/prow.png',1152]])images[key]=webp('public/'+key,w,79);
images['voyage/rain.mp3']=pack('audio/mpeg','public/voyage/rain.mp3');
const css=['styles','ithaca','arrival','polish','moth','harbor-light'].map(n=>readFileSync('src/ui/'+n+'.css','utf8')).join('\n');
const code='window.silkPages='+JSON.stringify(pages)+';window.ithacaImages='+JSON.stringify(images)+';'+compiled.outputFiles[0].text;
const html='<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>歸航記｜金絲之劫</title><style>'+css+'</style></head><body><div id="app"></div><script type="module">'+code.replaceAll('</script','<\\/script')+'</script></body></html>';
writeFileSync('../handoff/preview/歸航記-金絲之劫.html',html);
console.log('金絲之劫',Buffer.byteLength(html),'bytes');
