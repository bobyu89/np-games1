// Use Chrome's own game surface with a two-pixel backing store. Direct JPEG
// frames stay in memory only long enough to send them to the local encoder.
// No desktop capture, extensions, microphone, other tabs or player profile.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync} from 'node:fs';

export const takeArgs=['--enable-gpu','--force-device-scale-factor=2'];
export async function screenTake(page,dir){
 const session=await page.context().newCDPSession(page);
 const fps=30;
 const encoder=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',
  '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
  '-vf','scale=iw:ih:in_range=full:out_range=tv,format=yuv420p,setsar=1',
  '-threads','4','-c:v','libx264','-crf','14','-preset','ultrafast','-g','60',
  '-movflags','+faststart',dir+'source.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const exit=once(encoder,'close');
 let failure;
 encoder.stdin.on('error',e=>{failure=e});
 const gaps=[];
 let first,last,lastAt=0,index=0,seen=0,dups=0,maxQueue=0,maxGap=0,closed=false;
 function emit(frame){
  if(encoder.stdin.destroyed||failure)return;
  encoder.stdin.write(frame);index++;
  maxQueue=Math.max(maxQueue,encoder.stdin.writableLength);
 }
 session.on('Page.screencastFrame',({metadata,data,sessionId})=>{
  void session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
  if(closed||failure)return;
  const at=metadata.timestamp;
  if(!first)first=at;
  // Keep the last sample until another scene actually replaces it, even if
  // the page sits still while the player reads a long answer.
  const target=Math.round((at-first)*fps);
  if(target<index-1)return;
  if(last){
   maxGap=Math.max(maxGap,at-lastAt);
   if(at-lastAt>.15)gaps.push([+(lastAt-first).toFixed(3),+(at-lastAt).toFixed(3)]);
  }
  while(index<target&&last&&!failure&&!encoder.stdin.destroyed){emit(last);dups++}
  last=Buffer.from(data,'base64');lastAt=at;seen++;
  if(index<=target)emit(last);
 });
 await session.send('Page.startScreencast',{format:'jpeg',quality:88,everyNthFrame:1});
 return {async stop(){
  if(closed)return;
  closed=true;
  await session.send('Page.stopScreencast').catch(()=>{});
  await session.detach().catch(()=>{});
  if(last&&!encoder.stdin.destroyed){
    const tail=Math.min(1,Math.max(0,Date.now()/1000-lastAt));
    for(let i=0;i<Math.ceil(tail*fps);i++)emit(last);
  }
  encoder.stdin.end();
  const [status]=await exit;
  const info={first,lastAt,seen,frames:index,dups,maxGap,maxQueue,fps,seconds:index/fps,status};
  console.log('game capture',info);
  writeFileSync(dir+'frames.json',JSON.stringify({...info,gaps},null,2));
  if(failure||status||!last)throw failure??Error('Video encoder finished with '+status);
 }};
}
