// A second, small hosting target made from the exact two-chapter build.
// The Vite site and the two file:// games are left untouched.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {releaseZip} from './release-zip.mjs';
import {names} from './phone.mjs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const hash=b=>createHash('sha256').update(b).digest('hex');
const template=f=>readFileSync('tools/wind/'+f,'utf8');
const read=f=>readFileSync('public/'+f);
const directory=process.env.ITHACA_OUTPUT;
export const product=(directory||'../handoff')+'/歸航記-08-手機網站.zip';

export function compactSite(){
 const game=readFileSync((directory||'../handoff/preview')+'/'+names.full,'utf8');
 const tag='<script type="module">';
 const body=game.indexOf(tag),end=game.lastIndexOf('</script>');
 assert(body>0&&end>body&&body===game.lastIndexOf(tag));
 let shell=game.slice(0,body);
 // Base64 is useful for a single portable file. Here the browser can
 // cache the original WOFF2 under its own URL.
 const embedded=shell.match(/data:font\/woff2;base64,([a-zA-Z0-9+/=]+)/);
 assert(embedded&&embedded[1].length>150000);
 const type=Buffer.from(embedded[1],'base64');
 const face='type-'+hash(type).slice(0,14)+'.woff2';
 // Reuse the title from the website head below, once.
 shell=shell.replace(embedded[0],face).replace(/<meta name="apple-mobile-web-app-title"[^>]*>/,'');
 const code=Buffer.from(game.slice(body+tag.length,end));
 const chapter='voyage-'+hash(code).slice(0,14)+'.js';
 const sw=template('pocket-worker.js');
 const original=JSON.parse(read('manifest.webmanifest'));
 const manifest={...original,id:'./',name:'歸航記 · 隨身巡診',description:'從伊塔洛斯到埃俄利亞，照顧三位病人再迎戰守關的劫影。另有十二座島可自由巡診。',background_color:'#091f24',theme_color:'#0b2d30'};
 const icons=['apple-touch-icon.png','favicon.png',...manifest.icons.map(o=>o.src)];
 const assets={
  'manifest.webmanifest':Buffer.from(JSON.stringify(manifest)),
  [face]:type,...Object.fromEntries(icons.map(n=>[n,read(n)]))
 };
 const bytes=Object.values(assets).reduce((n,b)=>n+b.length,code.length);
 const links=readFileSync('index.html','utf8').match(/<link rel="manifest"[\s\S]+?(?=<\/head>)/)?.[0];
 assert(links);
 const loader=template('pocket-loader.js').replace('__PAGE__',JSON.stringify({chapter,weight:Math.ceil(bytes/1e6)}));
 const style='<style>#harbor-boot button{color:#ffdd9d;background:#14383c;border:1px solid #e5c38e90;border-radius:6px;min-height:44px;padding:8px 16px;font:16px sans-serif}#harbor-boot [hidden]{display:none}</style>';
 shell=shell.replace('</head>',()=>links+style+'</head>')+'<script>'+loader+'</script></body></html>';
 assert.equal(shell.match(/name="apple-mobile-web-app-title"/g)?.length,1);
 const version=hash(Buffer.concat([Buffer.from(sw+shell),code,...Object.values(assets)])).slice(0,16);
 const options={version,core:['./',...Object.keys(assets)],chapter,size:code.length};
 const worker=sw.replace('__PORT__',JSON.stringify(options));
 const files={'index.html':Buffer.from(shell),'sw.js':Buffer.from(worker),...assets,[chapter]:code};
 const total=Object.values(files).reduce((n,b)=>n+b.length,0);
 assert(total<20000000,'Check size of mobile-only site');
 return {files,version,total,chapter};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const {files,version,total}=compactSite();
 const zip=releaseZip(files);
 const check=unzipSync(zip);
 assert.equal(Object.keys(check).length,Object.keys(files).length);
 for(const [f,b]of Object.entries(files))assert.equal(hash(b),hash(check[f]));
 writeFileSync(product,zip);
 console.log(product,zip.length,hash(zip),version,total,Object.keys(files));
}
