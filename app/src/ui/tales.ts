// 史書什麼時候翻開：每結案一張委託（第一次），那一劫就多一段。照結案的順序，不綁定哪一位病人；結案表現不影響故事。
// 全部從存檔裡已結案的委託算，不加新的存檔欄位。終章燈塔那一位不算（終章有自己的劇情）。
import { CATALOG, FINALE_ID } from '../data/catalog.ts';
import { TALES } from '../data/tales.ts';
import type { CaseDef } from '../core/types.ts';
import type { Save } from './store.ts';

/** 這一劫已經翻開幾段（0 到 4） */
export function talesOpen(save: Pick<Save, 'cases'>, complaint: string): number {
  const n = CATALOG.filter((c) => c.complaint === complaint && c.id !== FINALE_ID && save.cases[c.id]).length;
  return Math.min(n, TALES[complaint]?.length ?? 0);
}

/** 這一場結案之後要播哪一段：只有第一次結案這張委託才有；prev 是記這一場之前的存檔 */
export function newTale(prev: Pick<Save, 'cases'>, c: Pick<CaseDef, 'id' | 'complaint'>): { complaint: string; n: number } | null {
  if (c.id === FINALE_ID || prev.cases[c.id] || !TALES[c.complaint]) return null;
  const n = talesOpen(prev, c.complaint) + 1;
  return n <= TALES[c.complaint].length ? { complaint: c.complaint, n } : null;
}
