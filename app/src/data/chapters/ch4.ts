// 第四章（拉莫斯・背痛、野豬岬・腳痛、漩渦灣・腫脹）的病例：依島嶼／章節拆包，進關卡才載入。
import type { CaseDef } from '../../core/types.ts';
import { resolveCase } from '../../core/module.ts';
import { BACK_PAIN } from '../back-pain.ts';
import { C06A } from '../c06a.ts';
import { C06B } from '../c06b.ts';
import { C06C } from '../c06c.ts';
import { C06D } from '../c06d.ts';
import { LEG_PAIN } from '../leg-pain.ts';
import { C07A } from '../c07a.ts';
import { C07B } from '../c07b.ts';
import { C07C } from '../c07c.ts';
import { C07D } from '../c07d.ts';
import { SWELLING } from '../swelling.ts';
import { C08A } from '../c08a.ts';
import { C08B } from '../c08b.ts';
import { C08C } from '../c08c.ts';
import { C08D } from '../c08d.ts';

export const CASES: CaseDef[] = [
  resolveCase(BACK_PAIN, C06A), resolveCase(BACK_PAIN, C06B), resolveCase(BACK_PAIN, C06C), resolveCase(BACK_PAIN, C06D),
  resolveCase(LEG_PAIN, C07A), resolveCase(LEG_PAIN, C07B), resolveCase(LEG_PAIN, C07C), resolveCase(LEG_PAIN, C07D),
  resolveCase(SWELLING, C08A), resolveCase(SWELLING, C08B), resolveCase(SWELLING, C08C), resolveCase(SWELLING, C08D),
];
