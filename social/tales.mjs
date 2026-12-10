// Threads 發文計畫 v4（2026-12-10）：把遊戲的史書放進歸航記的輪替。一劫的節奏照遊戲：結案一張委託、翻開一段史書。
//   2026-12-10 以前發過的，原樣留著。之後的病例（閱題卡）和每一劫的介紹（make.mjs 產生的，編號、圖、文字都不動）重排日期，
//   中間插進史書的承、轉、合；每一劫的介紹改成「史書・起」：神話那一句換成遊戲裡「起」那一段的原文。
// 一劫的順序：起 → 病例 → 承 → 病例 → 轉 → 病例 →（病例）→ 合。喀耳刻的起（介紹）12/09 已經發過，剩 承、轉＋合。
// 發文的日子：週一、二、四、五依序拿下一則；週三（觀點）、週六（二選一）手動發，週日海巡不發。病例不連兩天，碰到就跳過那一天。
// 前幾天照計畫書排定：12/11 麥萱、12/12 喀耳刻・承、12/15 申蓉、12/16 喀耳刻・轉＋合、12/18 冥府・起、12/19 汪茗。
// 史書只摘遊戲原文（app/src/data/tales.ts），不改字。「承」只摘到長老說「沒有…」的最後一張，講後果的卡不放（留給遊戲，也避免對上病例的答案）。
// 圖：底圖 social/art/base.jpg，承 放長老的立繪，其他放劫影（跟遊戲裡沒有插圖時一樣）。字寫在紙卡上。
//
// 用法（在專案的根目錄，要先在 app 裝好相依套件，並裝 playwright）：node social/tales.mjs
// 這支跑過之後，不要再跑 make.mjs（它會照每天一則重排，把史書拿掉）。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { COMPLAINTS, CASES, FINALE_ID } from '../app/src/data/index.ts';
import { PERILS } from '../app/src/data/odyssey.ts';
import { TALES, TALE_ELDER } from '../app/src/data/tales.ts';
import { elderOf } from '../app/src/data/islands.ts';

const here = dirname(fileURLToPath(import.meta.url)), APP = resolve(here, '../app');
const OUT = join(APP, 'public/social'), FONT = join(APP, 'node_modules/@expo-google-fonts/lxgw-wenkai-tc');
const BASE = join(here, 'art/base.jpg'), ART = join(APP, 'public/art');
export const LINK = 'https://mist-guild.shiftguard-navicare.workers.dev';
export const CUTOFF = '2026-12-10';
const FIXED = ['2026-12-11', '2026-12-12', '2026-12-15', '2026-12-16', '2026-12-18', '2026-12-19'];
const FIRST_TEMPLATE_DAY = '2026-12-21';
const POST_DAYS = new Set([1, 2, 4, 5]);   // 週一、二、四、五
const PARTS = ['起', '承', '轉', '合'];
const NUM = '一二三四五六七八九十', numZh = (n) => (n <= 10 ? NUM[n - 1] : '十' + NUM[n - 11]);
const DISCLAIMER = '＊病例依文獻與臨床指引撰寫，僅供練習，不能取代臨床判斷。';
const TAG = '護理';

// 承 的結尾問題：問讀者自己的經驗，不問答案
const ASK = {
  rash: '你看過一片疹子，第一個想確認的是什麼？',
  paresthesia: '病人說「麻麻的」，你第二句會問什麼？',
  headache: '病人說「跟以前一樣」，你會再多問哪一句？',
  abdomen: '病人指著最痛的那一點，你還會問什麼？',
  swelling: '病人腳腫，你除了看腳，還會看哪裡？',
  fever: '燒退了又回來，你會先去哪裡找？',
  'weight-loss': '病人說「年紀大了，吃得少」，你會怎麼接下一句？',
  'leg-pain': '病人說腳是扭到的，你會怎麼確認？',
};
const ASK_TURN = '旅人這一步，換到診間裡，是哪一個動作？';
const ASK_END = '這一劫，你自己被困住過嗎？';

const PREV = JSON.parse(readFileSync(join(here, 'schedule.json'), 'utf8'));
const kept = PREV.filter((d) => !d.date || d.date <= CUTOFF);
// 之後的歸航記（make.mjs 產生的，有編號）：只拿日期在 CUTOFF 之後、而且還是原本那一版的（重跑時，史書那幾則會重新產生）
const later = PREV.filter((d) => d.date > CUTOFF && d.head?.startsWith('【歸航記')).sort((x, y) => x.no - y.no);
if (!later.length) { console.error('schedule.json 裡沒有 ' + CUTOFF + ' 之後的歸航記'); process.exit(1); }

const cidOf = (name) => { const m = COMPLAINTS.find((x) => x.name === name); if (!m) throw new Error('找不到主訴：' + name); return m.id; };
const perilName = (cid) => PERILS[cid].name.replace('之劫', '');

// 依社群的順序分成一劫一劫
const groups = [];
for (const d of later) {
  const cid = cidOf(d.complaint);
  let g = groups.at(-1);
  if (!g || g.cid !== cid) { g = { cid, n: null, intro: null, cases: [] }; groups.push(g); }
  if (d.id.startsWith('peril-')) { g.intro = d; g.n = Number(d.id.slice(6)); } else g.cases.push(d);
}
// 喀耳刻：介紹已經發過，劫的序號從那一則拿
for (const g of groups) if (g.n === null) g.n = Number(PREV.find((d) => d.id.startsWith('peril-') && cidOf(d.complaint) === g.cid).id.slice(6));

const label = (g) => '第' + numZh(g.n) + '劫・' + perilName(g.cid);
const elderName = (cid) => elderOf(TALE_ELDER[cid]).name;
// 承 只摘到最後一張有「沒」的卡（長老說自己沒有問、沒有做的那一句）
const memoryCards = (cards) => { const last = cards.map((c) => c.text).findLastIndex((t) => t.includes('沒')); if (last < 0) throw new Error('承 找不到「沒有」的那一句'); return cards.slice(0, last + 1); };
// 費民的句子照寫；長老連續幾句包成一段引言
const render = (cards, cid) => {
  const out = []; let quote = [];
  const flush = () => { if (quote.length) { out.push(elderName(cid) + '長老說：', '「' + quote.join('\n') + '」'); quote = []; } };
  for (const c of cards) { if (c.who === 'elder') quote.push(c.text); else { flush(); out.push(c.text); } }
  flush();
  return out;
};
const tail = (g, ns) => ['', '《歸航記》' + label(g) + '・史書・' + ns.map((n) => PARTS[n - 1]).join('＋') + '（' + ns.join('–') + '／4）', '遊戲免費、手機直接玩：', LINK, '', DISCLAIMER];

function tale(g, ns) {
  const segs = ns.map((n) => TALES[g.cid][n - 1]);
  const part = ns.map((n) => PARTS[n - 1]).join('＋'), end = ns.at(-1);
  let head, body, ask;
  if (ns[0] === 2) {
    head = label(g) + '。' + elderName(g.cid) + '長老說起年輕時的事。';
    body = ['「' + memoryCards(segs[0].cards).map((c) => c.text).join('\n') + '」', '', '那一天後來怎麼了，結案之後在遊戲裡翻得到。'];
    ask = ASK[g.cid];
  } else if (end === 4) {
    head = label(g) + '，走到最後。';
    const names = CASES.filter((c) => c.complaint === g.cid && c.id !== FINALE_ID).map((c) => c.patient.name);
    body = [...render(segs.flatMap((s) => s.cards), g.cid), '', '這一劫來過的人：' + names.join('、') + '。'];
    ask = ASK_END;
  } else {
    head = label(g) + '，費民翻到第三段。';
    body = render(segs[0].cards, g.cid);
    ask = ASK_TURN;
  }
  const text = [head, '', ...body, '', ask, ...tail(g, ns)].join('\n');
  const id = 'tale-' + g.cid + '-' + ns.join('');
  const cards = ns[0] === 2 ? memoryCards(segs[0].cards) : segs.flatMap((s) => s.cards);
  const medal = ns[0] === 2 ? 'live/elder-' + TALE_ELDER[g.cid] + '.webp' : 'shadows/' + COMPLAINTS.find((x) => x.id === g.cid).shadow.look + '.webp';
  return { entry: { no: 0, date: null, id, head, name: perilName(g.cid) + '・' + part, complaint: g.intro?.complaint ?? g.cases[0].complaint, image: 'social/' + id + '.jpg', tag: TAG, text },
    card: { id, tag: label(g) + '・' + part, medal, stand: ns[0] === 2, cards, cid: g.cid } };
}

// 介紹改成「史書・起」：神話那一句換成「起」的原文，標上史書 1／4
function intro(g) {
  const lines = g.intro.text.split('\n');
  const i = lines.findIndex((l) => l.startsWith('《奧德賽》裡'));
  const j = lines.findIndex((l) => l.startsWith('接下來幾天'));
  const k = lines.findIndex((l) => l === '遊戲免費、手機直接玩：');
  if (i < 0 || j < 0 || k < 0) throw new Error(g.intro.id + ' 的文字跟預期的不一樣（是不是已經跑過這支了？），沒辦法改成史書・起');
  lines[j] = lines[j].replace('接下來幾天，', '接下來兩週，').replace('留言說說看。', '').trimEnd();
  lines.splice(k, 0, '', '《歸航記》' + label(g) + '・史書・起（1／4）');
  lines.splice(i, 1, ...TALES[g.cid][0].cards.map((c) => c.text));
  return { ...g.intro, text: lines.join('\n') };
}

// 排成一條佇列
const queue = [], cards = [];
for (const g of groups) {
  const push = (x) => { if (x.card) { cards.push(x.card); queue.push(x.entry); } else queue.push(x); };
  if (!g.intro) {   // 喀耳刻
    if (g.cases.length !== 2) throw new Error('喀耳刻應該剩兩位病人');
    push(g.cases[0]); push(tale(g, [2])); push(g.cases[1]); push(tale(g, [3, 4]));
    continue;
  }
  const [c1, c2, c3, ...rest] = g.cases;
  push(intro(g)); push(c1); push(tale(g, [2])); push(c2); push(tale(g, [3])); push(c3); rest.forEach(push); push(tale(g, [4]));
}

// 排日期
const iso = (t) => new Date(t).toISOString().slice(0, 10), DAY = 86_400_000;
const isCase = (d) => /^c\d/.test(d.id);
let t = Date.parse(FIRST_TEMPLATE_DAY + 'T00:00:00Z'), prev = null;
queue.forEach((d, i) => {
  if (i < FIXED.length) { d.date = FIXED[i]; prev = d; return; }
  for (;;) {
    const day = new Date(t).getUTCDay(), date = iso(t);
    const caseYesterday = prev && isCase(prev) && isCase(d) && Date.parse(prev.date + 'T00:00:00Z') === t - DAY;
    t += DAY;
    if (POST_DAYS.has(day) && !caseYesterday) { d.date = date; prev = d; break; }
  }
});

// 圖
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const CSS = `
  @font-face { font-family: WK; font-weight: 400; src: url(/f400.ttf); } @font-face { font-family: WK; font-weight: 700; src: url(/f700.ttf); }
  * { box-sizing: border-box; margin: 0; }
  :root { --ink: #2c2a25; --ochre: #dba941; --rust: #b4532b; --teal: #3f7570; --on: #efe6cf; --on-soft: #c9d3c0; --k: 1; }
  body { width: 540px; height: 675px; background: url(/base.jpg) center / 540px 675px no-repeat; font-family: WK, serif; color: var(--ink); position: relative; overflow: hidden; }
  .top { position: absolute; left: 22px; right: 22px; top: 18px; display: flex; justify-content: space-between; align-items: center; }
  .tag { background: var(--ochre); border: 2px solid var(--ink); border-radius: 13px 17px 12px 19px / 17px 12px 19px 13px; padding: 1px 13px; font-weight: 700; font-size: 16px; box-shadow: 2px 3px 0 rgba(0,0,0,.45); transform: rotate(-1deg); }
  .tag.cd { background: var(--rust); color: var(--on); transform: rotate(1.2deg); font-size: 15px; }
  .medal { position: absolute; width: 140px; height: 140px; left: 50%; top: 170px; margin-left: -70px; border-radius: 50%; border: 3px solid var(--ink); box-shadow: 3px 4px 0 rgba(0,0,0,.4); object-fit: cover; background: #33443a; }
  .medal.stand { object-position: 50% 8%; }
  .box { position: absolute; left: 44px; right: 44px; top: 320px; bottom: 66px; display: flex; flex-direction: column; gap: calc(6px * var(--k)); font-size: calc(16px * var(--k)); line-height: 1.55; }
  .fei { color: #3b382f; } .elder { color: var(--rust); }
  .kick { margin-top: auto; text-align: center; color: var(--teal); font-size: calc(14.5px * var(--k)); }
  .foot { position: absolute; left: 0; right: 0; bottom: 9px; display: flex; flex-direction: column; gap: 1px; align-items: center; }
  .url { color: var(--on); font-size: 15px; font-weight: 700; } .note { color: var(--on-soft); font-size: 11.5px; }
`;
const FIT = `<script>
  window.fit = () => { const b = document.querySelector('.box'); let k = 1;
    while (b.scrollHeight > b.clientHeight + 1 && k > 0.6) { k -= 0.02; document.documentElement.style.setProperty('--k', k); }
    return b.scrollHeight <= b.clientHeight + 1; };
</script>`;
const html = (c) => `<!doctype html><meta charset="utf-8"><style>${CSS}</style>${FIT}<body>
  <div class="top"><span class="tag">歸航記・史書</span><span class="tag cd">${esc(c.tag)}</span></div>
  <img class="medal${c.stand ? ' stand' : ''}" src="/art/${c.medal}" alt="" />
  <div class="box">
    ${c.cards.map((x) => `<p class="${x.who}">${x.who === 'elder' ? '「' + esc(x.text) + '」' : esc(x.text)}</p>`).join('\n    ')}
    <p class="kick">結案一張委託，翻開一段史書・《歸航記》</p>
  </div>
  <div class="foot"><span class="url">${LINK.replace('https://', '')}</span><span class="note">史書摘自遊戲《歸航記》・病例依文獻與臨床指引撰寫，僅供練習，不能取代臨床判斷</span></div></body>`;

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.error('找不到 playwright。'); process.exit(1); }
const browser = await chromium.launch();
for (const c of cards) {
  const e = c;
  const page = await browser.newPage({ viewport: { width: 540, height: 675 }, deviceScaleFactor: 2 });
  page.on('pageerror', (err) => { console.error('畫面錯誤', e.id, err.message); process.exitCode = 1; });
  await page.route('http://tale.test/**', (route) => {
    const p = new URL(route.request().url()).pathname;
    if (p === '/') return route.fulfill({ contentType: 'text/html', body: html(c) });
    if (p === '/base.jpg') return route.fulfill({ contentType: 'image/jpeg', body: readFileSync(BASE) });
    if (p === '/f400.ttf') return route.fulfill({ contentType: 'font/ttf', body: readFileSync(join(FONT, '400Regular/LXGWWenKaiTC_400Regular.ttf')) });
    if (p === '/f700.ttf') return route.fulfill({ contentType: 'font/ttf', body: readFileSync(join(FONT, '700Bold/LXGWWenKaiTC_700Bold.ttf')) });
    const f = join(ART, p.replace('/art/', ''));
    return existsSync(f) ? route.fulfill({ contentType: 'image/webp', body: readFileSync(f) }) : route.fulfill({ status: 404, body: 'no' });
  });
  await page.goto('http://tale.test/');
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
  if (!(await page.evaluate(() => window.fit()))) { console.error(e.id + ' 的字縮到最小還是放不下'); process.exitCode = 1; }
  const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
  if (broken.length) { console.error(e.id + ' 少了圖：' + broken.join(', ')); process.exitCode = 1; }
  await page.screenshot({ path: join(OUT, e.id + '.jpg'), type: 'jpeg', quality: 84 }); await page.close();
}
await browser.close();

for (const d of queue) if (d.text.length > 500) { console.error(d.id + ' 超過 500 字元（' + d.text.length + '）'); process.exitCode = 1; }
const schedule = [...kept, ...queue];
writeFileSync(join(here, 'schedule.json'), JSON.stringify(schedule, null, 1) + '\n');

// 遊戲的今日之劫（app/src/data/daily.ts）跟著 Threads 那一天：病例那天是同一位；介紹和史書那天，是這一劫最近發過的那一位（還沒發過就是第一位）
const DAILY_TS = join(APP, 'src/data/daily.ts'), dailySrc = readFileSync(DAILY_TS, 'utf8');
const oldRows = [...dailySrc.matchAll(/\['(\d{4}-\d{2}-\d{2})', '(c\d{2}[a-z])'\]/g)].filter((m) => m[1] <= CUTOFF).map((m) => [m[1], m[2]]);
const lastCase = {};
const newRows = queue.map((d) => {
  const cid = cidOf(d.complaint);
  if (isCase(d)) { lastCase[cid] = d.id; return [d.date, d.id]; }
  return [d.date, lastCase[cid] ?? CASES.find((c) => c.complaint === cid && c.id !== FINALE_ID).id];
});
const start = dailySrc.indexOf('export const DAILY'), body = [...oldRows, ...newRows].map(([d, id]) => "  ['" + d + "', '" + id + "'],").join('\n');
writeFileSync(DAILY_TS, dailySrc.slice(0, start) + 'export const DAILY: [string, string][] = [\n' + body + '\n];\n');
console.log('排到 ' + queue.at(-1).date + '：' + queue.length + ' 則（病例 ' + queue.filter(isCase).length + '、史書 ' + queue.filter((d) => !isCase(d)).length + '，含每一劫的起）');
for (const d of queue) console.log(d.date, new Date(d.date + 'T00:00:00Z').getUTCDay(), d.id, d.name, d.text.length);
