// Package only the two small game editions, the local connection helper,
// the chapter selector and its two clips. Recheck the smaller game-only
// parcel too, so a stale game cannot silently survive in an older ZIP.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {releaseZip} from './release-zip.mjs';
import {names} from './phone.mjs';
import {compactSite} from './pocket-site.mjs';
const root='../handoff/',part='歸航記-08-';
const read=path=>readFileSync(root+path);
const preview=name=>read('preview/'+name);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const note=part+'手機試玩說明.txt',folio=part+'觀映室.html',poster=part+'風的方向.jpg';
const shorts=[part+'第二島精華.mp4',part+'第二島手機全程.mp4'];
const extras=[part+'風的方向完整巡診.mp4',part+'霧港公會.html'];
const files=[...Object.values(names),'phone.mjs','手機試玩.cmd'];
const small=part+'手機試玩包.zip',large=part+'試玩與觀映.zip';
const smallZip=unzipSync(read(small));
for(const key of files)assert.equal(digest(smallZip[key]),digest(preview(key)),key);
assert.equal(digest(smallZip['先讀我.txt']),digest(preview(note)));
const viewer=preview(folio).toString('utf8');
assert(!/%%[A-Z]+%%/.test(viewer));
for(const key of [...shorts,...Object.values(names),note])assert(viewer.includes(key),key);
assert(!viewer.includes('Users\\USER')&&!viewer.includes('file:///'));
const entries=Object.fromEntries([...files,note,folio,poster,...shorts].map(k=>[k,preview(k)]));
const welcome=[
 '《歸航記》08　風的方向',
 '',
 '請先完整解壓縮。此版本可在電腦瀏覽器離線使用。',
 '',
 '直接試第二島，開啟「歸航記-08-風的方向.html」。',
 '從第一島出發，開啟「歸航記-08-隨身巡診.html」。',
 '用手機玩，請讀「歸航記-08-手機試玩說明.txt」，在同一私人網路的 Windows 電腦上雙擊「手機試玩.cmd」。',
 '',
 '想看遊戲實錄，開啟「歸航記-08-觀映室.html」。',
 '精華有七段，全程有四十五段。選「看畫格」可以放大看細節，也可以選「從這裡播放」接續影片。',
 '兩支 MP4 和觀映室需留在同一層。若瀏覽器不允許讀取影片，也可以直接打開 MP4。',
 '手機連線工具只提供遊戲。影片可用自己的播放器看。',
 '',
 '兩種遊戲的進度各自存在瀏覽器。搬移前可從首頁的「航程存檔」匯出。',
 '本作為虛構教學試演。示範路線會先選錯再補答，內容仍待專業審閱。請勿輸入真實病人資料。',''
];
entries['先讀我.txt']=Buffer.from('\uFEFF'+welcome.join('\r\n'));
const manifest=rows=>Buffer.from(Object.entries(rows).map(([k,v])=>digest(v)+'  '+k+'\r\n').join(''));
entries['SHA256.txt']=manifest(entries);
const zip=releaseZip(Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,[v,{level:/\.(mp4|jpg)$/.test(k)?0:6}]])));
const checked=unzipSync(zip);
assert.deepEqual(Object.keys(checked).sort(),Object.keys(entries).sort());
for(const [k,v] of Object.entries(entries))assert.equal(digest(checked[k]),digest(v),k);
writeFileSync(root+large,zip);
assert.equal(digest(read(large)),digest(zip));
for(const name of [small,large])console.log(name,statSync(root+name).size,digest(read(name)));
const web=part+'手機網站.zip';
const site=compactSite();
const siteZip=unzipSync(read(web));
assert.deepEqual(Object.keys(siteZip).sort(),Object.keys(site.files).sort());
for(const [name,data] of Object.entries(site.files))assert.equal(digest(data),digest(siteZip[name]),name);
const all=[small,large,web,...[...files,note,folio,poster,...shorts,...extras].map(n=>'preview/'+n)];
const sums=all.map(k=>digest(read(k))+'  '+k+'\r\n').join('');
writeFileSync(root+part+'SHA256.txt',sums);
console.log(Object.keys(entries).length,'entries;',all.length,'local checksums.');
