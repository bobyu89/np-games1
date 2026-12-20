// The web game and the two offline packs quote exactly the same case text.
import { CASES } from './index.ts';
export const pages=CASES.slice(0,4).map(c=>({
 id:c.id,name:c.patient.name,quote:c.questions.find(q=>q.id==='q-cc')!.answer,
 clues:Object.fromEntries(['c-duration','c-onset','c-factors','c-chest-touch','c-assoc','c-look','c-chest-listen','c-botharms','c-perfusion'].map(id=>[id,c.clues.find(k=>k.id===id)!.text]))
}));
