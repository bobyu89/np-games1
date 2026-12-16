// 考前速記：十二種主訴，每一種一節。內容全部從病例檔取出來，不另外寫（測試用同步版；畫面由 NotesPage 按章節動態載入）。
import { CASES } from '../data/index.ts';
import { notesFrom, type Note, type NoteRef } from './notes-core.ts';

export type { Note, NoteRef };
export const notes = (): Note[] => notesFrom(CASES);
export const openNotes = () => { location.hash = '#notes'; };
