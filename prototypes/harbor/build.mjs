// Node 24, after npm ci in app/. Output works offline without a server.
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {CANTOS,PERILS} from '../../app/src/data/odyssey.ts'
import {caseById} from '../../app/src/data/index.ts'
const app = new URL('../../app/',import.meta.url)
const subset=createRequire(new URL('package.json',app))('subset-font')
const art=path=>'data:image/webp;base64,'+read(new URL('public/art/'+path+'.webp',app)).toString('base64')
const tour=process.argv.includes('--tour')
const islands=[]
for(const c of CANTOS.filter(c=>c.perils.length)){
  const id=c.perils[0]
  const mod=await import(new URL('src/data/'+id+'.ts',app))
  const {shadow,name}=Object.values(mod).find(item=>item.id===id)
  islands.push({...c,...PERILS[id],shadow, symptom:name})
}
const cases=Array.from('abcd',letter=>caseById('c01'+letter))
const data={islands,cases}
if(tour){
 const {HEROES}=await import('../../app/src/ui/progress.ts')
 data.heroes=HEROES.map(({id,name,tag,line})=>({id,name,tag,line}))
 const {TALES,TALE_ELDER}=await import('../../app/src/data/tales.ts')
 const {elderOf}=await import('../../app/src/data/islands.ts')
 for(const i of islands){
  i.stories=TALES[i.complaint]
  i.elder=elderOf(TALE_ELDER[i.complaint]).name
 }
 for(let i=1;i<islands.length;i++)for(const letter of 'abcd'){
  const entry=caseById('c'+String(i+1).padStart(2,'0')+letter)
  if(entry.complaint!==islands[i].complaint)throw Error(entry.id)
  cases.push(entry)
 }
}
const {buildSync}=createRequire(new URL('package.json',app))('esbuild')
const engine=buildSync({stdin:{contents:"export {createSession,perform,stability,veil} from './src/core/engine.ts'",resolveDir:app.pathname},bundle:true,write:false,format:'iife',globalName:'rules',charset:'utf8',minify:true}).outputFiles[0].text
const local=file=>read(new URL(file,import.meta.url),'utf8')
let source=local('template.html').replace('BATTLECODE',()=>engine+'\n'+local('battle.js')).replace('BATTLECSS',local('battle.css'))
if(tour)source=source.replace('<div id="hall">',()=>local('voyage/tour.html')+'<div id="hall"><button id="depart">群島巡診</button>').replace('</script></html>',()=>local('voyage/tour.js')+'\n</script></html>')
const license=read(new URL('node_modules/@expo-google-fonts/lxgw-wenkai-tc/LICENSE_FONT',app),'utf8')
const chars=[...new Set(source+JSON.stringify(data))].join('')
const font=await subset(read(new URL('node_modules/@expo-google-fonts/lxgw-wenkai-tc/400Regular/LXGWWenKaiTC_400Regular.ttf',app)),chars,{targetFormat:'woff2'})
for(const c of cases)c.portrait=art('live/patient-'+c.patient.look+'-a')
for(const c of cases)c.speaking=art('live/patient-'+c.patient.look+'-b')
if(tour){
 data.crossing="data:video/mp4;base64,"+read(new URL("voyage/crossing.mp4",import.meta.url)).toString("base64")
 data.quay="data:image/webp;base64,"+read(new URL("voyage/quay.webp",import.meta.url)).toString("base64")
 data.door="data:image/webp;base64,"+read(new URL("voyage/door.webp",import.meta.url)).toString("base64")
 data.cottage="data:image/webp;base64,"+read(new URL("voyage/cottage.webp",import.meta.url)).toString("base64")
 data.atlas=Array.from({length:6},(_,n)=>'data:image/webp;base64,'+read(new URL('voyage/route'+n+'.webp',import.meta.url)).toString('base64'))
 for(const hero of data.heroes)hero.sprite=art('live/hero-'+hero.id+'-a')
 for(const i of islands)i.beast=art('live/shadow-'+i.shadow.look)
}
data.moth=art('live/shadow-moth')
for(const i of islands)i.img=art('shadows/'+i.shadow.look)
writeFileSync(new URL(tour?'voyage/群島巡診.html':'歸航記.html',import.meta.url),source.replace('<style>',()=>'<style>\n/*'+license+'*/').replace('FONTDATA',font.toString('base64')).replace(/ART\((\w+)\)/g,(_,id)=>art('scenes/'+id)).replace('GAMEDATA',()=>JSON.stringify(data)))
