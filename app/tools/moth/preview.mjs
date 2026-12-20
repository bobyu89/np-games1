// Mux the recorded gameplay and game-only score for mobile playback.
import {tmpdir} from 'node:os';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const fight=process.argv.includes('--fight');
const dir=tmpdir()+'/ithaca-clips/boss/'+(fight?'fight/':'');
const marks=JSON.parse(readFileSync(dir+'time.json','utf8'));
const video=dir+'play.webm',audio=dir+'score.webm';
const out='../handoff/preview/'+(fight?'歸航記-05-展翅與破劫.mp4':'歸航記-04-獨眼蛾挑戰歷程.mp4');
const duration=file=>Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',file]).toString().trim());
// MediaRecorder starts emitting sound at the first gesture, while the
// Playwright recording begins on page creation. Sync at the departure button.
const stats=execFileSync('ffmpeg',['-v','error','-i',video,'-t','8','-vf',
 'crop=270:28:46:625,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-','-an','-f','null','-']).toString();
let button=false,departure;
for(const m of stats.matchAll(/pts_time:([0-9.]+)\s+lavfi.signalstats.YAVG=([0-9.]+)/g)){
 if(Number(m[2])>170)button=true;
 if(button&&Number(m[2])<95){departure=Number(m[1]);break}
}
if(!departure)throw new Error('No departure frame found');
const sound=duration(audio),lead=marks.end-marks.audio-sound;
const delay=lead>1.5?2.2:0;
const start=fight?marks.cave-marks.audio+.36:0;
const trim=Math.max(0,departure-2.2)+start;
const length=fight?marks.dawn-marks.cave+2.37:Math.min(duration(video)-trim,sound+delay);
if(Math.abs(lead-delay)>.75)throw new Error('Sound and picture lengths differ');
// Align the recorded silk transients to the frame of contact. A media
// element's first audio packet does not include the recorder's output delay.
const leadMs=Number(process.env.MOTH_AUDIO_LEAD_MS??(fight?80:0));
const args=['-v','error','-y'];
const run=(...rest)=>execFileSync('ffmpeg',[...args,...rest],{stdio:'inherit'});
run('-ss',String(trim),'-i',video,'-ss',String(Math.max(0,start-delay+leadMs/1000)),'-i',audio,'-map','0:v','-map','1:a',
 '-t',String(length),'-vf','fps=25,setsar=1','-c:v','libx264','-crf','19',
 '-maxrate',fight?'920k':'650k','-bufsize','1660k','-preset','slow','-pix_fmt','yuv420p',
 '-af','adelay='+Math.round(Math.max(0,delay-start)*1000)+':all=1,volume=3dB,afade=t=in:st=0:d=0.16,afade=t=out:st='+(length-.6)+':d=0.55,apad','-c:a','aac','-b:a','112k','-movflags','+faststart',out);
run('-i',out,'-vf',fight?'fps=1/1.5,scale=145:-2,tile=6x5:padding=2':'fps=1/3,scale=150:-2,tile=6x5:padding=2','-frames:v','1','-q:v','2',dir+'movie.jpg');
run('-xerror','-i',out,'-f','null','-');
console.log('Playback',length,'s. Recorded audio',sound,'s.');
