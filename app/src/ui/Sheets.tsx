// 蓋在畫面上的紙：診斷、回報、說明、線索、確認。
// 看字和下診斷不扣時間，所以這些都可以慢慢想。
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ISLANDS, elderOf } from '../data/islands.ts';
import { shuffled } from '../core/order.ts';
import { visibleReads } from '../core/engine.ts';
import type { Board, CaseDef, Clue, Session } from '../core/types.ts';
import { sfx } from './sound.ts';
import { SPEAK_SECONDS, speakOn, speakSubscribe } from './speak.ts';
import { WRITE_LEN, WRITE_MAX, formsWritten, matchWritten, splitGuesses } from './freetext.ts';

export function Sheet({ title, onClose, children, footer }: { title: string; onClose(): void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-top">
        <h2>{title}</h2>
        <button type="button" className="x" onClick={onClose} aria-label="關閉">✕</button>
      </div>
      <div className="sheet-body">{children}</div>
      {footer && <div className="sheet-foot">{footer}</div>}
    </div>
  );
}

const clueOf = (c: CaseDef, id: string) => c.clues.find((k) => k.id === id)!;
const toggle = (list: string[], id: string, max = 99) => (list.includes(id) ? list.filter((k) => k !== id) : list.length >= max ? list : [...list, id]);
const KIND: Record<Clue['kind'], string> = { pos: '有的', neg: '沒有的', info: '背景' };
/** 解讀過的線索，後面標上它指向哪一盞燈（不看標準答案：試弓照考生自己記的，委託只標解讀對的） */
function markOf(c: CaseDef, s: Session, k: Clue, trial: boolean): string {
  const r = visibleReads(c, s, trial).find((x) => x.clue === k.id);
  if (!r) return '';
  const form = c.forms.find((f) => f.id === r.form);
  if (!form) return '';
  return '　' + (r.dir !== undefined ? (r.dir > 0 ? '＋' : '－') : '') + form.mark;
}

function Pick({ on, onClick, children, tone = '' }: { on: boolean; onClick(): void; children: ReactNode; tone?: string }) {
  return <button type="button" className={'pick ' + tone + (on ? ' on' : '')} aria-pressed={on} onClick={() => { sfx.tap(); onClick(); }}>{children}</button>;
}

/** 下診斷：一句問題摘要 → 最可能的診斷、還要排除的診斷。證據是你一路解讀下來的線索 */
export function BoardSheet({ c, s, trial = false, onSave, onClose }: { c: CaseDef; s: Session; trial?: boolean; onSave(b: Board): void; onClose(): void }) {
  const [b, setB] = useState<Board>(s.board);
  // 第一次下診斷：先不看四盞燈，自己寫（可以跳過）。之後回來改，就直接看選項
  const [writing, setWriting] = useState(!s.board.likely && !s.board.written);
  const [text, setText] = useState('');
  const written = b.written ? matchWritten(c.complaint, c.forms, b.written) : null;
  const hitForms = written ? formsWritten(c.forms, written) : [];
  if (writing) {
    const guesses = splitGuesses(text);
    return (
      <Sheet title="下診斷：先自己想" onClose={onClose} footer={<div className="two"><button type="button" className="act" onClick={() => { sfx.page(); setWriting(false); }}>跳過，直接選</button><button type="button" className="act demo" disabled={!guesses.length} onClick={() => { sfx.page(); setB({ ...b, written: guesses }); setWriting(false); }}>對照四盞燈</button></div>}>
        <p>先不看選項：手上這些線索，讓你想到哪些診斷？最可能的、不能漏掉的，都寫下來。</p>
        <label className="write">
          <span className="dim">寫病名就好，中文或英文都可以；一行一個，或用頓號分開（最多 {WRITE_MAX} 個）。</span>
          <textarea rows={4} maxLength={WRITE_MAX * (WRITE_LEN + 1)} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        {guesses.length > 0 && <p className="dim">你寫了 {guesses.length} 個：{guesses.join('、')}。</p>}
        <p className="dim">這一步不計分，也不會送出去。下一頁會告訴你，你寫的對到四盞燈的哪幾個方向；最後還是要在四盞燈裡選。</p>
      </Sheet>
    );
  }
  const unasked = c.questions.filter((q) => q.weight > 0 && !s.asked.includes(q.id)).map((q) => q.label);
  const unexamined = c.exams.filter((e) => !s.examined.some((k) => k.id === e.id)).map((e) => e.label);
  const shown = visibleReads(c, s, trial);
  const readsOf = (form: string) => shown.filter((r) => r.form === form).map((r) => ({ r, k: clueOf(c, r.clue) }));
  return (
    <Sheet title="下診斷" onClose={onClose} footer={<button type="button" className="act demo" disabled={!b.likely} onClick={() => onSave(b)}>{b.likely ? '這是我的診斷' : '先選一個最可能的'}</button>}>
      {written && <>
        <h3>你先寫的</h3>
        <ul className="path">{written.map((w) => <li key={w.text} className={w.forms.length ? 'up' : 'none'}>{w.text} → {w.forms.length ? w.forms.map((id) => c.forms.find((f) => f.id === id)!.name).join('、') : '四盞燈都沒對到（可能是寫法不同，或不在這一隻劫影底下）'}</li>)}</ul>
        <p className="dim">{hitForms.length === c.forms.length ? '四個方向你都想到了。' : '你沒想到的方向：' + c.forms.filter((f) => !hitForms.includes(f.id)).map((f) => f.name).join('、') + '。選之前，也替它們想一想。'}</p>
      </>}

      <h3>一、用一句話說出問題</h3>
      <div className="stack">{shuffled(c.id, c.summaries).map((k) => <Pick key={k.id} on={b.summary === k.id} onClick={() => setB({ ...b, summary: k.id })}>{k.text}</Pick>)}</div>

      <h3>二、你的診斷：最可能的是哪一個？還要排除哪幾個？</h3>
      <p className="dim">底下是你解讀過的線索：＋ 讓它更像，－ 讓它比較不像。</p>
      <div className="hyps">
        {c.forms.map((f) => (
          <div key={f.id} className="hyp">
            <span><i className="mark" aria-hidden="true">{f.mark}</i>{f.name}{hitForms.includes(f.id) && <small className="wrote">你寫到</small>}</span>
            <Pick tone="likely" on={b.likely === f.id} onClick={() => setB({ ...b, likely: b.likely === f.id ? null : f.id, exclude: b.exclude.filter((k) => k !== f.id) })}>最可能</Pick>
            <Pick tone="exclude" on={b.exclude.includes(f.id)} onClick={() => setB({ ...b, exclude: toggle(b.exclude, f.id, 3), likely: b.likely === f.id ? null : b.likely })}>要排除</Pick>
            <ul>{readsOf(f.id).map(({ r, k }) => <li key={k.id} className={r.dir === undefined ? '' : r.dir > 0 ? 'up' : 'down'}>{r.dir === undefined ? '' : r.dir > 0 ? '＋ ' : '－ '}{k.text}</li>)}{!readsOf(f.id).length && <li className="none">還沒有線索談到它</li>}</ul>
          </div>
        ))}
      </div>

      <h3>還不知道的</h3>
      <p className="dim">{unasked.length ? '還沒問：' + unasked.join('、') + '。' : '病史都問過了。'}{s.vitalsSeen ? '' : ' 生命徵象還沒量。'}{unexamined.length ? ' 還沒做的評估：' + unexamined.join('、') + '。' : ''}</p>
      <p className="dim">下了診斷，才會進到檢查。之後想法變了可以回來改。</p>
    </Sheet>
  );
}

/** 說出口：先停 30 秒把要說的話說一遍，再看選項。倒數到了不會自動跳走，按「說完了」才看選項。trial 的時候不給提示的骨架 */
function SpeakFirst({ title, cues, onDone, onClose }: { title: string; cues: string[]; onDone(): void; onClose(): void }) {
  const [left, setLeft] = useState(SPEAK_SECONDS);
  useEffect(() => { const id = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000); return () => window.clearInterval(id); }, []);
  return (
    <Sheet title={title + '：先說出口'} onClose={onClose} footer={<div className="two"><button type="button" className="act" onClick={() => { sfx.page(); onDone(); }}>跳過</button><button type="button" className="act demo" onClick={() => { sfx.page(); onDone(); }}>{left ? '說完了，看選項' : '時間到，看選項'}</button></div>}>
      <p>口試是用說的。先不看選項，把你要說的話完整說一遍：大聲說，或在心裡說。</p>
      <div className={'speak-timer' + (left ? '' : ' done')} role="timer" aria-live="off"><b>{left}</b><span>秒</span></div>
      {cues.length > 0 && <><h3>說的時候要有</h3><ul>{cues.map((c) => <li key={c}>{c}</li>)}</ul></>}
      <p className="dim">不錄音、不送出任何東西。不想每次都先說，可以在「設定」關掉。</p>
    </Sheet>
  );
}

/** 回報：現況和背景由你手上的線索自動組成，評估和請求由你決定 */
export function ReportSheet({ c, s, onSend, onClose, trial = false }: { c: CaseDef; s: Session; onSend(a: string, r: string[]): void; onClose(): void; trial?: boolean }) {
  const [a, setA] = useState<string | null>(null), [r, setR] = useState<string[]>([]);
  const [spoken, setSpoken] = useState(!useSyncExternalStore(speakSubscribe, speakOn));
  if (!spoken) return <SpeakFirst title="向值班醫師回報" onDone={() => setSpoken(true)} onClose={onClose} cues={trial ? [] : ['S 現況：誰、什麼主訴、現在的生命徵象', 'B 背景：相關的病史、用藥、過敏', 'A 評估：你認為是什麼狀況、穩不穩定', 'R 請求：你要醫師做什麼、你自己會做什麼']} />;
  const mine = s.clues.map((id) => clueOf(c, id));
  const now = mine.filter((k) => k.kind === 'pos' && k.key && k.id !== 'c-vitals').slice(0, 4).map((k) => k.text), bg = mine.filter((k) => k.kind === 'info').slice(0, 4).map((k) => k.text);
  const v = s.vitalsSeen?.v;
  return (
    <Sheet title="向值班醫師回報" onClose={onClose} footer={<button type="button" className="act urgent" disabled={!a} onClick={() => a && onSend(a, r)}>回報</button>}>
      <p className="dim">現況和背景是用你手上的線索組成的。沒問到的，回報裡就沒有。</p>
      <h3>現況</h3>
      <p className="quote">{c.patient.name}，{c.patient.age} 歲{c.patient.sex}性，{c.complaintName}。{now.length ? now.join('；') + '。' : '細節還沒問。'}{v ? '血壓 ' + v.bp + '、心跳 ' + v.hr + '、呼吸 ' + v.rr + '、血氧 ' + v.spo2 + '%。' : '生命徵象還沒量。'}</p>
      <h3>背景</h3>
      <p className="quote">{bg.length ? bg.join('；') + '。' : '過去病史、用藥和過敏都還沒問。'}</p>
      <h3>評估：你認為是什麼狀況？</h3>
      <div className="stack">{shuffled(c.id, c.sbar.assessments).map((k) => <Pick key={k.id} on={a === k.id} onClick={() => setA(k.id)}>{k.text}</Pick>)}</div>
      <h3>請求：你要對方做什麼？你自己會做什麼？（可以複選）</h3>
      <div className="stack">{shuffled(c.id, c.sbar.requests).map((k) => <Pick key={k.id} on={r.includes(k.id)} onClick={() => setR(toggle(r, k.id))}>{k.text}</Pick>)}</div>
    </Sheet>
  );
}

/** 向病人說明：選要說的話。沒問過他擔心什麼，就不會有回應他的那一句 */
export function ExplainSheet({ c, s, onSend, onClose, trial = false }: { c: CaseDef; s: Session; onSend(ids: string[]): void; onClose(): void; trial?: boolean }) {
  const [ids, setIds] = useState<string[]>([]);
  const [spoken, setSpoken] = useState(!useSyncExternalStore(speakSubscribe, speakOn));
  if (!spoken) return <SpeakFirst title={'向' + c.patient.name + '說明'} onDone={() => setSpoken(true)} onClose={onClose} cues={trial ? [] : ['評估的結果，用' + c.patient.pronoun + '聽得懂的話', '接下來會做什麼、要等多久', '什麼情況要馬上回來或叫人', c.patient.pronoun + '最擔心的那件事']} />;
  const opts = c.explain.filter((e) => !e.needsClue || s.clues.includes(e.needsClue));
  return (
    <Sheet title={'向' + c.patient.name + '說明'} onClose={onClose} footer={<button type="button" className="act demo" disabled={!ids.length} onClick={() => onSend(ids)}>跟{c.patient.pronoun}說</button>}>
      <p className="dim">選你要說的話，最多四句。要讓{c.patient.pronoun}知道評估的結果、接下來會怎樣、要注意什麼。</p>
      <div className="stack">{shuffled(c.id, opts).map((e) => <Pick key={e.id} on={ids.includes(e.id)} onClick={() => setIds(toggle(ids, e.id, 4))}>{e.text}</Pick>)}</div>
    </Sheet>
  );
}

/** 已知線索 */
export function CluesSheet({ c, s, trial = false, onClose }: { c: CaseDef; s: Session; trial?: boolean; onClose(): void }) {
  const mine = s.clues.map((id) => clueOf(c, id));
  const ready = c.tests.filter((t) => t.result && (t.kind === 'record' ? s.log.some((l) => l.type === 'record' && l.id === t.id) : s.results.includes(t.id)));
  return (
    <Sheet title={'已知線索（' + mine.length + '）'} onClose={onClose}>
      {!mine.length && <p className="dim">還沒有線索。</p>}
      {(['pos', 'neg', 'info'] as const).map((kind) => {
        const list = mine.filter((k) => k.kind === kind);
        return list.length ? <div key={kind}><h3>{KIND[kind]}</h3><div className="chips wrap">{list.map((k) => <span key={k.id} className={'chip ' + kind + (k.key ? ' key' : '')}>{k.key ? '★ ' : ''}{k.text}{markOf(c, s, k, trial)}</span>)}</div></div> : null;
      })}
      {ready.length > 0 && <><h3>資料和檢查結果</h3>{ready.map((t) => <p key={t.id} className="quote"><b>{t.label}</b>：{t.result}</p>)}</>}
    </Sheet>
  );
}

/**
 * 要提示：問孟拓，或是請教去過的島上的老醫生。老醫生要打燈號請過來，花一點時間；
 * 每一位都有自己問的方式，也有他不提的地方。回顧會問你看出來了沒有。
 */
export function AskSheet({ elders, left, onAsk, onClose }: { elders: string[]; left: number | null; onAsk(by: string | null): void; onClose(): void }) {
  return (
    <Sheet title="向誰要提示？" onClose={onClose}>
      <p className="dim">{left === null ? '' : '這一張委託還可以問 ' + left + ' 次（燈油還有 ' + left + ' 份）。'}每一位只看你做了什麼、還沒做什麼，不會告訴你答案。</p>
      <div className="stack">
        <Pick on={false} onClick={() => onAsk(null)}><b>孟拓</b>　資深專科護理師，就在旁邊。不花時間。</Pick>
        {elders.map((id) => {
          const e = elderOf(id);
          return <Pick key={id} on={false} onClick={() => onAsk(id)}><b>{e.name}</b>　{ISLANDS[e.island].name}的老醫生。{e.knack}<br /><span className="dim">要打燈號請{e.pronoun}過來：花 {e.sec} 秒。{e.pronoun}有{e.pronoun}不提的地方。</span></Pick>;
        })}
      </div>
    </Sheet>
  );
}

export function ConfirmSheet({ title, lines, yes, no, onYes, onNo }: { title: string; lines: string[]; yes: string; no: string; onYes(): void; onNo(): void }) {
  return (
    <Sheet title={title} onClose={onNo} footer={<div className="two"><button type="button" className="act" onClick={onNo}>{no}</button><button type="button" className="act urgent" onClick={onYes}>{yes}</button></div>}>
      {lines.map((l, i) => <p key={i}>{l}</p>)}
    </Sheet>
  );
}
