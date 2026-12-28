// 今日特餐：八種規則 × 四種模式，看局長、擊倒數、兩隊是不是公平、數字有沒有壞掉
import fs from 'node:fs';
const src = ['maps.js','sim.js','ai.js','ball.js','modes.js','truck.js','daily.js'].map(f => fs.readFileSync(new URL('../src/'+f, import.meta.url),'utf8')).join('\n');
const G = new Function(src + '\nreturn {SPECIALS,dailyOf,dayOf,Sim,HERO_IDS,HEROES,MODES,MODE_IDS,MAPS,mapById,makeRandom,T};')();
const {SPECIALS,dailyOf,dayOf,Sim,HERO_IDS,MODE_IDS,MAPS,makeRandom,T}=G, N=+process.argv[2]||3; let bad=0; const ok=(b,s)=>{ if(!b){bad++;console.log('FAIL',s);} };
const today=dayOf(); console.log('接下來十天：'); for(let i=0;i<10;i++){ const d=dailyOf(today+i); console.log(' ',new Date((today+i)*864e5).toISOString().slice(5,10),d.name,'／',G.MODES[d.mode].name,'／',G.mapById(d.map).name,'／',d.text); }
const seen={}; for(let i=0;i<96;i++){ const d=dailyOf(today+i); (seen[d.id]||=new Set).add(d.mode+(d.hero||'')); ok(MAPS[d.mode].some(m=>m.id===d.map),'地圖不存在'); } for(const k in seen) ok(seen[k].size>=4,k+' 沒有輪過四種模式 '+[...seen[k]]);
ok(dayOf(Date.UTC(2026,11,27,15,59)+0)<=dayOf(Date.UTC(2026,11,27,16,1)),'換日');
for(const s of [{id:'plain',name:'平常',mod:{}},...SPECIALS]) for(const mode of MODE_IDS){ let win=[0,0,0],sec=0,ko=0,sup=0,n=0,steam=0;
  for(let g=0;g<N*MAPS[mode].length;g++){ const map=MAPS[mode][g%MAPS[mode].length], rnd=makeRandom(g*97+5), mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}; let roster= mode==='solo'?mix(HERO_IDS).map((h,i)=>({hero:h,team:i})):[...mix(HERO_IDS).slice(0,3).map(h=>({hero:h,team:0})),...mix(HERO_IDS).slice(0,3).map(h=>({hero:h,team:1}))]; if(s.twin) roster=roster.map(r=>({...r,hero:HERO_IDS[g%8]}));
    const sim=new Sim({map,seed:g+1,roster,mod:s.mod}); if(s.mod.steam){ const L=sim.grid.length; let same=true; for(let i=0;i<L;i++) if(sim.grid[i]!==sim.grid[L-1-i]) same=false; ok(same,'蒸氣不對稱 '+map.id); steam+=sim.grid.reduce((a,t)=>a+(t===T.STEAM),0); for(const u of sim.units) ok(sim.at(u.x,u.y)!==T.STEAM,'出生點在蒸氣裡 '+map.id); }
    while(sim.phase==='play'&&sim.time<330){ sim.step(1/60,null); for(const e of sim.events){ if(e.t==='ko')ko++; if(e.t==='super')sup++; } sim.events.length=0; } ok(sim.phase!=='play','沒打完 '+s.id+map.id); for(const u of sim.units) ok(Number.isFinite(u.x+u.y+u.hp+u.super),'數字壞掉 '+s.id); sec+=sim.time; n++; win[sim.winner<0||mode==='solo'?2:sim.winner]++; }
  console.log(s.name.padEnd(7,'　'),mode.padEnd(6),'平均',(sec/n).toFixed(0).padStart(4),'秒 每分鐘擊倒',(ko/sec*60).toFixed(1).padStart(5),'大招',(sup/sec*60).toFixed(1).padStart(5), mode==='solo'?'':'下/上/平 '+win.join('/'), steam?'蒸氣格 '+(steam/n).toFixed(0):''); }
console.log(bad?bad+' 個問題':'全部通過');
