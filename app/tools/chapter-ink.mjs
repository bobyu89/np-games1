import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
const stories=['chapter','wind/journal'].map(path=>JSON.parse(read('src/ui/'+path+'.json','utf8')));
const data={};
for (const c of new Set(stories.map(story=>story.chapter+story.title+story.place+story.lines.join('')).join('')+'歸航記卷壹')){
 const path='node_modules/hanzi-writer-data/'+c+'.json';
 if(existsSync(path))data[c]=JSON.parse(read(path,'utf8'));
 else if(/\p{Script=Han}/u.test(c))console.warn('Fallback glyph',c);
}
write('src/ui/chapter-ink.json',JSON.stringify({credit:'2026-12-20. Ithaca and Aeolia subset of Hanzi Writer Data / Make Me a Hanzi, Arphic Technology. Unmodified glyphs, selected for chapters 1 and 2.',license:read('node_modules/hanzi-writer-data/ARPHICPL.TXT','utf8'),data}));
