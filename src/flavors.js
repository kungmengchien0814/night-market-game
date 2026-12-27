
// ============================================================
// 9. 口味與集點卡：同一個角色換一組顏色，集點解鎖
// ============================================================
// dot 是選單上的色票；to 是「原味的顏色 → 這個口味的顏色」對照表。想加新口味，照格式加一筆就好。
const FLAVORS = {
  boba: [{ name: '原味', dot: '#dca877' },
    { name: '抹茶', dot: '#a3c56d', to: { '#dca877': '#a9c979', '#c48a5b': '#86ab55', '#ecc293': '#d2e3ab', '#5a3425': '#3d5a2c', '#dff3f2': '#eef6dc' } },
    { name: '芋頭', dot: '#b99bd8', to: { '#dca877': '#c1a5dd', '#c48a5b': '#9d7cc0', '#ecc293': '#dccbee', '#5a3425': '#553a75', '#dff3f2': '#f0e8f7' } },
    { name: '黑糖', dot: '#7b4627', to: { '#dca877': '#94592f', '#c48a5b': '#5f3319', '#ecc293': '#c98f5e', '#5a3425': '#2c1810', '#dff3f2': '#f6ead6', '#f08a7a': '#e8795f' } }],
  tang: [{ name: '原味', dot: '#e0302b' },
    { name: '橘子', dot: '#ff9a2e', to: { '#e0302b': '#ff9226', '#ff6a4d': '#ffb765', '#8d2320': '#a8540f', '#ff9d86': '#ff7f4a' } },
    { name: '麝香葡萄', dot: '#9bcb4e', to: { '#e0302b': '#93c447', '#ff6a4d': '#b8dd7c', '#8d2320': '#4b7426', '#ff9d86': '#f0a58a', '#4fae4b': '#8a6a3c' } },
    { name: '藍莓', dot: '#6455b8', to: { '#e0302b': '#6152b4', '#ff6a4d': '#8b7dd6', '#8d2320': '#33296e', '#ff9d86': '#d58ac2' } }],
  tofu: [{ name: '原味', dot: '#c78336' },
    { name: '麻辣', dot: '#c0432b', to: { '#c78336': '#bf4a2c', '#9d5f22': '#8a2b18', '#f3dca6': '#ffc9a0', '#d79a4e': '#d9694a', '#4b3a2e': '#4a1b14', '#f4e8a8': '#ffcf7a', '#dfe6a0': '#ff9d5c' } },
    { name: '竹炭', dot: '#55545c', to: { '#c78336': '#57565f', '#9d5f22': '#3b3a43', '#f3dca6': '#d9d3c4', '#d79a4e': '#7d7b86', '#4b3a2e': '#29282e', '#5b3212': '#1f1e24' } },
    { name: '起司', dot: '#f5c242', to: { '#c78336': '#f0b838', '#9d5f22': '#d99421', '#f3dca6': '#fff3c4', '#d79a4e': '#ffd873', '#4b3a2e': '#8a5a1a', '#5b3212': '#8a4f12' } }],
  sausage: [{ name: '原味', dot: '#b63f2b' },
    { name: '墨魚', dot: '#4a4553', to: { '#b63f2b': '#4b4655', '#7a2418': '#2b2833', '#f1dfc2': '#e4dfe6', '#4a1a10': '#17151c', '#6d3a22': '#37323f' } },
    { name: '紅麴', dot: '#e5798a', to: { '#b63f2b': '#c9364f', '#7a2418': '#8f1c33', '#f1dfc2': '#f5bfc2', '#4a1a10': '#6d1326', '#6d3a22': '#8c3247' } },
    { name: '起司', dot: '#f2a52e', to: { '#b63f2b': '#ee9a2a', '#7a2418': '#c26d10', '#f1dfc2': '#fff0c0', '#4a1a10': '#7a3f08', '#6d3a22': '#a8641a' } }],
  mango: [{ name: '原味', dot: '#ffb21c' },
    { name: '草莓', dot: '#f2506a', to: { '#ffb21c': '#f2506a', '#ffc93c': '#ff7d8f', '#ff9d14': '#dc3350', '#ffd45a': '#ff9aab', '#ef8a2e': '#c22c48', '#e0302b': '#5fae4b' } },
    { name: '抹茶', dot: '#8fb84a', to: { '#ffb21c': '#8fb84a', '#ffc93c': '#acd06a', '#ff9d14': '#6f9a34', '#ffd45a': '#bcd98a', '#ef8a2e': '#5a7d2c' } },
    { name: '芋圓', dot: '#a583cf', to: { '#ffb21c': '#a583cf', '#ffc93c': '#f3b562', '#ff9d14': '#8a66b8', '#ffd45a': '#cbb3e6', '#ef8a2e': '#6a4a96' } }],
  qball: [{ name: '原味', dot: '#f0a030' },
    { name: '紫地瓜', dot: '#9a6cc8', to: { '#f0a030': '#9a6cc8', '#f4aa3c': '#a97cd4', '#d9831d': '#7a4eaa', '#ffd07a': '#cfaeea', '#a57fd8': '#f4aa3c', '#f7b84e': '#b893dd', '#6b3f7a': '#a35f14', '#7a3b12': '#432263' } },
    { name: '抹茶', dot: '#94b954', to: { '#f0a030': '#94b954', '#f4aa3c': '#a3c765', '#d9831d': '#71953a', '#ffd07a': '#cfe39c', '#a57fd8': '#f4e3b0', '#f7b84e': '#b2d17a', '#6b3f7a': '#4c6b26', '#7a3b12': '#34501a' } },
    { name: '芝麻', dot: '#6b6672', to: { '#f0a030': '#6d6875', '#f4aa3c': '#7b7684', '#d9831d': '#35323b', '#ffd07a': '#f1ead9', '#a57fd8': '#f1ead9', '#f7b84e': '#918b9b', '#6b3f7a': '#2b2831', '#7a3b12': '#1d1a22' } }],
  corn: [{ name: '原味', dot: '#ffd84d' },
    { name: '牛奶', dot: '#fff3d2', to: { '#f4c22e': '#efdcae', '#ffd84d': '#fff4d6', '#ffe682': '#fffbec', '#d98a1c': '#ecd29a', '#ffe08a': '#fff1cf' } },
    { name: '紫玉米', dot: '#7a4a9e', to: { '#f4c22e': '#5b3380', '#ffd84d': '#7d4ca3', '#ffe682': '#9a6bbf', '#d98a1c': '#f0d9a0', '#ffe08a': '#b693cf' } },
    { name: '香辣', dot: '#ea5a35', to: { '#f4c22e': '#c93f1d', '#ffd84d': '#ee6238', '#ffe682': '#ff8a5c', '#d98a1c': '#8f2410', '#ffe08a': '#ffb08a' } }],
  cotton: [{ name: '原味', dot: '#ffb9d6' },
    { name: '汽水', dot: '#8fd6f7', to: { '#ffb9d6': '#9adcfa', '#d9c6ff': '#c4ecff', '#a9e0ff': '#7cc8f2', '#ffd3e6': '#d8f3ff', '#f58bb0': '#4fa9dd', '#8a6fc4': '#3f86b8' } },
    { name: '葡萄', dot: '#b48be0', to: { '#ffb9d6': '#c3a0ea', '#d9c6ff': '#ddc8f7', '#a9e0ff': '#a37bd6', '#ffd3e6': '#eadcfa', '#f58bb0': '#8a5fc4', '#8a6fc4': '#5a3a8f' } },
    { name: '檸檬', dot: '#f6e36a', to: { '#ffb9d6': '#ffe873', '#d9c6ff': '#fff4b0', '#a9e0ff': '#cfe87a', '#ffd3e6': '#fff8d0', '#f58bb0': '#f2b632', '#8a6fc4': '#9aa83a' } }]
};
// 集點卡：玩一局蓋一點，贏了多一點，全隊最佳（或第一名）再多一點；蓋到下面的點數就解鎖
const UNLOCK = [0, 5, 12, 20], CARD = 20;
const stampsFor = r => 1 + (r.win ? 1 : 0) + (r.best ? 1 : 0);
const openFlavors = n => UNLOCK.filter(k => n >= k).length;                     // 蓋了 n 點，開了幾種口味
