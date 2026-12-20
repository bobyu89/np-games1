import {createRoot} from 'react-dom/client';
import {Ithaca} from '../../src/ui/Ithaca.tsx';
import {mountPassage} from './passage.js';
const landing={atlas:window.atlas,windOnly:window.windOnly,storageKey:window.windOnly?'ithaca.aeolia.sample.v1':'ithaca.gangway.c01a.v1',replay:mountPassage(),harbor:window.paintURL};
createRoot(document.getElementById('app')).render(<Ithaca landing={landing} hero="cheng"/>);
