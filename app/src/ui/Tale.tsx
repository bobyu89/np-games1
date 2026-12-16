// 史書的一段：一張插圖慢慢推近，字卡一句一句出現；點一下看下一句。可以跳過，圖鑑「史詩」裡可以重看。
// 有史書插圖的段落（data/tale-art.ts）：幾張圖照字卡的進度平均分配，跟著換、淡入淡出。
// 還沒畫的段落先借現有的圖：長老那一段用長老，其他用那一劫的劫影。
import { useEffect, useRef, useState } from 'react';
import { COMPLAINTS } from '../data/complaints.ts';
import { ELDERS } from '../data/islands.ts';
import { CANTOS, PERILS } from '../data/odyssey.ts';
import { TALES, TALE_ELDER, TALE_PARTS } from '../data/tales.ts';
import { TALE_ART } from '../data/tale-art.ts';
import { Sheet } from './Sheets.tsx';
import { sfx } from './sound.ts';

export function taleTitle(complaint: string, n: number) {
  const canto = CANTOS.find((k) => k.perils.includes(complaint)), peril = PERILS[complaint];
  return '史書・' + (canto ? canto.no + '　' : '') + (peril ? peril.name : '') + '　' + n + '／4・' + TALE_PARTS[n - 1];
}

export function TaleSheet({ complaint, n, onClose, closeLabel = '收進史書' }: { complaint: string; n: number; onClose(): void; closeLabel?: string }) {
  const tale = TALES[complaint]?.[n - 1], m = COMPLAINTS.find((x) => x.id === complaint);
  const elder = ELDERS.find((e) => e.id === TALE_ELDER[complaint]);
  const [shown, setShown] = useState(1);
  const last = useRef<HTMLParagraphElement>(null);
  useEffect(() => { setShown(1); }, [complaint, n]);
  // 句子多的時候超出一個畫面：新出現的那一句捲到眼前
  useEffect(() => { if (shown > 1) last.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' }); }, [shown]);
  if (!tale || !m) return null;
  const all = shown >= tale.cards.length;
  const next = () => { if (!all) { sfx.page(); setShown(shown + 1); } };
  const frames = TALE_ART[complaint]?.[n - 1] ?? [];
  const art = n === 2 && elder ? { src: 'art/live/elder-' + elder.id + '.webp', alt: elder.name, stand: true } : { src: 'art/shadows/' + m.shadow.look + '.webp', alt: m.shadow.name, stand: false };
  const at = frames.length ? Math.min(frames.length - 1, Math.floor(((shown - 1) * frames.length) / tale.cards.length)) : 0;
  return (
    <Sheet title={taleTitle(complaint, n)} onClose={() => { sfx.page(); onClose(); }}
      footer={all ? <button type="button" className="act demo" onClick={() => { sfx.page(); onClose(); }}>{closeLabel}</button> : <button type="button" className="act" onClick={next}>下一句（{shown}／{tale.cards.length}）</button>}>
      <div className="tale" onClick={next}>
        {frames.length
          ? <figure className="tale-art frames" key={complaint + n}>
            {frames.map((src, i) => <img key={src} src={src} alt="" decoding="async" className={i === at ? 'on' : ''} />)}
          </figure>
          : <figure className={'tale-art' + (art.stand ? ' stand' : '')} key={complaint + n}>
            <img src={art.src} alt={art.alt} decoding="async" />
          </figure>}
        <div className="tale-cards" aria-live="polite">
          {tale.cards.slice(0, shown).map((c, i) => (
            <p key={i} ref={i === shown - 1 ? last : undefined} className={'tale-card' + (c.who === 'elder' ? ' elder' : '')}>
              {(i === 0 || tale.cards[i - 1].who !== c.who) && <b className="name">{c.who === 'elder' ? (elder?.name ?? '長老') : '費民'}</b>}{c.who === 'elder' ? '「' + c.text + '」' : c.text}
            </p>
          ))}
        </div>
        {!all && <p className="dim tale-hint">點一下，看下一句</p>}
      </div>
    </Sheet>
  );
}
