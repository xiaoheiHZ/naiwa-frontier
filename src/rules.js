export const zones = [
  {
    name: '露湾营地',
    tag: '松林溪谷',
    level: 1,
    cost: 0,
    wage: 14,
    ore: ['铜矿石', '青辉晶', '星纹石'],
    value: [10, 25, 68],
    ingot: '青铜精锭',
    ingotValue: 86,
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
    ingot: '琥珀金锭',
    ingotValue: 195,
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
    ingot: '霜银秘锭',
    ingotValue: 455,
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
    ingot: '永夜星锭',
    ingotValue: 980,
    enemies: ['灰烬行者', '紫晶校尉', '深境领主'],
    color: 0x544560,
    stone: 0x58506c,
    gem: 0xd683ff,
  },
];

export const skills = {
  mine: { name: '矿脉勘探', desc: '每轮采矿多得 1 份矿石，提高野外采矿收获', base: 45, icon: 'pick' },
  haul: { name: '搬运训练', desc: '每级提高 35% 搬砖工钱与水车奖金', base: 42, icon: 'brick' },
  speed: { name: '作业节奏', desc: '加快手动采矿、搬砖与熔炉冶炼速度', base: 75, icon: 'bolt' },
  gun: { name: '星轨狙击枪', desc: '每级增加 5 点决斗基础伤害', base: 65, icon: 'crosshair' },
  armor: { name: '巡林护甲', desc: '每级增加 12 点决斗生命上限', base: 55, icon: 'shield' },
};

export const crews = {
  miners: {
    name: '半自动采矿站',
    desc: '矿工蛙与矿机持续采矿装满矿车；主动收矿享 +35% 暴击加成！Lv.3/6 进化外观',
    base: 60,
    growth: 1.56,
    max: 15,
    icon: 'pick',
  },
  haulers: {
    name: '水车砖场作坊',
    desc: '巡逻搬运蛙与水车持续积累工钱箱；主动领赏享 +30% 奖金并可超频加速！',
    base: 55,
    growth: 1.54,
    max: 15,
    icon: 'brick',
  },
  smelter: {
    name: '烈焰精炼熔炉',
    desc: '每级 +20% 矿石与金锭售价、加快冶炼，并在铁匠铺进化成双烟囱/晶核高炉！',
    base: 110,
    growth: 1.7,
    max: 12,
    icon: 'forge',
  },
  beacon: {
    name: '晶脉共振圣塔',
    desc: '广场中央巨塔！每级 +4% 稀有率、+22% 野外/流星收益，延长狂热 1.5 秒',
    base: 150,
    growth: 1.76,
    max: 10,
    icon: 'gem',
  },
};

export const relics = {
  prism: {
    name: '星辉棱镜',
    desc: '每级永久提升 25% 全局金币、矿石与金锭收益',
    base: 3,
    step: 2,
    max: 6,
    icon: 'gem',
  },
  boots: {
    name: '巡林疾风靴',
    desc: '每级移动速度 +12%，主动鼓劲/鼓风效率 +30%',
    base: 2,
    step: 2,
    max: 5,
    icon: 'bolt',
  },
  scope: {
    name: '金瞳瞄准镜',
    desc: '每级决斗精准伤害 +15%，野外敲晶双倍暴击率 +12%',
    base: 3,
    step: 2,
    max: 5,
    icon: 'crosshair',
  },
  magnet: {
    name: '聚财罗盘',
    desc: '每级订单与流星奖励 +25%，离线收益上限 +2 小时',
    base: 3,
    step: 3,
    max: 5,
    icon: 'compass',
  },
};

export const milestones = [
  {
    id: 'first-forage',
    name: '第一镐晶石',
    desc: '在野外敲碎 3 处发光晶簇或河畔宝箱',
    bonus: 0.08,
    gold: 55,
    shards: 1,
    check: (s) => (s.counts.forage || 0) >= 3,
    progress: (s) => [Math.min(3, s.counts.forage || 0), 3],
  },
  {
    id: 'first-crew',
    name: '营地破土动工',
    desc: '建造任意 1 座半自动营地设施',
    bonus: 0.1,
    gold: 85,
    shards: 1,
    check: (s) => totalCrews(s) >= 1,
    progress: (s) => [Math.min(1, totalCrews(s)), 1],
  },
  {
    id: 'first-smelt',
    name: '真金不怕火炼',
    desc: '在精炼熔炉成功炼出 2 块精炼锭',
    bonus: 0.1,
    gold: 110,
    shards: 2,
    check: (s) => (s.counts.smelt || 0) >= 2,
    progress: (s) => [Math.min(2, s.counts.smelt || 0), 2],
  },
  {
    id: 'orders-3',
    name: '金牌供货商',
    desc: '完成 3 笔悬赏委托订单',
    bonus: 0.12,
    gold: 160,
    shards: 2,
    check: (s) => (s.ordersDone || 0) >= 3,
    progress: (s) => [Math.min(3, s.ordersDone || 0), 3],
  },
  {
    id: 'fever-2',
    name: '矿脉共振',
    desc: '引爆 2 次「矿脉狂热」黄金时刻',
    bonus: 0.12,
    gold: 190,
    shards: 2,
    check: (s) => (s.counts.fever || 0) >= 2,
    progress: (s) => [Math.min(2, s.counts.fever || 0), 2],
  },
  {
    id: 'zone-1-clear',
    name: '露湾守护者',
    desc: '击败露湾营地全部 3 名守门人',
    bonus: 0.15,
    gold: 260,
    shards: 3,
    check: (s) => s.cleared[0] >= 3,
    progress: (s) => [s.cleared[0], 3],
  },
  {
    id: 'crew-10',
    name: '机械奇观',
    desc: '营地设施总等级达到 10 级',
    bonus: 0.16,
    gold: 420,
    shards: 4,
    check: (s) => totalCrews(s) >= 10,
    progress: (s) => [Math.min(10, totalCrews(s)), 10],
  },
  {
    id: 'wealth-3000',
    name: '金库满仓',
    desc: '累计赚取 3,000 金币',
    bonus: 0.16,
    gold: 480,
    shards: 4,
    check: (s) => (s.stats?.totalGold || 0) >= 3000,
    progress: (s) => [Math.min(3000, Math.floor(s.stats?.totalGold || 0)), 3000],
  },
  {
    id: 'zone-3-open',
    name: '远行拓荒者',
    desc: '解锁第 3 矿区「霜辉高地」',
    bonus: 0.18,
    gold: 750,
    shards: 5,
    check: (s) => s.open >= 3,
    progress: (s) => [Math.min(3, s.open), 3],
  },
  {
    id: 'all-guardians',
    name: '蛙境传奇',
    desc: '击败全部 12 名守门人',
    bonus: 0.25,
    gold: 2000,
    shards: 10,
    check: (s) => s.cleared.reduce((a, b) => a + b, 0) >= 12,
    progress: (s) => [s.cleared.reduce((a, b) => a + b, 0), 12],
  },
];

export const qualities = ['low', 'medium', 'high', 'ultra'];
export const qualityLabels = {
  low: { name: '流畅', desc: '关闭实时阴影，精简草地与粒子，老旧设备最稳' },
  medium: { name: '标准', desc: '1024 实时阴影 + 适量草地，画质流畅均衡' },
  high: { name: '高画质', desc: '2048 柔化实时阴影 + 完整风吹草地与大气粒子' },
  ultra: { name: '极致', desc: '4096 精细实时阴影 + 浓密草海 + 饱满色彩与光效' },
};

export const themes = ['巡林绿', '赤陶红', '冰川蓝', '紫晶夜'];
export const key = 'naiwa-frontier-save-v1';

export const fmt = (n) => {
  const v = Math.floor(Number(n) || 0);
  if (v >= 1e8) return (v / 1e8).toFixed(2) + '亿';
  if (v >= 1e5) return (v / 1e4).toFixed(1) + '万';
  return v.toLocaleString('zh-CN');
};

export const level = (s) => Math.floor(Math.sqrt(s.xp / 30)) + 1;
export const price = (s, k) => Math.ceil(skills[k].base * 1.62 ** s.skills[k]);
export const crewPrice = (s, k) => Math.ceil(crews[k].base * crews[k].growth ** (s.crews?.[k] || 0));
export const relicPrice = (s, k) => relics[k].base + (s.relics?.[k] || 0) * relics[k].step;
export const totalCrews = (s) =>
  Object.values(s.crews || {}).reduce((a, b) => a + (Number(b) || 0), 0);

export const milestoneMult = (s) => {
  const claimed = s.claimed || [];
  let m = 1;
  for (const item of milestones) if (claimed.includes(item.id)) m += item.bonus;
  return m;
};
export const globalMult = (s) =>
  milestoneMult(s) * (1 + 0.25 * (s.relics?.prism || 0)) * (1 + 0.5 * (s.charters || 0));
export const feverActive = (s) => (s.feverTime || 0) > 0;
export const feverReady = (s) => !feverActive(s) && (s.fever || 0) >= 100;
export const feverDuration = (s) => 16 + 1.5 * (s.crews?.beacon || 0);
export const offlineCap = (s) => 14400 + 7200 * (s.relics?.magnet || 0);

export const duration = (s) =>
  Math.max(2.0, (s.job === 'haul' ? 5.5 : 6.5) / (1 + 0.13 * s.skills.speed));
export const smeltDuration = (s) =>
  Math.max(2.6, 8.5 / (1 + 0.16 * (s.crews?.smelter || 0) + 0.08 * s.skills.speed));

export const mineHopperCap = (s) => (s.crews?.miners ? 6 + s.crews.miners * 4 : 0);
export const haulHopperCap = (s) => (s.crews?.haulers ? Math.round(wage(s) * (5 + s.crews.haulers * 3)) : 0);

export const wage = (s) =>
  Math.round(zones[s.zone].wage * (1 + 0.35 * s.skills.haul) * globalMult(s));
export const bagTotal = (s) => Object.values(s.bag).reduce((a, b) => a + b, 0);
export const ingotTotal = (s) => Object.values(s.ingots || {}).reduce((a, b) => a + b, 0);

export const saleValue = (id, n, s = null) => {
  const base = zones[Math.floor(id / 3)].value[id % 3] * n;
  if (!s) return base;
  const smelter = 1 + 0.2 * (s.crews?.smelter || 0);
  const hot = s.hotOre === id ? 1.45 : 1;
  return Math.round(base * smelter * hot * globalMult(s));
};

export const ingotValue = (zoneIdx, n, s = null) => {
  const base = zones[zoneIdx].ingotValue * n;
  if (!s) return base;
  const smelter = 1 + 0.2 * (s.crews?.smelter || 0);
  const hot = s.hotIngot === zoneIdx ? 1.45 : 1;
  return Math.round(base * smelter * hot * globalMult(s));
};

export const saleTotal = (s) => {
  const ores = Object.entries(s.bag).reduce((v, [id, n]) => v + saleValue(+id, n, s), 0);
  const bars = Object.entries(s.ingots || {}).reduce((v, [z, n]) => v + ingotValue(+z, n, s), 0);
  return ores + bars;
};

export const gate = (s, i) =>
  i === 0 || (s.cleared[i - 1] >= 3 && level(s) >= zones[i].level && s.gold >= zones[i].cost);

export function makeOrder(s, slot = 0, rng = Math.random) {
  const z = zones[s.zone];
  const scale = 1 + s.zone * 0.65 + (s.ordersDone || 0) * 0.08;
  const kindRoll = (slot + Math.floor(rng() * 4)) % 4;
  const magnet = 1 + 0.25 * (s.relics?.magnet || 0);
  if (kindRoll === 0) {
    const tier = rng() < 0.28 ? 1 : 0;
    const oreId = s.zone * 3 + tier;
    const need = Math.max(2, Math.round((tier === 0 ? 4 : 2) + scale * (tier === 0 ? 1.4 : 0.6)));
    const gold = Math.round(z.value[tier] * need * 1.85 * magnet * globalMult(s));
    const shards = Math.max(1, Math.round((1 + s.zone * 0.6 + tier) * (1 + 0.15 * (s.relics?.magnet || 0))));
    return {
      id: 'ord-' + Date.now() + '-' + Math.floor(rng() * 9999),
      kind: 'ore',
      oreId,
      need,
      gold,
      shards,
      xp: Math.round((18 + s.zone * 12) * (1 + tier * 0.4)),
      label: '收购 ' + z.ore[tier] + ' ×' + need,
    };
  }
  if (kindRoll === 1) {
    const need = Math.max(2, Math.round(2 + Math.min(4, s.zone + 1)));
    const start = s.counts.forage || 0;
    const gold = Math.round(z.wage * need * 2.5 * magnet * globalMult(s));
    const shards = Math.max(1, 1 + Math.floor((s.zone + 1) * 0.7));
    return {
      id: 'ord-' + Date.now() + '-' + Math.floor(rng() * 9999),
      kind: 'forage',
      need,
      start,
      gold,
      shards,
      xp: 24 + s.zone * 15,
      label: '野外敲碎晶簇 ' + need + ' 处',
    };
  }
  if (kindRoll === 2) {
    const need = Math.max(1, Math.min(4, 1 + Math.floor(scale * 0.6)));
    const gold = Math.round(z.ingotValue * need * 1.6 * magnet * globalMult(s));
    const shards = Math.max(2, 2 + s.zone);
    return {
      id: 'ord-' + Date.now() + '-' + Math.floor(rng() * 9999),
      kind: 'ingot',
      oreId: s.zone,
      need,
      gold,
      shards,
      xp: 32 + s.zone * 18,
      label: '交付 ' + z.ingot + ' ×' + need,
    };
  }
  const need = Math.max(3, Math.round(3 + Math.min(6, s.zone * 2 + 1)));
  const start = (s.counts.mine || 0) + (s.counts.haul || 0);
  const gold = Math.round(z.wage * need * 1.6 * magnet * globalMult(s));
  const shards = Math.max(1, 1 + Math.floor(s.zone * 0.8));
  return {
    id: 'ord-' + Date.now() + '-' + Math.floor(rng() * 9999),
    kind: 'work',
    need,
    start,
    gold,
    shards,
    xp: 22 + s.zone * 14,
    label: '完成任意作业 ' + need + ' 轮',
  };
}

export function orderProgress(s, o) {
  if (!o) return [0, 1];
  if (o.kind === 'ore') return [Math.min(o.need, s.bag[o.oreId] || 0), o.need];
  if (o.kind === 'ingot') return [Math.min(o.need, s.ingots?.[o.oreId] || 0), o.need];
  if (o.kind === 'forage') return [Math.min(o.need, Math.max(0, (s.counts.forage || 0) - o.start)), o.need];
  return [
    Math.min(o.need, Math.max(0, (s.counts.mine || 0) + (s.counts.haul || 0) - o.start)),
    o.need,
  ];
}

export function ensureOrders(s, rng = Math.random) {
  if (!Array.isArray(s.orders)) s.orders = [];
  while (s.orders.length < 3) s.orders.push(makeOrder(s, s.orders.length, rng));
  return s.orders;
}

export function completeOrder(s, index, rng = Math.random) {
  const o = s.orders?.[index];
  if (!o) return null;
  const [cur, need] = orderProgress(s, o);
  if (cur < need) return null;
  if (o.kind === 'ore') {
    s.bag[o.oreId] -= o.need;
    if (s.bag[o.oreId] <= 0) delete s.bag[o.oreId];
  } else if (o.kind === 'ingot') {
    s.ingots[o.oreId] -= o.need;
    if (s.ingots[o.oreId] <= 0) delete s.ingots[o.oreId];
  }
  s.gold += o.gold;
  s.stats.totalGold += o.gold;
  s.shards += o.shards;
  s.xp += o.xp;
  s.ordersDone = (s.ordersDone || 0) + 1;
  addFever(s, 22);
  s.orders[index] = makeOrder(s, index, rng);
  return { gold: o.gold, shards: o.shards, xp: o.xp, label: o.label };
}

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
    crews: { miners: 0, haulers: 0, smelter: 0, beacon: 0 },
    relics: { prism: 0, boots: 0, scope: 0, magnet: 0 },
    crewProg: { mine: 0, haul: 0, smelt: 0 },
    hoppers: { mine: 0, haul: 0 },
    overclock: 0,
    smelt: { zone: 0, queue: 0, progress: 0, ready: 0, heat: 0.5 },
    bag: {},
    ingots: {},
    owned: [0],
    skin: 0,
    job: null,
    progress: 0,
    fever: 0,
    feverTime: 0,
    hotOre: -1,
    hotIngot: -1,
    orders: [],
    ordersDone: 0,
    claimed: [],
    charters: 0,
    quality: 'high',
    place: null,
    stamp: now,
    counts: { mine: 0, haul: 0, pvp: 0, forage: 0, fever: 0, smelt: 0, harvest: 0, meteor: 0 },
    stats: { totalGold: 60, totalOres: 0 },
    sound: true,
  };
}

const num = (x, max = 1e10) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
const flt = (x, max = 1e6) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Number(x))) : 0);

function restorePlace(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.z)) return null;
  return {
    zone: num(raw.zone, 3),
    area: raw.area === 'cave' ? 'cave' : 'field',
    x: Math.max(-85, Math.min(85, Number(raw.x))),
    z: Math.max(-72, Math.min(72, Number(raw.z))),
    yaw: Number.isFinite(raw.yaw) ? Number(raw.yaw) : 0.035,
    heading: Number.isFinite(raw.heading) ? Number(raw.heading) : Math.PI + 0.035,
    pitch: Number.isFinite(raw.pitch) ? Math.max(-0.07, Math.min(0.93, Number(raw.pitch))) : 0.27,
    distance: Number.isFinite(raw.distance)
      ? Math.max(4.25, Math.min(12.5, Number(raw.distance)))
      : 7.55,
  };
}

export function restore(raw) {
  if (!raw || raw.v !== 1) throw Error('存档版本不支持');
  const s = fresh();
  for (const k of ['gold', 'shards', 'xp']) s[k] = num(raw[k]);
  s.survey = num(raw.survey, 6);
  s.open = Math.max(1, num(raw.open, 4));
  s.zone = num(raw.zone, s.open - 1);
  s.cleared = s.cleared.map((_, i) => num(raw.cleared?.[i], 3));
  for (const k of Object.keys(skills)) s.skills[k] = num(raw.skills?.[k], 12);
  for (const k of Object.keys(crews)) s.crews[k] = num(raw.crews?.[k], crews[k].max);
  for (const k of Object.keys(relics)) s.relics[k] = num(raw.relics?.[k], relics[k].max);
  s.crewProg = {
    mine: flt(raw.crewProg?.mine, 20),
    haul: flt(raw.crewProg?.haul, 20),
    smelt: flt(raw.crewProg?.smelt, 20),
  };
  s.hoppers = {
    mine: num(raw.hoppers?.mine, 9999),
    haul: num(raw.hoppers?.haul, 1e9),
  };
  s.overclock = flt(raw.overclock, 60);
  s.smelt = {
    zone: num(raw.smelt?.zone, 3),
    queue: num(raw.smelt?.queue, 999),
    progress: flt(raw.smelt?.progress, 60),
    ready: num(raw.smelt?.ready, 999),
    heat: Math.max(0, Math.min(1, Number(raw.smelt?.heat) || 0.5)),
  };
  for (let i = 0; i < 12; i++) if (num(raw.bag?.[i])) s.bag[i] = num(raw.bag[i]);
  for (let i = 0; i < 4; i++) if (num(raw.ingots?.[i])) s.ingots[i] = num(raw.ingots[i]);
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
  s.fever = flt(raw.fever, 100);
  s.feverTime = flt(raw.feverTime, 60);
  s.hotOre = Number.isInteger(raw.hotOre) && raw.hotOre >= 0 && raw.hotOre < 12 ? raw.hotOre : -1;
  s.hotIngot = Number.isInteger(raw.hotIngot) && raw.hotIngot >= 0 && raw.hotIngot < 4 ? raw.hotIngot : -1;
  s.ordersDone = num(raw.ordersDone, 1e6);
  s.charters = num(raw.charters, 50);
  s.quality = qualities.includes(raw.quality) ? raw.quality : 'high';
  s.claimed = Array.isArray(raw.claimed)
    ? [...new Set(raw.claimed.filter((id) => milestones.some((m) => m.id === id)))]
    : [];
  if (Array.isArray(raw.orders)) {
    s.orders = raw.orders
      .slice(0, 3)
      .filter((o) => o && ['ore', 'ingot', 'forage', 'work'].includes(o.kind) && num(o.need, 9999) > 0)
      .map((o) => ({
        id: String(o.id || Math.random()),
        kind: o.kind,
        oreId: num(o.oreId, 11),
        need: num(o.need, 9999),
        start: num(o.start, 1e9),
        gold: num(o.gold, 1e9),
        shards: num(o.shards, 9999),
        xp: num(o.xp, 1e7),
        label: String(o.label || '营地委托'),
      }));
  }
  s.place = restorePlace(raw.place);
  s.stamp = Math.min(Date.now(), num(raw.stamp, 1e15) || Date.now());
  s.sound = raw.sound !== false;
  for (const k of Object.keys(s.counts)) s.counts[k] = num(raw.counts?.[k]);
  s.stats = {
    totalGold: Math.max(s.gold, num(raw.stats?.totalGold)),
    totalOres: num(raw.stats?.totalOres),
  };
  return s;
}

export function addFever(s, amount, autoTrigger = false) {
  if (feverActive(s)) return false;
  s.fever = Math.min(100, (s.fever || 0) + amount);
  if (autoTrigger && s.fever >= 100) return activateFever(s);
  return false;
}

export function activateFever(s) {
  if (feverActive(s) || (s.fever || 0) < 100) return false;
  s.fever = 0;
  s.feverTime = feverDuration(s);
  s.counts.fever = (s.counts.fever || 0) + 1;
  return true;
}

function rollOreTier(s, rng) {
  const rareBonus = 0.04 * (s.crews?.beacon || 0) + (feverActive(s) ? 0.07 : 0);
  const r = rng();
  if (r < Math.min(0.46, 0.07 + rareBonus)) return 2;
  if (r < Math.min(0.76, 0.32 + rareBonus * 1.4)) return 1;
  return 0;
}

export function work(s, seconds, rng = Math.random) {
  const out = { coins: 0, items: 0, rare: 0, cycles: 0, last: null, smelted: 0, feverEnded: false };
  const dt = Math.min(offlineCap(s), Math.max(0, seconds));
  const wasFever = feverActive(s);
  if (wasFever) {
    s.feverTime = Math.max(0, s.feverTime - dt);
    if (s.feverTime <= 0) out.feverEnded = true;
  }
  if ((s.overclock || 0) > 0) s.overclock = Math.max(0, s.overclock - dt);

  const activeSpeed = wasFever ? 2.2 : 1;
  if (s.job) {
    s.progress += dt * activeSpeed;
    const d = duration(s),
      n = Math.floor(s.progress / d);
    s.progress -= n * d;
    for (let i = 0; i < n; i++) {
      s.counts[s.job]++;
      s.xp += s.zone + 3;
      if (s.job === 'haul') {
        const g = Math.round(wage(s) * (wasFever ? 1.5 : 1));
        s.gold += g;
        s.stats.totalGold += g;
        out.coins += g;
      } else {
        const tier = rollOreTier(s, rng),
          id = s.zone * 3 + tier,
          qty = Math.max(1, Math.round((1 + s.skills.mine) * globalMult(s) * (wasFever ? 1.5 : 1)));
        s.bag[id] = (s.bag[id] || 0) + qty;
        s.stats.totalOres += qty;
        out.items += qty;
        out.last = id;
        if (tier === 2) out.rare += qty;
        if (s.counts.mine % 3 === 0) s.survey = Math.min(6, s.survey + 1);
      }
    }
    out.cycles = n;
  }

  // Semi-automatic camp stations: fill visible hoppers first (for +35%/+30% active harvest bonus), overflow trickles safely!
  const crewSpeed = (wasFever ? 2.5 : 1) * (s.overclock > 0 ? 1.65 : 1);
  const miners = s.crews?.miners || 0;
  if (miners > 0 && dt > 0) {
    s.crewProg.mine += dt * miners * 0.26 * crewSpeed;
    const pulls = Math.floor(s.crewProg.mine);
    if (pulls > 0) {
      s.crewProg.mine -= pulls;
      const cap = mineHopperCap(s);
      const room = Math.max(0, cap - (s.hoppers.mine || 0));
      const toHopper = Math.min(pulls, room);
      s.hoppers.mine = (s.hoppers.mine || 0) + toHopper;
      const overflow = pulls - toHopper;
      if (overflow > 0) {
        const tier = rollOreTier(s, rng);
        const id = s.zone * 3 + tier;
        const qty = Math.max(1, Math.round(overflow * (1 + s.skills.mine * 0.4) * globalMult(s)));
        s.bag[id] = (s.bag[id] || 0) + qty;
        s.stats.totalOres += qty;
        out.items += qty;
        out.last = id;
        if (tier === 2) out.rare += qty;
      }
    }
  }

  const haulers = s.crews?.haulers || 0;
  if (haulers > 0 && dt > 0) {
    const gps = wage(s) * haulers * 0.25 * crewSpeed;
    s.crewProg.haul += dt * gps;
    const earned = Math.floor(s.crewProg.haul);
    if (earned > 0) {
      s.crewProg.haul -= earned;
      const cap = haulHopperCap(s);
      const room = Math.max(0, cap - (s.hoppers.haul || 0));
      const toHopper = Math.min(earned, room);
      s.hoppers.haul = (s.hoppers.haul || 0) + toHopper;
      const overflow = earned - toHopper;
      if (overflow > 0) {
        s.gold += overflow;
        s.stats.totalGold += overflow;
        out.coins += overflow;
      }
    }
  }

  // Smelter queue runs continuously and produces gleaming high-value ingots!
  if (s.smelt && s.smelt.queue > 0 && dt > 0) {
    const smeltSpeed = (wasFever ? 2.2 : 1) * (0.85 + (s.smelt.heat || 0.5) * 0.7);
    s.smelt.progress += dt * smeltSpeed;
    const d = smeltDuration(s);
    const done = Math.min(s.smelt.queue, Math.floor(s.smelt.progress / d));
    if (done > 0) {
      s.smelt.progress -= done * d;
      s.smelt.queue -= done;
      s.smelt.ready += done;
      out.smelted += done;
      if (s.smelt.queue === 0) s.smelt.progress = 0;
    }
  }

  // Smelter passive heat dividend once built.
  const smelter = s.crews?.smelter || 0;
  if (smelter > 0 && dt > 0) {
    const smeltGps = zones[s.zone].value[0] * smelter * 0.16 * globalMult(s) * crewSpeed;
    s.crewProg.smelt += dt * smeltGps;
    const earned = Math.floor(s.crewProg.smelt);
    if (earned > 0) {
      s.crewProg.smelt -= earned;
      s.gold += earned;
      s.stats.totalGold += earned;
      out.coins += earned;
    }
  }

  return out;
}

// Active semi-auto harvest of accumulated camp minecart (with juicy +35% fresh bonus!).
export function collectMineHopper(s, rng = Math.random) {
  const pulls = s.hoppers?.mine || 0;
  if (pulls <= 0) return null;
  s.hoppers.mine = 0;
  s.counts.harvest = (s.counts.harvest || 0) + 1;
  let items = 0,
    rare = 0,
    last = s.zone * 3;
  const batch = Math.min(pulls, 40);
  const scale = (pulls / batch) * 1.35;
  for (let i = 0; i < batch; i++) {
    const tier = rollOreTier(s, rng);
    const id = s.zone * 3 + tier;
    const qty = Math.max(1, Math.round((1 + s.skills.mine * 0.5) * globalMult(s) * scale));
    s.bag[id] = (s.bag[id] || 0) + qty;
    s.stats.totalOres += qty;
    items += qty;
    last = id;
    if (tier === 2) rare += qty;
  }
  const xp = Math.max(4, Math.round(pulls * (2 + s.zone)));
  s.xp += xp;
  addFever(s, Math.min(28, 8 + pulls * 1.5));
  return { items, rare, last, xp };
}

// Active semi-auto harvest of brickyard waterwheel coffer (+30% bonus + activates 18s Waterwheel Overclock!).
export function collectHaulHopper(s) {
  const raw = s.hoppers?.haul || 0;
  if (raw <= 0) return null;
  s.hoppers.haul = 0;
  s.counts.harvest = (s.counts.harvest || 0) + 1;
  const coins = Math.round(raw * 1.3);
  s.gold += coins;
  s.stats.totalGold += coins;
  s.xp += Math.max(4, Math.round(coins / Math.max(12, wage(s))));
  s.overclock = Math.max(s.overclock || 0, 18);
  addFever(s, 18);
  return { coins, overclock: s.overclock };
}

// Semi-automated Smelting: load 3 base ores of current zone into the furnace!
export function queueSmelt(s, count = 1) {
  const oreId = s.zone * 3;
  const have = s.bag[oreId] || 0;
  const maxBatches = Math.floor(have / 3);
  const actual = Math.min(count, maxBatches);
  if (actual <= 0) return 0;
  if (s.smelt.queue > 0 && s.smelt.zone !== s.zone) return 0;
  s.bag[oreId] -= actual * 3;
  if (s.bag[oreId] <= 0) delete s.bag[oreId];
  s.smelt.zone = s.zone;
  s.smelt.queue += actual;
  return actual;
}

// Active Stoking (鼓风加炭): hitting in the sweet spot surges progress & can forge bonus double ingots!
export function stokeSmelter(s, quality = 0.8, rng = Math.random) {
  if (!s.smelt || s.smelt.queue <= 0) return null;
  const boot = 1 + 0.3 * (s.relics?.boots || 0);
  const sweet = quality >= 0.72;
  const push = (sweet ? 2.8 : 1.15) * boot;
  s.smelt.progress += push;
  const d = smeltDuration(s);
  let forged = 0,
    bonus = 0;
  while (s.smelt.queue > 0 && s.smelt.progress >= d) {
    s.smelt.progress -= d;
    s.smelt.queue--;
    forged++;
    if (sweet && rng() < 0.3 + 0.05 * (s.crews?.smelter || 0)) bonus++;
  }
  s.smelt.ready += forged + bonus;
  if (s.smelt.queue === 0) s.smelt.progress = 0;
  addFever(s, sweet ? 14 : 6);
  return { sweet, forged, bonus };
}

export function collectIngots(s) {
  const ready = s.smelt?.ready || 0;
  if (ready <= 0) return null;
  const z = s.smelt.zone;
  s.smelt.ready = 0;
  s.ingots[z] = (s.ingots[z] || 0) + ready;
  s.counts.smelt = (s.counts.smelt || 0) + ready;
  s.xp += ready * (10 + z * 8);
  addFever(s, Math.min(25, ready * 8));
  return { zone: z, count: ready, name: zones[z].ingot };
}

export function rates(s) {
  const crewSpeed = (feverActive(s) ? 2.5 : 1) * (s.overclock > 0 ? 1.65 : 1);
  const activeSpeed = feverActive(s) ? 2.2 : 1;
  const haulers = s.crews?.haulers || 0;
  const smelter = s.crews?.smelter || 0;
  const miners = s.crews?.miners || 0;
  let goldPerSec =
    wage(s) * haulers * 0.25 * crewSpeed +
    zones[s.zone].value[0] * smelter * 0.16 * globalMult(s) * crewSpeed;
  let orePerSec = miners * 0.26 * (1 + s.skills.mine * 0.5) * globalMult(s) * crewSpeed;
  if (s.job === 'haul') {
    goldPerSec += (wage(s) * (feverActive(s) ? 1.5 : 1) * activeSpeed) / duration(s);
  } else if (s.job === 'mine') {
    orePerSec +=
      ((1 + s.skills.mine) * globalMult(s) * (feverActive(s) ? 1.5 : 1) * activeSpeed) /
      duration(s);
  }
  return { goldPerSec, orePerSec, mult: globalMult(s) };
}

export function forage(s, kind = 'crystal', rng = Math.random) {
  const beaconMult = 1 + 0.22 * (s.crews?.beacon || 0);
  const magnetMult = 1 + 0.25 * (s.relics?.magnet || 0);
  const critChance = 0.14 + 0.12 * (s.relics?.scope || 0) + (feverActive(s) ? 0.28 : 0);
  const crit = rng() < critChance;
  const factor = beaconMult * magnetMult * globalMult(s) * (crit ? 2 : 1);
  s.counts.forage = (s.counts.forage || 0) + 1;
  addFever(s, kind === 'meteor' ? 35 : 20);
  const xp = Math.round((kind === 'meteor' ? 30 : 9 + s.zone * 6) * (crit ? 1.5 : 1));
  s.xp += xp;

  if (kind === 'meteor') {
    s.counts.meteor = (s.counts.meteor || 0) + 1;
    const coins = Math.round(zones[s.zone].wage * 4.2 * factor);
    const oreId = s.zone * 3 + 2;
    const qty = Math.max(2, Math.round(2 * factor));
    const shards = Math.max(1, Math.round(1.5 * magnetMult));
    s.bag[oreId] = (s.bag[oreId] || 0) + qty;
    s.stats.totalOres += qty;
    s.gold += coins;
    s.stats.totalGold += coins;
    s.shards += shards;
    s.survey = Math.min(6, s.survey + 1);
    return { kind, coins, shards, oreId, qty, crit: true, xp };
  }

  if (kind === 'chest') {
    const coins = Math.max(20, Math.round(zones[s.zone].wage * (2.0 + rng() * 1.1) * factor));
    const shards = rng() < 0.45 + 0.08 * (s.crews?.beacon || 0) ? 1 : 0;
    s.gold += coins;
    s.stats.totalGold += coins;
    s.shards += shards;
    return { kind, coins, shards, oreId: null, qty: 0, crit, xp };
  }
  const tier = rng() < 0.24 + 0.05 * (s.crews?.beacon || 0) ? 2 : rng() < 0.68 ? 1 : 0;
  const oreId = s.zone * 3 + tier;
  const qty = Math.max(1, Math.round((1.5 + s.skills.mine * 0.5) * factor));
  const coins = Math.round(zones[s.zone].wage * 0.7 * factor);
  s.bag[oreId] = (s.bag[oreId] || 0) + qty;
  s.stats.totalOres += qty;
  s.gold += coins;
  s.stats.totalGold += coins;
  if (rng() < 0.4) s.survey = Math.min(6, s.survey + 1);
  return { kind, coins, shards: 0, oreId, qty, crit, xp };
}

// Clear step-by-step guided progression so new players immediately get hooked!
export function guideStep(s) {
  const readyOrd = (s.orders || []).filter((o) => {
    const [cur, need] = orderProgress(s, o);
    return cur >= need;
  }).length;
  const readyMile = unclaimedCount(s);

  if ((s.counts.forage || 0) < 2) {
    return {
      step: 1,
      total: 6,
      title: '走近发光晶簇，按 E 或左键敲碎它！',
      sub: '跟着脚下金色光点，敲碎 2 处野生晶簇赚取第一桶金',
      cur: s.counts.forage || 0,
      need: 2,
      action: 'focus-wild',
      cta: '寻找晶簇',
      target: 'wild',
      thumb: 'ore-' + (s.zone * 3 + 1),
    };
  }
  if (totalCrews(s) === 0) {
    const canAfford = s.gold >= Math.min(crewPrice(s, 'miners'), crewPrice(s, 'haulers'));
    return {
      step: 2,
      total: 6,
      title: canAfford ? '建造你的第一座半自动营地设施！' : '找阿麦卖矿或开启采矿，凑够 55 金币',
      sub: canAfford ? '点击「营地扩建」雇佣水车搬运队或采矿站，营地立刻大变样' : '穿过石桥找阿麦卖矿石，或在底部一键开启采矿',
      cur: Math.min(55, s.gold),
      need: 55,
      action: canAfford ? 'panel-camp' : 'guide-shop',
      cta: canAfford ? '立即建造' : '指引去货摊',
      target: canAfford ? null : 'shop',
      thumb: 'crew-haulers',
    };
  }
  if ((s.counts.smelt || 0) < 1) {
    const hasIngotsReady = (s.smelt?.ready || 0) > 0;
    const smeltingNow = (s.smelt?.queue || 0) > 0;
    return {
      step: 3,
      total: 6,
      title: hasIngotsReady
        ? '金锭出炉啦！打开熔炉收取高价精炼锭'
        : smeltingNow
          ? '趁热「鼓风加炭」加速出锭，还能暴击双倍！'
          : '去精炼熔炉把 3 份基础矿炼成高价精炼锭！',
      sub: '精炼后的金锭售价高达原矿 2.8 倍，还能交付高额订单',
      cur: hasIngotsReady || smeltingNow ? 1 : 0,
      need: 2,
      action: 'panel-smelt',
      cta: '打开熔炉',
      target: 'forge',
      thumb: 'ingot-' + s.zone,
    };
  }
  if ((s.counts.fever || 0) < 1) {
    const ready = feverReady(s);
    return {
      step: 4,
      total: 6,
      title: ready ? '共振槽已满！立即引爆「矿脉狂热 2.5×」！' : '按 F 鼓劲加速或敲晶簇，蓄满共振槽引爆狂热',
      sub: '矿脉狂热期间全营地 2.5× 超频，四周还会天降黄金流星晶！',
      cur: Math.round(s.fever || 0),
      need: 100,
      action: ready ? 'trigger-fever' : 'boost-or-mine',
      cta: ready ? '🔥 引爆狂热' : '⚡ 鼓劲充能',
      target: null,
      thumb: 'crew-beacon',
    };
  }
  if (readyOrd > 0) {
    return {
      step: 5,
      total: 6,
      title: '有 ' + readyOrd + ' 笔悬赏订单已达成，快领金币与晶片！',
      sub: '战利晶片可用于锻造永久圣物或兑换酷炫奶蛙装束',
      cur: 1,
      need: 1,
      action: 'panel-orders',
      cta: '交付领奖',
      target: null,
      thumb: 'misc-shard',
    };
  }
  if (readyMile > 0) {
    return {
      step: 5,
      total: 6,
      title: '达成 ' + readyMile + ' 项开拓里程碑，领取永久收益加成！',
      sub: '每项里程碑永久叠加全局产出倍率，越玩越爽',
      cur: 1,
      need: 1,
      action: 'panel-milestones',
      cta: '领取加成',
      target: null,
      thumb: 'misc-gold',
    };
  }
  const n = s.cleared[s.zone];
  if (n < 3) {
    return {
      step: 5,
      total: 6,
      title: '前往古环遗迹击败「' + zones[s.zone].enemies[n] + '」(' + n + '/3)',
      sub: '首胜掉落大量金币与战利晶片，集齐 3 胜即可解锁新矿区',
      cur: n,
      need: 3,
      action: 'guide-portal',
      cta: '前往遗迹',
      target: 'portal',
      thumb: 'misc-portal',
    };
  }
  if (s.zone < 3) {
    return {
      step: 6,
      total: 6,
      title: '解锁第 ' + (s.zone + 2) + ' 矿区「' + zones[s.zone + 1].name + '」！',
      sub: '全新地貌天气、更值钱的矿石与精炼锭等着你开拓',
      cur: s.open,
      need: s.zone + 2,
      action: 'panel-regions',
      cta: '启程远行',
      target: 'travel',
      thumb: 'ore-' + ((s.zone + 1) * 3 + 2),
    };
  }
  return {
    step: 6,
    total: 6,
    title: '深境制霸！可开启「开拓传承」或挑战好友 PvP',
    sub: '传承保留圣物、装束与晶片，并永久叠加 +50% 全局产出',
    cur: 12,
    need: 12,
    action: 'panel-profile',
    cta: '查看传承',
    target: null,
    thumb: 'relic-prism',
  };
}

export function upgrade(s, k) {
  if (!skills[k] || s.skills[k] >= 12 || s.gold < price(s, k)) return false;
  s.gold -= price(s, k);
  s.skills[k]++;
  return true;
}

export function hireCrew(s, k) {
  if (!crews[k] || s.crews[k] >= crews[k].max || s.gold < crewPrice(s, k)) return false;
  s.gold -= crewPrice(s, k);
  s.crews[k]++;
  return true;
}

export function buyRelic(s, k) {
  if (!relics[k] || s.relics[k] >= relics[k].max || s.shards < relicPrice(s, k)) return false;
  s.shards -= relicPrice(s, k);
  s.relics[k]++;
  return true;
}

export function claimMilestone(s, id) {
  const m = milestones.find((item) => item.id === id);
  if (!m || s.claimed.includes(id) || !m.check(s)) return null;
  s.claimed.push(id);
  s.gold += m.gold;
  s.stats.totalGold += m.gold;
  s.shards += m.shards;
  return m;
}

export function unclaimedCount(s) {
  return milestones.filter((m) => !s.claimed.includes(m.id) && m.check(s)).length;
}

export function canPrestige(s) {
  return s.open >= 4 && s.cleared[3] >= 1;
}

export function prestige(s) {
  if (!canPrestige(s)) return false;
  const keep = {
    shards: s.shards + 6 + s.cleared[3] * 2,
    owned: [...s.owned],
    skin: s.skin,
    relics: { ...s.relics },
    claimed: [...s.claimed],
    charters: (s.charters || 0) + 1,
    counts: { ...s.counts },
    stats: { ...s.stats },
    ordersDone: s.ordersDone || 0,
    sound: s.sound,
    quality: s.quality,
  };
  const next = fresh(Date.now());
  Object.assign(s, next, keep);
  ensureOrders(s);
  return true;
}

export function sell(s, id) {
  const list = id === undefined ? Object.keys(s.bag) : [id];
  let g = 0;
  for (const i of list)
    if (s.bag[i]) {
      g += saleValue(+i, s.bag[i], s);
      delete s.bag[i];
    }
  s.gold += g;
  s.stats.totalGold += g;
  return g;
}

export function sellIngot(s, zoneIdx) {
  const list = zoneIdx === undefined ? Object.keys(s.ingots || {}) : [zoneIdx];
  let g = 0;
  for (const z of list)
    if (s.ingots?.[z]) {
      g += ingotValue(+z, s.ingots[z], s);
      delete s.ingots[z];
    }
  s.gold += g;
  s.stats.totalGold += g;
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
  s.place = null;
  return true;
}

export function enemyStats(s, index) {
  return { hp: 48 + s.zone * 32 + index * 13, attack: 8 + s.zone * 4 + index * 3 };
}
export const playerStats = (s) => ({
  hp: 80 + 12 * s.skills.armor,
  attack: 21 + 5 * s.skills.gun,
});

export function reward(s, index) {
  if (index < 0 || index > s.cleared[s.zone] || index > 2) return null;
  const first = index === s.cleared[s.zone],
    base = (s.zone + 1) * (index + 1);
  const coins = Math.round(base * (first ? 45 : 12) * globalMult(s)),
    shards = first ? base + 2 : 1;
  s.gold += coins;
  s.stats.totalGold += coins;
  s.shards += shards;
  s.xp += base * (first ? 18 : 4);
  if (first) s.cleared[s.zone]++;
  return { first, coins, shards };
}
