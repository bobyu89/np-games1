// Exercise actual CSS environment variables on a simulated notched screen.
// A scrollable answer can be partly outside a pane. A fixed control, or a
// centre on the cutout/home indicator, cannot.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const coast=process.argv.includes('--coast');
const root=tmpdir()+'/ithaca-clips/island/',dir=root+(coast?'coast':'wind')+'-insets/';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const key=coast?'ithaca.gangway.c01a.v1':'ithaca.aeolia.sample.v1.aeolia';
const p=await b.newPage({offline:true,isMobile:true,hasTouch:true,deviceScaleFactor:1,viewport:{width:393,height:852}});
p.setDefaultTimeout(12800);
const c=await p.context().newCDPSession(p);
const errors=[],checks={};
const tap=text=>p.getByRole('button',{name:text}).first().tap();
const url=pathToFileURL((process.env.PORTABLE_GAME||'../handoff/preview')+'/歸航記-08-'+(coast?'隨身巡診':'風的方向')+'.html').href;
p.on('pageerror',e=>errors.push(e.message.slice(0,162)));
const groups=coast?['home','0-port','1-talk','0-exam','2-nodes','1-balance','2-plan','1-hand','2-explain','2-note','complete','ledger']:process.argv.includes('--fast')?['1-port','1-talk','0-exam','1-oral','q6','port']:
 ['home','1-port','1-talk','0-exam','1-nodes','0-balance','2-plan','1-oral','1-explain','0-reflect','2-note','intro','letter','q6','q11','won','port'];
const shapes=[[852,393,59,0,21],[393,852,0,59,34],[812,375,44,0,21]];
try{
 await p.goto(url);
 for(const tag of groups){
  if(tag!=='home'){
   const state=readFileSync(root+(coast?'v08-pocket-lantern-quick/':'wind-quick/')+tag+'.json','utf8');
   await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,state]);await p.reload();
   await tap(/繼續(?:旅程|試玩)/);
   if(tag==='letter')await tap(/讀出診信/);
  }
  await p.waitForTimeout(540);
  for(const [width,height,side,top,bottom]of shapes){
   await p.setViewportSize({width,height});
   const insets={left:side,right:side,top,bottom};
   await c.send('Emulation.setSafeAreaInsetsOverride',{insets});
   await p.waitForTimeout(tag.includes('exam')?810:255);
   const out=await p.evaluate(({left,top,right,bottom})=>{
    const area=document.createElement('div');
    area.style.cssText='position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(area);const values=getComputedStyle(area);
    const valid=['Left','Top','Right','Bottom'].map(k=>parseFloat(values['padding'+k])).join(',')===[left,top,right,bottom].join(',');
    area.remove();
    const modal=document.querySelector('dialog:modal');
    const buttons=Array.from((modal||document).querySelectorAll('main button,dialog button,button,input,summary,textarea')).filter(el=>el.offsetWidth&&el.offsetHeight&&!el.closest('[inert]'));
    const outside=[],hidden=[];
    for(const el of buttons){
     const r=el.getBoundingClientRect();
     const x=r.x+r.width*.5,y=r.y+r.height*.5;
     const label=(el.textContent||el.getAttribute('aria-label')||el.tagName).trim().slice(0,10);
     if(x<0||x>=innerWidth||y<0||y>=innerHeight)continue;
     const front=document.elementFromPoint(x,y);
     if(!el.contains(front))continue;
     if(x<left||x>innerWidth-right||y<top||y>innerHeight-bottom)
        outside.push([label,Math.round(x),Math.round(y)]);
     else if(r.left<left-1||r.right>innerWidth-right+1)hidden.push([label,Math.round(r.left),Math.round(r.right)]);
    }
    const overflow=[];
    // Paint effects may overhang the frame. Measure actual scroll panes and
    // the browser's scale to catch unintentional mobile auto-zoom.
    for(const n of document.querySelectorAll('.exam-scroll,.ae-return>section,.ae-sheet,.harbor-menu,.it-body,.wind-leaf,.it-tabs,.watch,.exam-desk,.ae-scroll,header,footer')){
      if(n.offsetWidth&&n.scrollWidth-n.clientWidth>6)overflow.push([n.className||n.nodeName,n.scrollWidth-n.clientWidth]);
    }
    return {valid,outside,hidden,overflow,buttons:buttons.length,layout:innerWidth,scale:visualViewport.scale};
   },insets);
   const id=tag+'-'+width;
   checks[id]=out;
   assert(out.valid,'environment variables unavailable');
   if(out.layout!==width||Math.abs(out.scale-1)>.001)errors.push([id,out.layout,out.scale]);
   if(out.outside.length||out.hidden.length||out.overflow.length)console.log(id,JSON.stringify(out).slice(0,290));
   if(width!==812||out.outside.length||out.overflow.length)await p.screenshot({path:dir+id+'.jpg',quality:92});
  }
 }
 console.log('scenes with insets',Object.keys(checks).length);
 assert.deepEqual(errors,[]);
 const problems=Object.entries(checks).filter(([,row])=>row.outside.length||row.hidden.length||row.overflow.length).map(([id])=>id);
 assert.deepEqual(problems,[]);
}finally{writeFileSync(dir+'checks.json',JSON.stringify(checks,null,2));await b.close()}
