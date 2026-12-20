// Run next to the two HTMLs or above preview/. This file does not open a
// network socket for another device until a local player chooses an interface.
import {createServer} from 'node:http';
import {createReadStream,statSync,existsSync,readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {networkInterfaces} from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dirname,join} from 'node:path';
import {execFile} from 'node:child_process';

const here=dirname(fileURLToPath(import.meta.url));
export const names={second:'歸航記-08-風的方向.html',full:'歸航記-08-隨身巡診.html'};
const installed=createRequire(import.meta.url);
const loop='127.0.0.1';
const token=()=>randomBytes(16).toString('base64url');
const num=s=>s.split('.').reduce((a,x)=>(a<<8)+Number(x),0)>>>0;
const nearby=(a,b,mask)=>!!a&&/^\d+\.\d+\.\d+\.\d+$/.test(a)&&(num(a)&num(mask))===(num(b)&num(mask));
const local=ip=>/^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)/.test(ip);
function interfaces(){
 const rows=[];
 for(const [label,entries] of Object.entries(networkInterfaces())){
   for(const {internal,family,address,netmask} of entries||[]){
    if(!internal&&family==='IPv4'&&local(address)&&netmask&&num(netmask)>0)
      rows.push({label,address,netmask});
   }
 }
 return rows.sort((a,b)=>Number(/Wi-Fi|WLAN|無線/i.test(b.label))-Number(/Wi-Fi|WLAN|無線/i.test(a.label)));
}
function qr(text){
 // Use the local copy installed with npm. Never ask a QR website for a code.
 const paths=[join(dirname(process.execPath),'node_modules','npm','node_modules','qrcode-terminal','vendor','QRCode'),
 'qrcode-terminal/vendor/QRCode','npm/node_modules/qrcode-terminal/vendor/QRCode'];
 for(const file of paths){
  try{
   const QR=installed(file),q=new QR(-1,0);q.addData(text);q.make();
   const m=q.modules,n=m.length+8;let path='';
   for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
   return '<svg class="qr" role="img" aria-label="用手機相機掃碼" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges"><rect fill="#fff" width="100%" height="100%"/><path d="'+path+'"/></svg>';
  }catch{/* Typing the link still works with a minimal Node installation. */}
 }
 return '';
}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const style=`
:root{color-scheme:dark;font-family:"Microsoft JhengHei","PingFang TC",sans-serif;background:#0e282a;color:#f9efd6}
*{box-sizing:border-box}
body{margin:0 auto;background:linear-gradient(140deg,#144142,#071e23);min-height:100dvh;padding:clamp(12px,4vw,38px)}
main{max-width:560px;margin:auto;box-shadow:0 18px 58px #081b1b66;border:1px solid #e7b96860;border-radius:6px 28px;overflow:hidden;background:#0c2c2e}
header{height:clamp(145px,26dvh,245px);background-position:center 53%;background-size:cover;display:flex;align-items:end}
section{padding:clamp(17px,5vw,32px);padding-top:8px}
h1{font-family:KaiTi,"DFKai-SB",serif;font-weight:500;letter-spacing:.24em;font-size:clamp(32px,7vw,48px);color:#fff0c8;text-shadow:0 3px 6px #111;padding:0 0 4px 6%;margin:0}
h2{font-size:18px;letter-spacing:.08em;color:#ffd999;margin:.66em 0}
p{font-size:16px;line-height:1.75;margin:.78em 0}
a,button,.tip{background:#173d3d;color:inherit;padding:15px 17px;border:1px solid #caa66c96;border-radius:6px 15px;text-decoration:none;display:block;text-align:left;width:100%;font-size:17px;margin:14px auto;cursor:pointer;line-height:1.4}
a:hover,button:hover{box-shadow:0 0 0 3px #d9bf7370} a:active,button:active{scale:.99}
a small,button small{display:block;opacity:.87;line-height:1.66;font-size:14px;margin-top:3px}
.main{background:linear-gradient(#fff1bd,#e3b25c);color:#193637;font-weight:650}
small,footer,.tip{font-size:14px;line-height:1.75;color:#dec8a3}.main small{color:#153536;opacity:1}a small{font-size:clamp(13px,3.5vw,15px)}
svg.qr{display:block;margin:17px auto;width:min(272px,66vw,34vh);border-radius:6px}
code{display:block;overflow-wrap:anywhere;text-align:center;user-select:all;font-size:14px}
button{font:inherit}form{margin:0}.tip{cursor:default}
details{margin:17px 0;border-block:1px solid #deb67547}
summary{cursor:pointer;color:#f1d19b;padding:14px 0}
details a{font-size:15px;margin-top:0;padding:12px}
details p{font-size:14px;color:#efdcbb}
@media(min-width:780px) and (max-height:820px){
 main:has(.qr){max-width:880px;display:grid;grid-template-columns:35% 65%}
 main:has(.qr) header{height:100%;padding:12px;background-position:49% 50%}
 main:has(.qr) section{padding:15px 25px}svg.qr{width:min(234px,34vh)}
}
`;
function shell(cover,inner){
 return '<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0c2c2e"><title>歸航記｜隨身試玩</title><style>'+style+'</style><body><main><header style="background-image:linear-gradient(transparent 25%,#0c2c2e 99%),url('+cover+')"><h1>歸航記</h1></header><section>'+inner+'</section></main></body></html>';
}
function preview(cover,sizes){
 return shell(cover,`<h2>選一段航程</h2>
 <p>跟著見習專科護理師伊安，聽病人說完他的故事。直握手機就能巡診，轉橫看港口和風門。</p>
 <a class="main" href="second">風的方向　›<small>第二島與風袋蛙試煉　·　${sizes.second} MB</small></a>
 <a href="full">從霧港出航　›<small>兩章主線與十二島巡診　·　${sizes.full} MB</small></a>
 <details><summary>把遊戲檔留在手機裡</summary>
 <p>瀏覽器若能開啟本機 HTML，可下載之後離線玩。若只看到靜態預覽，請回這裡點上方的遊戲。換開啟方式前，記得先在遊戲首頁另存「航程存檔」。</p>
 <a href="second" download="${names.second}">下載第二島 · ${sizes.second} MB</a>
 <a href="full" download="${names.full}">下載兩章與自由巡診 · ${sizes.full} MB</a>
 </details>
 <footer>兩種版本分開記錄。請在 Safari 或 Chrome 開啟，等首頁出現再離開這個網路。如需重新載入，請保持電腦分享中。<br>虛構教學試演，內容待審閱。</footer>`);
}
function reply(res,code,body,type='text/html; charset=utf-8'){
 res.writeHead(code,{'Content-Type':type,'Content-Length':Buffer.byteLength(body)});res.end(body);
}
function base(res){
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
}
function deny(res){reply(res,404,'連結已關閉或無法使用。請從電腦重新掃碼。','text/plain; charset=utf-8')}
const close=server=>new Promise(resolve=>{if(!server?.listening)return resolve();server.close(resolve);server.closeAllConnections()});
function listen(server,host,port){
 return new Promise((ok,fail)=>{
   const onError=err=>{server.removeListener('listening',up);fail(err)};
   const up=()=>{server.removeListener('error',onError);ok(server.address().port)};
   server.once('error',onError);server.once('listening',up);server.listen(port,host);
 });
}
export function library(folder){
 const files={},sizes={};
 for(const [k,name] of Object.entries(names)){
   const path=join(folder,name);
   const n=statSync(path).size;
   if(n<1000000)throw Error('缺少遊戲檔 '+name);
   files[k]={path,n};sizes[k]=(n/1e6).toFixed(1);
 }
 const cover=readFileSync(files.second.path,'utf8').match(/"voyage\/aeolia\/zephyr\.webp":"(data:image\/webp;base64,[a-zA-Z0-9+/=]+)"/)?.[1]||'';
 return {files,sizes,cover};
}
export async function give(books,adapter,port=3186){
 const {address,netmask}=adapter;
 if(!local(address)&&address!==loop)throw Error('請選用私人區域網路。');
 const path='/'+token()+'/';
 const menu=preview(books.cover,books.sizes);
 const routes=new Map(Object.entries(books.files).map(([id,f])=>[path+id,f]));
 const server=createServer({requestTimeout:18000,headersTimeout:10000},(req,res)=>{
  base(res);
  if(!nearby(req.socket.remoteAddress,address,netmask)||req.headers.host!==address+':'+server.address().port||
    (req.method!=='GET'&&req.method!=='HEAD'))return deny(res);
  if(req.url===path)return reply(res,200,menu);
  const item=routes.get(req.url);
  if(!item)return deny(res);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':item.n});
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(item.path);
  res.once('close',()=>stream.destroy());stream.once('error',()=>res.destroy());stream.pipe(res);
 });
 const bound=await listen(server,address,port);
 return {address,link:'http://'+address+':'+bound+path,stop:()=>close(server)};
}

export async function desk(folder,{adapters=interfaces(),port=3186,idle=90*60*1000}={}){
 const books=library(folder);
 const ticket='/'+token();
 let share=null,changing=false,expiry,until=0,expired=false;
 const off=async()=>{
  clearTimeout(expiry);
  const old=share;share=null;await old?.stop();
 };
 const home=(msg='')=>{
   const options=adapters.map(({label,address},i)=>'<form method="post" action="'+ticket+'/select/'+i+'"><button'+(i?'':' class="main"')+'>用 '+escape(label)+' 開啟連線<small>'+escape(address)+'</small></button></form>').join('');
   const notes='<footer>僅適合信任的私人網路。這是本機 HTTP 試玩，連到同一網段且取得連結的人都能開啟這兩份遊戲。關閉指令視窗即可結束連線。</footer>';
   if(expired&&!msg)msg='上一個連結已到期。再選一次網路，就能取得新的 QR 碼。';
   let body=msg?'<p role="alert">'+escape(msg)+'</p>':'';
   if(share){
     const mark=qr(share.link);
     body+='<h2>'+(mark?'用手機相機掃碼':'用手機瀏覽器開啟')+'</h2><p>讓手機和這台電腦連到同一個 Wi‑Fi。'+(mark?'也可以直接輸入下方網址。':'')+'</p>'+mark+
       '<code>'+share.link+'</code><form action="'+ticket+'/stop" method="post"><button>停止分享　·　換一個網路</button></form>'+
       '<p class="tip">連線將在電腦時間 '+new Date(until).toLocaleTimeString('zh-TW',{hour12:false})+' 結束。下次用同一個網路位址與瀏覽器開啟較容易接續進度。手機無法連上時，請確認不是訪客網路，也可以直接開啟下載的單檔 HTML。</p>';
   }else{
     body+='<h2>連手機試玩</h2><p>請選擇與手機相同的私人網路。連線後才會出現手機用的網址和 QR 碼。分享範圍只有《歸航記》的兩個遊戲檔。</p>'+
       (options||'<p class="tip">沒有偵測到私人網路。連上 Wi‑Fi 後，請關閉指令視窗並重開連線工具。</p>');
   }
   return shell(books.cover,body+notes);
 };
 const server=createServer(async(req,res)=>{
   base(res);
   // A local POST carries its Origin. Do not send the control URL outside this origin.
   res.setHeader('Referrer-Policy','same-origin');
   res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
   const host=loop+':'+server.address().port;
   if(req.headers.host!==host||req.socket.remoteAddress!==loop)return deny(res);
   if(req.url===ticket&&req.method==='GET'){
     if(share)res.setHeader('Refresh',Math.max(1,Math.ceil((until-Date.now()+400)/1000)));
     return reply(res,200,home());
   }
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||changing)return deny(res);
   req.resume();
   const n=adapters.findIndex((_,i)=>req.url===ticket+'/select/'+i);
   if(req.url!==ticket+'/stop'&&n<0)return deny(res);
   changing=true;
   try{
    await off();expired=false;
    if(n>=0){
      share=await give(books,adapters[n],port);
      until=Date.now()+idle;
      expiry=setTimeout(()=>{expired=true;void off()},idle);
    }
    res.writeHead(303,{Location:ticket});res.end();
   }catch(e){
     reply(res,409,home(e.code==='EADDRINUSE'?'這個連接埠已被使用，請關閉先前的分享視窗再試一次。':'連線無法開啟。請確認網路仍然連線，或選擇其他介面。'));
   }finally{changing=false}
 });
 const n=await listen(server,loop,0);
 return {url:'http://'+loop+':'+n+ticket,stop:async()=>{await close(server);await off()}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const folder=[here,join(here,'preview'),join(here,'../../../handoff/preview')].find(path=>existsSync(join(path,names.full))&&existsSync(join(path,names.second)));
 if(!folder){
   console.error('請先完整解壓縮試玩包。連線工具和兩個遊戲檔需要放在一起。');
   process.exitCode=1;
 }else{
   const station=await desk(folder);
   console.log('《歸航記》手機連線\n\n電腦控制頁　'+station.url+'\n\n請在電腦瀏覽器選網路，然後用手機掃碼。\n遊玩時留著這個視窗，按 Ctrl+C 即可結束。\n');
   if(process.platform==='win32'&&!process.argv.includes('--no-open'))execFile('rundll32.exe',['url.dll,FileProtocolHandler',station.url],{windowsHide:true},()=>{});
   const done=async()=>{await station.stop();process.exit(0)};
   process.once('SIGINT',done);process.once('SIGTERM',done);
 }
}
