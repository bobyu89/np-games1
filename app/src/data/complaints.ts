// 十二個主訴模組的目錄（不含個別病例的文字，讓大廳與首頁不用一次載入全部 49 個病例）。
import type { ComplaintDef } from '../core/module.ts';
import { CHEST_PAIN } from './chest-pain.ts';
import { DYSPNEA } from './dyspnea.ts';
import { ABDOMEN } from './abdomen.ts';
import { FEVER } from './fever.ts';
import { HEADACHE } from './headache.ts';
import { BACK_PAIN } from './back-pain.ts';
import { LEG_PAIN } from './leg-pain.ts';
import { SWELLING } from './swelling.ts';
import { EXCRETA } from './excreta.ts';
import { RASH } from './rash.ts';
import { WEIGHT_LOSS } from './weight-loss.ts';
import { PARESTHESIA } from './paresthesia.ts';

export const COMPLAINTS: ComplaintDef[] = [
  CHEST_PAIN, DYSPNEA, ABDOMEN, FEVER, HEADACHE,
  BACK_PAIN, LEG_PAIN, SWELLING, EXCRETA, RASH, WEIGHT_LOSS, PARESTHESIA,
];
