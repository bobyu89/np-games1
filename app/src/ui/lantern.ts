// All locations on the coast also work when bundled into a single file.
export const painting=(file:string)=>(globalThis as {ithacaImages?:Record<string,string>}).ithacaImages?.[file]??file;
export const layer=(name:string)=>painting((name==='room-pu'||name==='room-zhang'?'voyage/aeolia/':'voyage/lantern/')+name+'.webp');
export const actors=['lin','jian','tong'] as const;
export type Actor=typeof actors[number];
export function painted(look:string):look is Actor{return actors.some(name=>name===look)}
// Only the three story visitors have a dedicated room. The others share
// the island scenery but have their own portraits, timing and gestures.
export const portraitFor=(look:string)=>painted(look)?layer(look):painting('voyage/cast/'+look+'.webp');
export const viewFromWindow:Record<Actor,string>={
 lin:'夕陽照著銅燈。海面碎金似的亮，對岸的燈塔卻還暗著。',
 jian:'雲把船廠的影子推到窗邊。吊架旁晾著半副船骨，還等著明天開工。',
 tong:'雨點落在窗檻上。霧裡的船還繫在原處，船塢那頭，燈火一盞一盞亮了。'
};
export const harborColors:Record<Actor,string>={lin:'#ffcb78',jian:'#b9ddd3',tong:'#9ec7e7'};
export function approach(a:number,b:number,x:number){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
