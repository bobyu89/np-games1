// A small package for a phone. No saved games, scope outside the folder,
// fonts, install step, captured browser profiles or live IP addresses.
import {readFileSync,writeFileSync,copyFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {releaseZip} from './release-zip.mjs';
import {names} from './phone.mjs';
import assert from 'node:assert/strict';
const prefix=process.env.ITHACA_OUTPUT?process.env.ITHACA_OUTPUT+'/':'../handoff/',base=process.env.ITHACA_OUTPUT?prefix:prefix+'preview/';
const copy=(from,to)=>copyFileSync('tools/wind/'+from,base+to);
copy('phone.mjs','phone.mjs');
const text=(name,bom)=>Buffer.from((bom?'\uFEFF':'')+readFileSync('tools/wind/'+name,'utf8').replace(/\r?\n/g,'\r\n'));
writeFileSync(base+'手機試玩.cmd',text('phone.cmd',false));
writeFileSync(base+'歸航記-08-手機試玩說明.txt',text('先讀我.txt',true));
const files=[...Object.values(names),'手機試玩.cmd','phone.mjs'];
const entries=Object.fromEntries(files.map(n=>[n,readFileSync(base+n)]));
entries['先讀我.txt']=readFileSync(base+'歸航記-08-手機試玩說明.txt');
const checksum=bytes=>createHash('sha256').update(bytes).digest('hex');
entries['SHA256.txt']=Buffer.from(Object.entries(entries).map(([k,v])=>checksum(v)+'  '+k).join('\r\n')+'\r\n');
for(const name of Object.values(names)){
 assert(entries[name].length<20000000,'Keep the phone HTML below 20 MB');
 assert(entries[name].subarray(-32).toString().endsWith('</body></html>'));
}
const output=prefix+'歸航記-08-手機試玩包.zip';
writeFileSync(output,releaseZip(entries));
const extracted=unzipSync(readFileSync(output));
for(const [k,expected]of Object.entries(entries)){
 assert.equal(checksum(expected),checksum(extracted[k]),k);
}
console.log(output,statSync(output).size,checksum(readFileSync(output)));
