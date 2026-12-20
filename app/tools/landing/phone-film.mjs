// Create a smaller, continuous copy without trimming, retiming or losing chapters.
import {execFileSync} from 'node:child_process';
import {statSync} from 'node:fs';
import assert from 'node:assert/strict';
const base='../handoff/preview/歸航記-07-';
const full=base+'霧港燈火完整巡診.mp4',small=base+'第一島手機全程.mp4';
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'});
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_chapters','-show_entries','chapter=start_time:chapter_tags=title:format=duration:stream=codec_name,width,height','-of','json',file]));
ff('-i',full,'-map','0:v:0','-map','0:a:0','-map_metadata','0','-map_chapters','0',
  '-vf','scale=390:844:flags=lanczos,setsar=1',
  '-c:v','libx264','-crf','21','-maxrate','336k','-bufsize','610k','-preset','slow','-g','60','-pix_fmt','yuv420p',
  '-c:a','copy','-movflags','+faststart',small);
ff('-xerror','-i',small,'-f','null','-');
const a=probe(full),b=probe(small);
assert.equal(a.chapters.length,34);
assert.deepEqual(b.chapters.map(c=>[c.tags.title,c.start_time]),a.chapters.map(c=>[c.tags.title,c.start_time]));
assert.ok(Math.abs(a.format.duration-b.format.duration)<.1);
assert.ok(b.streams.some(s=>s.width===390&&s.height===844&&s.codec_name==='h264'));
assert.ok(b.streams.some(s=>s.codec_name==='aac'));
// Preserve the actual performance and avoid intersample peaks from a second AAC encode.
const soundHash=file=>execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-']).toString();
assert.equal(soundHash(full),soundHash(small));
assert.ok(statSync(small).size<20000000);
console.log(small,statSync(small).size,b.chapters.length,b.format.duration);
