// Browser film frames only. No synthetic screens or separate overlays.
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync,writeFileSync,statSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
export const films=tmpdir()+'/ithaca-clips/island/wind-film/';
export const cache=films+'stills/';
export const destination='../handoff/preview/歸航記-08-';
export const title='歸航記　第二章　風的方向';
const m=JSON.parse(readFileSync(films+'marks.json'));
export const images=[
 ['sky',m.jetty+9.45,'浮島下港','晴空'],
 ['captain',m.voice0+2.31,'老船長的心事','駱松'],
 ['chart',m.connect0+2.16,'鑑別星圖','證據連線'],
 ['balance',m.balance0+4.71,'證據天秤','比較假設'],
 ['ride',m.barley+2.99,'騎驢穿過麥田','風車原'],
 ['exam',m.exam1+5.02,'身體評估','霍樟'],
 ['bridge',m.arches+4.91,'提燈過橋','細雨'],
 ['pu',m.voice2+2.4,'拍賣人','柯蒲'],
 ['lift',m.gust+8.13,'穿雲吊籃','雷雨'],
 ['letter',m.gates+1.04,'第四封信','岳楊'],
 ['boss',m.q6+.69,'風袋蛙現身','風眼神殿'],
 ['hit',m.solved14+1.88,'解開銀結','第三擊'],
 ['mate',m.won+1.71,'船伴鼓帆','聽風'],
 ['return',m.sail+10.61,'鐘聲迎船','歸航'],
 ['notes',m.port+2.64,'回港手記','三頁委託']
].map(([name,t,caption,part])=>({name,t:t-m.home,caption,part}));
export const time=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
export const data=name=>'data:image/jpeg;base64,'+readFileSync(cache+name+'.jpg').toString('base64');
export function stills(){
 mkdirSync(cache,{recursive:true});
 const file=films+'campaign.mp4',stamp=statSync(file).mtimeMs;
 for(const {name,t}of images){
   const f=cache+name+'.jpg';
   if(existsSync(f)&&stamp<statSync(f).mtimeMs&&!process.argv.includes('--frames'))continue;
   execFileSync('ffmpeg',['-nostdin','-v','error','-y','-ss',String(t),'-i',file,'-frames:v','1','-vf','scale=525:-2:flags=lanczos,setsar=1','-q:v','2',f],{windowsHide:true});
 }
 writeFileSync(cache+'still-times.json',JSON.stringify(images,null,2));
}
if(process.argv.includes('--stills'))stills();
