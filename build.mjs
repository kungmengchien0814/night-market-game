// 把 src/ 裡的檔案合併成一個 index.html
import fs from 'node:fs';
const rd = f => fs.readFileSync(new URL('src/' + f, import.meta.url), 'utf8').trim();
const js = ['maps.js', 'sim.js', 'ai.js', 'ball.js', 'modes.js', 'kit.js', 'heroes3d.js', 'floors.js', 'world.js', 'ball3d.js', 'fx.js', 'menu3d.js', 'stage.js', 'sound.js', 'rank.js', 'input.js', 'main.js'].map(rd).join('\n\n');
const html = rd('template.html').replace('/*CSS*/', () => rd('style.css')).replace('/*JS*/', () => js) + '\n';
fs.writeFileSync(new URL('index.html', import.meta.url), html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
