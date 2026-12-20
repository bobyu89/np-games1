// Offline prototype. Keep the Blender study outside of the game asset cache.
import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const encoded={};
for(const key of [...readdirSync('tools/sunrise').map(s=>'tools/sunrise/'+s),'voyage/fogport.glb']){
 const b=readFileSync(key.startsWith('voyage')?'public/'+key:key);
 encoded['/'+key]=(key.endsWith('.glb')?gzipSync(b):b).toString('base64');
}
const result=await build({entryPoints:['tools/sun.js'],write:false,bundle:true,format:'esm',minify:true});
const shell=readFileSync('tools/sun.html','utf8').split('<canvas>')[0];
const js=result.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const loader=`
const assets=window.sunLocal={};
const files=JSON.parse(document.getElementById('data').textContent);
await Promise.all(Object.entries(files).map(async ([name,str])=>{
 const bin=Uint8Array.from(atob(str),c=>c.charCodeAt(0));
 const glb=name.endsWith('glb');
 const blob=glb?await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).blob():new Blob([bin],{type:name.endsWith('mp3')?'audio/mpeg':'image/jpeg'});
 assets[name]=URL.createObjectURL(blob);
}));
document.getElementById('loading').remove();
`;
writeFileSync('../handoff/preview/晴日航程-V6/晴日航程-離線版.html',shell+
 '<title>歸航記 ｜ 晴日航程</title><canvas></canvas><div id="loading" style="position:fixed;inset:45% 0;text-align:center;color:wheat">正在準備船與海港…</div><script type="application/json" id="data">'+JSON.stringify(encoded)+'</script><script type="module">'+loader+js+'</script>');
