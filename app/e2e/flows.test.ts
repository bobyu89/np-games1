// 用真的瀏覽器走一遍新的流程：今天卡、今日之劫、錯題複習、連戰、速記頁。
// 先 vite build，再用 vite preview 開一個本機的伺服器；時間用 Playwright 的假時鐘，試弓的 15 分鐘一下子就到。
// 跑法：npm run e2e（CI 在「檢查和建置」裡跑）。
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, preview, type ViteDevServer, type PreviewServer } from 'vite';
import { chromium, type Browser, type Page } from 'playwright';
import { BEATS } from '../src/ui/progress.ts';

const NOW = new Date('2026-11-27T09:00:00');   // 11-27：今日之劫是林秋（胸痛）；口試前 8 天，考前衝刺開著
let server: PreviewServer, browser: Browser, url = '';

// 舊病例引擎單獨測試，測試用按鈕不打進玩家用的遊戲。
let guildServer: ViteDevServer;
async function guildUrl() {
  if (!guildServer) {
    guildServer = await createServer({
      server: { host: '127.0.0.1', port: 43128, strictPort: false, hmr: false },
      logLevel: 'silent',
      plugins: [{
        name: 'guild-test-controls', enforce: 'pre',
        load(id) {
          if (id.endsWith('/src/ui/Title.tsx')) return `
            export function Title({onPlay, onVoyage, run}) {
              return <><button onClick={onPlay}>繼續遊戲</button>
                <button onClick={onVoyage}>{run ? '接續航程' : '啟航'}</button></>;
            }
          `;
        },
      }],
    });
    await guildServer.listen();
  }
  return guildServer.resolvedUrls!.local[0];
}

before(async () => {
  server = await preview({ preview: { port: 0, strictPort: false }, logLevel: 'silent' });
  url = server.resolvedUrls!.local[0];
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
});
after(async () => { await browser?.close(); await guildServer?.close(); await new Promise<void>((r) => server.httpServer.close(() => r())); });

const day = (d: string) => new Date(d + 'T10:00:00').getTime();
const rec = { best: 80, safety: 'met', plays: 1, seconds: 600, found: true, concern: true, reads: [] };
/** 第一章走完（試弓開放）、故事都看過的存檔 */
function saveWith(more: Record<string, unknown> = {}) {
  return { v: 3, beats: ['trailer', ...BEATS.map((b) => b.id)], cases: Object.fromEntries(['c01a', 'c01b', 'c01c', 'c01d'].map((id) => [id, rec])), takeaways: [], hero: 'cheng', trials: [], plays: [], days: [], ...more };
}
async function open(save: object): Promise<Page> {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  (p as unknown as { errors: string[] }).errors = errors;
  await p.clock.install({ time: NOW });
  await p.addInitScript((s) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    localStorage.setItem('mist-guild.v1', JSON.stringify(s));
  }, save);
  await p.goto(await guildUrl());
  await p.clock.runFor(1000);
  await p.getByText('繼續遊戲').first().click();
  await p.clock.runFor(1500);
  return p;
}
const errorsOf = (p: Page) => (p as unknown as { errors: string[] }).errors;
const stored = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('mist-guild.v1')!));
/** 進場之後讓試弓的時間走完，按結案後的那一顆按鈕 */
async function timeUp(p: Page) {
  await p.clock.runFor(2000);
  await p.clock.fastForward(15 * 60 * 1000 + 3000);
  await p.clock.runFor(1000); await p.clock.runFor(4000);
  await p.locator('.acts.one .act').click();
  await p.clock.runFor(800);
}
async function finishDebrief(p: Page) {
  for (let i = 0; i < 2; i++) { await p.getByRole('button', { name: '下一步' }).click(); await p.clock.runFor(300); }
  const label = await p.locator('.acts .act.demo').innerText();
  await p.locator('.acts .act.demo').click();
  await p.clock.runFor(1200);
  return label;
}

test('今天卡：今日之劫和衝刺試弓都在；考完今日之劫，兩件都打勾（今日之劫也算今天的試弓）', async () => {
  const p = await open(saveWith());
  const card = p.locator('.today-card');
  assert.match(await card.innerText(), /今日之劫：林秋（胸痛）/);
  assert.match(await card.innerText(), /衝刺試弓/);
  assert.match(await card.innerText(), /距離口試還有 8 天/);
  await card.getByRole('button', { name: '閱題' }).click();
  await p.clock.runFor(400);
  assert.equal(await p.locator('.sheet h2').innerText(), '今日之劫：閱題');
  await p.getByRole('button', { name: '進場，開始倒數' }).click();
  await timeUp(p);
  assert.match(await p.locator('.top .who').innerText(), /^試弓/);
  await finishDebrief(p);
  assert.equal((await stored(p)).trials.length, 1);
  // 今日之劫也是一場試弓：考完，今天的衝刺試弓一起算完成
  assert.match(await p.locator('.today-card').innerText(), /都做完了/);
  assert.deepEqual(errorsOf(p), []);
  await p.close();
});

test('錯題複習：三天前試弓錯的那一位，今天出現在今天卡，按重考到閱題', async () => {
  const miss = { at: day('2026-11-24'), caseId: 'c02b', score: 40, trial: true, found: false, trapped: true, takeaway: null };
  const p = await open(saveWith({ plays: [miss], trials: [{ at: miss.at, caseId: 'c02b', score: 40, safety: 'review', seconds: 900, timeUp: true, found: false }] }));
  const row = p.locator('.today-card li', { hasText: '錯題複習' });
  assert.match(await row.innerText(), /第 1 次複習/);
  await row.getByRole('button', { name: '重考' }).click();
  await p.clock.runFor(400);
  assert.equal(await p.locator('.sheet h2').innerText(), '錯題複習：閱題');
  assert.deepEqual(errorsOf(p), []);
  await p.close();
});

test('連戰：兩站連著考，一站交卷就記成績；兩站的回顧都從第一頁開始，最後回公會', async () => {
  const p = await open(saveWith());
  await p.locator('.quest', { hasText: '試弓・連戰' }).click();
  await p.clock.runFor(400);
  await p.getByRole('button', { name: '連戰：兩站' }).click();
  await p.clock.runFor(400);
  assert.equal(await p.locator('.sheet h2').innerText(), '連戰・第 1 站：閱題');
  await p.getByRole('button', { name: '進場，開始倒數' }).click();
  await p.clock.runFor(2000); await p.clock.fastForward(15 * 60 * 1000 + 3000); await p.clock.runFor(1000); await p.clock.runFor(4000);
  assert.equal(await p.locator('.acts.one .act').innerText(), '進下一站');
  await p.locator('.acts.one .act').click(); await p.clock.runFor(800);
  assert.equal(await p.locator('.sheet h2').innerText(), '連戰・第 2 站：閱題');
  assert.equal((await stored(p)).trials.length, 1, '第一站已經記下');
  await p.getByRole('button', { name: '進場，開始倒數' }).click();
  await timeUp(p);
  assert.equal(await finishDebrief(p), '看下一站的回顧');
  assert.ok(await p.getByRole('button', { name: '下一步' }).isVisible(), '第二站的回顧從第一頁開始');
  await finishDebrief(p);
  const s = await stored(p);
  assert.equal(s.trials.length, 2);
  assert.notEqual(s.trials[0].caseId, s.trials[1].caseId);
  assert.ok(await p.locator('.today-card').isVisible(), '回到公會');
  assert.deepEqual(errorsOf(p), []);
  await p.close();
});

test('速記頁：用到才下載，十二種主訴都在', async () => {
  const p = await open(saveWith());
  await p.locator('.quest', { hasText: '考前速記頁' }).click();
  // 用到才下載：等那一包載完
  for (let i = 0; i < 40 && !(await p.locator('.note-sec').count()); i++) { await p.clock.runFor(100); await p.waitForTimeout(50); }
  assert.equal(await p.locator('.note-sec').count(), 12);
  assert.deepEqual(errorsOf(p), []);
  await p.close();
});

for (const width of [390, 1280]) test('伊塔洛斯航程、續玩和手記 ' + width, async () => {
  const p = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 760 } });
  p.setDefaultTimeout(5000);
  const errors: string[] = [];
  p.on('pageerror', e => errors.push(e.message));
  const click = (name: string) => p.getByRole('button', { name }).first().click();
  const snapshot = async (scene: string) => {
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + width + scene + '.jpg' });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  };
  try {
    await p.goto(await guildUrl());
    await click('啟航');
    await p.waitForTimeout(420);
    await snapshot('sea');
    await click('靠岸探查');
    await click('纜繩');
    await p.getByText(/一縷金絲/).waitFor();
    await snapshot('port');
    await click('回到首頁');
    await click('啟航');
    await click('靠岸探查');
    await click('進入病室');
    await p.locator('.opt').first().click();
    await p.waitForTimeout(500);
    await snapshot('ward');
    const loadRun = () => p.evaluate(() => JSON.parse(localStorage.getItem('mist-guild.run')!));
    const first = await loadRun();
    assert.ok(first.voyage && first.session.asked.length);
    await p.reload();
    await click('接續航程');
    await click('緊急通報');
    await click('馬上通報');
    assert.deepEqual((await loadRun()).session.asked, first.session.asked);
    assert.ok((await loadRun()).session.bell);
    // 用既有病例引擎走完本案，驗證關閉分頁後能從尚未記分的結案續接。
    const { caseById } = await import('../src/data/index.ts');
    const { run, idealActions } = await import('../src/core/autoplay.ts');
    const c = caseById('c01a');
    await p.goto(await guildUrl());
    await p.evaluate(r => localStorage.setItem('mist-guild.run', JSON.stringify(r)), { ...first, session: run(c, idealActions(c).slice(0, -1)) });
    await p.reload();
    await click('接續航程');
    await click('提交摘要，結案');
    await p.getByRole('button', { name: '結案', exact: true }).click();
    if (width === 390) {
      await p.reload();
      await click('接續航程');
    } else {
      await click('回甲板');
    }
    await p.locator('.deck [aria-pressed]').first().click();
    await snapshot('deck');
    const note = await p.locator('.deck [aria-pressed=true]').innerText();
    await click('帶著這句話看回顧');
    await click('下一步');
    await click('下一步');
    await click('帶回公會');
    assert.equal((await stored(p)).takeaways[0], note);
    assert.equal((await stored(p)).cases.c01a.plays, 1);
    assert.equal(await loadRun(), null);
    assert.deepEqual(errors, []);
  } finally { await p.close(); }
});


test('霧港首頁可用鍵盤操作，開指南、試玩及取消重開都保留進度', async () => {
  const p=await browser.newPage({reducedMotion:'reduce', viewport:{width:390,height:844}});
  p.setDefaultTimeout(5500);
  const errors:string[]=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=(name:RegExp)=>p.getByRole('button',{name}).first().click();
  const progress=()=>p.evaluate(()=>localStorage.getItem('mist-guild.ithaca.preview.1'));
  try {
    await p.goto(url);
    await p.locator('.harbor-sign img').evaluate((img:HTMLImageElement)=>img.decode());
    await p.evaluate(()=>document.fonts.ready);
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1280,720],[2560,1080],[1080,2340]]){
      await p.setViewportSize({width,height});
      assert(await p.evaluate(()=> {
        const screen=document.querySelector<HTMLElement>('.it-home')!;
        return screen.scrollWidth<=screen.clientWidth+1 && [...document.querySelectorAll('.route-button')].every(el=>{
          const r=el.getBoundingClientRect();
          return r.top>=0 && r.bottom<=innerHeight && r.height>=44 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
      }),width+' × '+height);
    }
    await p.setViewportSize({width:390,height:844});
    const onlyHarbor=async()=>{
      await p.locator('.harbor-menu').waitFor();
      assert.equal(await p.locator('.screen.title,.harbor-classic,.sail-link').count(),0);
      assert.equal(await p.getByRole('button',{name:/原版|公會與練習/}).count(),0);
    };
    await onlyHarbor();
    const settings=p.getByRole('button',{name:'設定',exact:true});
    await settings.focus();
    await p.keyboard.press('Enter');
    await p.locator('.harbor-preferences .sheet').waitFor();
    await onlyHarbor();
    await p.keyboard.press('Escape');
    await p.locator('.harbor-preferences').waitFor({state:'detached'});
    assert(await settings.evaluate(el=>document.activeElement===el));
    await onlyHarbor();
    await p.evaluate(s=>localStorage.setItem('mist-guild.v1',JSON.stringify(s)),saveWith());
    await p.reload();
    await onlyHarbor();
    await settings.click();
    await p.locator('.sheet-top .x').click();
    await onlyHarbor();
    assert.equal(await p.locator('#inside').count(),0);
    const guide=p.locator('.guide-trigger');
    await guide.focus();await p.keyboard.press('Enter');
    await p.locator('#inside').waitFor();await p.keyboard.press('Escape');
    await p.locator('dialog').waitFor({state:'detached'});
    assert(await guide.evaluate(el=>el===document.activeElement));
    await p.keyboard.press('ArrowRight');
    assert(await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')?.includes('聲音')));
    await click(/自由巡診/);await p.locator('.chart-head').waitFor();await click(/首頁/);
    assert.equal(await progress(),null);
    await click(/航海指南/);await click(/直接進屋/);await click(/1\/3/);
    await click(/首頁/);const saved=await progress();assert(saved);
    await click(/重新開始/);await click(/取消/);assert.equal(await progress(),saved);
    await p.reload();await p.getByRole('button',{name:/繼續旅程.*林秋/}).click();
    await p.getByRole('button',{name:/2\/3/}).waitFor();
    assert.equal(await progress(),saved);
    assert.deepEqual(errors,[]);
  }finally{await p.close()}
});

for (const width of [390,1280]) test('三案航程與單案破劫全程操作 '+width, async () => {
  const p = await browser.newPage({viewport:{width,height:width===390?844:800}});
  p.setDefaultTimeout(3500);
  const errors:string[]=[];
  p.on('pageerror',e=>errors.push(e.message));
  const click=async (...names:string[])=>{for(const name of names) await p.getByRole('button',{name}).first().click();};
  // 開船的按鈕會啟動 3D 航程：沒有顯卡的機器在改播影片版之前，前幾格會佔住主執行緒好幾秒，點擊的預算放寬到 10 秒
  const sail=async (name:string)=>p.getByRole('button',{name}).first().click({timeout:10000});
  const snap=async(label:string)=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.it-body,.it-home')].every(x=>x.scrollWidth<=x.clientWidth+1)));
    if(await p.locator('.paint-base').count()) await p.locator('.paint-base').evaluate((img:HTMLImageElement)=>img.decode());
    if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+width+'-'+label+'.jpg'});
  };
  try{
    await p.goto(process.env.ITHACA_URL || url);await p.locator('.it-home').waitFor();await p.waitForTimeout(500);await snap('home');
    await click('開始旅程','顯示全文');
    await p.getByRole('img',{name:/鐘聲之前/}).waitFor();
    await click('霧港傳說','回到書頁','重新翻閱','靜音','開啟聲音');await sail('開船前往霧港');
    const harbor=!!(await p.locator('#landing').count());
    const at=(sec:number,night=false)=>p.waitForFunction(({sec,canvas})=>Number(document.querySelector(canvas)?.getAttribute('data-elapsed'))>=sec,
      {sec,canvas:harbor&&!night?'#landing-camera':'#harbor3d'},{timeout:28000});
    await at(1);await snap('boat');
    await at(harbor?19.2:6.2);await snap('door');
    await at(harbor?22.4:10);await snap('opening');
    await p.locator(harbor?'#landing':'#passage').waitFor({state:'hidden',timeout:6500});
    await snap('explore');
    // Exercise both the full three-patient chapter and the shorter duel.
    const {caseById}=await import('../src/data/index.ts');
    const choose=async(selector:string,text:string)=>p.locator(selector).filter({hasText:text}).first().click();
    const settle=async()=>{
      const read=p.locator('h3').filter({hasText:/判讀線索|孟拓的追問/});
      for(let i=0;i<8 && await read.count();i++)await p.locator('.it-grid button').first().click();
      assert.equal(await read.count(),0);
    };
    const itinerary=width===390?['c01a','c01b','c01c']:['c01a'];
    for(const [leg,id] of itinerary.entries()){
      const c=caseById(id),label=(s:string)=>leg?id+'-'+s:s;
      const clue=(k:string)=>c.clues.find(x=>x.id==='c-'+k)!.text;
      const form=(k:string)=>c.forms.find(x=>x.id===k)!.name;
      if(leg){
        await sail('寫進手記');await at(.6);await snap(label('sea'));await click('略過動畫');
        await snap(label('room'));
      }
      await p.locator('.studio.set-entry[data-actor="'+c.patient.look+'"]').waitFor();
      await click('洗手','介紹與核對','說明流程','開始床邊問診');
      await p.locator('.cast-patient .expression').waitFor();
      await p.waitForTimeout(460);
      // The prose can fade over the quilt but must keep both faces visible.
      assert.ok(await p.evaluate(()=>{
        const face=document.querySelector('.expression')!.getBoundingClientRect();
        const copy=document.querySelector('.spoken')!.getBoundingClientRect();
        return face.bottom<=copy.top||face.right<=copy.left;
      }));
      // 窗外的 3D 畫面要墊在人物後面：疊在上面時，病人和孟拓都會被窗景蓋掉（打包後 CSS 的先後順序不一定）
      assert.deepEqual(await p.locator('.studio .lamp-stage canvas').evaluateAll(cs=>cs.map(c=>getComputedStyle(c).zIndex)),
        await p.locator('.studio .lamp-stage canvas').evaluateAll(cs=>cs.map(()=>'auto')));
      await p.locator('.utterance').first().click();await settle();
      await snap(label('talk'));
      if(!leg){
        await click('問診手冊','病史與擔心','系統');
        await choose('.chapters button','主訴');
        await p.getByText('LQQOPERA',{exact:true}).waitFor();
        await click('收起手冊','手記','闔上','什麼時候開始的');
        await snap('ask');await click('緊急通報','心因性');
      }
      await click('身體評估','量生命徵象');await settle();await click('取得同意');
      assert.equal(await p.locator('.regions .fate-card').count(),new Set(c.exams.map(x=>x.part)).size);
      if(!leg)await choose('.regions button','胸部');
      await snap(label('exam'));
      await p.locator('[data-exam="'+(leg?'x-look':'x-chest-touch')+'"]').click();
      if(!leg)await click('肌肉骨骼');
      await settle();await click('鑑別星圖');await settle();
      const evidence=clue(leg?'look':'onset');
      if(!leg){
        // Write two hypotheses before the four directions are revealed.
        assert.equal(await p.locator('.sky-node').count(),0);
        for(const [text,k] of [[evidence,'cardiac'],[clue('cc'),'vascular']]){
          await choose('.proof-card',text);
          await p.getByLabel('我的診斷假設').fill(form(k));
          await click('點星');
        }
        await click('對照題庫');
      }else await click('思考提示','看評分方向');
      await choose('.proof-card',evidence);
      await choose('.sky-node',form(c.answer.truth));
      await choose('.sky-node',form(leg?'cardiac':'vascular'));
      await snap(label('stars'));await click('證據天秤');
      // 3D 天秤或刻線版：慢裝置最多 6 秒就換成刻線版（Balance.tsx）
      await p.locator('.scale-fallback,canvas[data-ready="yes"]').first().waitFor({timeout:8000});
      await p.locator('.weigh-actions button').first().click();
      await snap(label('scale'));await click('問題摘要');
      await choose('.balance-summary button',c.summaries.find(x=>x.id==='s-best')!.text);
      await click('提交判斷');await settle();
      await click('12 導程心電圖','現在');await snap(label('plan'));await click('確認安排');await settle();
      await click('向醫師回報');await snap(label('report'));
      await choose('.brief-page button',c.sbar.assessments.find(x=>x.score===2)!.text);
      await click('繼續 ·');for(const req of c.sbar.requests.filter(x=>x.ok))await choose('.brief-page button',req.text);
      await click('繼續 ·');await choose('.brief-page button',evidence);
      await click('送出短報');await settle();
      await choose('.it-body button[aria-pressed]',c.explain.find(x=>x.ok)!.text);
      await click('向'+c.patient.name+'說明');await settle();await snap(label('hand'));
      await click('確認交班');await snap(label('deck'));
      assert.ok((await p.locator('.handover-slip').innerText()).includes(evidence));
      await click('翻開手記');await snap(label('log'));
      await p.locator('.it-body button[aria-pressed]').first().click();
    }
    if(width===390)await sail('寫進手記');else await click('單案試玩 · 直接');
    await at(.9,true);await snap('storm');await click('略過動畫');
    if(width===390&&harbor){
      const {pages}=await import('../src/data/silk-pages.ts');
      const {beats,endings}=await import('../src/ui/moth.ts');
      for(const [step,q] of beats(pages).entries()){
        if(step===6){
          await click('提燈走近');
          await snap('wings');await click('撈起四張');
        }
        const prompt=p.locator('.silk-question h2').filter({hasText:q.ask});
        await prompt.waitFor();
        if(step===0){
          await p.locator('[data-pick="'+((q.answer+1)%q.options.length)+'"]').click();
          await p.locator('.silk-hint').waitFor();
          await p.reload();await click('繼續旅程');
          await p.locator('.silk-hint').waitFor();await prompt.waitFor();
        }
        await p.locator('[data-pick="'+q.answer+'"]').click();
        if(endings.includes(step)){
          await p.locator('.silk-passed').waitFor();
          if(step>=10)await snap('strike-'+step);
          await p.locator('.silk-page footer .it-primary').click();
        }
      }
      await p.getByText(/補練 1 次/).waitFor();
      await click('提燈回港');await sail('回到港口');await at(.2);await click('略過動畫');
      await p.locator('.landfall').waitFor();
      for(const name of ['林秋','簡晴','莫桐']){
        await click(name);
        await p.locator('.landfall-notes blockquote').waitFor();
      }
      assert.equal(await p.locator('.rail-landing .light-moth').count(),1);
      await snap('won');
      assert.equal(await p.evaluate(()=>localStorage.getItem('mist-guild.run')),null);
      assert.deepEqual(errors,[]);
      return;
    }
    await click('靠近洞口','提燈走近');
    await p.waitForTimeout(2500);
    assert.ok(await p.locator('.paint-base').last().evaluate((el:HTMLImageElement)=>el.naturalWidth>0&&el.clientHeight>130));
    await snap('duel');
    await click('職業');await p.getByText(/再選一次/).waitFor();
    await click('兩週來出力','迎接下一擊');await snap('bias');
    await p.reload();await click('繼續旅程');
    await p.getByText(/70 \/ 100/).waitFor();
    await click('按壓胸壁','迎接下一擊');await snap('new');await click('先聽他描述','解開金繭');
    await p.getByText(/補練 1 次/).waitFor();await snap('won');
    assert.equal(await p.evaluate(()=>localStorage.getItem('mist-guild.run')),null);
    assert.deepEqual(errors,[]);
  } catch(e){console.log(errors,await p.locator('body').innerText());throw e;}finally{await p.close();}
});
