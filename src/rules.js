export const zones = [
  {
    name: '露湾营地',
    tag: '松林溪谷',
    level: 1,
    cost: 0,
    wage: 14,
    ore: ['铜矿石', '青辉晶', '星纹石'],
    value: [10, 25, 68],
    enemies: ['巡林新兵', '赤帽斥候', '溪谷哨长'],
    color: 0x385947,
    stone: 0x485e61,
    gem: 0x49f5da,
  },
  {
    name: '琥珀峡谷',
    tag: '赤岩荒原',
    level: 3,
    cost: 180,
    wage: 34,
    ore: ['赤铁矿', '蜜蜡晶', '日轮石'],
    value: [22, 58, 145],
    enemies: ['沙地游侠', '黄铜守卫', '峡谷领队'],
    color: 0x766344,
    stone: 0x76574a,
    gem: 0xffba60,
  },
  {
    name: '霜辉高地',
    tag: '极地冻土',
    level: 5,
    cost: 500,
    wage: 78,
    ore: ['霜银矿', '冰髓晶', '极光石'],
    value: [52, 122, 300],
    enemies: ['白袍猎手', '冰原哨兵', '霜冠队长'],
    color: 0x829e9e,
    stone: 0x577181,
    gem: 0x82c9ff,
  },
  {
    name: '紫烬深境',
    tag: '晶火裂谷',
    level: 7,
    cost: 1200,
    wage: 168,
    ore: ['曜金矿', '紫焰晶', '永夜之心'],
    value: [115, 268, 650],
    enemies: ['灰烬行者', '紫晶校尉', '深境领主'],
    color: 0x544560,
    stone: 0x58506c,
    gem: 0xd683ff,
  },
];
export const skills = {
  mine: { name: '矿脉勘探', desc: '每轮采矿多得 1 份矿石', base: 45, icon: 'pick' },
  haul: { name: '搬运训练', desc: '每级提高 35% 搬砖工钱', base: 42, icon: 'brick' },
  speed: { name: '作业节奏', desc: '缩短两种作业的周期', base: 75, icon: 'bolt' },
  gun: { name: '星轨狙击枪', desc: '每级增加 5 点基础伤害', base: 65, icon: 'crosshair' },
  armor: { name: '巡林护甲', desc: '每级增加 12 点决斗生命', base: 55, icon: 'shield' },
};
export const themes = ['巡林绿', '赤陶红', '冰川蓝', '紫晶夜'];
export const key = 'naiwa-frontier-save-v1';
export const fmt = (n) => Math.floor(n).toLocaleString('zh-CN');
export const level = (s) => Math.floor(Math.sqrt(s.xp / 30)) + 1;
export const price = (s, k) => Math.ceil(skills[k].base * 1.62 ** s.skills[k]);
export const duration = (s) =>
  Math.max(2.2, (s.job === 'haul' ? 5.5 : 6.5) / (1 + 0.13 * s.skills.speed));
export const wage = (s) => Math.round(zones[s.zone].wage * (1 + 0.35 * s.skills.haul));
export const bagTotal = (s) => Object.values(s.bag).reduce((a, b) => a + b, 0);
export const saleValue = (id, n) => zones[Math.floor(id / 3)].value[id % 3] * n;
export const saleTotal = (s) =>
  Object.entries(s.bag).reduce((v, [id, n]) => v + saleValue(+id, n), 0);
export const gate = (s, i) =>
  i === 0 || (s.cleared[i - 1] >= 3 && level(s) >= zones[i].level && s.gold >= zones[i].cost);
export function fresh(now = Date.now()) {
  return {
    v: 1,
    gold: 60,
    shards: 0,
    survey: 0,
    xp: 0,
    zone: 0,
    open: 1,
    cleared: [0, 0, 0, 0],
    skills: { mine: 0, haul: 0, speed: 0, gun: 0, armor: 0 },
    bag: {},
    owned: [0],
    skin: 0,
    job: null,
    progress: 0,
    stamp: now,
    counts: { mine: 0, haul: 0, pvp: 0 },
    sound: true,
  };
}
const num = (x, max = 1e10) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
export function restore(raw) {
  if (!raw || raw.v !== 1) throw Error('存档版本不支持');
  const s = fresh();
  for (const k of ['gold', 'shards', 'xp']) s[k] = num(raw[k]);
  s.survey = num(raw.survey, 6);
  s.open = Math.max(1, num(raw.open, 4));
  s.zone = num(raw.zone, s.open - 1);
  s.cleared = s.cleared.map((_, i) => num(raw.cleared?.[i], 3));
  for (const k of Object.keys(skills)) s.skills[k] = num(raw.skills?.[k], 12);
  for (let i = 0; i < 12; i++) if (num(raw.bag?.[i])) s.bag[i] = num(raw.bag[i]);
  s.owned = [
    ...new Set([
      0,
      ...(Array.isArray(raw.owned)
        ? raw.owned.filter((v) => Number.isInteger(v) && v > 0 && v < 4)
        : []),
    ]),
  ];
  s.skin = s.owned.includes(raw.skin) ? raw.skin : 0;
  s.job = ['mine', 'haul'].includes(raw.job) ? raw.job : null;
  s.progress = Math.min(Number(raw.progress) || 0, duration(s));
  s.progress = Math.max(0, s.progress);
  s.stamp = Math.min(Date.now(), num(raw.stamp, 1e15) || Date.now());
  s.sound = raw.sound !== false;
  for (const k of Object.keys(s.counts)) s.counts[k] = num(raw.counts?.[k]);
  return s;
}
export function work(s, seconds, rng = Math.random) {
  const out = { coins: 0, items: 0, rare: 0, cycles: 0, last: null };
  if (!s.job) return out;
  s.progress += Math.min(14400, Math.max(0, seconds));
  const d = duration(s),
    n = Math.floor(s.progress / d);
  s.progress -= n * d;
  for (let i = 0; i < n; i++) {
    s.counts[s.job]++;
    s.xp += s.zone + 3;
    if (s.job === 'haul') {
      const g = wage(s);
      s.gold += g;
      out.coins += g;
    } else {
      const r = rng(),
        tier = r < 0.07 ? 2 : r < 0.32 ? 1 : 0,
        id = s.zone * 3 + tier,
        qty = 1 + s.skills.mine;
      s.bag[id] = (s.bag[id] || 0) + qty;
      out.items += qty;
      out.last = id;
      if (tier === 2) out.rare += qty;
      if (s.counts.mine % 3 === 0) s.survey = Math.min(6, s.survey + 1);
    }
  }
  out.cycles = n;
  return out;
}
export function upgrade(s, k) {
  if (!skills[k] || s.skills[k] >= 12 || s.gold < price(s, k)) return false;
  s.gold -= price(s, k);
  s.skills[k]++;
  return true;
}
export function sell(s, id) {
  const list = id === undefined ? Object.keys(s.bag) : [id];
  let g = 0;
  for (const i of list)
    if (s.bag[i]) {
      g += saleValue(+i, s.bag[i]);
      delete s.bag[i];
    }
  s.gold += g;
  return g;
}
export function travel(s, i) {
  if (!Number.isInteger(i) || i < 0 || i >= 4 || i > s.open) return false;
  if (i === s.open) {
    if (!gate(s, i)) return false;
    s.gold -= zones[i].cost;
    s.open++;
  }
  s.zone = i;
  s.job = null;
  s.progress = 0;
  return true;
}
export function enemyStats(s, index) {
  return { hp: 48 + s.zone * 32 + index * 13, attack: 8 + s.zone * 4 + index * 3 };
}
export const playerStats = (s) => ({ hp: 80 + 12 * s.skills.armor, attack: 21 + 5 * s.skills.gun });
export function reward(s, index) {
  if (index < 0 || index > s.cleared[s.zone] || index > 2) return null;
  const first = index === s.cleared[s.zone],
    base = (s.zone + 1) * (index + 1);
  const coins = base * (first ? 45 : 12),
    shards = first ? base + 2 : 1;
  s.gold += coins;
  s.shards += shards;
  s.xp += base * (first ? 18 : 4);
  if (first) s.cleared[s.zone]++;
  return { first, coins, shards };
}
