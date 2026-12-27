// 檢查排位的段位、加減分和抽場地
import fs from 'node:fs';
const src = ['maps.js','sim.js','ai.js','ball.js','modes.js','rank.js'].map(f => fs.readFileSync(new URL('../src/'+f, import.meta.url),'utf8')).join('\n');
const G = new Function(src + '\nreturn {TIERS,rankOf,newRank,rankDelta,applyRank,rollNext,lineup,foeSkill,allySkill,skill,makeRandom,HERO_IDS,MODES,mapById,Sim};')();
const ok=(n,c,x='')=>console.log((c?'PASS ':'FAIL ')+n,x);
ok('0 分', G.rankOf(0).label==='路邊攤一星'); ok('299 分', G.rankOf(299).label==='路邊攤三星'); ok('300 分', G.rankOf(300).label==='推車攤一星'); ok('1499', G.rankOf(1499).label==='排隊名店三星'); ok('1500', G.rankOf(1500).label==='夜市傳說', G.rankOf(1720).into);
const at=(p,s=0)=>({...G.newRank(),p,streak:s});
ok('0 分輸不會變負', G.rankDelta(at(0),{win:false}).d===0); ok('5 分輸停在 0', G.rankDelta(at(5),{win:false}).d===-5);
ok('305 分輸停在門檻', G.rankDelta(at(305),{win:false}).d===-5); ok('300 分再輸才掉段', G.rankDelta(at(300),{win:false}).d===-13); ok('三連勝加 6', G.rankDelta(at(50,2),{win:true}).d===36); ok('兩連勝沒加', G.rankDelta(at(50,1),{win:true}).d===30);
ok('單人第一', G.rankDelta(at(900),{solo:true,place:1}).d===40); ok('單人第八 傳說', G.rankDelta(at(1700),{solo:true,place:8}).d===-28); ok('單人第五', G.rankDelta(at(800),{solo:true,place:5}).d===-4,G.rankDelta(at(800),{solo:true,place:5}).d);
ok('傳說 1500 剛好輸會掉', G.rankDelta(at(1500),{win:false}).d===-28); ok('傳說 1510 輸停在 1500', G.rankDelta(at(1510),{win:false}).d===-10); ok('傳說 1810 不受門檻影響', G.rankDelta(at(1810),{win:false}).d===-28, G.rankDelta(at(1810),{win:false}).d);
// 抽場地：四種模式輪流、同模式不連續抽到同一張
const r=G.newRank(), rnd=G.makeRandom(3), seen={}, seq=[]; let rep=0, back=0, last=null; for(let i=0;i<400;i++){ const n=G.rollNext(r,rnd); seq.push(n.mode); if(seen[n.mode]===n.map) rep++; if(n.mode===last) back++; last=n.mode; seen[n.mode]=n.map; const L=G.lineup('boba',n); if(L.length!==(n.mode==='solo'?8:6)||new Set(L.filter(x=>x.team===0).map(x=>x.hero)).size!==L.filter(x=>x.team===0).length) ok('名單有誤',false,JSON.stringify(L)); }
const c={}; seq.forEach(m=>c[m]=(c[m]||0)+1); ok('四種模式平均',Object.values(c).every(v=>v===100),JSON.stringify(c)); ok('同模式不連抽同圖',rep===0); ok('不會連兩場同模式',back===0,back);
for (const p of [0,300,600,900,1200,1500,1900]) console.log(p, JSON.stringify(Object.fromEntries(Object.entries(G.foeSkill(p)).map(([k,v])=>[k,+v.toFixed(2)]))));
