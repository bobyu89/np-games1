// Use the same offline typeface as the installed game. Keep the type licence
// with both exports, and subset the glyphs separately for the pocket atlas.
import subset from 'subset-font';
import {readFileSync,mkdirSync,existsSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

export async function ink(content){
 const root='node_modules/@expo-google-fonts/lxgw-wenkai-tc/';
 const face=readFileSync(root+'400Regular/LXGWWenKaiTC_400Regular.ttf');
 const text=Array.from(new Set(content+'0123456789「」《》 · ✦ ＞ ‹ › ← → ⇄ 。 ，、…？！')).sort().join('');
 const cache='node_modules/.cache/mist-fonts/';
 mkdirSync(cache,{recursive:true});
 const file=cache+'offline-'+createHash('sha256').update(face).update(text).digest('hex').slice(0,23)+'.woff2';
 if(!existsSync(file))writeFileSync(file,await subset(face,text,{targetFormat:'woff2'}));
 const data=readFileSync(file).toString('base64');
 const font='@font-face{font-family:"WenkaiTC";font-weight:400;src:url(data:font/woff2;base64,'+data+') format("woff2");font-display:swap}';
 const license=readFileSync(root+'LICENSE_FONT','utf8').replaceAll('--','- -');
 return {font,license};
}
