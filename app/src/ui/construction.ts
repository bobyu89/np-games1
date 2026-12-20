// 還沒寫完的章節先鎖起來：海圖上看得到島，但標「施工中」、不能出發。
// 寫好一章，就把 OPEN_CHAPTER 加一。
// 作者自己測試：網址後面加 #preview，這台裝置就會全部打開（記在本機）；加 #preview-off 關掉。
export const OPEN_CHAPTER = 2;
const KEY = 'mist-guild.preview-all';

export function previewAll(): boolean {
  try {
    const hash = typeof location === 'undefined' ? '' : location.hash;
    if (hash === '#preview-off') localStorage.removeItem(KEY);
    else if (hash === '#preview') localStorage.setItem(KEY, '1');
    return localStorage.getItem(KEY) === '1';
  } catch { return false; }
}

/** 這一章開放了沒（作者的預覽模式一律開放） */
export const chapterReady = (chapter: number, preview = previewAll()) => chapter <= OPEN_CHAPTER || preview;
