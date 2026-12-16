// 內容的總目錄：有哪些主訴模組、哪些病例。要加新病例，在對應章節的 chapters/ 登記，並同步更新 catalog.ts（測試會核對兩邊一致）。
import type { CaseDef } from '../core/types.ts';
import { COMPLAINTS } from './complaints.ts';
import { CASES as CH1 } from './chapters/ch1.ts';
import { CASES as CH2 } from './chapters/ch2.ts';
import { CASES as CH3 } from './chapters/ch3.ts';
import { CASES as CH4 } from './chapters/ch4.ts';
import { CASES as CH5 } from './chapters/ch5.ts';
import { CASES as FINALE } from './chapters/finale.ts';

export { COMPLAINTS };
export const CASES: CaseDef[] = [...CH1, ...CH2, ...CH3, ...CH4, ...CH5, ...FINALE];
// 終章的病人。算在病例裡（會存檔、會同步、審查清單裡有她），不在委託板的章節裡；終章走完之後才會加入試弓題庫
export const FINALE_ID = 'c01e';
export const caseById = (id: string) => CASES.find((c) => c.id === id)!;
