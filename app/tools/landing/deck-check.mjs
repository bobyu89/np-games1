import {chromium} from 'playwright';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {CASES} from '../../src/data/index.ts';
import assert from 'node:assert/strict';
const js=await build({stdin:{contents:`
 import {createRoot} from 'react-dom/client';
 import {flushSync} from 'react-dom';
 import {AssessmentDeck} from './src/ui/AssessmentDeck.tsx';
 const root=createRoot(document.getElementById('deck'));
 window.checkCase=exams=>{
   let part='整體',examined=[],consent=false;
   function draw(){
     flushSync(()=>root.render(<AssessmentDeck {...{exams,examined,part,consent,methods:null}}
       select={area=>{part=area;draw()}}
       perform={(e,button,done)=>{if(!done)examined.push({id:e.id,explained:true});draw()}}/>));
   }
   draw();
   if(document.querySelector('.methods button:enabled'))throw Error('consent');
   consent=true;draw();
   for(const region of document.querySelectorAll('.regions button')){
     const rect=region.getBoundingClientRect();
     const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
     if(hit?.closest('button')!==region)throw Error('covered '+region.innerText);
     region.click();
     const area=region.querySelector('b').innerText;
     if(!region.querySelector('svg path:last-child').getAttribute('d'))throw Error(area);
     for(const button of document.querySelectorAll('.methods button')){
       const e=exams.find(e=>e.id===button.dataset.exam);
       if(e.part!==area||!button.textContent.includes(e.label)||!button.textContent.includes(e.explain)||!e.finding)throw Error(e.id);
       button.click();
       button.click();
     }
   }
   return examined.map(x=>x.id).sort();
 };`,loader:'tsx',resolveDir:process.cwd()},bundle:true,jsx:'automatic',write:false});
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
 await p.setContent('<div id="app"><main class="ith bedside scene-exam"><div id="deck"></div></main></div>');
 for(const style of ['styles','ithaca','bedside','assessment'])await p.addStyleTag({content:readFileSync('src/ui/'+style+'.css','utf8')});
 await p.addScriptTag({content:js.outputFiles[0].text});
 let n=0;
 for(const c of CASES){
   const ids=await p.evaluate(exams=>window.checkCase(exams),c.exams);
   assert.deepEqual(ids,c.exams.map(e=>e.id).sort(),c.id);
   n+=ids.length;
 }
 console.log(CASES.length+' cases, '+n+' assessment entries verified.');
}finally{await b.close()}
