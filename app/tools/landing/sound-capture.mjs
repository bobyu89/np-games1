// Isolated test page only. Mirror the game's own Web Audio graph and HTML
// media elements to a second destination, including the book's <audio> tag.
// No microphone, desktop audio or player profile is involved.
export async function capture(page){
 await page.addInitScript(()=>{
  const ctx=new AudioContext(),out=ctx.createMediaStreamDestination();
  const chunks=[],rec=new MediaRecorder(out.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000});
  const anchor=ctx.createConstantSource();
  anchor.offset.value=0;anchor.connect(out);
  rec.ondataavailable=e=>chunks.push(e.data);
  window.recordScore=async()=>{await ctx.resume();anchor.start();rec.start(5000)};
  window.endScore=()=>new Promise(resolve=>{
   rec.onstop=()=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);
    reader.readAsDataURL(new Blob(chunks));
   };
   rec.stop();anchor.stop();
  });
  // Peak meter on the same silent capture path, never routed to speakers.
  window.monitorScore=async ms=>{
   const monitor=ctx.createMediaStreamSource(out.stream),meter=ctx.createAnalyser();
   meter.fftSize=2048;monitor.connect(meter);
   const samples=new Float32Array(meter.fftSize);
   let peak=0;
   const start=performance.now();
   do{
    meter.getFloatTimeDomainData(samples);
    for(const sample of samples)peak=Math.max(peak,Math.abs(sample));
    await new Promise(resolve=>setTimeout(resolve,16));
   }while(performance.now()-start<ms);
   monitor.disconnect();return peak;
  };
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(to,...args){
   if(to===ctx.destination)connect.call(this,out);
   return connect.call(this,to,...args);
  };
  const nativeAudio=window.Audio,attached=new WeakSet();
  const monitor=el=>{
   if(!attached.has(el)){
    ctx.createMediaElementSource(el).connect(ctx.destination);
    attached.add(el);
   }
  };
  window.AudioContext=function(){return ctx};
  window.Audio=function(url){const el=new nativeAudio(url);monitor(el);return el};
  document.addEventListener('play',event=>{if(event.target instanceof HTMLAudioElement)monitor(event.target)},true);
 });
}
