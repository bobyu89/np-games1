// Test two ways the software keyboard changes the usable area. Resize a
// real viewport, then separately simulate overlay positions on the Visual
// Viewport. We cannot open the native iOS or Android keyboard on Windows.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {readFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=tmpdir()+'/ithaca-clips/island/';
const folder=root+'wind-keyboard/';
mkdirSync(folder,{recursive:true});
const game=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-風的方向.html').href;
const key='ithaca.aeolia.sample.v1.aeolia';
const previous=readFileSync(root+'wind-quick/0-stars.json','utf8');
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},offline:true});
page.setDefaultTimeout(9200);
const errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,185)));
const shot=tag=>page.screenshot({path:folder+tag+'.jpg',quality:94});
const cd=await page.context().newCDPSession(page);
const tap=async el=>{const r=await el.boundingBox();await page.touchscreen.tap(r.x+r.width*.5,r.y+r.height*.5)};
const windowArea=async(height,y=0,zoom=1)=>page.evaluate(([height,y,zoom])=>{
  const v=visualViewport;
  for(const [name,value] of Object.entries({height,offsetTop:y,scale:zoom})){
   if(height===null)delete v[name];
   else Object.defineProperty(v,name,{value,configurable:true});
  }
  v.dispatchEvent(new Event('resize'));v.dispatchEvent(new Event('scroll'));
},[height,y,zoom]);
const cases=[[390,844,486],[320,568,304],[375,667,353],[430,932,503],[844,390,192],[568,320,150]];
const cover=[...cases,[390,844,544,99],[393,852,490,257],[768,1024,554,211],[844,390,155,130],[430,932,604],[360,800,363,180]];
const coords=async()=>page.evaluate(()=>{
 const chart=document.querySelector('.scene-stars');
 const fields=[...chart.querySelectorAll('form input,form button')].map(el=>{
  const {left,top,bottom,width,height}=el.getBoundingClientRect();
  return {left,top,bottom,width,height,onTop:el.contains(document.elementFromPoint(left+width/2,top+height/2))};
 });
 return {height:chart.clientHeight,position:chart.style.top,fit:chart.style.height,fields};
});
let count=0;
try{
 await page.goto(game);
 for(const overlay of [false,true]){
  for(const [width,height,h,offset=0]of overlay?cover:cases){
   const tag=(overlay?'cover':'resize')+'-'+width+'-'+h;
   await page.setViewportSize({width,height});
   const notch=overlay&&[393,844].includes(width);
   const insets=!notch?{top:0,bottom:0,left:0,right:0}:width>height?{left:52,right:52,top:0,bottom:21}:{top:50,bottom:34,left:0,right:0};
   await cd.send('Emulation.setSafeAreaInsetsOverride',{insets});
   await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,previous]);await page.reload();
   await page.getByRole('button',{name:/繼續(?:旅程|試玩)/}).tap();
   const field=page.locator('.recall-log form input'),button=page.locator('.recall-log form button');
   const panel=page.locator('.firmament');
   await page.locator('.recall-list .proof-card').first().tap();
   const original=(await panel.boundingBox()).height;
   await field.tap();
   if(overlay){
    await windowArea(h,offset,1.6);
    assert.equal((await coords()).fit,'','pinch zoom is independent');
    await windowArea(h,offset);
   }else await page.setViewportSize({width,height:h});
   await page.keyboard.insertText('第二次巡診');
   await page.waitForTimeout(160);
   const data=await coords();
   const [input,add]=data.fields;
   await shot(tag);
   assert.equal(await button.isEnabled(),true);
   for(const box of [input,add]){
    assert(box.top>=offset&&box.bottom<=offset+h&&box.height>=41&&box.onTop,tag+' '+JSON.stringify(data));
   }
   assert(input.width>=130,tag+' input too narrow');
   // Touch the physical point once. Using locator.click here would let
   // an automation library wait for reflow or find a new point.
   await tap(button);await page.waitForTimeout(170);
   const ideas=page.locator('.recall-ideas button');
   assert.equal(await ideas.count(),1,tag+' lost an activation on blur');
   if(overlay)await windowArea(null);
   else await page.setViewportSize({width,height});
   await page.waitForTimeout(170);
   assert.equal((await coords()).fit,'');
   assert(Math.abs((await panel.boundingBox()).height-original)<1);
   assert.equal(await page.locator('.idea-star').count(),1);
   const recall=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).recall,key);
   assert.equal(recall.ideas[0].title,'第二次巡診');assert(recall.ideas[0].clue);
   if(width===390){
    await field.tap();await page.keyboard.insertText('下一次巡診');
    await field.press('Enter');
    await page.waitForTimeout(250);
    assert.equal(await ideas.count(),2);
    assert.equal(await field.inputValue(),'');
    await shot(tag+'-done');
    await page.reload();
    await page.getByRole('button',{name:/繼續(?:旅程|試玩)/}).tap();
    await page.locator('.idea-star').last().waitFor();
    assert.deepEqual(await page.locator('.idea-star b').allTextContents(),['第二次巡診','下一次巡診']);
    const restored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).recall,key);
    assert.equal(restored.ideas[0].clue,recall.ideas[0].clue);
    assert.equal(restored.ideas[1].clue,recall.ideas[0].clue);
   }
   count++;console.log(tag,'ok');
  }
 }
 assert.deepEqual(errors,[]);console.log(count,'keyboard layouts passed, submit by tap and return');
}catch(e){await shot('fail');throw e}
finally{await browser.close()}
