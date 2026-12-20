// One-time publishing step when illustrations, source textures or ports change.
// npm run dev/build can then run from app/ alone without FFmpeg or prototypes/.
import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {webp} from '../moth/assets.mjs';
import {islands} from '../../../prototypes/atlas/islands.mjs';

const harbor='public/voyage/harbor/';
mkdirSync(harbor,{recursive:true});
const writeImage=(dest,src,w,q=84)=>writeFileSync(dest,Buffer.from(webp(src,w,q).split(',')[1],'base64'));
writeImage(harbor+'morning.webp','tools/painted/original.png',1672,92);
copyFileSync('tools/marina-soft/piano.mp3',harbor+'piano.mp3');
for(const n of ['rough_wood','marble_cliff_02'])copyFileSync('tools/sunrise/'+n+'_Diffuse.jpg',harbor+n+'.jpg');
for(const n of ['T','V2'])writeImage('public/voyage/frames/'+n+'.webp','../handoff/references/'+n+'.png',1344);
const ports=islands.map(({key,island,symptom,chapter,travel,no})=>({key,island,symptom,chapter,travel,no}));
for(const {key} of ports){
 if(key!=='moth')copyFileSync('../prototypes/atlas/art/'+key+'-0.webp','public/voyage/'+key+'-0.webp');
}
writeFileSync('src/data/harbor-ports.ts','// Generated from prototypes/atlas/islands.mjs by tools/landing/web-art.mjs.\nexport const ports = '+JSON.stringify(ports,null,2)+';\n');
console.log(ports.length,'ports plus textures, piano and trial frames');
