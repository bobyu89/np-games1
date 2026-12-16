// 終章（燈塔・歐律克勒亞）的病例：依章節拆包，進終章或試弓抽到時才載入。
import type { CaseDef } from '../../core/types.ts';
import { resolveCase } from '../../core/module.ts';
import { CHEST_PAIN } from '../chest-pain.ts';
import { C01E } from '../c01e.ts';

export const CASES: CaseDef[] = [resolveCase(CHEST_PAIN, C01E)];
