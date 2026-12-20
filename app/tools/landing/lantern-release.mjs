// Release gate. Run after exporting the films and the viewer.
// --art checks the portfolio and the two games without reading the movies.
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {ports} from '../../src/data/harbor-ports.ts';
import {islands} from '../../../prototypes/atlas/islands.mjs';
import {CASES,FINALE_ID} from '../../src/data/index.ts';
import {pages} from '../../src/data/silk-pages.ts';
const out='../handoff/preview/',source='../assets/lantern/';
const jpg='public/voyage/lantern/';
const prefix='歸航記-07-',full='歸航記-霧港公會.html';
const names=[full,prefix+'隨身巡診.html',prefix+'燈火圖冊.html',prefix+'船伴圖鑑.html'];
const sha=x=>createHash('sha256').update(x).digest('hex');
const data=path=>JSON.parse(readFileSync(path,'utf8'));
const expected=data(source+'prompts.json');
const layers=readdirSync(source).filter(file=>file.endsWith('.png')).map(k=>k.slice(0,-4));
assert.equal(layers.length,47);
assert.deepEqual([...layers].sort(),Object.keys(expected).sort());
assert.deepEqual([...layers].sort(),readdirSync(jpg).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5)).sort());
const crewFolder='../assets/companions/';
const crew=data(crewFolder+'prompts.json');
const gallery=readFileSync(out+names[3],'utf8');
const roster=islands.map(x=>x.key);
assert.equal(Object.keys(crew).length,18);
assert.deepEqual(readdirSync(crewFolder).filter(s=>s.endsWith('.png')).sort(),Object.keys(crew).map(k=>k+'.png').sort());
for(const [name,job] of Object.entries(crew)){
 assert(job.prompt.length>35);
 for(const ref of job.referenced_image_paths)assert(existsSync('../'+ref),ref);
 assert(gallery.includes('"'+name+'":"data:image/webp;base64,'));
}
for(const {key,island,lair,boss} of islands){
 for(const token of [island,lair,boss])assert(gallery.includes(token));
 for(const postfix of ['','0','1'])assert(gallery.includes('"'+key+postfix+'":"data:image/webp;base64,'));
}
assert(!gallery.includes('/*JS*/')&&!gallery.includes('/*CSS*/'));
console.log(Object.keys(crew).length,'crew layers,',roster.length,'encounters');
const game=readFileSync(out+full,'utf8');
const start=game.indexOf('Object.assign(globalThis,')+'Object.assign(globalThis,'.length;
const boot=JSON.parse(game.slice(start,game.indexOf(');',start)));
const payload=boot.ithacaImages;
const binary=src=>Buffer.from(src.slice(src.indexOf(',')+1),'base64');
for(const k of layers){
 assert(expected[k].prompt.length>25,k);
 for(const ref of expected[k].referenced_image_paths||[])assert(existsSync('../'+ref),ref);
 const file='voyage/lantern/'+k+'.webp';
 assert.equal(sha(binary(payload[file])),sha(readFileSync('public/'+file)),k);
}
assert.deepEqual(ports,islands.map(({key,island,symptom,chapter,travel,no})=>({key,island,symptom,chapter,travel,no})));
assert.deepEqual(boot.silkPages,pages);
const patients=CASES.filter(c=>c.id!==FINALE_ID);
assert.equal(patients.length,48);
assert.deepEqual(boot.atlas,ports.map(p=>({...p,ids:patients.filter(x=>x.shadow.look===p.key).map(x=>x.id)})));
const seats=patients.filter(c=>!['lin','jian','tong'].includes(c.patient.look));
const originals='../assets/harbor-cast/';
const guide=data(originals+'prompts.json');
assert.equal(seats.length,45);
assert.equal(Object.keys(guide).length,12);
assert.deepEqual(readdirSync('public/voyage/cast').filter(f=>f.endsWith('.webp')).sort(),seats.map(c=>c.patient.look+'.webp').sort());
for(const [key,job] of Object.entries(guide)){
 assert.ok(existsSync(originals+key+'.png'));
 assert.ok(job.transparent_background&&job.prompt.length>150);
 for(const ref of job.referenced_image_paths)assert.ok(existsSync('../'+ref),ref);
}
for(const c of seats){
 const k='voyage/cast/'+c.patient.look+'.webp';
 assert.equal(sha(binary(payload[k])),sha(readFileSync('public/'+k)),c.id);
 assert.ok(guide['isle-'+c.id.slice(1,3)].referenced_image_paths.some(p=>p.endsWith('patient-'+c.patient.look+'-a.webp')));
}
console.log(seats.length,'new registered portraits from',Object.keys(guide).length,'sheets');
for(const part of ['tall','wide'])for(const weather of ['sun','cloud','rain','storm','return']){
 const key='voyage/harbor/'+weather+'-'+part+'.mp4';
 assert.equal(sha(binary(payload[key])),sha(readFileSync('public/'+key)),key);
}
assert(statSync(out+names[1]).size<20000000);
console.log(layers.length,'paintings and prompts,',patients.length,'cases,',ports.length,'ports, 10 fallback paths');
const checks=tmpdir()+'/ithaca-clips/island/';
if(process.argv.includes('--ledgers')||process.argv.includes('--browsers')){
 const runs=['pocket-lantern-review','cpu-pocket-lantern-review','pwa-lantern-quick','dev-lantern-quick'];
 if(process.argv.includes('--browsers'))runs.push('webkit-pocket-lantern-review','firefox-pocket-lantern-review');
 for(const version of runs){
  for(const key of ['0-note','1-note','2-note','ledger']){
   const read=which=>data(checks+which+'/'+key+'.json');
   const standard=read('lantern-quick'),actual=read(version);
   assert.ok(sha(JSON.stringify(standard))===sha(JSON.stringify(actual)),version+' '+key);
   if(key==='ledger')assert.equal(standard.silk.events.length,15);
  }
  console.log(version,'same notes, scores and choices');
 }
}
if(!process.argv.includes('--art')){
 const viewer=prefix+'觀映室.html',html=readFileSync(out+viewer,'utf8');
 assert(!html.includes('/*MOVIES*/'));
 const reel=JSON.parse(html.match(/const movies=(\[.*?\]);\r?\n/)[1]);
 const scenes=reel.flatMap(m=>m.prints);
 assert.ok(reel.every(m=>m.scenes.length===m.prints.length));
 assert.ok(scenes.length===79&&new Set(scenes).size===79&&scenes.every(src=>src.startsWith('data:image/webp;base64,')));
 assert.ok(statSync(out+viewer).size<8000000);
 names.push(prefix+'畫面校樣.html');
 const proof=readFileSync(out+prefix+'畫面校樣.html','utf8');
 assert(!proof.includes('/*ART*/'));
 assert.equal(proof.match(/"photos":/g)?.length,57);
 for(const name of names)assert(html.includes(name),name);
 names.push(viewer);
 let timeline;
 for(const [title,n,w] of [['霧港燈火精華',6,390],['第一島手機全程',34,390],['霧港燈火完整巡診',34,780],['十二島巡診',12,390],['十二船伴',12,840],['動態校樣',15,390]]){
  const file=prefix+title+'.mp4';
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_chapters','-show_entries',
    'chapter=start_time,end_time:chapter_tags=title:format=duration:stream=codec_name,width,height,duration','-of','json',out+file]));
  const v=info.streams.find(x=>x.codec_name==='h264'),a=info.streams.find(x=>x.codec_name==='aac');
  assert.equal(v.width,w);assert.equal(v.height,w===840?576:844*w/390);assert(a);
  assert(Math.abs(v.duration-a.duration)<.21);
  assert.equal(info.chapters.length,n);
  assert.equal(+info.chapters[0].start_time,0);
  assert(Math.abs(info.chapters.at(-1).end_time-info.format.duration)<.1);
  const stamps=info.chapters.map(({start_time,tags})=>[+start_time,tags.title]);
  assert(html.includes(file)&&html.includes(JSON.stringify(stamps)),file+' viewer timeline');
  if(w===840)assert.deepEqual(stamps.map(s=>s[1]),islands.map(i=>i.boss));
  if(n===34){
   if(timeline)assert.deepEqual(stamps,timeline);
   timeline=stamps;
  }
  const buffer=readFileSync(out+file);
  if(n!==34)assert.ok(buffer.length<8e6,file+' should fit in 8 MB');
  if(n===34&&w===390)assert.ok(buffer.length<2e7,file+' should fit in 20 MB');
  assert(buffer.indexOf('moov')>0&&buffer.indexOf('moov')<buffer.indexOf('mdat'));
  names.push(file);
  console.log(title,v.width+'x'+v.height,info.format.duration,'sec',n,'chapters',buffer.length);
 }
 const hashTrack=file=>execFileSync('ffmpeg',['-v','error','-i',out+prefix+file+'.mp4','-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-']).toString();
 assert.equal(hashTrack('霧港燈火完整巡診'),hashTrack('第一島手機全程'));
 const album=readFileSync(out+prefix+'燈火圖冊.html','utf8');
 const captions=album.slice(album.lastIndexOf('cast-title')).replace(/\\u([0-9a-f]{4})/gi,(_,n)=>String.fromCharCode(parseInt(n,16)));
 assert.ok(album.includes('company-volume')&&captions.includes('群島人物簿'));
 for(const [title,width] of [['群島人物簿',1920],['三次巡診',1520]]){
  const picture=prefix+title+'.jpg';
  const {streams:[print]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
    'stream=codec_name,width,height','-of','json',out+picture]));
  assert.ok(print.codec_name==='mjpeg'&&print.width===width&&print.height>2500);
  assert.ok(html.includes(picture)&&statSync(out+picture).size<2000000,picture);
  names.push(picture);
 }
 assert.equal(names.length,14);
 const lines=names.map(file=>sha(readFileSync(out+file))+'  '+file);
 const manifest=out+prefix+'SHA256.txt';
 writeFileSync(manifest,lines.join('\n')+'\n');
 console.log(manifest,lines.length,'files');
}
