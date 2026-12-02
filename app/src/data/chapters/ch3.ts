// 第三章（日神島・發燒、法羅斯・頭痛）的病例：依島嶼／章節拆包，進關卡才載入。
import type { CaseDef } from '../../core/types.ts';
import { resolveCase } from '../../core/module.ts';
import { FEVER } from '../fever.ts';
import { C04A } from '../c04a.ts';
import { C04B } from '../c04b.ts';
import { C04C } from '../c04c.ts';
import { C04D } from '../c04d.ts';
import { HEADACHE } from '../headache.ts';
import { C05A } from '../c05a.ts';
import { C05B } from '../c05b.ts';
import { C05C } from '../c05c.ts';
import { C05D } from '../c05d.ts';

export const CASES: CaseDef[] = [
  resolveCase(FEVER, C04A), resolveCase(FEVER, C04B), resolveCase(FEVER, C04C), resolveCase(FEVER, C04D),
  resolveCase(HEADACHE, C05A), resolveCase(HEADACHE, C05B), resolveCase(HEADACHE, C05C), resolveCase(HEADACHE, C05D),
];
