// Re-encode the original, layered paintings for both the offline and Vite builds.
// Run from app/. libwebp keeps transparency, and every layer retains its full bounds.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readdirSync,statSync} from 'node:fs';
const dst='public/voyage/lantern/',src='../assets/lantern/';
mkdirSync(dst,{recursive:true});
const subset=process.argv.slice(2);
for (const file of readdirSync(src).filter(x=>x.endsWith('.png'))){
 const name=file.slice(0,-4);
 if(subset.length&&!subset.includes(name))continue;
 const wide=name.startsWith('room-')||/^(rain|cloud)-/.test(name)||['book','deck-night','court','dais','quilt','desk','home','terrace','letters','astral'].includes(name);
 const practice=name.startsWith('room-')&&!['room-lin','room-jian','room-tong'].includes(name);
 const width=name==='attendant'?1000:name==='weave'?1020:name==='washstand'?430:name==='gate'?1086:name.startsWith('isles-')?924:practice?1152:wide?1408:name==='friend'?768:name==='lantern'?426:['yian','spinner','pillow'].includes(name)?768:676;
 const out=dst+name+'.webp';
 execFileSync('ffmpeg',['-loglevel','error','-y','-i',src+file,'-vf','scale='+width+':-2:flags=lanczos','-frames:v','1','-c:v','libwebp','-compression_level','5','-quality',practice?'79':wide?'82':'89',out]);
 console.log(name,Math.round(statSync(out).size/1024)+' KiB');
}
