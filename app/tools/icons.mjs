// Build the website and installed icons from the same transparent lighthouse
// used by the menu. Leave room for circular launchers on the maskable icon.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=fileURLToPath(new URL('../public/',import.meta.url));
for(const [name,px,fill] of [
 ['icon-192.png',192,.90],['icon-512.png',512,.90],['icon-maskable-512.png',512,.75],
 ['apple-touch-icon.png',180,.86],['favicon.png',64,.98]
]){
 const size=Math.round(px*fill/2)*2;
 // A shared indexed palette keeps the offline site small.
 const graph='color=c=0x072c31:s='+px+'x'+px+',format=rgb24[bg];'+
   '[0:v]scale='+size+':'+size+':flags=lanczos[fg];'+
   '[bg][fg]overlay=(W-w)/2:(H-h)/2:format=rgb:shortest=1,split[a][b];'+
   '[a]palettegen=reserve_transparent=0[pal];[b][pal]paletteuse=dither=none';
 execFileSync('ffmpeg',['-y','-loglevel','error','-i','voyage/beacon.webp','-filter_complex',graph,'-frames:v','1',name],{cwd:here});
}
