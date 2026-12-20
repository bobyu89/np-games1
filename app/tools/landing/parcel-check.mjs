// Visit each of the five linked books / games from a relocated offline copy.
// Test with an empty browser context, including a change in orientation.
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const {chromium,webkit,firefox}=process.env.PW_CORE?await import(pathToFileURL(process.env.PW_CORE).href):await import('playwright');
const path=process.env.PORTABLE_GAME||'../handoff/preview';
const manifest=readFileSync(path+'/歸航記-07-SHA256.txt','utf8').trim().split(/\r?\n/);
assert.equal(manifest.length,14);
for(const line of manifest){
 const [hash,file]=line.split('  ');
 assert.match(file,/^歸航記-[^/\\:]+\.(mp4|html|jpg)$/);
 assert.equal(createHash('sha256').update(readFileSync(path+'/'+file)).digest('hex'),hash,file);
}
const viewer=pathToFileURL(path+'/歸航記-07-觀映室.html').href;
const host=process.argv.includes('--webkit')?webkit:process.argv.includes('--firefox')?firefox:chromium;
const b=await host.launch(host===chromium?{channel:'chrome'}:{executablePath:process.env['PW_'+host.name().toUpperCase()]});
const prefix=tmpdir()+'/ithaca-clips/island/parcels/';
mkdirSync(prefix,{recursive:true});
const errors=[];
try{
 const small={width:390,height:844},wide={width:844,height:390};
 const p=await b.newPage({viewport:small,hasTouch:true,isMobile:host!==firefox,offline:true});
 p.setDefaultTimeout(6400);
 p.on('pageerror',e=>errors.push(e.message.slice(0,100)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,90))});
 const wait=ms=>p.waitForTimeout(ms);
 const rotate=async box=>{
  // With Windows display scaling, Firefox can wait indefinitely for
  // fractional pixels even after the page reports the exact CSS size.
  // Require both dimensions and the changed orientation from the page.
  const resized=p.setViewportSize(box);
  const painted=p.waitForFunction(({width,height})=>
   innerWidth===width&&innerHeight===height&&
   matchMedia('(orientation: landscape)').matches===(width>height)&&
   Math.abs(visualViewport.width-width)<1&&Math.abs(visualViewport.height-height)<1,
   box,{timeout:12000});
  await Promise.race([resized,painted]);
  await (await painted).dispose();
  assert.deepEqual(p.viewportSize(),box);
 };
 const tap=s=>p.locator(s).first().tap();
 const shot=async tag=>{
  await p.evaluate(()=>document.fonts.ready);
  await wait(350);
  const issue=await p.evaluate(()=>{
   const broken=[...document.images].filter(img=>img.src&&img.complete&&!img.naturalWidth).length;
   const side=document.documentElement.scrollWidth-innerWidth;
   return broken||side>2?{broken,side}:null;
  });
  if(issue)errors.push({tag,...issue});
  await p.screenshot({path:prefix+host.name()+'-'+tag+'.jpg',quality:93});
 };
 const open=async label=>{
  console.log(host.name(),String(label));
  if(p.viewportSize()?.width!==small.width)await rotate(small);
  await p.goto(viewer,{waitUntil:'domcontentloaded'});
  const link=p.getByRole('link',{name:label}).first();
  const url=await link.evaluate(a=>a.href);
  assert.ok(existsSync(fileURLToPath(url)));
  await Promise.all([p.waitForURL(url),link.tap()]);
 };
 await open(/燈火圖冊/);
 await tap('.cast-open');
 assert.equal(await p.locator('[data-sitter]').count(),48);
 await shot('faces');
 await p.locator('.company-search input').fill('包梨');
 await tap('[data-sitter="c08d"]');
 await tap('.ribbon .play');
 assert.match(await p.locator('.cover-title').innerText(),/包梨/);
 await shot('visitor');
 await rotate(wide);await tap('.zoom');await shot('detail');
 await open(/船伴圖鑑/);
 await tap('#islands button:last-child');await tap('nav button:last-child');
 await p.locator('#view[data-key="eel"][data-step="2"]').waitFor();
 await tap('#act');await wait(860);await shot('crew');
 await open(/畫面校樣/);
 await tap('#faces');await tap('#next');await tap('#swap');
 await p.locator('#wipe').waitFor();
 await shot('proof');
 await rotate(wide);await shot('horizontal');
 for(const label of [/啟程試玩/,/高畫質試玩/]){
  await open(label);
  await p.locator('.it-home').waitFor();
  const visit=async text=>p.getByRole('button',{name:text}).first().tap();
  // Some file: origins share storage in WebKit. Use separate guests so both
  // launches start at the quay without deleting the first guest's progress.
  const hd=String(label).includes('高'),actor=hd?'jian':'zhou',speaker=hd?/簡晴/:/阮舟/;
  await visit(/自由巡診/);
  await tap('.chart-isle');await tap(hd?'[data-slot=c01b]':'[data-slot=c01d]');
  await visit(/走進診間/);await p.locator('.set-entry[data-actor='+actor+']').waitFor();
  await visit(/1\/3/);await wait(850);await shot('wash-'+(String(label).includes('高')?'hd':'pocket'));
  await rotate(wide);
  await visit(/2\/3/);await visit(/3\/3/);await visit(/開始床邊/);
  await tap('.utterance');await wait(380);
  assert.match(await p.locator('.spoken').innerText(),speaker);
  await shot('talk-wide-'+actor);await rotate(small);
  await shot('talk-'+actor);
  assert.match(await p.locator('.spoken').innerText(),speaker);
 }
 for(const label of [/三次巡診/,/群島人物簿/]){
  await open(label);
  await p.locator('img').first().evaluate(im=>im.decode());
  const size=await p.locator('img').first().evaluate(im=>[im.naturalWidth,im.naturalHeight]);
  assert.equal(size[0],String(label).includes('三次')?1520:1920);
  assert.ok(size[1]>2500);
 }
 console.log(host.name(),b.version(),'14 files matched, both games, cast, companions, comparisons, prints and rotations checked');
 assert.deepEqual(errors,[]);
}finally{await b.close()}
