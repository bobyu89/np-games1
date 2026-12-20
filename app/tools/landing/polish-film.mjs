// A desktop Chrome capture of the portrait touch layout. Never reuse the player's browser profile.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const dir=tmpdir()+'/ithaca-clips/film/';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,isMobile:true,hasTouch:true,offline:true,recordVideo:{dir,size:{width:390,height:844}}});
p.setDefaultTimeout(9000);
p.on('pageerror',e=>{console.error(e.message.slice(0,140));process.exitCode=1});
const log=[],start=Date.now();
const mark=name=>{log.push([name,(Date.now()-start)/1000]);console.log(log.at(-1))};
const wait=t=>p.waitForTimeout(t);
const tap=async(name,d=540)=>{await p.getByRole('button',{name}).first().tap();await wait(d)};
const first=async(s,n=0,d=470)=>{await p.locator(s).nth(n).tap();await wait(d)};
const snap=name=>p.screenshot({path:dir+name+'.jpg',quality:95});
try{
 await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href);
 await p.locator('.it-home').waitFor();await wait(460);mark('home');await wait(1400);
 await tap(/開始試玩/,6000);await tap(/顯示全文/,350);await p.getByRole('button',{name:/重新翻閱/}).waitFor();await snap('book');await wait(1480);mark('board');
 await tap(/開船前往/,200);
 await p.waitForFunction(()=>+document.querySelector('#landing-camera').dataset.elapsed>=.25,null,{timeout:22000});
 mark('departure');await p.locator('#landing').waitFor({state:'hidden',timeout:48000});
 mark('ward');await wait(1150);await snap('port');
 for(let i=1;i<=3;i++)await tap(new RegExp(i+'/3'),500);
 await tap(/開始床邊問診/,1150);await tap(/今天是哪裡/,1150);await snap('talk');
 mark('exam');await tap(/身體評估/,850);await tap(/量生命/);await tap(/取得同意/);
 await first('button[data-exam]',0,1250);await snap('exam');
 await tap(/鑑別星圖/,720);mark('stars');
 await first('.proof-card',1);await p.getByLabel('我的診斷假設').fill('心因性');await tap(/點星/,800);
 await tap(/思考提示/);await tap(/看評分方向/);await first('.proof-card',1);
 await first('.sky-node',0,620);await first('.sky-node',1,850);await snap('stars');
 await tap(/證據天秤/,400);await p.locator('canvas[data-ready=yes]').waitFor({timeout:12000});
 mark('balance');await wait(730);await tap(/左秤盤/,1450);await snap('balance');
 await tap(/問題摘要/,380);await first('.balance-summary button[aria-pressed]',0,250);await tap(/提交判斷/,720);
 mark('plan');await tap(/12 導程心電圖/,650);await tap(/現在/,1150);await snap('placed');
 await tap(/確認安排/);
 for(let j=0;j<4&&await p.locator('.it-grid button').count();j++)await first('.it-grid button');
 await tap(/向醫師回報/,680);mark('report');
 await tap(/我的診斷/);await tap(/繼續 ·/);await tap(/請您現在/);await tap(/請同意/);await tap(/繼續 ·/);
 await first('.brief-page button');await snap('report');await tap(/送出短報/);await tap(/您的胸痛/);await tap(/向林秋說明/,840);
 await tap(/確認交班/,1140);mark('reflect');await tap(/翻開手記/,720);await first('.it-body button[aria-pressed]');
 await tap(/單案試玩/,100);await p.waitForFunction(()=>Number(document.querySelector('#harbor3d')?.dataset.elapsed)>.2);
 mark('storm');await p.locator('#passage').waitFor({state:'detached',timeout:24000});
 await wait(540);await tap(/靠近洞口/,860);await tap(/提燈走近/,2450);mark('duel');
 for(const [i,n] of [1,0,2].entries()){
  await wait(740);await snap('duel'+i);await first('.it-body>button:has(small)',n,1460);
  await tap(i===2?/解開金繭/:/迎接下一擊/,410);
 }
 await wait(1750);mark('won');await snap('won');
}finally{
 const v=p.video();await p.close();await v.saveAs(dir+'screen.webm');await v.delete();await b.close();
 writeFileSync(dir+'time.json',JSON.stringify(log));
}
