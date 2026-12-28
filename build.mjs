// 把 src/ 裡的檔案合併成一個 index.html
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const at = f => new URL(f, import.meta.url), rd = f => fs.readFileSync(at('src/' + f), 'utf8').trim();
const FILES = ['maps.js', 'sim.js', 'ai.js', 'ball.js', 'modes.js', 'truck.js', 'kit.js', 'heroes3d.js', 'flavors.js', 'floors.js', 'crowd.js', 'world.js', 'ball3d.js', 'truck3d.js', 'fx.js', 'menu3d.js', 'podium.js', 'talk.js', 'stage.js', 'sound.js', 'rank.js', 'daily.js', 'book.js', 'share.js', 'input.js', 'main.js'];
const js = FILES.map(rd).join('\n\n'), css = rd('style.css'), page = rd('template.html');
// 字型檔改過就換一個網址，才不會讀到舊的
const ver = createHash('md5').update(fs.readFileSync(at('fonts/round.woff2'))).update(fs.readFileSync(at('fonts/sign.woff2'))).digest('hex').slice(0, 8);
const html = page.replace('/*CSS*/', () => css).replace('/*JS*/', () => js).replace(/(fonts\/\w+\.woff2)/g, `$1?v=${ver}`) + '\n';
fs.writeFileSync(at('index.html'), html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
// 新加的文字如果不在字型裡，會用系統的字顯示，看起來會不一樣
const seen = (page.replace(/<!--[^]*?-->|<meta[^>]*>/g, '') + js + css).replace(/\/\*[^]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, ' '), have = new Set(fs.readFileSync(at('fonts/round.txt'), 'utf8'));
const miss = [...new Set(seen)].filter(c => c > '~' && c.trim() && !have.has(c)); if (miss.length) console.log('字型裡沒有這些字：' + miss.join('') + '\n執行 python3 tools/fonts.py 就會補上');
