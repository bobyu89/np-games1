// Build a relocatable offline chapter selector. Its stills also work if a
// native file viewer won't let a local video load from a neighbouring path.
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import {destination,images,stills,data,time} from './stills.mjs';
import {ink} from '../landing/lettering.mjs';
import assert from 'node:assert/strict';
const read=f=>readFileSync('tools/wind/'+f,'utf8');
function probe(file){
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','chapter=start_time:chapter_tags=title:format=duration','-of','json','../handoff/preview/'+file],{windowsHide:true}));
 const parts=info.chapters.map(c=>({t:+c.start_time,caption:c.tags.title,stamp:time(+c.start_time)}));
 return {file,parts,duration:+info.format.duration};
}
const films=['第二島精華','第二島手機全程'].map(n=>probe('歸航記-08-'+n+'.mp4'));
assert.deepEqual(films.map(f=>f.parts.length),[7,45]);
stills();
const frames=images.map(({t,name,caption,part},i)=>{
 assert(t>0&&t<films[1].duration&&(i===0||images[i-1].t<t),name);
 return {t,caption,part,stamp:time(t),src:data(name)};
});
const template=read('salon.html'),player=read('player.js');
const captions=['浮島下港','聽老船長說','翻開評估卡','風門試煉'];
const masthead='歸航記　第二章　埃俄利亞　遊戲實錄　風的方向';
const {font,license}=await ink(template+player+masthead+captions.join('')+JSON.stringify({films,images}));
const city='data:image/webp;base64,'+readFileSync('public/voyage/aeolia/zephyr.webp').toString('base64');
const slots={
 LICENSE:license,FONT:font,CITY:city,POSTER:data('sky'),
 SHORT:time(Math.round(films[0].duration)),LONG:time(Math.round(films[1].duration)),COUNT:String(frames.length),
 CUTS:JSON.stringify({films,images:frames}).replaceAll('<','\\u003c'),PLAYER:player
};
const html=template.replace(/%%([A-Z]+)%%/g,(_,key)=>{assert(Object.hasOwn(slots,key),key);return slots[key]});
writeFileSync(destination+'觀映室.html',html);
console.log('screening room',Buffer.byteLength(html),slots.SHORT,slots.LONG,slots.COUNT);
// Four unmodified captures from the same game recording in a single sheet.
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:987}});
 const panels=['sky','captain','exam','boss'].map((n,i)=>'<figure><img src="'+data(n)+'"><figcaption>'+captions[i]+'</figcaption></figure>').join('');
 await p.setContent(`<!doctype html><html lang="zh-Hant"><meta charset="utf-8">
 <style>${font}
 *{box-sizing:border-box;margin:0}
 body{background:#071d20;color:#faedcf;font-family:WenkaiTC,serif;height:987px;background:linear-gradient(162deg,#051e23fa 12%,#072124b8 48%,#061b1ff7 80%),url(${city}) center 37%/cover;display:flex;flex-direction:column;padding:0 54px}
 header{display:flex;align-items:center;gap:36px;height:176px;flex-shrink:0}
 article{display:flex;align-items:center;justify-content:space-between}
 h1{font-size:78px;font-weight:400;letter-spacing:.15em}
 b{font-size:37px;color:#f8d696;font-weight:400;letter-spacing:.14em}
 i{font-size:25px;color:#f1d29d;font-style:normal;letter-spacing:.06em}
 small{color:#cbdfd0;font-size:22px;letter-spacing:.12em}
 hr{height:1px;border:none;background:linear-gradient(90deg,#d0a66597,transparent);flex:1}
 figure{width:315px;text-align:center}
 img{width:100%;height:682px;display:block;border-radius:11px;box-shadow:0 0 0 2px #041515,0 0 0 3px #eac98da8,0 17px 42px #0614166e}
 figcaption{font-size:29px;letter-spacing:.12em;margin-top:31px;color:#fae4b9}
 </style><header><b>歸航記</b><i>第二章　·　埃俄利亞</i><hr><h1>風的方向</h1><hr><small>遊戲實錄</small></header><article>${panels}</article></html>`);
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))});
 const path=destination+'風的方向.jpg';
 await p.screenshot({path,type:'jpeg',quality:94});
 console.log(path,statSync(path).size);
}finally{await browser.close()}
