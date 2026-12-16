// 第二章（埃俄利亞・喘、斯克里亞・腹痛）的病例：依島嶼／章節拆包，進關卡才載入。
import type { CaseDef } from '../../core/types.ts';
import { resolveCase } from '../../core/module.ts';
import { DYSPNEA } from '../dyspnea.ts';
import { C02A } from '../c02a.ts';
import { C02B } from '../c02b.ts';
import { C02C } from '../c02c.ts';
import { C02D } from '../c02d.ts';
import { ABDOMEN } from '../abdomen.ts';
import { C03A } from '../c03a.ts';
import { C03B } from '../c03b.ts';
import { C03C } from '../c03c.ts';
import { C03D } from '../c03d.ts';

export const CASES: CaseDef[] = [
  resolveCase(DYSPNEA, C02A), resolveCase(DYSPNEA, C02B), resolveCase(DYSPNEA, C02C), resolveCase(DYSPNEA, C02D),
  resolveCase(ABDOMEN, C03A), resolveCase(ABDOMEN, C03B), resolveCase(ABDOMEN, C03C), resolveCase(ABDOMEN, C03D),
];
