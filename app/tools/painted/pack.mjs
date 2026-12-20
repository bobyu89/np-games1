import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const out='../handoff/preview/港城航程';
mkdirSync(out,{recursive:true});
const js=(await build({entryPoints:['tools/painted/play.js'],bundle:true,minify:true,format:'esm',write:false})).outputFiles[0].text;
const encode=p=>readFileSync(p).toString('base64');
const data='window.paintURL="data:image/png;base64,'+encode('tools/painted/original.png')+'";window.soundURL="data:audio/mpeg;base64,'+encode('tools/sunrise/breeze.mp3')+'";';
const html=readFileSync('tools/painted/index.html','utf8');
writeFileSync(out+'/歸航記-霧港晴航.html',html.replace('<script type=module src="./play.js"></script>',()=>'<script type=module>'+data+js.replaceAll(/<\/script/gi,'<\\/script')+'</script>'));
