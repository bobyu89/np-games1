"""把史書插圖（ChatGPT 生的，橫式）轉成 WebP，並更新 src/data/tale-art.ts。

用法：python3 app/tools/tales.py <放 PNG 的資料夾>
檔名：tale-<主訴代號>-<段><a|b|c>.png，例如 tale-chest-pain-1a.png（tale-cast.png 是角色設定，只做參考，不進遊戲）
輸出 app/public/art/tales/<主訴>-<段><張>.webp，寬 1024（史書的畫框最寬約 520px，兩倍像素就夠）。一段裡的幾張會照 a、b、c 的順序跟著字卡換。
已經轉過的會留著，這一次給的覆蓋同名的。
"""
import json
import re
import sys
from pathlib import Path
from PIL import Image

SRC = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'app/public/art/tales'
DATA = ROOT / 'app/src/data/tale-art.ts'
PAT = re.compile(r'^tale-([a-z-]+)-([1-4])([a-c])$')

OUT.mkdir(parents=True, exist_ok=True)
for f in sorted(SRC.glob('*.png')):
    m = PAT.match(f.stem)
    if not m:
        continue
    im = Image.open(f).convert('RGB')
    if im.width > 1024:
        im = im.resize((1024, round(im.height * 1024 / im.width)), Image.LANCZOS)
    path = OUT / f'{m.group(1)}-{m.group(2)}{m.group(3)}.webp'
    im.save(path, 'WEBP', quality=76, method=6)
    print(path.relative_to(ROOT), im.size, round(path.stat().st_size / 1024), 'KB')

art = {}
for p in sorted(OUT.glob('*.webp')):
    m = re.match(r'^([a-z-]+)-([1-4])([a-c])$', p.stem)
    if m:
        art.setdefault(m.group(1), {}).setdefault(int(m.group(2)), []).append('art/tales/' + p.name)
table = {k: [v.get(n, []) for n in range(1, 5)] for k, v in sorted(art.items())}
DATA.write_text(
    '// 史書插圖：每一劫四段，每段幾張（照 a、b、c 的順序跟著字卡換）。app/tools/tales.py 產生，不要手改。\n'
    '// 還沒有圖的段落是空的，史書會先借劫影和長老的插圖。\n'
    'export const TALE_ART: Record<string, string[][]> = ' + json.dumps(table, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
print('tale-art.ts：', {k: [len(x) for x in v] for k, v in table.items()})
