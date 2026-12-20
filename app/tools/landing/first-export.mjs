// Export the unbroken portrait take first, then a small preview from the same
// take. All chapter times are taken from actual button and arrival events.
import {tmpdir} from 'node:os';
import {printCocoon} from './film-foley.mjs';
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const dir=tmpdir()+'/ithaca-clips/island/lantern-film/';
const base='../handoff/preview/歸航記-07-霧港燈火';
const video=dir+'source.mp4',audio=dir+'score.webm',marks=JSON.parse(readFileSync(dir+'marks.json'));
const full=base+'完整巡診.mp4',preview=base+'精華.mp4';
// Do not overwrite a verified movie when browser capture falls behind.
// A stationary green leader is intentionally held before gameplay.
const capture=JSON.parse(readFileSync(dir+'frames.json','utf8'));
const probe=file=>Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file]).toString().trim());
const read=(...args)=>execFileSync('ffmpeg',['-v','error',...args]);
const run=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
const sec=t=>t.toFixed(3);
const frames=read('-i',video,'-t','6','-vf','fps=30,scale=2:2,format=rgb24','-an','-f','rawvideo','-');
let green=0,lead=0;
for(let i=0;i<frames.length;i+=12){
 // Chrome can delay the first frame of a static color. Accept a short
 // leader only when all four quadrants are chroma green for 2+ frames.
 if([0,3,6,9].every(d=>frames[i+d+1]>232&&frames[i+d]<30&&frames[i+d+2]<30))green++;
 else if(green>=2){lead=(i/12+.1)/30;break}
 else green=0;
}
assert.ok(lead>0,'Missing start marker');
// Chrome sends no samples on static pages. After the feather reaches the
// seal the page rests for reading, then the stationary port card loads.
// Count the portion of each interval that overlaps a moving scene, even
// if the interval began on the static page before casting off.
const reading=lead+marks.book-marks.home+18;
const castingOff=lead+marks.sun-marks.home;
const lost=capture.gaps?.filter(([start,span])=>{
 const stop=start+span;
 const intro=Math.max(0,Math.min(stop,reading)-Math.max(start,lead));
 const sailing=Math.max(0,stop-Math.max(start,castingOff));
 return Math.max(intro,sailing)>=.86;
});
assert.ok(lost?lost.length===0:capture.maxGap<1.45,
 'The recording dropped moving frames. Retake before export. '+JSON.stringify(lost));
const offset=Number(process.env.ISLAND_AUDIO_LEAD_MS??20)/1000;
const duration=Math.min(probe(video)-lead,marks.end-marks.home);
// Chrome may leave Duration unset on a MediaRecorder stream emitted in
// chunks. Read the final Opus packet's end time in that case.
let sound=probe(audio);
if(!Number.isFinite(sound)){
 const packets=execFileSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','packet=pts_time,duration_time','-of','csv=p=0',audio]).toString().trim();
 const [at,len]=packets.split(/\r?\n/).at(-1).split(',').map(Number);
 sound=at+len;
}
console.log({lead,duration,sound});
assert.ok(Math.abs(sound-duration)<1.8,'Check the live clocks before exporting');
const m=Object.fromEntries(Object.entries(marks).map(([name,t])=>[name,t-marks.home]));
// The tap can precede the first fully painted book spread by several
// frames. Find its four warm paper quadrants instead of guessing a delay.
let bookStart;
for(let i=Math.floor(30*(lead+m.book-.35));i<frames.length/12-2;i++){
 if([0,3,6,9].every(j=>{
  const k=i*12+j;
  return frames[k]>150&&frames[k+1]>112&&frames[k]-frames[k+2]>38;
 })){
  bookStart=(i+2)/30-lead;
  break;
 }
}
assert.ok(bookStart>0&&Math.abs(bookStart-m.book)<1.4,'Find the visible book cover before chaptering');
const chapters=[
 ['home','伊塔洛斯 · 霧港公會'],['book','航海日誌 · 鐘聲之前'],['sun','晴空 · 出港與登島'],
 ...['林秋','簡晴','莫桐'].flatMap((name,i)=>[
  [['patient0','cloud','rain'][i],['霧港','雲起','細雨'][i]+' · '+name+'的委託'],
  ['ask'+i,name+' · 床邊問診'],['exam'+i,name+' · 身體評估'],
  ['stars'+i,name+' · 鑑別星圖'],['balance'+i,name+' · 證據天秤'],['plan'+i,name+' · 計畫與調度'],['report'+i,name+' · 回報與交班'],
  ['reflect'+i,name+' · '+['甲板手記','船廠暮色','船艙手記'][i]]]),
 ['storm','雷雨 · 前往金絲繭室'],['gates','三重試煉'],['cave','獨眼蛾 · 三擊破劫'],
 ['won','多元之眼 · 結識船伴'],['ledger','破劫紀錄'],['homeward','歸航 · 霧港燈塔'],['port','三頁巡診手記']
];
const metadata=[';FFMETADATA1','title=歸航記｜伊塔洛斯 · 第一章'];
// Keep a tap in the uncut movie and seek directly to its new screen.
const chapterAt=key=>{
 if(key==='book')return bookStart;
 const t=m['picture-'+key];
 if(t==null)return m[key]; // also accept the first recording format
 // The camera is already moving at the first elapsed event. A slow
 // automation acknowledgement should never cut off the cast-off.
 if(['sun','cloud','rain','storm','homeward'].includes(key))return Math.min(m[key]+.68,t);
 const lead=key==='gates'?.24:key==='cave'?.45:/^balance/.test(key)?.14:/^(exam|stars|report)/.test(key)?.22:0;
 return Math.max(m[key],t-lead);
};
for(const [j,[key,title]] of chapters.entries()){
 const start=chapterAt(key),end=j+1<chapters.length?chapterAt(chapters[j+1][0]):duration;
 assert.ok(Number.isFinite(start)&&start<end,key);
 metadata.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(start*1000),'END='+Math.round(end*1000),'title='+title);
}
writeFileSync(dir+'chapters.txt',metadata.join('\n')+'\n');
// Match the acoustic prelude to the levels at the quay. The
// take itself is continuous, including all dialogue pauses and controls.
const levels="volume='if(lt(t,"+sec(m.sun-1)+"),1.05,1.21)':eval=frame";
const enc=['-c:v','libx264','-preset','medium','-pix_fmt','yuv420p','-crf','18','-maxrate','1450k','-bufsize','2500k','-g','60','-movflags','+faststart','-c:a','aac','-b:a','96k'];
if(!process.argv.includes('--preview-only')&&!process.argv.includes('--mix-only')){
 run('-ss',sec(lead),'-i',video,'-ss',sec(Math.max(0,offset)),'-i',audio,'-f','ffmetadata','-i',dir+'chapters.txt',
  '-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2','-t',sec(duration),'-vf','fps=30,setsar=1',
  '-af','adelay='+Math.round(Math.max(0,-offset)*1000)+':all=1,'+levels+',alimiter=limit=0.78:level=false:latency=1,afade=t=out:st='+sec(duration-.6)+':d=0.57,apad',...enc,full);
}
// Let the piano flow across the highlight cuts. Keep the original steps,
// voices of the weather and UI sounds in passages without a second score.
const acts=[
 ['first',[
  [m.home+.12,1.95,0],[bookStart,1.74,0],[m.book+9.2,3.62,0],
  [m.sun+.25,3.97,0],[m.sun+12.86,3.41,.57],[m.patient0-4.05,7.82,.78]]],
 ['lin',[
  [m.ask0-.4,2.65],[m.voice0-.19,3.72],[m.exam0+2.53,4.2],
  [m.connect0-.13,2.79],[m.balance0+.86,3.23],[m.plan0+.04,2.9],
  [m.report0+.36,2.27],[m.explain0+.04,m.page0-m.explain0+1.66]]],
 ['cloud',[
  [m.cloud+2,3.12,0],[m.voice1-.18,3.63],[m.exam1+3.1,2.59],[m.report1+.05,2.21],[m.reflect1-.31,2.77]]],
 ['rain',[
  [m.rain+3,3.17,.49],[m.ask2-.57,3.21],[m.connect2+.7,2.98],
  [m.balance2+.73,2.77],[m.report2+.31,2.35],[m.reflect2-.36,3.31]]],
 ['storm',[
  [m.storm+1.53,5.51,.55],[m.gates+1.54,3.19,0],[m.wings-.27,4.4,0],
  [m.solved10-.25,2.24,0],[m.solved12-.25,2.24,0],[m.solved14-.28,m.won-m.solved14+2.31,0]]],
 ['dawn',[
  [m.homeward+.21,4.62,0],[m.port-1.61,10.13,0]]]
];
const files=[],structure=[];
const mobile=['-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-crf','19','-maxrate','378k','-bufsize','584k','-g','60','-c:a','pcm_s16le','-ar','48000'];
writeFileSync(dir+'segments.json',JSON.stringify(acts,null,2));
for(const [name,group] of acts){
 for(const [t,d,level=.58] of group){
  assert.ok(t>=0&&t+d<duration,'Range '+name);
  const f='clip-'+files.length+'.mkv',count=Math.round(30*d),span=count/30;
  // Frame zero of a cut must coincide with sample zero. Otherwise FFmpeg
  // may start a segment at 33 ms, upsetting all later music and foley cues.
  if(!process.argv.includes('--mix-only'))run('-ss',sec(t),'-i',full,'-map','0:v','-map','0:a','-t',sec(span),'-map_chapters','-1','-map_metadata','-1',
   '-vf','fps=30:start_time=0,trim=end_frame='+count+',scale=390:844:flags=lanczos,setsar=1',
   '-af','aresample=48000:first_pts=0,atrim=end_sample='+count*1600+',volume='+level+',afade=in:st=0:d=0.07,afade=out:st='+sec(span-.11)+':d=0.1',...mobile,dir+f);
  files.push("file '"+f+"'");
 }
 structure.push([name,0]);
}
writeFileSync(dir+'cuts.txt',files.join('\n')+'\n');
// Read the concat demuxer's true clip start times. Matroska rounds each
// cut to milliseconds, so summing idealized lengths can drift at the end.
const packets=execFileSync('ffprobe',['-v','error','-f','concat','-safe','0','-segment_time_metadata','1','-i',dir+'cuts.txt',
 '-select_streams','v:0','-show_packets','-show_entries','packet=pts_time,duration_time:packet_tags=lavf.concatdec.start_time','-of','csv=p=0']).toString().trim().split(/\r?\n/).filter(Boolean).map(line=>line.split(',').slice(0,3).map(Number));
const starts=[...new Set(packets.map(p=>p[2]/1e6))];
assert.equal(starts.length,files.length);
assert.equal(packets.length,acts.flatMap(([,segs])=>segs).reduce((sum,seg)=>sum+Math.round(seg[1]*30),0),'check cut frame counts');
const end=Math.max(...packets.map(([t,len])=>t+len));
const titles=['鐘聲之前 · 啟航','林秋 · 守燈的女兒','簡晴 · 明天的工作','莫桐 · 先聽結果','金絲之劫 · 獨眼蛾','歸航 · 燈又亮了'];
const short=[';FFMETADATA1','title=歸航記｜第一島精華'];
let next=0;
for(const [i,group] of acts.entries()){
 const start=starts[next];
 next+=group[1].length;
 const finish=starts[next]??end;
 assert.ok(finish>start);
 structure[i][1]=finish;
 short.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(start*1000),'END='+Math.round(finish*1000),'title='+titles[i]);
}
writeFileSync(dir+'short.txt',short.join('\n')+'\n');
writeFileSync(dir+'structure.json',JSON.stringify(structure));
execFileSync('python',['tools/marina-soft/lantern-score.py',dir+'structure.json',dir+'nocturne.wav'],{stdio:'inherit'});
await printCocoon({dir,source:full,acts,starts,end,marks:m});
run('-f','concat','-safe','0','-i',dir+'cuts.txt','-i',dir+'nocturne.wav','-f','ffmetadata','-i',dir+'short.txt',
 '-f','f32le','-ar','48000','-ac','1','-i',dir+'wings.f32',
 '-filter_complex','[1:a]aresample=48000,volume=.84,apad[bed];[3:a]pan=stereo|c0=c0|c1=c0[ties];[0:a][bed][ties]amix=inputs=3:duration=first:normalize=0,alimiter=limit=.82:level=false:latency=1[story]',
 '-map','0:v','-map','[story]','-map_metadata','2','-map_chapters','2','-c:v','copy','-c:a','aac','-b:a','88k','-metadata','title=歸航記｜第一島精華','-movflags','+faststart',preview);
for(const [file,name] of [[full,'complete'],[preview,'highlights']]){
 run('-xerror','-i',file,'-f','null','-');
 console.log(name,statSync(file).size,probe(file));
 run('-i',file,'-vf','fps='+(35.96/probe(file))+',scale=146:-2,tile=6x6:padding=2','-frames:v','1','-q:v','2',dir+name+'.jpg');
}
