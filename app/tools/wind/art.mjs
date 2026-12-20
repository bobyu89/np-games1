// Both the Vite application and the single-file builds use the same references.
// Keep the original full-resolution sheets and their artist briefs outside public.
import {webp} from '../moth/assets.mjs';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
const out='public/voyage/aeolia/';
const art='../assets/aeolia/',friends='../assets/companions/';
mkdirSync(out,{recursive:true});
for(const [source,key,w,q] of [
 ...['room-zhang','room-pu'].map(key=>[art,key,1152,84]),
 ...['highland','zephyr','cumulus','dais'].map(key=>[art,key,1600,85]),
 [art,'burro',724,86],[art,'west-wind',834,87],[friends,'railDay',1248,82],[friends,'frog',1060,88],[friends,'props',960,85]
]){
 const data=Buffer.from(webp(source+key+'.png',w,q).split(',')[1],'base64');
 writeFileSync(out+key+'.webp',data);
 console.log(key,data.byteLength);
}
writeFileSync(out+'bellows.webp',readFileSync('public/art/live/shadow-frog.webp'));
