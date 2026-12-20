import { useLayoutEffect, useRef, useState } from 'react';
import { webGuild } from './webGuild.ts';
import { Ithaca } from './Ithaca.tsx';
import { Sheet } from './Sheets.tsx';
import { Settings } from './Settings.tsx';
import { AccountPanel } from './Account.tsx';
import { sfx } from './sound.ts';
import type { Run, Save } from './store.ts';
import { cameBack } from './account.ts';

interface Props { save: Save; run: Run | null; onPlay(): void; onVoyage(): void; onImport(s: Save): void; onReset(): void }

export function Title({ save, onImport, onReset }: Props) {
  const [sheet, setSheet] = useState<null | 'account' | 'settings'>(() => cameBack() ? 'account' : null);
  const [revision, refresh] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => {
    // 先在對話框仍掛載時關閉，瀏覽器才能將鍵盤焦點交還設定按鈕。
    dialog.current?.close();
    setSheet(null);
  };
  useLayoutEffect(() => {
    if (!sheet) return;
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, [sheet]);

  return <>
    <Ithaca key={revision} landing={webGuild} hero={save.hero || 'cheng'}
      onSettings={() => { sfx.page(); setSheet('settings'); }} />
    {sheet && <dialog ref={dialog} className="harbor-preferences" aria-label={sheet === 'account' ? '登入與同步' : '設定與進度'}
      onCancel={e => { e.preventDefault(); close(); }}>
      {sheet === 'account'
        ? <Sheet title="登入與同步" onClose={close}><AccountPanel /></Sheet>
        : <Settings save={save} onImport={onImport} onReset={() => { onReset(); refresh(n => n + 1); }} onClose={close} />}
    </dialog>}
  </>;
}
