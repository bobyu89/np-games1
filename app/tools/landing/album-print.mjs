// Print the actual cast gallery with its own original nameplates and artwork.
// Keep a lightweight page for phones that only open ordinary images.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {mkdirSync,statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const stem='../handoff/preview/歸航記-07-';
const temp=tmpdir()+'/ithaca-clips/island/company/';
mkdirSync(temp,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--disable-webgl']});
try{
 const page=await b.newPage({viewport:{width:960,height:1620},offline:true,deviceScaleFactor:2,reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message.slice(0,160)));
 page.on('requestfailed',r=>errors.push(r.url().slice(0,120)));
 await page.emulateMedia({media:'print'});
 await page.goto(pathToFileURL(stem+'燈火圖冊.html').href+'#cast');
 await page.locator('dialog[open]').waitFor({timeout:3200});
 const size=await page.evaluate(async()=>{
  await document.fonts.ready;
  await Promise.all(Array.from(document.querySelectorAll('dialog img')).map(im=>im.decode()));
  return document.querySelector('.company-volume').getBoundingClientRect().toJSON();
 });
 assert.equal(await page.locator('dialog button[data-sitter]').count(),48);
 assert.ok(size.height>960&&size.height<1620,JSON.stringify(size));
 assert.equal(size.width,960);
 assert.deepEqual(errors,[]);
 const out=stem+'群島人物簿.jpg';
 await page.waitForTimeout(160);
 await page.locator('.company-volume').screenshot({path:out,quality:93,animations:'disabled'});
 await page.pdf({path:temp+'page.pdf',preferCSSPageSize:true,printBackground:true});
 console.log(out,statSync(out).size+' bytes',size.width*2+' × '+Math.round(size.height)*2);
}finally{await b.close()}
