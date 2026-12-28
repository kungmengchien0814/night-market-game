
// ============================================================
// 15b. 台詞：玩家喊話、隊友回話、打倒人之後嗆一句
// ============================================================
const TALK = {
  boba: { yes: ['來了來了', '好，馬上！'], ko: ['請你喝一杯', '珍珠送你', '半糖就夠了'] },
  tang: { yes: ['走！', '馬上到'], ko: ['串起來了', '甜到你了吧', '一串搞定'] },
  tofu: { yes: ['聞到了，走', '收到'], ko: ['香不香？', '越臭越香', '再來一盤？'] },
  sausage: { yes: ['衝啊！', '包在我身上'], ko: ['包起來！', '吃飽了沒？', '加蒜加辣'] },
  mango: { yes: ['好喔', '這就來'], ko: ['涼快嗎？', '透心涼', '冰鎮一下'] },
  qball: { yes: ['彈過去！', '來囉'], ko: ['夠彈牙吧', '趁熱吃', '滾遠一點'] },
  corn: { yes: ['收到！', '馬上到'], ko: ['烤焦了吧', '粒粒都中', '爆你一身'] },
  cotton: { yes: ['飄過去了', '好啊好啊'], ko: ['軟綿綿的吧', '輕飄飄～', '睡一下吧'] }
};
// 喊話的四個選項：[代號, 按鈕上的字, 自己喊出來的話]；踢足球時換兩個說法
const CALLS = [['come', '跟我來', '跟我來！'], ['push', '進攻', '上啊！'], ['back', '撤退', '先撤！'], ['hi', '讚', '讚啦！']];
const BALL_CALLS = { come: ['傳給我', '傳給我！'], back: ['回防', '快回防！'] };
const callText = (kind, ball) => (ball && BALL_CALLS[kind]) || CALLS.find(c => c[0] === kind).slice(1);
const WEAK = ['等我回血…', '我快倒了…'], CHEERS = ['讚啦！', '穩的！', '一起拚！'], anyOf = L => L[Math.random() * L.length | 0];
// 隊友要怎麼回：血少會說不行；喊「傳給我」只有帶球的人會回
function replyOf(sim, p, kind) {
  if (kind === 'hi') return anyOf(CHEERS); if (sim.ball && kind === 'come') return sim.holds(p) ? '接好！' : '';
  return kind !== 'back' && p.ai?.flee ? anyOf(WEAK) : anyOf(TALK[p.hero].yes);
}
