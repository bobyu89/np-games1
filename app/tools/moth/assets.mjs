import {pages} from '../../src/data/silk-pages.ts';
export {pages};
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
export const pack=(type,path)=>'data:'+type+';base64,'+readFileSync(path).toString('base64');
// Resize only on export. The reference paintings in handoff/ remain untouched.
export function webp(path,w=1160,q=84){
 const buffer=execFileSync('ffmpeg',['-v','error','-i',path,'-vf','scale='+w+':-2:flags=lanczos','-frames:v','1','-c:v','libwebp','-quality',String(q),'-f','webp','pipe:1'],{maxBuffer:16*1024*1024});
 return 'data:image/webp;base64,'+buffer.toString('base64');
}
export function silkPack(){
 const assets={'voyage/moth-1.webp':pack('image/webp','../prototypes/atlas/art/moth-1.webp')};
 for(const key of ['T','V2'])assets['voyage/frames/'+key+'.webp']=webp('../handoff/references/'+key+'.png',1344);
 for(const key of ['bridge','wing','dawn'])assets['voyage/silk/'+key+'.mp3']=pack('audio/mpeg','public/voyage/silk/'+key+'.mp3');
 return assets;
}
