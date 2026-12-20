// Read the chapter book on its own, without installing the game or videos.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {copyFileSync,mkdirSync,mkdtempSync} from 'node:fs';
const {chromium,webkit,firefox}=process.env.PW_CORE?await import(pathToFileURL(process.env.PW_CORE).href):await import('playwright');
const host=process.argv.includes('--webkit')?webkit:process.argv.includes('--firefox')?firefox:chromium;
const dir=tmpdir()+'/ithaca-clips/island/prints/';
const archive=process.env.PORTABLE_GAME||'../handoff/preview';
const src=process.argv.includes('--draft')?dir+'standalone.html':archive+'/歸航記-07-觀映室.html';
const out=dir+host.name()+'/';
mkdirSync(out,{recursive:true});
const copy=mkdtempSync(out+'空房 ' )+'/觀映室.html';
copyFileSync(src,copy);
const linked=process.argv.includes('--linked');
const url=pathToFileURL(resolve(linked?src:copy)).href;
const b=await host.launch(host===chromium?{channel:'chrome'}:{executablePath:process.env['PW_'+host.name().toUpperCase()]});
const problems=[],photos=new Set();
console.log(host.name(),b.version());
try{
 for(const [width,height] of [[390,844],[320,568],[844,390],[568,320],[1280,720],[768,1024]]){
  const p=await b.newPage({offline:true,hasTouch:true,isMobile:host!==firefox&&width<1024,
    viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
  p.setDefaultTimeout(6900);
  const tap=s=>p.locator(s).first().tap();
  p.on('pageerror',e=>problems.push(e.message.slice(0,155)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url().slice(0,100))});
  const shot=async (name,fullPage=false)=>p.screenshot({path:out+name+width+'.jpg',quality:90,fullPage});
  const assertPicture=async (i,n)=>{
   const data=await p.evaluate(async()=>{
    const book=document.querySelector('dialog');
    const im=document.querySelector('#large');
    await im.decode();
    const names=[...document.querySelectorAll('dialog button,#large,#position,#caption')];
    const bad=names.filter(el=>{
     const r=el.getBoundingClientRect();
     return r.left< -1||r.top< -1||r.bottom>innerHeight+1||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+1;
    }).map(n=>n.id);
    const title=document.querySelector('#caption').getBoundingClientRect();
    const next=document.querySelector('.turn').getBoundingClientRect();
    if(title.bottom>next.top)bad.push('collision');
    if(book.scrollHeight>book.clientHeight+1)bad.push('overflow');
    return {width:im.naturalWidth,height:im.naturalHeight,id:im.src.slice(0,280),
     caption:im.alt,display:document.querySelector('#position').textContent,bad,
     target:document.querySelector('#chapters [aria-current]')?.dataset.index,
     open:book.open,larger:document.querySelector('#still').src===im.src};
   });
   assert.ok(data.open&&data.larger&&data.width>=390&&data.height>450);
   assert.equal(Number(data.target),i);
   assert.equal(data.display,(i+1)+' / '+n);
   assert.deepEqual(data.bad,[],[width,data.caption,...data.bad].join(' '));
   if(width===390)photos.add(createHash('sha256').update(data.id).digest('hex'));
  };
  await p.goto(url);
  if(linked){
   await p.waitForFunction(()=>document.querySelector('video').readyState>0||document.querySelector('video').error);
   if(await p.locator('#zoom').isHidden())await tap('#view-mode');
  }else{
   await p.locator('main.solo').waitFor();
   assert.equal(await p.locator('a:visible').count(),0);
  }
  await p.locator('#zoom').waitFor();
  await p.evaluate(()=>document.fonts.ready);
  if(!linked)assert.ok(await p.locator('#missing').isHidden());
  else assert.ok(await p.locator('footer').isVisible());
  await shot('fallback-',true);
  const tabs=width===390?[0,1,2,3,4]:[1,3,4];
  for(const tab of tabs){
   await tap('nav button:nth-child('+(tab+1)+')');
   await p.locator('#zoom').waitFor();
   const n=[6,34,12,12,15][tab];
   assert.ok(await p.locator('video').isHidden());
   const wide=await p.evaluate(()=>[...document.querySelectorAll('main,header,nav,#log,#chapters,#meta,.plates,footer')]
      .filter(el=>el.scrollWidth>el.clientWidth+1).map(x=>x.id||x.tagName));
   assert.deepEqual(wide,[]);
   if(tab===1&&width!==390){
    await tap('#groups button:nth-child(3)');await tap('[data-index="14"]');
   }
   await tap(tab===3?'#expand':'#zoom');
   const from=tab===1&&width!==390?14:0;
   await assertPicture(from,n);
   if(tab===1||tab===3)await shot(tab===1?'open-':'wide-');
   if(width===390){
    for(let i=1;i<n;i++){
     if(i%4===1)await p.keyboard.press('ArrowRight');
     else await tap('#following');
     await assertPicture(i,n);
    }
    assert.ok(await p.locator('#following').isDisabled());
   }else{
    const r=await p.locator('#large').boundingBox();
    await p.mouse.move(r.x+r.width*.77,r.y+r.height*.5);
    await p.mouse.down();
    await p.mouse.move(r.x+r.width*.2,r.y+r.height*.5,{steps:4});
    await p.mouse.up();
    await assertPicture(from+1,n);
    await tap('#previous');await assertPicture(from,n);
   }
   await tap('#shut');
   await p.locator('dialog').waitFor({state:'hidden'});
  }
  await p.close();
  console.log(width,'ok');
 }
 assert.equal(photos.size,79);
 assert.deepEqual(problems,[]);
 console.log('79 distinct chapter pictures and swipe controls checked',linked?'with the collection':'without any other files');
}finally{await b.close()}
