// Hold the HTML stream between the compass and the embedded assets.
// The splash should appear even if a phone is still waiting for the rest.
import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const dir=tmpdir()+'/ithaca-clips/island/wind-loading/';
mkdirSync(dir,{recursive:true});
const chrome=await chromium.launch({channel:'chrome'});
const p=await chrome.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
const errors=[];
p.setDefaultTimeout(14000);p.on('pageerror',e=>errors.push(e.message.slice(0,240)));
let release,body;
const host=createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(204);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Content-Length':body.length});
 res.write(body.subarray(0,6144));release=()=>res.end(body.subarray(6144));
});
try{
 await new Promise(ok=>host.listen(0,'127.0.0.1',ok));
 for(const [tag,w,h]of [['風的方向',320,568],['隨身巡診',844,390],['霧港公會',390,844]]){
  body=readFileSync((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-'+tag+'.html');
  await p.setViewportSize({width:w,height:h});
  await p.goto('http://127.0.0.1:'+host.address().port+'/',{waitUntil:'commit'});
  await p.locator('#harbor-boot').waitFor();
  assert(await p.locator('#harbor-boot svg').isVisible());
  if(w===320){await p.locator('#harbor-boot small').evaluate(s=>s.getAnimations().forEach(a=>a.finish()))}
  await p.waitForTimeout(180);await p.screenshot({path:dir+w+'.jpg',quality:97});
  const t=Date.now();release();
  await p.locator('.it-home').waitFor();assert.equal(await p.locator('#harbor-boot').count(),0);
  console.log(tag,body.length,'first 6 KiB paint, full startup',Date.now()-t,'ms');
  await p.locator('.guide-trigger').tap();
  assert(await p.getByRole('button',{name:'直接進屋'}).isVisible());
 }
 assert.deepEqual(errors,[]);
}finally{await chrome.close();host.closeAllConnections();host.close()}
