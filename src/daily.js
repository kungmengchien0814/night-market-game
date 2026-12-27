// ============================================================
// 19. 今日特餐：每天一種特別規則，隊友、對手、電腦全部一樣
// ============================================================
// mod 是要改的數字（見 sim.js 的 PLAIN）；twin 是全場同一個角色
const SPECIALS = [
  { id: 'spicy', name: '加辣', text: '傷害變 1.6 倍', mod: { dmg: 1.6 }, icon: '<path d="M13.4 7c5.2 0 7.6 2.6 7 6.4C19.2 19.6 12 23 3.5 22.4c4.3-2 4.9-4.7 4.9-8.2C8.4 10 10 7 13.4 7z" fill="#e23b2e"/><path d="M13 7.2C12.6 4.2 14.2 2 17.3 2l.8 2.2c-2.1.1-3 1.1-2.8 2.9" fill="#57b04d"/><path d="M12 11c-1 1.5-1.2 3-1.2 4.5" fill="none" stroke="#ffd0c4" stroke-width="1.8"/>' },
  { id: 'big', name: '大份量', text: '血多六成，體型也變大', mod: { hp: 1.6, size: 1.22 }, icon: '<path d="M4 11.5C4 6.5 8 3 12 3s8 3.5 8 8.5z" fill="#fff6e0"/><path d="M7.5 9c1-2.5 2.6-3.6 4.5-3.8" fill="none" stroke="#d9c49a" stroke-width="1.6"/><path d="M2 11.5h20c0 5-3.2 8-6 9H8c-2.8-1-6-4-6-9z" fill="#e23b2e"/><path d="M6 15.5h12" stroke="#ffd23f" stroke-width="1.8"/>' },
  { id: 'wok', name: '快炒', text: '跑得更快，補彈也更快', mod: { speed: 1.25, reload: .6 }, icon: '<path d="M12 1.8c.5 3-3.5 4.2-2 8.2.6-1.2 1.4-1.8 2.2-2 .2 1.8 2.6 2 2.3 5 1.8-1.2 2.3-5-.2-7.8" fill="#ff9d3c"/><path d="M1.8 13.5h20.4c-1 4.8-5 8-10.2 8s-9.2-3.2-10.2-8z" fill="#8ea6ad"/><path d="M5 16.3c1 1.5 2.4 2.5 4 3" fill="none" stroke="#dfeaec" stroke-width="1.6"/>' },
  { id: 'twin', name: '同一鍋', text: '', twin: true, mod: {}, icon: '<path d="M3 10h18v7.5a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#8ea6ad"/><path d="M1.5 12.5H3m18 0h1.5" stroke-width="3"/><path d="M4 10C4.5 6.5 8 5 12 5s7.5 1.5 8 5z" fill="#dfeaec"/><circle cx="12" cy="3.6" r="1.6" fill="#e23b2e"/>' },
  { id: 'chewy', name: 'QQ彈牙', text: '子彈碰到牆會彈兩次', mod: { bounce: 2 }, icon: '<path d="M2.5 21.5h19" stroke-width="2.6"/><path d="M3 5.5l5.5 12L14 9l3 6.5" fill="none" stroke="#e23b2e" stroke-width="2.2" stroke-dasharray="2.2 2.6"/><circle cx="18.5" cy="7" r="4.2" fill="#ffb21c"/>' },
  { id: 'feast', name: '大招吃到飽', text: '大招集得快三倍', mod: { charge: 3 }, icon: '<circle cx="12" cy="12" r="10" fill="#ffd23f"/><path d="M13.5 4.5 6.8 13.3h4.5l-1.2 6.5 7.3-9.3h-4.7z" fill="#1c2230" stroke="none"/>' },
  { id: 'steam', name: '蒸籠全開', text: '到處都是蒸氣可以躲', mod: { steam: 7 }, icon: '<rect x="3" y="14.5" width="18" height="7" rx="1.5" fill="#d99b56"/><path d="M3 18h18" stroke-width="1.4"/><rect x="2" y="11.5" width="20" height="3.5" rx="1.5" fill="#b9773a"/><path d="M7.5 9c-2-2 1.5-3 0-5.5M12.5 9c-2-2 1.5-3 0-6.5M17.5 9c-2-2 1.5-3 0-5.5" fill="none" stroke-width="1.9"/>' },
  { id: 'mini', name: '小份量', text: '變小了，難打中又跑得快', mod: { size: .7, speed: 1.1 }, icon: '<path d="M7.5 11.5C7.5 9 9.5 7.5 12 7.5s4.5 1.5 4.5 4z" fill="#fff6e0"/><path d="M6 11.5h12c0 3-1.8 5-3.5 5.5h-5C7.8 16.5 6 14.5 6 11.5z" fill="#e23b2e"/><path d="M1.8 3.5 5 6.7M22.2 3.5 19 6.7M1.8 21.5 5 18.3M22.2 21.5 19 18.3" stroke-width="2.2"/>' }
];
const DAILY_GIFT = 3;                      // 每天第一次贏多蓋幾點
// 用玩家自己那邊的日期算：過了半夜就換下一道
const dayOf = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5);
function dailyOf(day = dayOf()) {
  const n = SPECIALS.length, wk = Math.floor(day / n), s = SPECIALS[day % n], mode = MODE_IDS[(day * 3 + wk) % 4], hero = s.twin ? HERO_IDS[(wk * 3 + 2) % 8] : '';
  return { ...s, day, mode, map: MAPS[mode][(day >> 2) % MAPS[mode].length].id, hero, text: hero ? `全場都是${HEROES[hero].name}` : s.text };
}
