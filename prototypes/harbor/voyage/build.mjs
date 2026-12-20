import {readFileSync as read,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const app=new URL('../../../app/',import.meta.url)
const sub=createRequire(new URL('package.json',app))('subset-font')
const html=read('../歸航記.html','utf8')
const intro=read('intro.html','utf8')
const js=read('deck.js','utf8')
const font=await sub(read(new URL('node_modules/@expo-google-fonts/lxgw-wenkai-tc/400Regular/LXGWWenKaiTC_400Regular.ttf',app)),intro+js+'巡診船',{targetFormat:'woff2'})
const sheet='<style>@font-face{font-family:kai;src:url(data:font/woff2;base64,'+font.toString('base64')+')}</style>'
const code=js.replace('DECK_DATA','data:image/png;base64,'+read('deck.png').toString('base64'))
writeFileSync('暮潮.html',html.replace('<div id="hall">',()=>sheet+intro+'<div id="hall"><button id="sail">巡診船</button>').replace('</script></html>',()=>code+'</script></html>'))
