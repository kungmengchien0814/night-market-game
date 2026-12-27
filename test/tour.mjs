// 電腦互打：node test/tour.mjs 地圖或模式 場數 [敵方難度] [我方難度] [玩家難度]
import { G } from './load.mjs';
const {Sim,HERO_IDS,ALL_MAPS,MODE_IDS,makeRandom}=G; const [,,what='token',N0='20',foe='normal',ally='normal',p1]=process.argv; const N=+N0;
const maps=ALL_MAPS.filter(m=>m.mode===what||m.id===what||what==='all'); const R=makeRandom(+(process.env.SEED||31)), mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const hero={}; for(const h of HERO_IDS) hero[h]={n:0,win:0,ko:0,down:0,dmg:0,x:0,pl:0};
for(const map of maps){ const win=[0,0,0],len=[],why={},t0=Date.now(); let ko=0,sup=0,stuck=0,steps=0,extra=0,smoke=0;
  for(let g=0;g<N;g++){ const solo=map.mode==='solo'; const roster=solo?mix([...HERO_IDS]).map((h,i)=>({hero:h,team:i,level:foe})):[...mix(HERO_IDS).slice(0,3).map((h,i)=>({hero:h,team:0,level:i?ally:(p1||ally)})),...mix(HERO_IDS).slice(0,3).map(h=>({hero:h,team:1}))];
    const s=new Sim({seed:500+g*7+map.id.charCodeAt(1)*991,map,roster,foeLevel:foe,allyLevel:ally}); let guard=0;
    while(s.phase==='play'&&guard++<60*420){ s.step(1/60,null); for(const e of s.events.splice(0)){ if(e.t==='ko'){ko++; if(e.by<0)smoke++;} if(e.t==='super')sup++; if(e.t==='goal'||e.t==='own'||e.t==='boxBreak')extra++; } }
    if(guard>=60*420) console.log('TIMEOUT',map.id,g); steps+=guard; for(const u of s.units) if(!Number.isFinite(u.x+u.y+u.hp)) throw new Error('NaN '+u.hero+' '+map.id);
    if(!solo) win[s.winner<0?2:s.winner]++; len.push(s.time); why[s.reason]=(why[s.reason]||0)+1; stuck+=s.stuckCount||0;
    for(const u of s.units){const q=hero[u.hero];q.n++;if(u.team===s.winner)q.win++;if(solo)q.pl+=u.place;q.ko+=u.stats.ko;q.down+=u.stats.down;q.dmg+=u.stats.dmg;} }
  len.sort((a,b)=>a-b); console.log(map.id,map.name.padEnd(6,'　'),`win ${win.join('/')}`.padEnd(16),`len ${[.1,.5,.9].map(p=>len[len.length*p|0].toFixed(0)).join('/')}`.padEnd(16),`KO ${(ko/N).toFixed(1)} sup ${(sup/N).toFixed(1)} stuck ${(stuck/N).toFixed(1)} extra ${(extra/N).toFixed(1)}${map.mode==='solo'?' smokeKO '+(smoke/N).toFixed(1):''}`,JSON.stringify(why),`${((Date.now()-t0)/steps*1000).toFixed(0)}µs/step`); }
console.log(HERO_IDS.map(h=>{const q=hero[h];return `${h} ${(q.win/q.n*100).toFixed(0)}%${q.pl?' avg#'+(q.pl/q.n).toFixed(1):''} ko${(q.ko/q.n).toFixed(1)} d${(q.down/q.n).toFixed(1)}`}).join(' | '));
