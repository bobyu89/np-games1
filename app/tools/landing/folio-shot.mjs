// Chrome captures the game at rest. Use WebP at capture time for an
// offline album so the images don't need an editing or compositing pass.
import {writeFileSync} from 'node:fs';

export async function proofPress(page){
 const cdp=await page.context().newCDPSession(page);
 return async (path,locator)=>{
  const clip=locator?await locator.evaluate(el=>{
   const r=el.getBoundingClientRect();
   return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1};
  }):undefined;
  const {data}=await cdp.send('Page.captureScreenshot',{
    format:'webp',quality:locator?80:87,fromSurface:true,captureBeyondViewport:!!clip,clip
  });
  writeFileSync(path,Buffer.from(data,'base64'));
 };
}
