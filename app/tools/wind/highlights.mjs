// Short programme cut from the full take. Audio gain in column three is
// intentionally zero for much of the expedition to make space for the piano.
import {execFileSync} from 'node:child_process';
import {writeFileSync,statSync,copyFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export async function highlights({dir,full,preview,out,sec,leaf,m,duration,chapterFile,ff,command,audit}){
 const acts=[
  ['wake','浮島下港 · 風神的皮袋',[
   [.13,1.97,0],[leaf,1.82,0],[m.book+11.7,3.97,0],
   [m.jetty+.39,4.29,0],[m.patient0-4.24,6.12,0]]],
  ['captain','駱松 · 床邊的那一夜',[
   [m.ask0-.73,2.8],[m.voice0-.22,4.13],[m.exam0+3.65,4.46],
   [m.connect0-.32,2.84],[m.balance0+1.78,3.7],[m.plan0+.03,3.18],
   [m.oral0+.61,4.31],[m.reflect0-.26,4.78]]],
  ['barley','霍樟 · 雲起風車原',[
   [m.barley+.45,3.19,0],[m.barley+6.06,3.45,0],[m.patient1+.12,2.37],
   [m.voice1-.26,3.57],[m.report1+.23,2.93],[m.reflect1-.29,3.32]]],
  ['bridge','柯蒲 · 提燈過雲橋',[
   [m.arches+.65,4.83,0],[m.ask2-.5,3.48],[m.exam2+2.66,3.34],
   [m.oral2+1.03,3.33],[m.reflect2+.97,3.8]]],
  ['gate','風門試煉 · 第四封信',[
   [m.gust+1.49,6.06,.16],[m.gates+.61,3.42,0],[m.q3+.12,3.49,0],
   [m.shadow-.16,4.59,.26],[m.q6-.22,3.03,.13]]],
  ['bellows','風袋蛙 · 三道銀結',[
   [m.solved10-.43,2.64,.5],[m.rewind-.44,3.14,.09],
   [m.solved12-.38,2.6,.5],[m.solved14-.38,m.won-m.solved14+3.39,.42]]],
  ['sunset','風歇 · 霧港的鐘聲',[
   [m.sail+.43,3.19,0],[m.port-5.41,8.25,.14],
   [m.shipmate-2.4,2.56,.44],[m.title+.41,1.59,.1]]]
 ];
 const clips=[],timeline=[],cues=[];
 let total=0;
 const remix=process.argv.includes('--remix');
 const longName=dir+'clips.txt';
 const end=acts.flatMap(x=>x[2]).length-1;
 for(const [name,label,edits] of acts){
  const start=total/30;
  timeline.push([start,label]);
  for(const [at,len,gain=.49] of edits){
   const file='strand-'+String(clips.length).padStart(2,'0')+'.mkv';
   assert(at>=0&&at+len<duration,name+' '+at+' '+len+' outside recording');
   const count=Math.round(len*30);
   const span=count/30;
   let vf='fps=30:start_time=0,trim=end_frame='+count+',scale=480:1038:flags=lanczos,setsar=1';
   if(!clips.length)vf+=',fade=in:n=6';
   if(clips.length===end)vf+=',fade=out:s='+(count-13)+':n=13';
   if(!remix)ff('-ss',sec(at),'-i',full,'-map','0:v:0','-map','0:a:0','-map_metadata','-1','-map_chapters','-1',
    '-t',sec(span),'-vf',vf,
    '-af','aresample=48000:first_pts=0,atrim=end_sample='+count*1600+',volume='+gain+',afade=in:st=0:d=0.09,afade=out:st='+sec(span-.14)+':d=0.135',
    '-c:v','libx264','-crf','19','-preset','slow','-maxrate','411k','-bufsize','677k','-pix_fmt','yuv420p','-g','60','-c:a','pcm_s16le','-ar','48000',dir+file);
   clips.push("file '"+file+"'\nduration "+span.toFixed(6));
   cues.push({group:name,at,len:span,level:gain,start:total/30});
   total+=count;
  }
  console.log(name,sec(start),sec(total/30));
 }
 writeFileSync(longName,clips.join('\n')+'\n');
 const length=total/30;
 const frames=String(command('ffprobe','-f','concat','-safe','0','-i',longName,'-select_streams','v:0','-count_packets','-show_entries','stream=nb_read_packets','-of','csv=p=0')).trim();
 assert.equal(Number(frames),total,'A cut lost a frame');
 const structure=acts.map(([name],j)=>[name,timeline[j+1]?.[0]??length]);
 writeFileSync(dir+'segments.json',JSON.stringify(cues,null,2));
 writeFileSync(dir+'structure.json',JSON.stringify(structure));
 chapterFile(dir+'trailer.txt','歸航記｜第二島精華',timeline,length);
 execFileSync('python',['tools/wind/overture.py',dir+'structure.json',dir+'reprise.wav'],{stdio:'inherit',windowsHide:true});
 ff('-f','concat','-safe','0','-i',longName,'-i',dir+'reprise.wav','-f','ffmetadata','-i',dir+'trailer.txt',
  '-filter_complex','[0:a]aresample=48000:async=1:first_pts=0[fx];[1:a]aresample=48000,volume=.89,apad[keys];[fx][keys]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.79:level=false:latency=1[score]',
  '-map','0:v','-map','[score]','-map_metadata','2','-map_chapters','2','-c:v','copy','-c:a','aac','-b:a','96k','-movflags','+faststart',preview);
 assert(Math.abs(audit(preview,timeline)-length)<.1);
 assert(statSync(preview).size<11000000,'Check the mobile preview size');
 copyFileSync(preview,out+'第二島精華.mp4');
}
