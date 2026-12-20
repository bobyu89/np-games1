// A cut from an actual release, with its own drawing order and framing.
// Capture earlier and current builds under identical conditions. No injected
// styles, edited screenshots or reads from a player's profile.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {faces} from '../../../src/ui/lantern-face.ts';

const before=process.argv.includes('--baseline');
const all=process.argv.includes('--all');
const folio=process.argv.includes('--folio');
const root=tmpdir()+'/ithaca-clips/island/'+(before?'ink-baseline/':'');
const dir=root+(folio?'folio/':'portraits/');
const html=before?'../assets/lantern/history/album-early.html':'../handoff/preview/歸航記-07-燈火圖冊.html';
mkdirSync(dir,{recursive:true});
const pages=all?['talk','entry','exam','balance','notes']:['talk'];
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu','--disable-webgl']});
const errors=[],gallery=[];
try{
 const view=await browser.newPage({offline:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:folio?1.5:2,reducedMotion:'reduce'});
 view.setDefaultTimeout(4600);
 view.on('pageerror',e=>errors.push(e.message.slice(0,150)));
 view.on('requestfailed',request=>errors.push(request.url().slice(0,85)));
 await view.goto(pathToFileURL(html).href);
 await view.locator('.studio.set-talk').waitFor();
 const ports=await view.evaluate(async()=>{await document.fonts.ready;return window.atlas});
 const press=folio?await (await import('../folio-shot.mjs')).proofPress(view):null;
 const tap=s=>view.locator(s).tap();
 for(const page of pages){
  await tap('[data-page='+page+']');
  for(const port of ports){
   await tap('[data-isle='+port.key+']');
   for(const c of port.cases){
    const {look,name}=c;
    await tap('.people [data-guest='+look+']');
    await view.locator('.plate.'+page).waitFor();
    await view.evaluate(async()=>Promise.all(Array.from(document.images).map(im=>im.decode())));
    const check=await view.locator('.painting').evaluate((el,{before,page,look,face,name})=>{
      const box=el.getBoundingClientRect();
      const visible=(x,y)=>x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom;
      const result={width:box.width,height:box.height,ok:true};
      if(page==='notes'){
        result.ok=el.querySelector('.log-dedication b')?.textContent===name;
      }else if(!before){
        const actor=el.querySelector('.cast-patient');
        if(actor?.dataset.actor!==look)return {...result,ok:false};
        const pose=actor.getBoundingClientRect();
        const points=[...face.eyes,face.mouth].map(([x,y])=>[pose.left+pose.width*x/face.size[0],pose.top+pose.height*y/face.size[1]]);
        result.ok=points.every(p=>visible(...p));
        result.range=points.map(([x,y])=>[Math.round(x-box.left),Math.round(y-box.top)]);
      }
      return result;
    },{before,page,look,name,face:faces[look]});
    const filename=page+'-'+look+(folio?'.webp':'.jpg');
    const row={filename,name,look,page,job:c.job,island:port.island,no:port.no,...check};
    gallery.push(row);
    if(!check.ok)errors.push(row);
    if(press)await press(dir+filename,view.locator('.painting'));
    else await view.locator('.painting').screenshot({type:'jpeg',quality:96,path:dir+filename});
   }
  }
  console.log(page,gallery.length,'stills',errors.length,'faults');
 }
 assert.equal(gallery.length,48*pages.length);
 assert.equal(await view.evaluate(()=>localStorage.length),0);
 writeFileSync(dir+'sittings.json',JSON.stringify(gallery,null,1));
 if(errors.length)console.log(JSON.stringify(errors.slice(0,6)));
 assert.equal(errors.length,0);
}finally{await browser.close()}
