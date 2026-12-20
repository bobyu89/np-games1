// Bind two sets of real Chrome captures, from the same checkpoints. The old
// and new screenshots are embedded byte-for-byte. Crop only the viewport in
// CSS so players can always switch to the original, full game screen.
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {ink} from './lettering.mjs';

const root=tmpdir()+'/ithaca-clips/island/';
const pair=['../assets/lantern/history/proof/',root+'folio/'];
const art=pair.map(path=>JSON.parse(readFileSync(path+'sittings.json','utf8')).filter(s=>s.page==='talk'));
assert.equal(art[1].length,48);
assert.deepEqual(art[0].map(p=>[p.filename,p.name,p.job,p.island]),art[1].map(p=>[p.filename,p.name,p.job,p.island]));
const subjects=[
 ['0-port','入室','林秋的病床','伊安把手記抱在胸前。窗邊多了一座木架，架上擺著洗手的瓷盆。',290,364],
 ['1-talk','問診','簡晴的工作服','袖子捲到手肘，背帶落在肩上。她往前靠了些，聽伊安說話。',94,342],
 ['2-talk','問診','莫桐的圍巾','肩膀垂下來，手停在被沿。莫桐低頭想了一陣子。',94,342],
 ['1-exam','身評','一軸紅線','伊安雙手托住線軸，聽診器和手記留在桌上。',54,386],
 ['0-balance','天秤','晴空下的庭院','放上砝碼，伊安會順著移動的秤盤低下頭。',50,222],
 ['2-balance','天秤','雨中的迴廊','莫桐的視線落在秤盤邊，伊安把手記收近了些。',50,222],
 ['0-requests','交班','拱廊下的第一句話','夕陽從海面照進來。醫師放下手邊的書，聽伊安說起林秋。',48,217],
 ['1-requests','交班','翻回手記','從醫師肩後看過去，伊安指著頁面，窗外是簡晴工作的船廠。',48,217],
 ['2-requests','交班','燈下的筆尖','輪到莫桐時，雨已經下大了。醫師低頭把交班內容寫進本子。',48,217],
 ['0-reflect','夜談','月光落在船舷','孟拓靠在欄杆上。遠處的窗燈和月光映在海裡。',48,217],
 ['1-reflect','夜談','風翻了一頁','船廠還看得見。伊安停下筆，孟拓伸手壓住書角。',48,217],
 ['2-reflect','夜談','船艙裡的壓花','兩人回到船艙。雨珠滑過舷窗，伊安把小花夾在手記裡。',48,217]
];
const pages=subjects.map(([id,group,title,line,y,h])=>{
 const wide=id==='1-exam';
 return {name:(wide?'1280-':'390-')+id+'.webp',short:group+' · '+title,group,title,line,section:0,
  frame:wide?[1280,720,0,y,625,h]:[390,844,0,y,390,h]};
});
const islands=[...new Set(art[1].map(p=>p.island))];
for(const p of art[1].slice(3)){
 const section=islands.indexOf(p.island)+1;
 pages.push({name:p.filename,group:p.island,line:p.job,title:p.name,short:p.name+' · '+p.job,section});
}
assert.equal(pages.length,57);
const template=readFileSync('tools/landing/paint-review.html','utf8');
const styles=readFileSync('tools/landing/paint-review.css','utf8');
const {font,license}=await ink(template+JSON.stringify(pages));
for(const p of pages)p.photos=pair.map(path=>'data:image/webp;base64,'+readFileSync(path+p.name).toString('base64'));
const html=template.replace('/*ART*/',()=>JSON.stringify(pages).replaceAll('<','\\u003c'))
 .replace('/*STYLE*/',()=>font+'\n'+styles)
 .replace('<!--LICENSE-->',()=>'<!--'+license+'-->');
const file='../handoff/preview/歸航記-07-畫面校樣.html';
writeFileSync(file,html);
console.log(pages.length,'pairs',statSync(file).size,'bytes');
