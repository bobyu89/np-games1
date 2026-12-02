// 刻意練習：一次只練一個環節，題目短、馬上有回饋、可以一直重來（測試用同步版；畫面由 Drill.tsx 按章節載入）。
import type { CaseDef } from '../core/types.ts';
import { CASES } from '../data/index.ts';
import type { Save } from './store.ts';
import { DRILLS, buildDrillFrom, factsOf, readOk, seenIds, stemOf, type DrillItem, type DrillKind, type PickItem, type ReadItem } from './drill-core.ts';

export { DRILLS, buildDrillFrom, factsOf, readOk, seenIds, stemOf };
export type { DrillItem, DrillKind, PickItem, ReadItem };

/** 可以出題的病人：委託結過案、或試弓考過的 */
export function drillCases(save: Pick<Save, 'cases' | 'trials' | 'plays'>): CaseDef[] {
  const seen = seenIds(save);
  return CASES.filter((c) => seen.has(c.id));
}

/** 出一輪題目。線索解讀先出你還沒解讀對過的線索；同一位病人盡量不連著出 */
export function buildDrill(kind: DrillKind, save: Pick<Save, 'cases' | 'trials' | 'plays'>, seed: number, n = DRILLS.find((d) => d.kind === kind)!.n): DrillItem[] {
  return buildDrillFrom(kind, save, seed, drillCases(save), n);
}
