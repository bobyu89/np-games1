// WebKit can stop presenting a live WebGL drawing buffer after a resize.
// It still renders the correct pixels. On that engine, keep the 3D buffer
// independent of layout and transfer each finished frame to the visible
// canvas before WebGL clears it. Other engines can present directly.
const surfaces=new WeakMap();
export function webglSurface(view){
 const prior=surfaces.get(view);
 if(prior)return prior;
 const copy=navigator.vendor?.startsWith('Apple')?view.getContext('2d'):null;
 const canvas=copy?document.createElement('canvas'):view;
 if(copy){
  for(const type of ['webglcontextlost','webglcontextrestored']){
   canvas.addEventListener(type,e=>{
    if(!view.dispatchEvent(new Event(type,{cancelable:e.cancelable})))e.preventDefault();
   });
  }
 }
 const surface={canvas,present(){
  if(!copy)return;
  if(view.width!==canvas.width)view.width=canvas.width;
  if(view.height!==canvas.height)view.height=canvas.height;
  copy.globalCompositeOperation='copy';
  copy.drawImage(canvas,0,0);
 }};
 surfaces.set(view,surface);
 return surface;
}
