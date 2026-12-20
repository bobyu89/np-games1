// The uncut and phone editions share the original timebase, audio and chapters.
// The highlight reel has its own piano performance, timed to the cuts below.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {highlights} from './highlights.mjs';
const dir=tmpdir()+'/ithaca-clips/island/wind-film/';
const out='../handoff/preview/歸航記-08-';
const video=dir+'source.mp4',audio=dir+'score.webm';
const full=dir+'campaign.mp4',small=dir+'phone.mp4',preview=dir+'short.mp4';
const read=(file)=>JSON.parse(readFileSync(dir+file+'.json','utf8'));
const capture=read('frames'),marks=read('marks');
const sec=x=>x.toFixed(4);
const command=(tool,...args)=>execFileSync(tool,['-v','error',...args],{maxBuffer:16000000,windowsHide:true});
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-y',...args],{stdio:'inherit',windowsHide:true});
const info=file=>JSON.parse(command('ffprobe','-show_chapters','-show_entries','chapter=start_time,end_time:chapter_tags=title:format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate','-of','json',file));
const inspect=file=>Number(info(file).format.duration);
const flag=name=>process.argv.includes('--'+name);
assert.equal(capture.status,0);
const pixels=command('ffmpeg','-i',video,'-t','7','-vf','fps=30,scale=2:2,format=rgb24','-an','-f','rawvideo','-');
let lead=0,green=0;
for(let i=0;i<pixels.length;i+=12){
 if([0,3,6,9].every(k=>pixels[i+k+1]>232&&pixels[i+k]<29&&pixels[i+k+2]<29))green++;
 else if(green>=2){lead=(i/12+.15)/30;break}
 else green=0;
}
assert(lead>0,'The uncut recording is missing its sync marker');
const m=Object.fromEntries(Object.entries(marks).map(([k,v])=>[k,v-marks.home]));
const duration=Math.min(inspect(video)-lead,m.end);
let sound=inspect(audio);
if(!Number.isFinite(sound)){
 const rows=String(command('ffprobe','-select_streams','a:0','-show_entries','packet=pts_time,duration_time','-of','csv=p=0',audio)).trim();
 const [pts,length]=rows.split(/\r?\n/).at(-1).split(',').map(Number);
 sound=pts+length;
}
const moving=[
 [m.book,m.book+18],[m.jetty,m.patient0],[m.barley,m.patient1],[m.arches,m.patient2],[m.gust,m.gates],
 [m.shadow,m.q6],[m.solved10,m.q11],[m.solved12,m.q13],[m.solved14,m.won],[m.won,m.sail],[m.sail,m.port]
];
const holes=capture.gaps.filter(([t,d])=>moving.some(([a,b])=>Math.min(t+d-lead,b)-Math.max(t-lead,a)>.79));
console.log('sync check',{lead,sound,duration,drift:sound-duration,largest:capture.maxGap,holes});
assert(!holes.length,'Repeated moving frames in the capture, retake');
assert(Number.isFinite(duration)&&duration>250&&Math.abs(sound-duration)<1.82,'check the two clocks before printing');
let leaf;
for(let i=Math.round((m.book+lead-.3)*30);i<Math.floor(pixels.length/12);i++){
 if([0,3,6,9].every(k=>{
  const j=i*12+k;
  return pixels[j]>141&&pixels[j+1]>98&&pixels[j]-pixels[j+2]>36;
 })){leaf=(i+2)/30-lead;break}
}
assert(leaf>0&&Math.abs(leaf-m.book)<1.5,'The first chapter should open on parchment');
const chapters=[
 ['home','第二章 · 風的方向'],['book','航海日誌 · 風神的皮袋'],['jetty','晴空 · 浮島下港'],
 ...['駱松','霍樟','柯蒲'].flatMap((name,i)=>[
  ...(i===0?[]:[[i===1?'barley':'arches',i===1?'雲起 · 騎驢穿過風車原':'細雨 · 提燈過雲橋']]),
  ['patient'+i,name+' · '+['老船長的委託','燻魚坊的師傅','漁市拍賣人'][i]],
  ['ask'+i,name+' · 床邊問診'],['exam'+i,name+' · 身體評估'],
  ['stars'+i,name+' · 鑑別星圖'],['balance'+i,name+' · 證據天秤'],
  ['plan'+i,name+' · 照護調度台'],['report'+i,name+' · 向醫師回報'],
  ['oral'+i,name+' · 孟拓的追問'],['reflect'+i,name+' · 甲板手記']
 ]),
 ['gust','雷雨 · 乘吊籃上風門'],['gates','第四封信 · 岳楊'],
 ['q0','第一門 · 問診'],['q2','第二門 · 身評'],['q4','第三門 · 答辯'],
 ['cave','風眼神殿 · 風袋蛙現身'],['q6','第一擊 · 四頁手記'],
 ['q11','第二擊 · 重播安排'],['q13','第三擊 · 陌生船員'],
 ['won','解咒 · 借一口西風'],['sail','歸航 · 霧港的鐘聲'],['port','回港手記 · 新的船伴'],['history','破劫紀錄 · 回顧補練']
];
const at=k=>k==='book'?leaf:k==='home'?0:k.match(/^(?:balance|stars|exam|report)/)&&m['picture-'+k]?Math.max(m[k],m['picture-'+k]-.24):m[k];
const contents=chapters.map(([k,title])=>[at(k),title]);
function chapterFile(file,title,items,span){
 const text=[';FFMETADATA1','title='+title];
 for(const [i,[t,label]]of items.entries()){
  const end=items[i+1]?.[0]??span;
  assert(0<=t&&t<end,label);
  text.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(t*1000),'END='+Math.round(end*1000),'title='+label);
 }
 writeFileSync(file,text.join('\n')+'\n');
}
chapterFile(dir+'campaign.txt','歸航記｜第二章 · 風的方向',contents,duration);
console.log('chapters',contents.length,leaf);
if(flag('probe-only'))process.exit(0);
const audit=(file,expected)=>{
 const data=info(file);
 const vf=data.streams.find(s=>s.codec_name==='h264');
 assert(vf&&vf.height>vf.width&&vf.r_frame_rate==='30/1','portrait 30p');
 assert(data.streams.some(s=>s.codec_name==='aac'));
 assert.equal(data.chapters.length,expected.length);
 data.chapters.forEach((c,i)=>{
  assert.equal(expected[i][1],c.tags.title);
  assert(Math.abs(+c.start_time-expected[i][0])<.072,'chapter offset');
 });
 ff('-xerror','-i',file,'-f','null','-');
 const length=+data.format.duration;
 console.log(file.split('/').at(-1),vf.width+'x'+vf.height,length,statSync(file).size,expected.length);
 const name=file.slice(0,-4);
 ff('-i',file,'-vf','fps='+(35.99/length)+',scale=146:-2,tile=6x6:padding=2','-frames:v','1','-q:v','2',name+'.jpg');
 return length;
};
const videoCodec=['-c:v','libx264','-pix_fmt','yuv420p','-g','60','-movflags','+faststart'];
if(!flag('reel-only')&&!flag('phone-only')){
 const offset=Number(process.env.WIND_AUDIO_LEAD_MS??20)/1000;
 const dynamics="volume='if(lt(t,"+sec(m.jetty-.4)+"),1.04,1.21)':eval=frame,alimiter=limit=.79:level=false:latency=1";
 ff('-ss',sec(lead),'-i',video,'-ss',sec(Math.max(0,offset)),'-i',audio,'-f','ffmetadata','-i',dir+'campaign.txt',
  '-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2','-t',sec(duration),
  '-vf','fps=30,setsar=1','-af','adelay='+Math.round(Math.max(0,-offset)*1000)+':all=1,'+dynamics+',afade=t=out:st='+sec(duration-.6)+':d=0.56,apad',
  ...videoCodec,'-crf','17','-maxrate','1800k','-bufsize','3200k','-preset','medium','-c:a','aac','-b:a','96k',full);
 assert(Math.abs(audit(full,contents)-duration)<.1);
 copyFileSync(full,out+'風的方向完整巡診.mp4');
}
if(!flag('reel-only')){
 // Keep UI labels legible on the original phone viewport. Retry at a
 // tighter VBV limit before offering a link above the 20 MB mobile target.
 for(const [w,h,rate,max] of [[480,1038,343,811],[422,914,298,670],[390,844,244,552]]){
   ff('-i',full,'-map','0:v:0','-map','0:a:0','-map_metadata','0','-map_chapters','0',
    '-vf','scale='+w+':'+h+':flags=lanczos,setsar=1',...videoCodec,'-preset','slow','-crf','20','-maxrate',rate+'k','-bufsize',max+'k','-c:a','copy',small);
   if(statSync(small).size<19999999)break;
 }
 assert(statSync(small).size<20000000,'phone movie exceeds 20 MB');
 assert(Math.abs(audit(small,contents)-inspect(full))<.1);
 const soundtrack=file=>String(command('ffmpeg','-i',file,'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-'));
 assert.equal(soundtrack(small),soundtrack(full));
 copyFileSync(small,out+'第二島手機全程.mp4');
}
if(!flag('phone-only')&&!flag('no-reel')){
 await highlights({dir,full,preview,out,sec,leaf,m,duration,chapterFile,ff,command,audit});
}
