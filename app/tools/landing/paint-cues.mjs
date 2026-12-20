// Contact sheets of the actual facial animation and its matching background.
// For each character compare the untouched plate with listening, speaking,
// lowering the lids and reflecting, all at the same scale and head pivot.
import {chromium} from 'playwright';
import {mkdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const dir=tmpdir()+'/ithaca-clips/island/cues/';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({offline:true,viewport:{width:1290,height:680}});
 const js=await build({stdin:{resolveDir:process.cwd(),contents:`
  import {faces,portraitBox,expression,phrasing} from './src/ui/lantern-face.ts';
  window.inspectMood=(stage,id,index)=>{
   const face=faces[id];
   const stare=face.blinks[0]+face.rest*.48;
   const [clock,dt,mood]=[[0,0,'listen'],[.73,.48,'answer'],[stare,stare,'listen'],[.83,.88,'concern'],[1.17,.37,'consent']][index];
   const head=stage.querySelector('.listening');
   const g=stage.querySelector('canvas').getContext('2d');
   const {x,y,width,height}=portraitBox;
   Object.assign(g.canvas.style,{left:100*x/face.size[0]+'%',top:100*y/face.size[1]+'%',width:100*width/face.size[0]+'%',height:100*height/face.size[1]+'%'});
   g.canvas.width=width*.75;g.canvas.height=height*.75;
   g.setTransform(.75,0,0,.75,-.75*x,-.75*y);
   const nod=expression(g,id,clock,dt,mood,phrasing('我今天有一點累。',face.speed));
   head.style.transformOrigin=face.chin.map((a,i)=>100*a/face.size[i]+'%').join(' ');
   head.style.rotate=nod+'deg';
   const pixels=g.getImageData(0,0,g.canvas.width,g.canvas.height).data;
   return {alpha:pixels.some((a,k)=>k%4===3&&a),nod};
  };`},format:'iife',write:false,bundle:true});
 await p.setContent('<html><style>body{margin:0;display:grid;grid-template-columns:repeat(5,258px);grid-template-rows:repeat(3,226px);background:#ffecce}</style><main hidden></main>');
 await p.addStyleTag({content:readFileSync('src/ui/lantern.css','utf8')+
  '.ith.studio{position:relative;overflow:hidden;background:#583126;box-shadow:0 0 0 1px #edcfaf}.ith.studio .cast-patient{width:460px;left:-130px;top:-64px}.ith.studio *{animation:none!important}'});
 await p.addScriptTag({content:js.outputFiles[0].text});
 for(const id of ['lin','jian','tong']){
  const url='data:image/webp;base64,'+readFileSync('public/voyage/lantern/'+id+'.webp').toString('base64');
  const result=await p.evaluate(([id,src])=>Array.from({length:5},(_,n)=>{
    const el=document.createElement('div');el.className='ith studio';el.dataset.actor=id;
    el.innerHTML='<div class="actors"><div class="cast-patient" data-actor="'+id+'"><div class="ribcage"><img class="still-body"><div class="listening"><img><canvas class="expression"></canvas></div></div></div></div>';
    document.body.append(el);el.querySelectorAll('img').forEach(im=>im.src=src);
    return window.inspectMood(el,id,n);
  }),[id,url]);
  assert.equal(result[0].alpha,false);
  assert.ok(result.slice(1,4).every(({alpha,nod})=>alpha&&Number.isFinite(nod)&&Math.abs(nod)<5),id);
 }
 await p.evaluate(()=>Promise.all(Array.from(document.images).map(im=>im.decode())));
 await p.screenshot({path:dir+'eyes.jpg',quality:96});
 console.log('15 facial poses rendered');
}finally{await b.close()}
