// 把遊戲核心載進 Node 測試（和網頁用的是同一份程式）
import fs from 'node:fs';
const src = ['maps.js','sim.js','ai.js','ball.js','modes.js','truck.js'].map(f => fs.readFileSync(process.env.SIMSRC ? process.env.SIMSRC+'/'+f : new URL('../src/'+f, import.meta.url),'utf8')).join('\n');
export const G = new Function(src + '\nreturn {get W(){return W},get H(){return H},RULES,T,MODES,MODE_IDS,MAPS,ALL_MAPS,mapById,TILE_OF,makeGrid,canWalk,stopsShot,HEROES,HERO_IDS,LEVELS,Sim,makeRandom,POT,BALL};')();
// 測試時臨時改數值：PATCH='{"sausage":{"hp":5200,"atk":{"dmg":270}},"RULES":{"claim":38}}'
if (process.env.PATCH) { const put=(o,p)=>{ for(const k in p) if(p[k]&&typeof p[k]==='object'&&!Array.isArray(p[k])) put(o[k]||={},p[k]); else o[k]=p[k]; }; for(const [k,v] of Object.entries(JSON.parse(process.env.PATCH))) put(k==='RULES'?G.RULES:k==='MODES'?G.MODES:G.HEROES[k],v); }
