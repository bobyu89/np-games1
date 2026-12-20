import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=tmpdir()+'/ithaca-clips/chart/';
mkdirSync(dir,{recursive:true});
const url=pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href;
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const errors=[];
try{
 for(const [width,height] of [[390,844],[1280,720],[320,568],[844,390]]){
  const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:true});
  p.setDefaultTimeout(4400);
  p.on('pageerror',e=>errors.push(e.message.slice(0,200)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
  const tap=name=>p.getByRole('button',{name}).first().tap();
  const shot=async(name)=>{
   await p.waitForTimeout(510);await p.screenshot({path:dir+width+'-'+name+'.jpg',quality:93});
   const bad=await p.evaluate(()=>[...document.querySelectorAll('main,.chart-book,.chart-cases button,.chart-head,.chart-caption,.it-welcome')].filter(node=>node.scrollWidth>node.clientWidth+3).map(el=>el.className));
   if(bad.length)errors.push([width,name,bad]);
  };
  await p.goto(url);await shot('home');
  await tap(/自由巡診/);await shot('map');
  await tap(/腹痛 ·/);await shot('pick');
  await p.locator('[data-slot=c03a]').tap();await shot('arrive');
  await tap(/走進診間/);await shot('room');
  await tap(/海圖/);await tap(/跨島抽案/);await shot('random');
  assert.equal(await p.locator('button[data-drawn=true]').count(),1);
  await p.close();console.log(width,'ok');
 }
 assert.deepEqual(errors,[]);
}finally{await b.close()}
