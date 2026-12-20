// Exercise the same face rig used for the three story visitors and all
// open-water practices. Export registered detail plates, not new artwork.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {tmpdir} from 'node:os';
import {readFileSync,mkdirSync} from 'node:fs';
import {CASES,FINALE_ID} from '../../src/data/index.ts';
import {portraitFor} from '../../src/ui/lantern.ts';
import {faces} from '../../src/ui/lantern-face.ts';
import assert from 'node:assert/strict';

const dir=tmpdir()+'/ithaca-clips/island/cast/';
mkdirSync(dir,{recursive:true});
const roster=CASES.filter(c=>c.id!==FINALE_ID).map(c=>c.patient.look);
assert.equal(roster.length,48);
assert.deepEqual([...roster].sort(),Object.keys(faces).sort());
const images=Object.fromEntries(roster.map(actor=>{
 const file=portraitFor(actor);
 return [file,'data:image/webp;base64,'+readFileSync('public/'+file).toString('base64')];
}));
const b=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
const faults=[];
try{
 const p=await b.newPage({viewport:{width:1280,height:920},offline:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>faults.push(e.message.slice(0,156)));
 const code=await build({stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
   import {createRoot} from 'react-dom/client';
   import {Patient} from './src/ui/LanternRoom.tsx';
   import {expression,faces,portraitFrame,phrasing} from './src/ui/lantern-face.ts';
   const root=createRoot(document.getElementById('app'));
   window.inspect=items=>root.render(<>{items.map(id=><section className="inspect" key={id}>
    {[0,1].map(k=><div key={k} className="studio"><div className="actors">
     <Patient actor={id} eventId={12} cue="q-cc" line={'他一早就往碼頭走了。我還是想問問……'}/>
    </div></div>)}
    <span>{id}</span></section>)}</>);
   window.poses=()=>Array.from(document.querySelectorAll('.cast-patient')).map((el,i)=>{
    const id=el.dataset.actor,face=faces[id],box=portraitFrame(face);
    const canvas=el.querySelector('canvas'),g=canvas.getContext('2d');
    const img=el.querySelector('img');
    const ratio=canvas.width/box.width;
    g.setTransform(ratio,0,0,ratio,-box.x*ratio,-box.y*ratio);
    const alpha=()=>g.getImageData(0,0,canvas.width,canvas.height).data.some((n,j)=>j%4===3&&n);
    const within=(x,y)=>x>=box.x&&x<=box.x+box.width&&y>=box.y&&y<=box.y+box.height;
    const white=face.eyes.every(([x,y,w,h])=>within(x-w,y-h)&&within(x+w,y+h));
    const beats=phrasing('漁船還在…港口。',face.speed,face.pause);
    const clock=face.blinks[0]+face.rest*.48;
    expression(g,id,clock,.64,'listen',[]);
    const blink=alpha();
    expression(g,id,0,0,'listen',[]);
    const empty=!alpha();
    const position=beats[0].at+beats[0].length/2;
    const nod=expression(g,id,clock,position,'answer',beats);
    const voice=alpha();
    expression(g,id,.19,position,'answer',beats);
    const open=alpha();
    if(i%2){
      expression(g,id,clock,position,'answer',beats);
      el.querySelector('.listening').style.rotate=nod+'deg';
    }else expression(g,id,0,0,'listen',[]);
    const left=80-(face.eyes.length?face.eyes[0][0]:face.mouth[0]-90)*.385;
    const y=face.eyes.length?face.eyes[0][1]:face.mouth[1]-83;
    el.style.left=left+'px';el.style.top=(90-y*.385)+'px';
    el.closest('.studio').dataset.actor=id;
    return {id,ok:!!img.naturalWidth&&open&&voice&&empty&&blink===!!face.eyes.length&&white&&within(...face.mouth)&&Math.abs(nod)<5};
   });
  `},jsx:'automatic',bundle:true,format:'iife',write:false,loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
 await p.setContent('<div class="ith" id="app"></div>');
 await p.addStyleTag({content:readFileSync('src/ui/lantern.css','utf8')+`
   body{margin:0;background:#294036;color:#ffde9a}
   #app{display:grid;grid-template-columns:repeat(4,320px)}
   .inspect{height:230px;position:relative;display:grid;grid-template-columns:1fr 1fr;overflow:hidden}
   .inspect span{position:absolute;bottom:2px;left:4px;background:#0a2425cf;padding:2px;font:13px Arial}
   .ith .inspect .studio{position:relative;overflow:hidden;box-shadow:inset 0 0 0 1px #987e54}
   .ith .inspect .studio .cast-patient{width:462px;filter:none}
  `});
 await p.evaluate(data=>{window.ithacaImages=data},images);
 await p.addScriptTag({content:code.outputFiles[0].text});
 for(let i=0;i<3;i++){
  const list=roster.slice(i*16,i*16+16);
  await p.evaluate(names=>window.inspect(names),list);
  await p.waitForFunction(first=>document.querySelector('.cast-patient')?.dataset.actor===first,list[0]);
  await p.evaluate(()=>Promise.all(Array.from(document.images).map(i=>i.decode())));
  const reports=await p.evaluate(()=>window.poses());
  assert.equal(reports.length,32);
  assert.deepEqual(reports.filter(r=>!r.ok),[]);
  await p.screenshot({path:dir+'faces'+i+'.jpg',quality:96});
 }
 await p.emulateMedia({reducedMotion:'no-preference'});
 await p.waitForTimeout(425);
 const motions=await p.locator('.ribcage').evaluateAll(nodes=>nodes.map(n=>[
  !!n.getAnimations().length,n.querySelector('.listening').style.rotate]));
 assert(motions.every(([a,r])=>a&&r));
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(136);
 assert.equal(await p.locator('.listening').evaluateAll(nodes=>nodes.filter(n=>n.style.rotate).length),0);
 assert.deepEqual(faults,[]);
 console.log('48 portraits, each checked at rest, in speech and at peak eyelid closure, plus motion transitions.');
}finally{await b.close()}
