// Preview cuts from the touch walkthrough. Playwright captures no audio.
// Lay the offline piano and rain cues back over the recording for review.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
const folder=tmpdir()+'/ithaca-clips/film/', clip=folder+'screen.webm';
const marks=Object.fromEntries(JSON.parse(readFileSync(folder+'time.json','utf8')));
const length=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',clip]));
if(!marks.won||Math.abs(length-marks.won)>3)throw Error('Incomplete capture');
const delay=t=>'adelay='+Math.round(1000*t)+':all=1';
function render(name,start,duration,inputs,mix){
 execFileSync('ffmpeg',['-v','error','-y','-ss',start.toFixed(3),'-i',clip,
  ...inputs.flatMap(file=>['-i',file]),'-filter_complex',mix+'[music]',
  '-map','0:v','-map','[music]','-t',duration.toFixed(3),
  '-vf','fps=25,setsar=1','-c:v','libx264','-preset','slow','-crf','21',
  '-maxrate','820k','-bufsize','1770k','-pix_fmt','yuv420p',
  '-c:a','aac','-b:a','96k','-movflags','+faststart','../handoff/preview/歸航記-'+name+'.mp4']);
}
const start=marks.home-.42,ward=marks.ward-.22;
const piano='tools/marina-soft/piano.mp3';
render('01-翻書與入港',start,marks.ward+1.4-start,[piano,piano],
 '[1:a]volume=0.63,afade=t=out:st=9:d=2[book];[2:a]'+delay(marks.departure-start)+'[sail];[book][sail]amix=inputs=2:normalize=0,apad');
render('02-巡診與金繭',ward,length-ward,[piano,'public/voyage/rain.mp3',piano],
 '[1:a]volume=0.5,'+delay(marks.balance-ward)+'[plan];[2:a]volume=0.55,'+delay(marks.storm-ward)+'[rain];[3:a]volume=0.65,'+delay(marks.duel-ward-.7)+'[seals];[plan][rain][seals]amix=inputs=3:normalize=0,afade=t=out:st='+(length-ward-1.3)+':d=1.2,apad');
