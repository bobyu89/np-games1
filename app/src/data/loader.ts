// 病例按章節／島嶼動態載入：首頁和大廳先不抓全部 49 個病例的內文，進島嶼或點委託時才下載那一章，抓過就留在記憶體和離線快取裡。
import type { CaseDef } from '../core/types.ts';
import { metaById, type ChapterKey } from './catalog.ts';

const cache = new Map<string, CaseDef>();
const inflight = new Map<ChapterKey, Promise<CaseDef[]>>();

const LOADERS: Record<ChapterKey, () => Promise<{ CASES: CaseDef[] }>> = {
  1: () => import('./chapters/ch1.ts'),
  2: () => import('./chapters/ch2.ts'),
  3: () => import('./chapters/ch3.ts'),
  4: () => import('./chapters/ch4.ts'),
  5: () => import('./chapters/ch5.ts'),
  finale: () => import('./chapters/finale.ts'),
};

export const cachedCase = (id: string): CaseDef | undefined => cache.get(id);

export function loadChapter(ch: ChapterKey): Promise<CaseDef[]> {
  let p = inflight.get(ch);
  if (!p) {
    p = LOADERS[ch]().then((m) => {
      for (const c of m.CASES) cache.set(c.id, c);
      return m.CASES;
    }).catch((e) => {
      inflight.delete(ch);
      throw e;
    });
    inflight.set(ch, p);
  }
  return p;
}

export async function loadCase(id: string): Promise<CaseDef> {
  const hit = cache.get(id);
  if (hit) return hit;
  await loadChapter(metaById(id).chapter);
  return cache.get(id)!;
}

const ALL_CHAPTERS: readonly ChapterKey[] = [1, 2, 3, 4, 5, 'finale'];

/** 匯入備份、雲端同步或考前速記時，按章節載入全部 49 個病例 */
export async function loadAllCases(): Promise<CaseDef[]> {
  const parts = await Promise.all(ALL_CHAPTERS.map(loadChapter));
  return parts.flat();
}
