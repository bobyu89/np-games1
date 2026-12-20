// Inspect the port, the first-person walk and the timed mooring without
// skipping a single transition. --pair also opens the saved older HTMLs.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=tmpdir()+'/ithaca-clips/island/wind-pace/';
mkdirSync(dir,{recursive:true});
const errors=[],output=[];
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 for(const version of process.argv.includes('--pair')?['original','current']:['current']){
  for(const first of [true,false]){
   const root=version==='original'?dir+'original':(process.env.PORTABLE_GAME||'../handoff/preview');
   const url=pathToFileURL(root+'/歸航記-08-'+(first?'隨身巡診':'風的方向')+'.html').href;
   const p=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1.5});
   p.setDefaultTimeout(30000);
   p.on('pageerror',e=>errors.push(e.message.slice(0,175)));
   const record={version,chapter:first?1:2,points:[]};
   const c=await p.context().newCDPSession(p);
   await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:0,right:0,top:54,bottom:34}});
   await p.goto(url);await p.locator('.it-home').waitFor();
   const canvas=first?'#landing-camera':'.wind-passage canvas';
   await p.locator('.guide-trigger').tap();await p.locator('#from-sea').tap();
   const clock=()=>p.evaluate(()=>performance.now());
   const until=t=>p.waitForFunction(([css,t])=>+document.querySelector(css)?.dataset.elapsed>=t,[canvas,t]);
   await until(.15);const start=await clock();
   const shot=async(tag)=>p.screenshot({path:dir+version+(first?'-1-':'-2-')+tag+'.jpg',quality:96});
   for(const [t,k] of [[2.95,'sea'],[9.36,'quay'],...(first?[[16.32,'road'],[21.28,'door']]:[])]){
    await until(t);
    const state=await p.locator(canvas).evaluate(el=>[+el.dataset.elapsed,el.width,el.height]);
    record.points.push([k,...state]);await shot(k);
   }
   await p.locator(first?'#landing':'.wind-passage').waitFor({state:'hidden'});
   await p.locator('.scene-port').waitFor();
   record.duration=(await clock()-start)/1000;
   await p.waitForTimeout(650);await shot('bed');
   const bounds=first?[22.7,25.5]:[12,14];
   assert(record.duration>=bounds[0]&&record.duration<bounds[1],'travel '+record.duration);
   await p.getByRole('button',{name:/1\/3/}).tap();
   await p.getByRole('button',{name:/2\/3/}).waitFor();
   console.log(JSON.stringify(record));output.push(record);
   await p.close();
  }
 }
 assert.deepEqual(errors,[]);
 writeFileSync(dir+'approach.json',JSON.stringify(output,null,2));
}finally{await browser.close()}
