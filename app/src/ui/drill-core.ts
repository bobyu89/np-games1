// 刻意練習的純出題邏輯：由呼叫端傳入已載入的病例陣列，避免把全部 49 個病例打包進主檔。
import type { CaseDef, Choice, Clue, Tell } from '../core/types.ts';
import type { Save } from './store.ts';

export type DrillKind = 'read' | 'summary' | 'sbar';
export const DRILLS: { kind: DrillKind; name: string; what: string; n: number }[] = [
  { kind: 'read', name: '線索解讀', what: '一條線索，它讓哪一個診斷更像、哪一個比較不像？', n: 6 },
  { kind: 'summary', name: '問題摘要', what: '看重點線索，挑出最好的那一句問題摘要。', n: 4 },
  { kind: 'sbar', name: '回報的評估', what: '向值班醫師回報時，「你認為是什麼狀況」那一句怎麼說。', n: 4 },
];

export type ReadItem = { kind: 'read'; c: CaseDef; clue: Clue; fresh: boolean };
export type PickItem = { kind: 'summary' | 'sbar'; c: CaseDef; options: (Choice & { score: number })[]; best: string[] };
export type DrillItem = ReadItem | PickItem;

export function seenIds(save: Pick<Save, 'cases' | 'trials' | 'plays'>): Set<string> {
  return new Set([...Object.keys(save.cases), ...save.trials.map((t) => t.caseId), ...(save.plays ?? []).map((p) => p.caseId)]);
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle<T>(list: T[], r: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const bestOf = (opts: { id: string; score: number }[]) => { const top = Math.max(...opts.map((o) => o.score)); return opts.filter((o) => o.score === top).map((o) => o.id); };

export function buildDrillFrom(kind: DrillKind, save: Pick<Save, 'cases' | 'trials' | 'plays'>, seed: number, cases: CaseDef[], n = DRILLS.find((d) => d.kind === kind)!.n): DrillItem[] {
  const r = rng(seed);
  if (kind === 'read') {
    const all = cases.flatMap((c) => c.clues.filter((k) => k.tell).map((clue) => ({ kind: 'read' as const, c, clue, fresh: !save.cases[c.id]?.reads.some((x) => x.clue === clue.id) })));
    const order = [...shuffle(all.filter((x) => x.fresh), r), ...shuffle(all.filter((x) => !x.fresh), r)];
    const out: ReadItem[] = [];
    for (const x of order) { if (out.length >= n) break; if (out.filter((k) => k.c.id === x.c.id).length < 2) out.push(x); }
    for (const x of order) { if (out.length >= n) break; if (!out.includes(x)) out.push(x); }
    return shuffle(out, r);
  }
  return shuffle(cases, r).slice(0, n).map((c) => {
    const options = shuffle(kind === 'summary' ? c.summaries : c.sbar.assessments, r);
    return { kind, c, options, best: bestOf(options) };
  });
}

/** 線索解讀對不對：主要的解讀，或寫在 alsoOk 的其他解讀 */
export const readOk = (clue: Clue, pick: Tell) => [clue.tell!, ...(clue.alsoOk ?? [])].some((t) => t.form === pick.form && t.dir === pick.dir);

/** 題目上方的一行：這位病人是誰 */
export const stemOf = (c: CaseDef) => c.patient.name + '，' + c.patient.age + ' 歲' + c.patient.sex + '性，' + c.complaintName + '。';

/** 問題摘要和回報題給的資料：重點的有、沒有，和生命徵象 */
export function factsOf(c: CaseDef): { pos: string[]; neg: string[]; vitals: string } {
  const v = c.vitals.base;
  return {
    pos: c.clues.filter((k) => k.key && k.kind !== 'neg' && k.id !== 'c-vitals').slice(0, 8).map((k) => k.text),
    neg: c.clues.filter((k) => k.key && k.kind === 'neg').slice(0, 4).map((k) => k.text),
    vitals: '血壓 ' + v.bp + '、心跳 ' + v.hr + '、呼吸 ' + v.rr + '、血氧 ' + v.spo2 + '%、體溫 ' + v.bt + '°C',
  };
}
