import {crossing} from '../src/ui/crossing.js';
const leg=Number(new URLSearchParams(location.search).get('leg')??3);
const film=await crossing(document.querySelector('canvas'),url=>'/'+url,leg,true);
window.renderGale=t=>film.draw(t,innerWidth,innerHeight);
window.renderGale(0);
