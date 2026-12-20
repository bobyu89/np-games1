import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try {
 const p=await b.newPage({offline:true});p.setDefaultTimeout(6000);
 p.on('pageerror',e=>{console.log(e.message.slice(-100));process.exitCode=1});
 await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
 await p.locator('#inside').click();
 const snap=async id=>p.screenshot({path:tmpdir()+'/ithaca-clips/port'+id+'.jpg',quality:94});
 async function check(){
  for (const btn of await p.locator('.it-tabs button,.paint .hot').all()){
   const r=await btn.boundingBox();
   assert(r.x>=-1&&r.y>=0&&r.x+r.width<=p.viewportSize().width+1&&r.y+r.height<=p.viewportSize().height+1,JSON.stringify(r));
  }
 }
 for(const [width,height] of [[320,568],[430,932],[768,1024],[390,844]]){
  await p.setViewportSize({width,height});await snap(width);await check();
  if(width===390)await p.screenshot({path:'../handoff/preview/霧港公會-浮動操作.png'});
 }
 await p.getByText('看窗外',{exact:true}).click();await snap('window');
 await p.locator('.desk').click();await snap('book');await p.getByText('回到當前步驟').click();
 for(let i=1;i<=3;i++){
  await p.getByRole('button',{name:new RegExp(i+'/3')}).click();await snap('step'+i);await check();
  await p.setViewportSize({width:320,height:568});await check();await snap('tiny'+i);
  await p.setViewportSize({width:390,height:844});
 }
 await p.getByText('開始床邊問診',{exact:false}).click();await p.locator('.bedside').waitFor();
}finally{await b.close()}
