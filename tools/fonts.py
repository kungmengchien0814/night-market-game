#!/usr/bin/env python3
"""把字型縮小：只留遊戲裡真的會出現的字，做成 fonts/round.woff2 和 fonts/sign.woff2。

什麼時候要跑：在 src/ 裡加了新的文字，node build.mjs 說「字型裡沒有這些字」的時候。
怎麼跑：pip install fonttools brotli，然後 python3 tools/fonts.py（第一次會下載約 60 MB 的完整字型）。
"""
import pathlib, re, sys, tempfile, urllib.request
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parent.parent
FULL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
FONTS = {'round': 'chirongoroundtc/ChironGoRoundTC%5Bwght%5D.ttf', 'sign': 'wdxllubrifonttc/WDXLLubrifontTC-Regular.ttf'}
BASIC = set(map(chr, range(0x20, 0x7f))) | set('，。！？、：；「」『』（）《》・…—～％／＋−×°')

def text():
    """遊戲裡會顯示的字：src/ 去掉註解之後剩下的，再加上英數和標點"""
    s = ''
    for f in sorted((ROOT / 'src').glob('*')):
        t = re.sub(r'/\*.*?\*/|<!--.*?-->|<meta[^>]*>', '', f.read_text('utf8'), flags=re.S)
        s += re.sub(r'(^|\s)//[^\n]*', ' ', t)
    return {c for c in s if ord(c) > 0x7e and not c.isspace()} | BASIC

def signs():
    """招牌、布簾和連續擊倒的大字用另一套字型，只留那幾句"""
    src = {f: (ROOT / 'src' / f).read_text('utf8') for f in ('world.js', 'maps.js', 'main.js', 'daily.js')}
    s = re.search(r'const SIGNS = \[(.*?)\];', src['world.js'], re.S)[1] + ''.join(re.findall(r"name: '([^']+)'(?=, (?:aim|rule|time|tag))", src['maps.js'])) + re.search(r'combo\(n\) \{(.*?)\]\[', src['main.js'], re.S)[1] + ''.join(re.findall(r"name: '([^']+)'", src['daily.js']))
    return {c for c in s if ord(c) > 0x7e} | BASIC | set('貢丸湯攤試吃區夜市搶攤垃圾車慢大賣啦收了平手撐到最後第名…！1234567890 ')

def full(name):
    if len(sys.argv) > 1: return pathlib.Path(sys.argv[1]) / f'{name}.ttf'
    f = pathlib.Path(tempfile.gettempdir()) / f'yeshi-{name}.ttf'
    if not f.exists(): print('下載', name); urllib.request.urlretrieve(FULL + FONTS[name], f)
    return f

(ROOT / 'fonts').mkdir(exist_ok=True)
for name, need in (('round', text()), ('sign', signs())):
    chars = ''.join(sorted(need)); (ROOT / 'fonts' / f'{name}.txt').write_text(chars, 'utf8')
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['kern', 'palt', 'locl', 'ccmp', 'mark']; opt.name_IDs = [0, 1, 2, 13, 14]; opt.notdef_outline = True; opt.hinting = False
    font = TTFont(full(name)); have = set(font.getBestCmap()); s = subset.Subsetter(opt); s.populate(text=chars); s.subset(font)
    if 'fvar' in font: font = instancer.instantiateVariableFont(font, {'wght': (500, 900)})
    font.flavor = 'woff2'; out = ROOT / 'fonts' / f'{name}.woff2'; font.save(out); miss = [c for c in chars if ord(c) not in have]
    print(f'{out.name}: {out.stat().st_size / 1024:.0f} KB，{len(chars)} 個字', '沒有的字：' + ''.join(miss) if miss else '')
