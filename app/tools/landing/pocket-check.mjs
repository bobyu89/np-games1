// Both offline builds must ship the same adventure. Inspect the hydrated
// resources after decompression and compare real test-run ledgers if present.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const full='../handoff/preview/歸航記-霧港公會.html';
const slim='../handoff/preview/歸航記-07-隨身巡診.html';
const source=readFileSync(full,'utf8'),split='Object.assign(globalThis,',part=source.indexOf(split);
const end=source.indexOf(');',part);
const setup=JSON.parse(source.slice(part+split.length,end));
const graphic=setup.ithacaImages;
const bundle=source.slice(end+2,source.lastIndexOf('</script>'));
const sha=x=>createHash('sha256').update(x).digest('hex');
// The moth rig uses a registered sheet. Its fine wing margins are kept
// at native density even in the portable build.
const fixed=Object.entries(graphic).filter(([k])=>k==='art/live/shadow-moth.webp'||!k.endsWith('.webp')&&!k.endsWith('.mp4')).map(([k])=>k);
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--disable-webgl']});
try{
 const p=await b.newPage({offline:true,viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const issues=[];
 p.on('pageerror',err=>issues.push(err.message.slice(0,124)));
 p.on('requestfailed',r=>issues.push(r.url().slice(0,98)));
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,115))});
 await p.addInitScript(()=>{
  const attach=Node.prototype.appendChild;
  Node.prototype.appendChild=function(node){
   if(node instanceof HTMLScriptElement&&node.type==='module')window.loadedGame=node.textContent;
   return attach.call(this,node);
  };
  const append=Element.prototype.append;
  Element.prototype.append=function(...args){
   for(const item of args)if(item instanceof HTMLScriptElement&&item.type==='module')window.loadedGame=item.textContent;
   return append.apply(this,args);
  };
 });
 await p.goto(pathToFileURL(slim).href);await p.locator('.it-home').waitFor({timeout:4500});
 const test=await p.evaluate(async fixed=>{
  const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))).map(c=>c.toString(16).padStart(2,'0')).join('');
  const all=window.ithacaImages;
  const values={};
  for(const name of fixed)values[name]=await hash(all[name]);
  for(const src of [window.paintURL,...window.isleMaps,...Object.values(all).filter(s=>s.startsWith('data:image'))]){
    const pic=new Image();pic.src=src;await pic.decode();
  }
  await document.fonts.ready;
  return {bundle:await hash(window.loadedGame),values,keys:Object.keys(all).sort(),atlas:window.atlas,trial:window.silkPages};
 },fixed);
 assert.equal(test.bundle,sha(bundle));
 assert.deepEqual(test.keys,Object.keys(graphic).sort());
 for(const k of fixed)assert.equal(test.values[k],sha(graphic[k]),k);
 assert.deepEqual(test.atlas,setup.atlas);
 assert.deepEqual(test.trial,setup.silkPages);
 assert.deepEqual(issues,[]);
 console.log('Same code, atlas, cases, trials, model and audio. All images decode.',test.keys.length,'keys.',statSync(slim).size,'vs',statSync(full).size);
}finally{await b.close()}
const d=tmpdir()+'/ithaca-clips/island/';
for(const pass of ['pocket-lantern-review/','pocket-lantern-quick/'])if(existsSync(d+pass+'ledger.json')){
 for(const key of ['0-note','1-note','2-note','ledger']){
  const json=path=>JSON.parse(readFileSync(path+key+'.json','utf8'));
  assert.deepEqual(json(d+pass),json(d+'lantern-quick/'));
 }
 console.log('Identical patient notes, sessions, scores and final ledger.');
}
