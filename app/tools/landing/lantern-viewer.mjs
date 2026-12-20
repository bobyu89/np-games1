// Offline chapter viewer beside the released MP4s. Read the finished video
// chapters, so even a new recording with different timings can be used.
import {ink} from './lettering.mjs';
import {webp} from '../moth/assets.mjs';
import {readFileSync,writeFileSync,statSync,mkdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const folder='../handoff/preview/';
const base='歸航記-07-';
const probe=(title,length,posterAt)=>{
 const file=base+title+'.mp4';
 const {format,chapters}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_chapters',
  '-show_entries','chapter=start_time:chapter_tags=title:format=duration','-of','json',folder+file]));
 assert.equal(chapters.length,length);
 const scenes=chapters.map(x=>[Number(x.start_time),x.tags.title]);
 const poster=posterAt==null?'':'data:image/webp;base64,'+execFileSync('ffmpeg',['-v','error','-ss',String(posterAt),'-i',folder+file,
  '-vf',title==='十二船伴'?'scale=770:528:flags=lanczos':'scale=390:844:flags=lanczos','-frames:v','1','-c:v','libwebp','-quality','80','-f','webp','pipe:1']).toString('base64');
 return {file,seconds:Number(format.duration),scenes,poster};
};
const movies=[probe('霧港燈火精華',6,.1),probe('第一島手機全程',34,0),probe('十二島巡診',12,.23),probe('十二船伴',12,8.92),probe('動態校樣',15,1.52)];
const hd=probe('霧港燈火完整巡診',34);
assert.deepEqual(hd.scenes,movies[1].scenes);
movies[1].hd=hd.file;
// One real frame from each chapter. The small inline contact book is also
// accessible when this file is opened by itself or local MP4s are blocked.
const cache=tmpdir()+'/ithaca-clips/island/prints/';
mkdirSync(cache,{recursive:true});
const instants=[
 [8.9,4.74,4.88,4.62,11.74,8.37],
 [.32,15,6.68,...[1.41,6.9,9.6].flatMap((t,i)=>[t,4.12,[2.76,2.705,2.69][i],-1.66,3.04,1.62,2,1.66]),
  4.17,2.4,3.38,.97,.84,4.28,6.31],
 Array.from({length:12},(_,i)=>i===11?-3.36:-1.56),
 Array(12).fill(8.58),
 Array(15).fill(2.72)
];
for(const [tab,m] of movies.entries()){
 const video=folder+(m.hd||m.file);
 const sha=createHash('sha256').update(readFileSync(video)).digest('hex').slice(0,20);
 const w=tab===3?770:tab===1?468:390;
 const scale=w+':'+(tab===3?528:Math.round(w*844/390/2)*2);
 assert.equal(m.scenes.length,instants[tab].length);
 m.prints=m.scenes.map(([start],i)=>{
  const end=m.scenes[i+1]?.[0]??m.seconds,shift=instants[tab][i];
  const t=Math.min(end-.25,Math.max(start+.12,(shift<0?end:start)+shift));
  assert.ok(t>start&&t<end);
  const file=cache+[sha,w,t.toFixed(3),'q79.webp'].join('-');
  if(!existsSync(file))execFileSync('ffmpeg',['-v','error','-threads','2','-ss',t.toFixed(3),
   '-i',video,'-vf','scale='+scale+':flags=lanczos','-an','-frames:v','1','-c:v','libwebp','-quality','79','-y',file]);
  return 'data:image/webp;base64,'+readFileSync(file).toString('base64');
 });
}
const template=readFileSync('tools/landing/lantern-viewer.html','utf8');
const styles=readFileSync('tools/landing/lantern-viewer.css','utf8');
const {font,license}=await ink(template+JSON.stringify(movies.map(m=>m.scenes)));
const out=process.argv.includes('--draft')?cache+'standalone.html':folder+base+'觀映室.html';
const doc=template.replace('/*FACE*/',()=>font+'\n'+styles)
 .replace('/*COVER*/',()=>webp('../assets/lantern/home.png',1250,73))
 .replace('<!--LICENSE-->',()=>'<!--'+license+'-->')
 .replace('/*MOVIES*/',()=>JSON.stringify(movies).replaceAll('<','\\u003c'));
assert.ok(Buffer.byteLength(doc)<8e6,'The illustrated guide should fit within 8 MB');
writeFileSync(out,doc);
console.log(out,statSync(out).size);
