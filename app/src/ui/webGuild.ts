// Supply the same chapter to Vite and the installed PWA. Keep the preview's
// existing save key and the account/settings route in Title. All assets here
// use document-relative URLs, including installs below a subdirectory.
import {CASES,FINALE_ID} from '../data/index.ts';
import {ports} from '../data/harbor-ports.ts';
import {pages} from '../data/silk-pages.ts';
import {ITHACA_KEY} from './store.ts';
import shell from '../../tools/landing/shell.html?raw';
import {mountPassage} from '../../tools/landing/passage.js';

const atlas=ports.map(port=>({
 ...port,ids:CASES.filter(c=>c.id!==FINALE_ID&&c.shadow.look===port.key).map(c=>c.id)
}));
const harbor='voyage/harbor/morning.webp';
const resources={
 atlas,paintURL:harbor,soundURL:'voyage/harbor/piano.mp3',silkPages:pages,
 isleMaps:['rough_wood','marble_cliff_02'].map(n=>'voyage/harbor/'+n+'.jpg')
};
Object.assign(window,resources);
if(!document.getElementById('landing'))document.body.insertAdjacentHTML('beforeend',shell);
export const webGuild={storageKey:ITHACA_KEY,atlas,harbor,replay:mountPassage()};
