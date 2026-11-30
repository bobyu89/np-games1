// 史書：十二劫各四段、每段有字、長老對得上；第一次結案才翻開下一段，重做和終章不算
import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES, COMPLAINTS, FINALE_ID } from '../data/index.ts';
import { ELDERS } from '../data/islands.ts';
import { TALES, TALE_ELDER } from '../data/tales.ts';
import { newTale, talesOpen } from './tales.ts';
import { TALE_ART } from '../data/tale-art.ts';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

test('十二劫各四段，每段至少三張字卡；第 2 段是長老說的，第 4 段最後一句是長老的教訓', () => {
  for (const m of COMPLAINTS) {
    const t = TALES[m.id];
    assert.equal(t?.length, 4, m.name + ' 不是四段');
    t.forEach((k, i) => {
      assert.ok(k.cards.length >= 3, m.name + ' 第 ' + (i + 1) + ' 段太短');
      for (const c of k.cards) assert.ok(c.text.length > 0 && c.text.length <= 70, m.name + ' 有一張字卡太長：' + c.text);
    });
    assert.ok(t[1].cards.every((c) => c.who === 'elder'), m.name + ' 第 2 段要是長老說的');
    assert.equal(t[3].cards.at(-1)!.who, 'elder', m.name + ' 第 4 段最後一句要是長老的教訓');
    assert.ok(ELDERS.some((e) => e.id === TALE_ELDER[m.id]), m.name + ' 的長老不存在');
  }
});

test('第一次結案才翻開下一段；重做、終章不算；照結案的順序', () => {
  const chest = CASES.filter((c) => c.complaint === 'chest-pain' && c.id !== FINALE_ID);
  const rec = { best: 80 } as never;
  let save = { cases: {} as Record<string, never> };
  chest.forEach((c, i) => {
    assert.deepEqual(newTale(save, c), { complaint: 'chest-pain', n: i + 1 });
    save = { cases: { ...save.cases, [c.id]: rec } };
    assert.equal(talesOpen(save, 'chest-pain'), i + 1);
  });
  assert.equal(newTale(save, chest[0]), null, '重做不再翻開');
  assert.equal(newTale(save, CASES.find((c) => c.id === FINALE_ID)!), null, '終章不算');
  // 順序不綁定病人：先結案第三位，翻開的是第 1 段
  assert.deepEqual(newTale({ cases: {} }, chest[2]), { complaint: 'chest-pain', n: 1 });
});

test('史書插圖：每一張都有檔案，一段最多三張，主訴對得上', () => {
  for (const [complaint, segs] of Object.entries(TALE_ART)) {
    assert.ok(TALES[complaint], complaint + ' 不是主訴');
    assert.equal(segs.length, 4);
    for (const seg of segs) {
      assert.ok(seg.length <= 3);
      for (const src of seg) assert.ok(existsSync(fileURLToPath(new URL('../../public/' + src, import.meta.url))), src + ' 少了檔案');
    }
  }
});
