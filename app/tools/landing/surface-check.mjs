// A WebGL clock can advance while the compositor is showing a black canvas.
// Use the actual browser screenshots taken during a full first-island run.
// Keep the UI out of the sample, including the skip button and title plate.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const legs=[
 ['sun2','sun8','sun12','sun15','sun21'],
 ['cloud3.7','cloud10.2'],
 ['rain3.7','rain10.2'],
 ['storm3','storm6.5'],
 ['homeward0.7','homeward2','homeward4.5','homeward6','homeward8','homeward9.7']
];
const moth=['wings','hit10','hit12'];
const tags=[...legs.flat(),...moth,'0-balance','1-balance','2-balance'];
const w=84,h=168,size=w*h*3;
export function checkScreens(dir){
 const frames=execFileSync('ffmpeg',['-v','error','-f','image2pipe','-c:v','mjpeg','-i','pipe:0',
  '-vf','scale='+w+':'+h+':flags=area,format=rgb24','-f','rawvideo','pipe:1'],{
   input:Buffer.concat(tags.map(tag=>readFileSync(dir+tag+'.jpg'))),maxBuffer:size*(tags.length+1)});
 assert.equal(frames.length,size*tags.length);
 const samples={};
 const select=(tag,left,top,right,bottom)=>{
  const points=[],colors={warm:0};
  const base=tags.indexOf(tag)*size;
  for(let y=Math.floor(top*h);y<bottom*h;y++)for(let x=Math.floor(left*w);x<right*w;x++){
   const pos=base+3*(y*w+x),r=frames[pos],g=frames[pos+1],b=frames[pos+2];
   points.push(.299*r+.587*g+.114*b);
   if(r>102&&r>g*1.11&&g>b*1.16)colors.warm++;
  }
  return {points,amber:colors.warm/points.length};
 };
 for(const leg of legs){
  let prev;
  for(const tag of leg){
   const {points}=select(tag,.08,.15,.92,.81);
   const avg=points.reduce((s,x)=>s+x,0)/points.length;
   const sd=Math.sqrt(points.reduce((s,x)=>s+(x-avg)**2,0)/points.length);
   const delta=prev?points.reduce((s,x,i)=>s+Math.abs(x-prev[i]),0)/points.length:null;
   samples[tag]=[avg,sd,delta].map(n=>n==null?null:+n.toFixed(1));
   assert.ok(avg>12&&sd>7,tag+' blank or flat '+samples[tag]);
   if(prev)assert.ok(delta>2.4,tag+' frozen '+samples[tag]);
   prev=points;
  }
 }
 for(const tag of moth){
  // The center of the wings must show the actual gold mesh against the cave.
  const {amber}=select(tag,.3,.185,.7,.319);
  samples[tag]=+amber.toFixed(3);
  assert.ok(amber>.16,tag+' missing moth '+amber);
 }
 for(const tag of ['0-balance','1-balance','2-balance']){
  const {points}=select(tag,.24,.11,.76,.29);
  const avg=points.reduce((s,x)=>s+x,0)/points.length;
  samples[tag]=+avg.toFixed(1);
  assert.ok(avg>65,tag+' dark scales '+avg);
 }
 if(process.argv.includes('--verbose'))console.log(samples);
 console.log(dir.split('/').at(-2),tags.length,'screens, moving passages, moth and scales checked');
}
if(import.meta.main){
 const names=process.argv.slice(2).filter(n=>!n.startsWith('--'));
 for(const name of names.length?names:['pocket-lantern-review'])checkScreens(tmpdir()+'/ithaca-clips/island/'+name+'/');
}
