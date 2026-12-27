// 把遊戲核心載進 Node 測試（和網頁用的是同一份程式）
import fs from 'node:fs';
const src = ['maps.js','sim.js','ai.js','ball.js','modes.js'].map(f => fs.readFileSync(new URL('../src/'+f, import.meta.url),'utf8')).join('\n');
export const G = new Function(src + '\nreturn {get W(){return W},get H(){return H},RULES,T,MODES,MODE_IDS,MAPS,ALL_MAPS,mapById,TILE_OF,makeGrid,canWalk,stopsShot,HEROES,HERO_IDS,LEVELS,Sim,makeRandom,POT,BALL};')();
