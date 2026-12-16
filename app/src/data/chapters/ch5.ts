// 第五章（忘憂洲・排泄物異常、喀耳刻林・皮膚疹子、歐吉吉亞・體重減輕、霧岸・感覺異常）的病例：依島嶼／章節拆包，進關卡才載入。
import type { CaseDef } from '../../core/types.ts';
import { resolveCase } from '../../core/module.ts';
import { EXCRETA } from '../excreta.ts';
import { C09A } from '../c09a.ts';
import { C09B } from '../c09b.ts';
import { C09C } from '../c09c.ts';
import { C09D } from '../c09d.ts';
import { RASH } from '../rash.ts';
import { C10A } from '../c10a.ts';
import { C10B } from '../c10b.ts';
import { C10C } from '../c10c.ts';
import { C10D } from '../c10d.ts';
import { WEIGHT_LOSS } from '../weight-loss.ts';
import { C11A } from '../c11a.ts';
import { C11B } from '../c11b.ts';
import { C11C } from '../c11c.ts';
import { C11D } from '../c11d.ts';
import { PARESTHESIA } from '../paresthesia.ts';
import { C12A } from '../c12a.ts';
import { C12B } from '../c12b.ts';
import { C12C } from '../c12c.ts';
import { C12D } from '../c12d.ts';

export const CASES: CaseDef[] = [
  resolveCase(EXCRETA, C09A), resolveCase(EXCRETA, C09B), resolveCase(EXCRETA, C09C), resolveCase(EXCRETA, C09D),
  resolveCase(RASH, C10A), resolveCase(RASH, C10B), resolveCase(RASH, C10C), resolveCase(RASH, C10D),
  resolveCase(WEIGHT_LOSS, C11A), resolveCase(WEIGHT_LOSS, C11B), resolveCase(WEIGHT_LOSS, C11C), resolveCase(WEIGHT_LOSS, C11D),
  resolveCase(PARESTHESIA, C12A), resolveCase(PARESTHESIA, C12B), resolveCase(PARESTHESIA, C12C), resolveCase(PARESTHESIA, C12D),
];
