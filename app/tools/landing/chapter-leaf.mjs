// Lay out nine actual, unretouched screen grabs from the same full take.
// The page margin and cropping are part of the print layout only.
import {chromium} from 'playwright';
import {readFileSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {CASES} from '../../src/data/index.ts';
import {ink} from './lettering.mjs';

const stem='../handoff/preview/歸航記-07-';
const root=tmpdir()+'/ithaca-clips/island/lantern-film/';
const folder=root+'leaf/';
mkdirSync(folder,{recursive:true});
const layout=process.argv.includes('--layout')&&process.argv.includes('--draft');
const mark=layout?{}:JSON.parse(readFileSync(root+'marks.json'));
const stamps=layout?new Map(JSON.parse(readFileSync(folder+'chapter-times.json')).map(([k,,t])=>[k,t])):null;
const checks=[];
const output=process.argv.includes('--draft')?folder+'draft.jpg':stem+'三次巡診.jpg';
function frame(key,offset){
 const t=layout?stamps.get(key):mark[key]-mark.home+offset;
 assert.ok(t>0&&(layout||t<mark.end-mark.home));
 const seconds=Math.ceil(t*30)/30;
 const file=folder+key+'.png';
 if(!layout){
  execFileSync('ffmpeg',['-nostdin','-v','error','-y','-threads','2','-ss',seconds.toFixed(6),'-i',stem+'霧港燈火完整巡診.mp4','-frames:v','1','-threads','2',file]);
 }
 const stamp=Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0');
 checks.push([key,stamp,seconds]);
 return '<figure><img src="data:image/png;base64,'+readFileSync(file).toString('base64')+'"></figure>';
}
const people=[
 ['林秋','晴','守燈的女兒','她還在等我去交班。'],
 ['簡晴','雲起','明天的工作','而且明天還有一船貨要卸。'],
 ['莫桐','細雨','先聽結果','可是我不想讓我兒子先聽到。']
];
const rows=people.map(([name,weather,title,quote],i)=>{
 const worry=CASES[i].questions.find(q=>q.id==='q-concern').answer;
 assert.ok(worry.includes(quote));
 const face=frame('voice'+i,[1.22,1.36,1.62][i]);
 const talk=frame('report'+i,[2.82,2.43,2.67][i]);
 const night=frame('reflect'+i,[1.7,1.5,1.73][i]);
 return '<article><div class="label"><b>0'+(i+1)+'</b><h2>'+name+'</h2><span>'+weather+'　·　'+title+'</span><i></i></div>'+
 '<section><div class="visit">'+face+'</div><aside>'+talk+night+'</aside></section>'+
 '<div class="quote"><strong>「'+quote+'」</strong><small>'+checks.slice(-3).map(m=>m[1]).join('　／　')+'</small></div></article>';
}).join('');
const compass='<svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="#c49656" stroke-width=".85"><circle cx="40" cy="40" r="31"/><circle cx="40" cy="40" r="28" stroke-dasharray="1.2 3.2"/><path d="M17 17L63 63M17 63L63 17M40 2L45 34L78 40L45 46L40 78L35 46L2 40L35 34Z" fill="#102e31"/><path d="M40 2V40L35 34ZM78 40H40L45 34ZM40 78V40L45 46ZM2 40H40L35 46Z" fill="#e6b56c"/><circle cx="40" cy="40" r="4.35" fill="#ffecb1"/></svg>';
const question=CASES[0].questions.find(q=>q.id==='q-concern').ask;
const paper='<div class="paper"><header>'+compass+'<div><small>歸航記　·　伊塔洛斯</small><h1>鐘聲之前</h1></div><div class="by"><b>三次巡診</b><span>床邊問診　／　交班　／　夜談</span></div></header><p><span>伊安</span>「'+question+'」</p><main>'+rows+'</main></div>';
const {font}=await ink(paper);
const css=`
*{box-sizing:border-box;margin:0}
html{background:#0b2528;color:#f5e3be;font:22px WenkaiTC}
.paper{width:760px;padding:34px 36px 14px;position:relative;background:radial-gradient(ellipse at 54% -20%,#28524790,transparent 66%),repeating-linear-gradient(28deg,#ffe2a403 0 1px,transparent 1px 4px),linear-gradient(146deg,#103737,#0e292c 65%,#0c202a)}
.paper:after{content:"";position:absolute;inset:12px;border:1px solid #9a7847;outline:1px solid #8c724b;outline-offset:-4px}
header,.label,.quote{display:flex;align-items:center}
header{gap:16px;margin-bottom:17px}
p{color:#ffeacc;text-align:center;font-size:25px;line-height:55px;border-block:1px solid #d9a05043;margin-bottom:19px;letter-spacing:.04em}
p span{font-size:20px;letter-spacing:.28em;color:#dfa95f;padding-right:8px}
svg{width:76px}
.by{margin-left:auto;text-align:right}
h1,h2,b,strong{font-weight:400}
header small{font-size:18px;color:#edc278;letter-spacing:.1em}
h1{font-size:46px;line-height:1.14;letter-spacing:.17em}
.by b{font-size:31px;letter-spacing:.18em;display:block;color:#f6d792;margin-right:-.18em}
.by span{font-size:18px;color:#c9c4a2}
article{margin-bottom:18px}
.label{gap:12px;line-height:44px;margin-bottom:6px}
.label b{font:italic 23px Georgia;color:#edb965}
h2{font-size:32px;letter-spacing:.16em;color:#ffecbe}
.label span{color:#e3d4b4;font-size:21px}
.label i{flex:1;height:1px;background:linear-gradient(90deg,#dcb878ae,#c794487b);position:relative;margin-left:7px}
.label i:before{content:"";position:absolute;height:6px;width:6px;background:#cca362;transform:translateY(-2.5px) rotate(45deg)}
section{display:grid;grid-template-columns:402px 278px;gap:8px}
aside{display:grid;gap:8px}
figure{position:relative;overflow:hidden;height:153px;border-radius:6px;background:#09272b;box-shadow:0 3px 6px #060f1394}
figure:after{content:"";position:absolute;inset:0;border:1px solid #c69a62;border-radius:inherit;box-shadow:inset 0 0 6px #271801a3}
figure img{position:absolute;width:100%;top:-34.2px;left:0}
.visit figure{height:314px}
.visit img{top:-76px}
.quote{justify-content:space-between;padding:9px 0 0;gap:12px}
.quote strong{font-size:24px;white-space:nowrap}
.quote small{font-size:16px;color:#ccb689}
`;
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']});
try{
 const p=await b.newPage({viewport:{width:760,height:1560},deviceScaleFactor:2,offline:true});
 await p.setContent('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><style>'+font+css+'</style><body>'+paper+'</body></html>');
 const size=await p.evaluate(async()=>{
  await document.fonts.ready;
  await Promise.all([...document.images].map(img=>img.decode()));
  const page=document.querySelector('.paper');
  return [page.offsetWidth,page.offsetHeight,page.scrollWidth,[...document.images].every(x=>x.naturalWidth===780&&x.naturalHeight===1688),[...document.querySelectorAll('.quote small')].map(x=>x.offsetHeight)];
 });
 assert.ok(size[1]<1560&&size[0]===size[2]&&size[3]&&size[4].every(h=>h<28),JSON.stringify(size));
 await p.locator('.paper').screenshot({path:output,quality:93});
 if(!layout)writeFileSync(folder+'chapter-times.json',JSON.stringify(checks,null,2));
 console.log(output,statSync(output).size,size[0]*2,size[1]*2);
}finally{await b.close()}
