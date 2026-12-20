import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const out='/workspace/harbor-web'
mkdirSync(out+'/assets',{recursive:true})
for(const [file,name] of [['群島巡診.html','index'],['暮潮.html','deck'],['../歸航記.html','guild']]){
 const html=readFileSync(file,'utf8').replace(/data:image\/(webp|png);base64,([A-Za-z0-9+/=]+)/g,(_,ext,b64)=>{
  const raw=Buffer.from(b64,'base64')
  const path='assets/'+createHash('sha256').update(raw).digest('hex').slice(0,20)+'.'+ext
  writeFileSync(out+'/'+path,raw)
  return path
 })
 const packaged=html.replace(/data:video\/mp4;base64,([A-Za-z0-9+/=]+)/g,(_,b64)=>{
  writeFileSync(out+'/assets/crossing.mp4',Buffer.from(b64,'base64'))
  return 'assets/crossing.mp4'
 })
 writeFileSync(out+'/'+name+'.html',packaged)
}
