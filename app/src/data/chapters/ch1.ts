// 第一章（伊塔洛斯・胸痛）的病例：依島嶼／章節拆包，進關卡才載入。
import type { CaseDef } from '../../core/types.ts';
import { resolveCase } from '../../core/module.ts';
import { CHEST_PAIN } from '../chest-pain.ts';
import { C01A } from '../c01a.ts';
import { C01B } from '../c01b.ts';
import { C01C } from '../c01c.ts';
import { C01D } from '../c01d.ts';

export const CASES: CaseDef[] = [
  resolveCase(CHEST_PAIN, C01A),
  resolveCase(CHEST_PAIN, C01B),
  resolveCase(CHEST_PAIN, C01C),
  resolveCase(CHEST_PAIN, C01D),
];
