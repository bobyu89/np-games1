import { useState, type ReactNode } from 'react';
import type { CaseDef, Session } from '../core/types.ts';
import { sfx } from './sound.ts';
import './voyage.css';

function Port({ scene, title, children }: { scene: 'sea' | 'quay' | 'deck'; title: string; children: ReactNode }) {
  return <main className={'port ' + scene}>
    <div className="port-view" aria-hidden="true">
      {scene === 'sea' && <img src="voyage/ship.webp" alt="" />}
      {scene === 'deck' && <img src="art/live/meng-b.webp" alt="" />}
    </div>
    <section key={scene} className="port-page">
      <small>第一島　／　伊塔洛斯　·　第一幕</small>
      <h2 tabIndex={-1} ref={focusHeading}>{title}</h2>
      {children}
    </section>
  </main>;
}

function focusHeading(node: HTMLHeadingElement | null) { node?.focus({ preventScroll: true }); }

export function Departure({ c, onEnter, onBack }: { c: CaseDef; onEnter(): void; onBack(): void }) {
  const [landed, land] = useState(false);
  const [spot, inspect] = useState(0);
  const sights = [
    ['銅燈', '石階上擱著一盞沒點亮的銅燈。屋裡有人喊：「燈匠在這裡！」'],
    ['纜繩', '一縷金絲纏住了纜繩。你伸手去碰，絲斷了，海面泛起一圈漣漪。'],
  ];
  return <Port scene={landed ? 'quay' : 'sea'} title={landed ? '燈匠的委託' : c.title}>
    {landed ? <>
      <p>{c.reading.lines.join('')}</p>
      <div className="port-sights">{sights.map(([name], i) =>
        <button key={name} aria-pressed={spot === i} onClick={() => { sfx.tap(); inspect(i); }}>{name}</button>)}</div>
      <p aria-live="polite">{sights[spot][1]}</p>
    </> : <>
      <p>船靠霧港，纜上沾著一絲金光。岸邊的燈一盞接一盞亮起，只有公會門前的那一盞還暗著。</p>
      <p>孟拓說：「帶上手記，我們去看看。」</p>
    </>}
    <button className="port-go" onClick={() => { sfx.page(); if (landed) onEnter(); else land(true); }}>{landed ? '進入病室' : '靠岸探查'}　→</button>
    <button onClick={onBack}>回到原版首頁</button>
    <small>虛構教學病例・尚待臨床審閱</small>
  </Port>;
}

export function Logbook({ c, session: s, choices, onRead }: {
  c: CaseDef; session: Session; choices: string[]; onRead(note: string | null): void;
}) {
  const [note, pick] = useState<string | null>(null);
  return <Port scene="deck" title="甲板手記">
    <p>{c.patient.name}的病室漸漸遠了。孟拓問：「你記得他進門時的樣子嗎？」</p>
    <p className="port-log">問診 {s.asked.length} 項　身評 {s.examined.length} 項<br />
      {s.report ? '已向醫師回報' : '尚未回報'}　{(s.explained?.length ?? 0) > 0 ? '已向病人說明' : '尚未向病人說明'}</p>
    <p>下次想做得更好的是哪一件事？</p>
    {choices.map(t => <button key={t} aria-pressed={note === t} onClick={() => { sfx.tap(); pick(note === t ? null : t); }}>{t}</button>)}
    <button className="port-go" onClick={() => { sfx.page(); onRead(note); }}>{note ? '帶著這句話看回顧' : '先看病例回顧'}　→</button>
    <small>回顧最後一頁可改選，完成回顧後存檔。</small>
  </Port>;
}
