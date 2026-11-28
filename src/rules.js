import { freshCity, restoreCity, tickCity } from './cityRules.js';

export const ORE_PRICE_DIVISOR = 50; // Ore selling price reduced to 1/50th of original base value!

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

// 5th Secret Endgame Realm (kept separate from `zones` array length so all legacy 4-zone tests stay 100% compatible).
export const astralZone = {
  name: '星穹秘境',
  tag: '极光星海',
  level: 10,
  cost: 3600,
  wage: 420,
  ore: ['月华矿', '星穹晶', '创世棱石'],
  value: [280, 680, 1650],
  ingot: '星穹圣锭',
  ingotValue: 2550,
  enemies: ['星界巡逻官', '穹顶审判者', '星海霸主'],
  color: 0x26486b,
  stone: 0x3b4d78,
  gem: 0x62f5ff,
};

export const allZones = [...zones, astralZone];
export const getZone = (i) => allZones[i] || zones[0];

export const skills = {
  mine: { name: '矿脉勘探', desc: '每轮采矿多得 1 份矿石，提高野外敲晶收获', base: 45, icon: 'pick' },
  haul: { name: '搬运训练', desc: '每级提高 35% 搬砖工钱与水车奖金', base: 42, icon: 'brick' },
  speed: { name: '作业节奏', desc: '加快手动采矿、搬砖与熔炉冶炼速度', base: 75, icon: 'bolt' },
  gun: { name: '星轨狙击枪', desc: '每级增加 5 点基础伤害（奇观/传承可突破上限）', base: 65, icon: 'crosshair' },
  armor: { name: '巡林护甲', desc: '每级增加 12 点决斗生命上限', base: 55, icon: 'shield' },
};

export const crews = {
  miners: {
    name: '半自动采矿站',
    desc: '矿工蛙与矿机持续采矿装满矿车；主动收矿享暴击加成！Lv.3/6 外观进化',
    base: 60,
    growth: 1.56,
    max: 20,
    icon: 'pick',
  },
  haulers: {
    name: '水车砖场作坊',
    desc: '巡逻搬运蛙与水车持续积累工钱箱；主动领赏享奖金并触发水车超频！',
    base: 55,
    growth: 1.54,
    max: 20,
    icon: 'brick',
  },
  smelter: {
    name: '烈焰精炼熔炉',
    desc: '每级 +20% 矿石与金锭售价、加快冶炼，并在铁匠铺进化成双烟囱/晶核高炉！',
    base: 110,
    growth: 1.7,
    max: 16,
    icon: 'forge',
  },
  beacon: {
    name: '晶脉共振圣塔',
    desc: '广场中央巨塔！每级 +4% 稀有率、+22% 野外/流星收益，延长狂热 1.5 秒',
    base: 150,
    growth: 1.76,
    max: 14,
    icon: 'gem',
  },
};

export const relics = {
  prism: { name: '星辉棱镜', desc: '每级永久提升 25% 全局金币、矿石与金锭收益', base: 3, step: 2, max: 8, icon: 'gem' },
  boots: { name: '巡林疾风靴', desc: '每级移动速度 +12%，主动鼓劲/鼓风效率 +30%', base: 2, step: 2, max: 6, icon: 'bolt' },
  scope: { name: '金瞳瞄准镜', desc: '每级决斗精准伤害 +15%，野外双倍暴击率 +12%', base: 3, step: 2, max: 6, icon: 'crosshair' },
  magnet: { name: '聚财罗盘', desc: '每级订单、远征与流星奖励 +25%，离线收益 +2 小时', base: 3, step: 3, max: 6, icon: 'compass' },
  foundry: { name: '炽心风箱', desc: '每级熔炉鼓风双倍暴击率 +10%，精炼速度 +15%', base: 4, step: 3, max: 5, icon: 'forge' },
  crest: { name: '裂隙战徽', desc: '每级无尽裂隙与守门人战力 +18%，裂隙掉落翻倍概率 +15%', base: 5, step: 4, max: 5, icon: 'shield' },
};

// 4 Monumental 3D Camp Wonders built in 3 visible construction stages (Foundation -> Frame -> Monument!).
export const wonders = {
  grandmill: {
    name: '黄金水力巨磨',
    desc: '河畔双层黄金巨磨！竣工后水车超频翻倍、工钱箱容量 ×2、全营地金币收益 +60%',
    stages: [
      { gold: 320, ingotZone: 0, ingots: 2, shards: 2, label: '一期：河岸石基' },
      { gold: 980, ingotZone: 1, ingots: 3, shards: 4, label: '二期：黄金齿盘' },
      { gold: 2400, ingotZone: 2, ingots: 3, shards: 6, label: '三期：巨磨竣工' },
    ],
  },
  sunforge: {
    name: '太阳神铸造坛',
    desc: '炽热金环圣坛！竣工后精炼锭售价 +55%、甜区鼓风必双倍且技能上限突破至 Lv.20',
    stages: [
      { gold: 480, ingotZone: 0, ingots: 3, shards: 3, label: '一期：黑曜基坛' },
      { gold: 1450, ingotZone: 1, ingots: 4, shards: 5, label: '二期：熔金导槽' },
      { gold: 3200, ingotZone: 2, ingots: 4, shards: 8, label: '三期：烈日圣火' },
    ],
  },
  observatory: {
    name: '星轨天文台',
    desc: '山坡黄铜星象穹顶！竣工后流星降落频率翻倍、每颗流星必掉双倍晶片与星辉点数',
    stages: [
      { gold: 750, ingotZone: 1, ingots: 2, shards: 4, label: '一期：观星石台' },
      { gold: 2100, ingotZone: 2, ingots: 3, shards: 7, label: '二期：黄铜星仪' },
      { gold: 4800, ingotZone: 3, ingots: 3, shards: 10, label: '三期：星穹观测' },
    ],
  },
  sanctum: {
    name: '翡翠蛙王圣殿',
    desc: '营地终极奇观！竣工后全局收益直接 ×2.0、决斗全属性 +35%、解锁全奇观星辉共鸣',
    stages: [
      { gold: 1800, ingotZone: 2, ingots: 3, shards: 6, label: '一期：翡翠廊柱' },
      { gold: 4500, ingotZone: 3, ingots: 4, shards: 10, label: '二期：黄金穹顶' },
      { gold: 9500, ingotZone: 4, ingots: 3, shards: 16, label: '三期：圣殿落成' },
    ],
  },
};

// 8-Node Astral Constellation Skill Tree (spent with Starlight earned from Prestige, Rift Bosses, and Wonders).
export const constellations = {
  pioneer: {
    name: '拓荒先驱',
    desc: '每次传承开局自带 500 金币 + 1 级采矿站与砖场，告别慢热！',
    cost: 1,
    max: 3,
    icon: 'camp',
  },
  ember: {
    name: '永燃余烬',
    desc: '每级延长狂热 5 秒，且狂热期间每轮作业额外赠送 1 份稀有矿',
    cost: 1,
    max: 4,
    icon: 'bolt',
  },
  twinflow: {
    name: '双生熔流',
    desc: '每级熔炉出锭时有 +20% 概率额外免费复制 1 块精炼锭',
    cost: 2,
    max: 4,
    icon: 'forge',
  },
  hoard: {
    name: '黄金仓储',
    desc: '每级营地矿车/工钱箱容量 +50%，主动收菜暴击加成额外 +15%',
    cost: 2,
    max: 4,
    icon: 'bag',
  },
  meteorpact: {
    name: '流星契约',
    desc: '引爆狂热时召唤彩虹流星奖励翻倍，并立刻附赠 +2 战利晶片',
    cost: 2,
    max: 3,
    icon: 'gem',
  },
  riftblade: {
    name: '星轨超载',
    desc: '每级决斗与无尽裂隙伤害 +25%、精准暴击伤害再 +25%',
    cost: 2,
    max: 5,
    icon: 'crosshair',
  },
  scoutfleet: {
    name: '远征舰队',
    desc: '每级远征耗时缩短 18%，远征带回奇珍概率翻倍且奖励 +40%',
    cost: 3,
    max: 4,
    icon: 'compass',
  },
  eternity: {
    name: '永恒传承',
    desc: '每建成 1 座竣工奇观，全局最终倍率额外再叠加 +35%（指数滚雪球！）',
    cost: 4,
    max: 4,
    icon: 'flag',
  },
};

// 3 Timed Frog Scout Expedition Routes (adds strategic mid/late-game loop!).
export const expeditions = {
  crystalRun: {
    name: '深谷晶脉巡探',
    desc: '派奶蛙斥候深入隐秘晶洞，带回大量当前矿区稀有矿、勘探点与奇珍',
    seconds: 90,
    minLevel: 2,
    goldMult: 3.5,
    oreCount: 6,
    shards: 2,
    curioChance: 0.35,
    thumb: 'ore-1',
  },
  ruinDig: {
    name: '古环遗迹考古',
    desc: '深入古代石环搜寻失落晶片、精炼金锭与传说级蛙境奇珍',
    seconds: 210,
    minLevel: 4,
    goldMult: 7.5,
    oreCount: 4,
    ingots: 2,
    shards: 5,
    curioChance: 0.65,
    thumb: 'misc-portal',
  },
  astralVoyage: {
    name: '星海裂隙远航',
    desc: '高回报史诗远征！满载星辉点数、巨额金币、高阶精炼锭与极高奇珍掉率',
    seconds: 420,
    minLevel: 7,
    goldMult: 16,
    oreCount: 10,
    ingots: 4,
    shards: 11,
    starlight: 1,
    curioChance: 0.9,
    thumb: 'relic-magnet',
  },
};

// 8 Collectible Rare Curios (discovered via Expeditions, Meteors, & Rift Bosses -> permanent Codex multiplier!).
export const curios = [
  { id: 'curio-seal', name: '古蛙金印', desc: '刻有初代巡林矿工徽记的纯金印章，全产出 +6%', bonus: 0.06 },
  { id: 'curio-watch', name: '月光怀表', desc: '指针永不疲倦的银质怀表，全产出 +6%', bonus: 0.06 },
  { id: 'curio-core', name: '熔岩之心', desc: '跳动着温暖火光的赤岩矿核，全产出 +7%', bonus: 0.07 },
  { id: 'curio-pinecone', name: '彩虹松果', desc: '露湾古树百年一结的七彩松果，全产出 +7%', bonus: 0.07 },
  { id: 'curio-lamp', name: '翡翠矿灯', desc: '能照见隐秘星脉的古老矿工提灯，全产出 +8%', bonus: 0.08 },
  { id: 'curio-lens', name: '星轨镜片', desc: '古代狙击手打磨的紫晶瞄准镜片，全产出 +8%', bonus: 0.08 },
  { id: 'curio-crown', name: '冰霜王冠', desc: '霜辉高地冰川深处冻结的微型王冠，全产出 +10%', bonus: 0.1 },
  { id: 'curio-prism', name: '创世星核', desc: '蕴含星穹秘境本源之力的绝世奇珍，全产出 +12%', bonus: 0.12 },
];

export const milestones = [
  { id: 'first-forage', name: '第一镐晶石', desc: '在野外敲碎 3 处发光晶簇或宝箱', bonus: 0.08, gold: 55, shards: 1, check: (s) => (s.counts.forage || 0) >= 3, progress: (s) => [Math.min(3, s.counts.forage || 0), 3] },
  { id: 'first-crew', name: '营地破土动工', desc: '建造任意 1 座半自动营地设施', bonus: 0.1, gold: 85, shards: 1, check: (s) => totalCrews(s) >= 1, progress: (s) => [Math.min(1, totalCrews(s)), 1] },
  { id: 'first-smelt', name: '真金不怕火炼', desc: '在精炼熔炉成功炼出 2 块精炼锭', bonus: 0.1, gold: 110, shards: 2, check: (s) => (s.counts.smelt || 0) >= 2, progress: (s) => [Math.min(2, s.counts.smelt || 0), 2] },
  { id: 'orders-3', name: '金牌供货商', desc: '完成 3 笔悬赏委托订单', bonus: 0.12, gold: 160, shards: 2, check: (s) => (s.ordersDone || 0) >= 3, progress: (s) => [Math.min(3, s.ordersDone || 0), 3] },
  { id: 'fever-2', name: '矿脉共振', desc: '引爆 2 次「矿脉狂热」黄金时刻', bonus: 0.12, gold: 190, shards: 2, check: (s) => (s.counts.fever || 0) >= 2, progress: (s) => [Math.min(2, s.counts.fever || 0), 2] },
  { id: 'zone-1-clear', name: '露湾守护者', desc: '击败露湾营地全部 3 名守门人', bonus: 0.15, gold: 260, shards: 3, check: (s) => s.cleared[0] >= 3, progress: (s) => [s.cleared[0], 3] },
  { id: 'expedition-2', name: '山野探险家', desc: '完成 2 次奶蛙远征派遣', bonus: 0.14, gold: 320, shards: 3, check: (s) => (s.counts.expedition || 0) >= 2, progress: (s) => [Math.min(2, s.counts.expedition || 0), 2] },
  { id: 'wonder-1', name: '奇观奠基者', desc: '完成任意 1 座营地奇观的最终竣工', bonus: 0.18, gold: 650, shards: 5, check: (s) => completedWonders(s) >= 1, progress: (s) => [Math.min(1, completedWonders(s)), 1] },
  { id: 'rift-5', name: '裂隙破晓者', desc: '在无尽裂隙突破第 5 层领主', bonus: 0.18, gold: 800, shards: 6, check: (s) => (s.rift?.best || 0) >= 5, progress: (s) => [Math.min(5, s.rift?.best || 0), 5] },
  { id: 'crew-15', name: '机械帝国', desc: '营地设施总等级达到 15 级', bonus: 0.16, gold: 950, shards: 5, check: (s) => totalCrews(s) >= 15, progress: (s) => [Math.min(15, totalCrews(s)), 15] },
  { id: 'wealth-10000', name: '万金矿业', desc: '累计赚取 10,000 金币', bonus: 0.18, gold: 1200, shards: 6, check: (s) => (s.stats?.totalGold || 0) >= 10000, progress: (s) => [Math.min(10000, Math.floor(s.stats?.totalGold || 0)), 10000] },
  { id: 'all-guardians', name: '蛙境传奇', desc: '击败前四大矿区全部 12 名守门人', bonus: 0.25, gold: 2200, shards: 10, check: (s) => s.cleared.reduce((a, b) => a + b, 0) >= 12, progress: (s) => [s.cleared.reduce((a, b) => a + b, 0), 12] },
  { id: 'astral-clear', name: '星海征服者', desc: '解锁并击败星穹秘境全部 3 名终极守门人', bonus: 0.35, gold: 6000, shards: 18, check: (s) => (s.astral?.cleared || 0) >= 3, progress: (s) => [s.astral?.cleared || 0, 3] },
  { id: 'rift-15', name: '无尽主宰', desc: '无尽裂隙突破第 15 层', bonus: 0.35, gold: 8000, shards: 20, check: (s) => (s.rift?.best || 0) >= 15, progress: (s) => [Math.min(15, s.rift?.best || 0), 15] },
  { id: 'wonder-all', name: '四大奇观缔造者', desc: '建成全部 4 座营地奇观巨构', bonus: 0.5, gold: 15000, shards: 30, check: (s) => completedWonders(s) >= 4, progress: (s) => [completedWonders(s), 4] },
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
export const skillCap = (s) => 12 + ((s.wonders?.sunforge || 0) >= 3 ? 8 : 0) + Math.min(5, s.charters || 0);
export const price = (s, k) => Math.ceil(skills[k].base * 1.62 ** s.skills[k]);
export const crewPrice = (s, k) => Math.ceil(crews[k].base * crews[k].growth ** (s.crews?.[k] || 0));
export const relicPrice = (s, k) => relics[k].base + (s.relics?.[k] || 0) * relics[k].step;
export const constellationCost = (s, k) => constellations[k].cost * ((s.constellations?.[k] || 0) + 1);
export const totalCrews = (s) => Object.values(s.crews || {}).reduce((a, b) => a + (Number(b) || 0), 0);
export const completedWonders = (s) => Object.values(s.wonders || {}).filter((lv) => lv >= 3).length;

export const milestoneMult = (s) => {
  const claimed = s.claimed || [];
  let m = 1;
  for (const item of milestones) if (claimed.includes(item.id)) m += item.bonus;
  return m;
};

export const codexMult = (s) => {
  const discOres = (s.codex?.ores || []).length;
  const discIngots = (s.codex?.ingots || []).length;
  const discCurios = (s.codex?.curios || []);
  let m = 1 + discOres * 0.03 + discIngots * 0.05;
  for (const cid of discCurios) {
    const c = curios.find((x) => x.id === cid);
    if (c) m += c.bonus;
  }
  return m;
};

export const wonderMult = (s) => {
  let m = 1;
  if ((s.wonders?.sanctum || 0) >= 3) m *= 2.0;
  const eternity = s.constellations?.eternity || 0;
  if (eternity > 0) m *= 1 + 0.35 * eternity * completedWonders(s);
  return m;
};

export const riftMult = (s) => 1 + 0.04 * (s.rift?.best || 0);

export const globalMult = (s) =>
  milestoneMult(s) *
  codexMult(s) *
  wonderMult(s) *
  riftMult(s) *
  (1 + 0.25 * (s.relics?.prism || 0)) *
  (1 + 0.5 * (s.charters || 0));

export const feverActive = (s) => (s.feverTime || 0) > 0;
export const feverReady = (s) => !feverActive(s) && (s.fever || 0) >= 100;
export const feverDuration = (s) => 16 + 1.5 * (s.crews?.beacon || 0) + 5 * (s.constellations?.ember || 0);
export const offlineCap = (s) => 14400 + 7200 * (s.relics?.magnet || 0);

export const duration = (s) =>
  Math.max(1.8, (s.job === 'haul' ? 5.5 : 6.5) / (1 + 0.13 * s.skills.speed));
export const smeltDuration = (s) =>
  Math.max(2.0, 8.5 / (1 + 0.16 * (s.crews?.smelter || 0) + 0.08 * s.skills.speed + 0.15 * (s.relics?.foundry || 0)));

export const mineHopperCap = (s) => {
  if (!s.crews?.miners) return 0;
  return Math.round((6 + s.crews.miners * 4) * (1 + 0.5 * (s.constellations?.hoard || 0)));
};
export const haulHopperCap = (s) => {
  if (!s.crews?.haulers) return 0;
  const millBonus = (s.wonders?.grandmill || 0) >= 3 ? 2 : 1;
  return Math.round(wage(s) * (5 + s.crews.haulers * 3) * millBonus * (1 + 0.5 * (s.constellations?.hoard || 0)));
};

export const wage = (s) => {
  const millBonus = (s.wonders?.grandmill || 0) >= 3 ? 1.6 : 1;
  return Math.round(getZone(s.zone).wage * (1 + 0.35 * s.skills.haul) * millBonus * globalMult(s));
};
export const bagTotal = (s) => Object.values(s.bag).reduce((a, b) => a + b, 0);
export const ingotTotal = (s) => Object.values(s.ingots || {}).reduce((a, b) => a + b, 0);

export const saleUnit = (id, s = null) => {
  const base = getZone(Math.floor(id / 3)).value[id % 3] / ORE_PRICE_DIVISOR;
  if (!s) return base;
  const smelter = 1 + 0.2 * (s.crews?.smelter || 0);
  const hot = s.hotOre === id ? 1.45 : 1;
  return base * smelter * hot * globalMult(s);
};

export const saleValue = (id, n, s = null) => {
  if (n <= 0) return 0;
  const raw = saleUnit(id, s) * n;
  return Math.max(1, Math.round(raw));
};

export const ingotValue = (zoneIdx, n, s = null) => {
  const base = getZone(zoneIdx).ingotValue * n;
  if (!s) return base;
  const smelter = 1 + 0.2 * (s.crews?.smelter || 0);
  const sunBonus = (s.wonders?.sunforge || 0) >= 3 ? 1.55 : 1;
  const hot = s.hotIngot === zoneIdx ? 1.45 : 1;
  return Math.round(base * smelter * sunBonus * hot * globalMult(s));
};

export const saleTotal = (s) => {
  const ores = Object.entries(s.bag).reduce((v, [id, n]) => v + saleValue(+id, n, s), 0);
  const bars = Object.entries(s.ingots || {}).reduce((v, [z, n]) => v + ingotValue(+z, n, s), 0);
  return ores + bars;
};

export const gate = (s, i) => {
  if (i === 0) return true;
  if (i === 4) {
    return (
      (s.cleared[3] >= 3 || (s.charters || 0) >= 1) &&
      level(s) >= astralZone.level &&
      s.gold >= astralZone.cost
    );
  }
  return s.cleared[i - 1] >= 3 && level(s) >= zones[i].level && s.gold >= zones[i].cost;
};

export function discoverOre(s, oreId) {
  if (!s.codex) s.codex = { ores: [], ingots: [], curios: [] };
  if (oreId >= 0 && oreId < 15 && !s.codex.ores.includes(oreId)) {
    s.codex.ores.push(oreId);
    return true;
  }
  return false;
}

export function discoverIngot(s, zIdx) {
  if (!s.codex) s.codex = { ores: [], ingots: [], curios: [] };
  if (zIdx >= 0 && zIdx < 5 && !s.codex.ingots.includes(zIdx)) {
    s.codex.ingots.push(zIdx);
    return true;
  }
  return false;
}

export function grantRandomCurio(s, rng = Math.random) {
  if (!s.codex) s.codex = { ores: [], ingots: [], curios: [] };
  const missing = curios.filter((c) => !s.codex.curios.includes(c.id));
  if (!missing.length) return null;
  const pick = missing[Math.floor(rng() * missing.length)];
  s.codex.curios.push(pick.id);
  return pick;
}

export function makeOrder(s, slot = 0, rng = Math.random) {
  const z = getZone(s.zone);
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
    starlight: 0,
    survey: 0,
    xp: 0,
    zone: 0,
    open: 1,
    cleared: [0, 0, 0, 0],
    astral: { open: false, cleared: 0 },
    skills: { mine: 0, haul: 0, speed: 0, gun: 0, armor: 0 },
    crews: { miners: 0, haulers: 0, smelter: 0, beacon: 0 },
    relics: { prism: 0, boots: 0, scope: 0, magnet: 0, foundry: 0, crest: 0 },
    wonders: { grandmill: 0, sunforge: 0, observatory: 0, sanctum: 0 },
    constellations: { pioneer: 0, ember: 0, twinflow: 0, hoard: 0, meteorpact: 0, riftblade: 0, scoutfleet: 0, eternity: 0 },
    rift: { best: 0, total: 0 },
    expedition: null, // { id, zone, startedAt, duration, elapsed }
    codex: { ores: [], ingots: [], curios: [] },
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
    counts: { mine: 0, haul: 0, pvp: 0, forage: 0, fever: 0, smelt: 0, harvest: 0, meteor: 0, expedition: 0 },
    stats: { totalGold: 60, totalOres: 0 },
    rail: { funded: 0, built: false },
    cityMode: 'camp', // 'camp' | 'city' | 'home' | 'tea' | 'pcshop' | 'bank' | 'hospital' | 'arcade'
    city: freshCity(),
    mobileStick: 'auto', // 'auto' | 'on' | 'off'
    floatPops: true, // toggle overhead loot/coin acquisition popups
    sound: true,
  };
}

const num = (x, max = 1e13) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
const flt = (x, max = 1e6) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Number(x))) : 0);

function restorePlace(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.z)) return null;
  const area = ['cave', 'city', 'home', 'tea', 'pcshop', 'bank', 'hospital', 'arcade'].includes(raw.area)
    ? raw.area
    : 'field';
  return {
    zone: num(raw.zone, 4),
    area,
    x: Math.max(-130, Math.min(130, Number(raw.x))),
    z: Math.max(-120, Math.min(120, Number(raw.z))),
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
  for (const k of ['gold', 'shards', 'starlight', 'xp']) s[k] = num(raw[k]);
  s.survey = num(raw.survey, 6);
  s.open = Math.max(1, num(raw.open, 4));
  s.astral = { open: raw.astral?.open === true, cleared: num(raw.astral?.cleared, 3) };
  const maxZone = s.astral.open ? 4 : s.open - 1;
  s.zone = num(raw.zone, maxZone);
  s.cleared = s.cleared.map((_, i) => num(raw.cleared?.[i], 3));
  for (const k of Object.keys(skills)) s.skills[k] = num(raw.skills?.[k], 25);
  for (const k of Object.keys(crews)) s.crews[k] = num(raw.crews?.[k], crews[k].max);
  for (const k of Object.keys(relics)) s.relics[k] = num(raw.relics?.[k], relics[k].max);
  for (const k of Object.keys(wonders)) s.wonders[k] = num(raw.wonders?.[k], 3);
  for (const k of Object.keys(constellations)) s.constellations[k] = num(raw.constellations?.[k], constellations[k].max);
  s.rift = { best: num(raw.rift?.best, 999), total: num(raw.rift?.total, 9999) };
  if (raw.expedition && expeditions[raw.expedition.id]) {
    s.expedition = {
      id: raw.expedition.id,
      zone: num(raw.expedition.zone, 4),
      duration: Math.max(10, flt(raw.expedition.duration, 3600)),
      elapsed: flt(raw.expedition.elapsed, 3600),
    };
  }
  s.codex = {
    ores: Array.isArray(raw.codex?.ores)
      ? [...new Set(raw.codex.ores.filter((v) => Number.isInteger(v) && v >= 0 && v < 15))]
      : [],
    ingots: Array.isArray(raw.codex?.ingots)
      ? [...new Set(raw.codex.ingots.filter((v) => Number.isInteger(v) && v >= 0 && v < 5))]
      : [],
    curios: Array.isArray(raw.codex?.curios)
      ? [...new Set(raw.codex.curios.filter((id) => curios.some((c) => c.id === id)))]
      : [],
  };
  s.crewProg = {
    mine: flt(raw.crewProg?.mine, 20),
    haul: flt(raw.crewProg?.haul, 20),
    smelt: flt(raw.crewProg?.smelt, 20),
  };
  s.hoppers = {
    mine: num(raw.hoppers?.mine, 9999),
    haul: num(raw.hoppers?.haul, 1e9),
  };
  s.overclock = flt(raw.overclock, 90);
  s.smelt = {
    zone: num(raw.smelt?.zone, 4),
    queue: num(raw.smelt?.queue, 999),
    progress: flt(raw.smelt?.progress, 60),
    ready: num(raw.smelt?.ready, 999),
    heat: Math.max(0, Math.min(1, Number(raw.smelt?.heat) || 0.5)),
  };
  for (let i = 0; i < 15; i++) if (num(raw.bag?.[i])) s.bag[i] = num(raw.bag[i]);
  for (let i = 0; i < 5; i++) if (num(raw.ingots?.[i])) s.ingots[i] = num(raw.ingots[i]);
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
  s.feverTime = flt(raw.feverTime, 90);
  s.hotOre = Number.isInteger(raw.hotOre) && raw.hotOre >= 0 && raw.hotOre < 15 ? raw.hotOre : -1;
  s.hotIngot = Number.isInteger(raw.hotIngot) && raw.hotIngot >= 0 && raw.hotIngot < 5 ? raw.hotIngot : -1;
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
        oreId: num(o.oreId, 14),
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
  s.rail = {
    funded: num(raw.rail?.funded, 100_000_000),
    built: raw.rail?.built === true || num(raw.rail?.funded, 100_000_000) >= 100_000_000,
  };
  const validModes = ['city', 'home', 'tea', 'pcshop', 'bank', 'hospital', 'arcade'];
  s.cityMode = validModes.includes(raw.cityMode) && s.rail.built ? raw.cityMode : 'camp';
  s.city = restoreCity(raw.city);
  s.mobileStick = ['auto', 'on', 'off'].includes(raw.mobileStick) ? raw.mobileStick : 'auto';
  s.floatPops = raw.floatPops !== false;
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
  if ((s.constellations?.meteorpact || 0) > 0) {
    s.shards += 2 * s.constellations.meteorpact;
  }
  return true;
}

function rollOreTier(s, rng) {
  const rareBonus = 0.04 * (s.crews?.beacon || 0) + (feverActive(s) ? 0.07 : 0);
  const r = rng();
  if (r < Math.min(0.48, 0.07 + rareBonus)) return 2;
  if (r < Math.min(0.78, 0.32 + rareBonus * 1.4)) return 1;
  return 0;
}

export function work(s, seconds, rng = Math.random) {
  const out = { coins: 0, items: 0, rare: 0, cycles: 0, last: null, smelted: 0, expReady: false, feverEnded: false };
  const dt = Math.min(offlineCap(s), Math.max(0, seconds));
  const wasFever = feverActive(s);
  if (wasFever) {
    s.feverTime = Math.max(0, s.feverTime - dt);
    if (s.feverTime <= 0) out.feverEnded = true;
  }
  if ((s.overclock || 0) > 0) s.overclock = Math.max(0, s.overclock - dt);

  // Advance active Frog Scout Expedition!
  if (s.expedition && dt > 0) {
    const expSpeed = (wasFever ? 1.8 : 1) * (1 + 0.06 * (s.crews?.beacon || 0));
    const before = s.expedition.elapsed < s.expedition.duration;
    s.expedition.elapsed = Math.min(s.expedition.duration, s.expedition.elapsed + dt * expSpeed);
    if (before && s.expedition.elapsed >= s.expedition.duration) out.expReady = true;
  }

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
        discoverOre(s, id);
        out.items += qty;
        out.last = id;
        if (tier === 2) out.rare += qty;
        if (wasFever && (s.constellations?.ember || 0) > 0) {
          const rid = s.zone * 3 + 2;
          s.bag[rid] = (s.bag[rid] || 0) + s.constellations.ember;
          discoverOre(s, rid);
        }
        if (s.counts.mine % 3 === 0) s.survey = Math.min(6, s.survey + 1);
      }
    }
    out.cycles = n;
  }

  // Semi-automatic camp stations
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
        discoverOre(s, id);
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

  // Smelter queue runs continuously
  if (s.smelt && s.smelt.queue > 0 && dt > 0) {
    const smeltSpeed = (wasFever ? 2.2 : 1) * (0.85 + (s.smelt.heat || 0.5) * 0.7);
    s.smelt.progress += dt * smeltSpeed;
    const d = smeltDuration(s);
    const done = Math.min(s.smelt.queue, Math.floor(s.smelt.progress / d));
    if (done > 0) {
      s.smelt.progress -= done * d;
      s.smelt.queue -= done;
      let extra = 0;
      const twinChance = 0.2 * (s.constellations?.twinflow || 0);
      if (twinChance > 0) for (let i = 0; i < done; i++) if (rng() < twinChance) extra++;
      s.smelt.ready += done + extra;
      out.smelted += done + extra;
      if (s.smelt.queue === 0) s.smelt.progress = 0;
    }
  }

  const smelter = s.crews?.smelter || 0;
  if (smelter > 0 && dt > 0) {
    const smeltGps = getZone(s.zone).value[0] * smelter * 0.16 * globalMult(s) * crewSpeed;
    s.crewProg.smelt += dt * smeltGps;
    const earned = Math.floor(s.crewProg.smelt);
    if (earned > 0) {
      s.crewProg.smelt -= earned;
      s.gold += earned;
      s.stats.totalGold += earned;
      out.coins += earned;
    }
  }

  const cityTick = tickCity(s, dt);
  out.cityInterest = cityTick.interest;
  out.deliveryExpired = cityTick.deliveryExpired;

  return out;
}

export function collectMineHopper(s, rng = Math.random) {
  const pulls = s.hoppers?.mine || 0;
  if (pulls <= 0) return null;
  s.hoppers.mine = 0;
  s.counts.harvest = (s.counts.harvest || 0) + 1;
  let items = 0,
    rare = 0,
    last = s.zone * 3;
  const batch = Math.min(pulls, 40);
  const bonus = 1.35 + 0.15 * (s.constellations?.hoard || 0);
  const scale = (pulls / batch) * bonus;
  for (let i = 0; i < batch; i++) {
    const tier = rollOreTier(s, rng);
    const id = s.zone * 3 + tier;
    const qty = Math.max(1, Math.round((1 + s.skills.mine * 0.5) * globalMult(s) * scale));
    s.bag[id] = (s.bag[id] || 0) + qty;
    s.stats.totalOres += qty;
    discoverOre(s, id);
    items += qty;
    last = id;
    if (tier === 2) rare += qty;
  }
  const xp = Math.max(4, Math.round(pulls * (2 + s.zone)));
  s.xp += xp;
  addFever(s, Math.min(28, 8 + pulls * 1.5));
  return { items, rare, last, xp };
}

export function collectHaulHopper(s) {
  const raw = s.hoppers?.haul || 0;
  if (raw <= 0) return null;
  s.hoppers.haul = 0;
  s.counts.harvest = (s.counts.harvest || 0) + 1;
  const bonus = 1.3 + 0.15 * (s.constellations?.hoard || 0);
  const coins = Math.round(raw * bonus);
  s.gold += coins;
  s.stats.totalGold += coins;
  s.xp += Math.max(4, Math.round(coins / Math.max(12, wage(s))));
  const ocDur = (s.wonders?.grandmill || 0) >= 3 ? 36 : 18;
  s.overclock = Math.max(s.overclock || 0, ocDur);
  addFever(s, 18);
  return { coins, overclock: s.overclock };
}

export function queueSmelt(s, count = 1, targetZone = null) {
  const z = targetZone !== null ? targetZone : s.zone;
  const oreId = z * 3;
  const have = s.bag[oreId] || 0;
  const maxBatches = Math.floor(have / 3);
  const actual = Math.min(count, maxBatches);
  if (actual <= 0) return 0;
  if (s.smelt.queue > 0 && s.smelt.zone !== z) return 0;
  if ((s.smelt.ready || 0) > 0 && s.smelt.zone !== z) collectIngots(s);
  s.bag[oreId] -= actual * 3;
  if (s.bag[oreId] <= 0) delete s.bag[oreId];
  s.smelt.zone = z;
  s.smelt.queue += actual;
  return actual;
}

export function stokeSmelter(s, quality = 0.8, rng = Math.random) {
  if (!s.smelt || s.smelt.queue <= 0) return null;
  const boot = 1 + 0.3 * (s.relics?.boots || 0);
  const sunDone = (s.wonders?.sunforge || 0) >= 3;
  const sweet = quality >= (sunDone ? 0.62 : 0.72);
  const push = (sweet ? 2.85 : 1.15) * boot;
  s.smelt.progress += push;
  const d = smeltDuration(s);
  let forged = 0,
    bonus = 0;
  const doubleChance = sunDone ? 1.0 : Math.min(0.95, 0.3 + 0.05 * (s.crews?.smelter || 0) + 0.1 * (s.relics?.foundry || 0));
  while (s.smelt.queue > 0 && s.smelt.progress >= d) {
    s.smelt.progress -= d;
    s.smelt.queue--;
    forged++;
    if (sweet && rng() < doubleChance) bonus++;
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
  const newlyFound = discoverIngot(s, z);
  s.xp += ready * (10 + z * 8);
  addFever(s, Math.min(25, ready * 8));
  return { zone: z, count: ready, name: getZone(z).ingot, newlyFound };
}

// Camp Wonder multi-stage construction
export function canBuildWonder(s, id) {
  const w = wonders[id];
  if (!w) return false;
  const cur = s.wonders?.[id] || 0;
  if (cur >= 3) return false;
  const req = w.stages[cur];
  return (
    s.gold >= req.gold &&
    (s.ingots?.[req.ingotZone] || 0) >= req.ingots &&
    s.shards >= req.shards
  );
}

export function buildWonder(s, id) {
  if (!canBuildWonder(s, id)) return null;
  const w = wonders[id];
  const cur = s.wonders[id] || 0;
  const req = w.stages[cur];
  s.gold -= req.gold;
  s.ingots[req.ingotZone] -= req.ingots;
  if (s.ingots[req.ingotZone] <= 0) delete s.ingots[req.ingotZone];
  s.shards -= req.shards;
  s.wonders[id] = cur + 1;
  s.xp += 60 * (cur + 1);
  let starlight = 0;
  if (s.wonders[id] >= 3) {
    starlight = 2;
    s.starlight = (s.starlight || 0) + starlight;
  }
  return { stage: s.wonders[id], completed: s.wonders[id] >= 3, starlight, name: w.name };
}

// Timed Frog Scout Expeditions
export function startExpedition(s, id) {
  const e = expeditions[id];
  if (!e || s.expedition || level(s) < e.minLevel) return false;
  const speed = 1 - Math.min(0.6, 0.18 * (s.constellations?.scoutfleet || 0));
  s.expedition = {
    id,
    zone: s.zone,
    duration: Math.max(20, Math.round(e.seconds * speed)),
    elapsed: 0,
  };
  return true;
}

export function claimExpedition(s, rng = Math.random) {
  if (!s.expedition || s.expedition.elapsed < s.expedition.duration) return null;
  const e = expeditions[s.expedition.id];
  const zIdx = s.expedition.zone;
  const z = getZone(zIdx);
  s.expedition = null;
  const fleetBonus = 1 + 0.4 * (s.constellations?.scoutfleet || 0);
  const magnet = 1 + 0.25 * (s.relics?.magnet || 0);
  const factor = fleetBonus * magnet * globalMult(s);

  const coins = Math.round(z.wage * e.goldMult * factor);
  const shards = Math.max(1, Math.round(e.shards * fleetBonus * magnet));
  const oreId = zIdx * 3 + (rng() < 0.45 ? 2 : 1);
  const oreQty = Math.max(1, Math.round(e.oreCount * factor * 0.6));
  const ingotQty = e.ingots ? Math.max(1, Math.round(e.ingots * fleetBonus)) : 0;
  const starlight = e.starlight || 0;

  s.gold += coins;
  s.stats.totalGold += coins;
  s.shards += shards;
  s.starlight = (s.starlight || 0) + starlight;
  s.bag[oreId] = (s.bag[oreId] || 0) + oreQty;
  s.stats.totalOres += oreQty;
  discoverOre(s, oreId);
  if (ingotQty > 0) {
    s.ingots[zIdx] = (s.ingots[zIdx] || 0) + ingotQty;
    discoverIngot(s, zIdx);
  }
  s.survey = Math.min(6, s.survey + 1);
  s.xp += Math.round(45 + zIdx * 28);
  s.counts.expedition = (s.counts.expedition || 0) + 1;

  const curioChance = Math.min(0.98, e.curioChance * (1 + 0.5 * (s.constellations?.scoutfleet || 0)));
  const curio = rng() < curioChance ? grantRandomCurio(s, rng) : null;
  return { name: e.name, coins, shards, oreId, oreQty, ingotQty, ingotName: z.ingot, starlight, curio };
}

// Endless Rift scaling enemies & rewards
export function riftEnemyStats(s, floor) {
  const f = Math.max(1, floor);
  const boss = f % 5 === 0;
  return {
    floor: f,
    boss,
    name: (boss ? '裂隙领主 · ' : '裂隙守卫 · ') + '第 ' + f + ' 层',
    hp: Math.round((85 + f * 34 + f * f * 2.2) * (boss ? 1.45 : 1)),
    attack: Math.round((12 + f * 3.8 + f * f * 0.14) * (boss ? 1.25 : 1)),
  };
}

export function riftReward(s, floor, rng = Math.random) {
  const f = Math.max(1, floor);
  const boss = f % 5 === 0;
  const first = f > (s.rift?.best || 0);
  if (first) s.rift.best = f;
  s.rift.total = (s.rift.total || 0) + 1;
  const dbl = rng() < 0.15 * (s.relics?.crest || 0) ? 2 : 1;
  const coins = Math.round((95 + f * 65 + f * f * 5) * (boss ? 2.1 : 1) * (first ? 1.6 : 0.7) * globalMult(s) * dbl);
  const shards = Math.max(1, Math.round((2 + Math.floor(f * 0.6)) * (boss ? 2 : 1) * (first ? 1.5 : 0.75) * dbl));
  const starlight = boss && first ? Math.max(1, Math.floor(f / 5)) : 0;
  s.gold += coins;
  s.stats.totalGold += coins;
  s.shards += shards;
  s.starlight = (s.starlight || 0) + starlight;
  s.xp += Math.round((30 + f * 18) * (boss ? 2 : 1));
  const curio = boss && first && rng() < 0.65 ? grantRandomCurio(s, rng) : null;
  return { floor: f, boss, first, coins, shards, starlight, curio, dbl: dbl > 1 };
}

export function buyConstellation(s, k) {
  const c = constellations[k];
  if (!c) return false;
  const lv = s.constellations?.[k] || 0;
  const cost = constellationCost(s, k);
  if (lv >= c.max || (s.starlight || 0) < cost) return false;
  s.starlight -= cost;
  s.constellations[k] = lv + 1;
  return true;
}

export function rates(s) {
  const crewSpeed = (feverActive(s) ? 2.5 : 1) * (s.overclock > 0 ? 1.65 : 1);
  const activeSpeed = feverActive(s) ? 2.2 : 1;
  const haulers = s.crews?.haulers || 0;
  const smelter = s.crews?.smelter || 0;
  const miners = s.crews?.miners || 0;
  let goldPerSec =
    wage(s) * haulers * 0.25 * crewSpeed +
    getZone(s.zone).value[0] * smelter * 0.16 * globalMult(s) * crewSpeed;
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
  const xp = Math.round((kind === 'meteor' ? 32 : 9 + s.zone * 6) * (crit ? 1.5 : 1));
  s.xp += xp;

  if (kind === 'meteor') {
    s.counts.meteor = (s.counts.meteor || 0) + 1;
    const obsBonus = (s.wonders?.observatory || 0) >= 3 ? 2 : 1;
    const pactBonus = 1 + (s.constellations?.meteorpact || 0);
    const coins = Math.round(getZone(s.zone).wage * 4.2 * factor * pactBonus);
    const oreId = s.zone * 3 + 2;
    const qty = Math.max(2, Math.round(2 * factor * pactBonus));
    const shards = Math.max(1, Math.round(1.5 * magnetMult * obsBonus));
    const starlight = obsBonus > 1 ? 1 : 0;
    s.bag[oreId] = (s.bag[oreId] || 0) + qty;
    s.stats.totalOres += qty;
    discoverOre(s, oreId);
    s.gold += coins;
    s.stats.totalGold += coins;
    s.shards += shards;
    s.starlight = (s.starlight || 0) + starlight;
    s.survey = Math.min(6, s.survey + 1);
    const curio = rng() < 0.22 * obsBonus ? grantRandomCurio(s, rng) : null;
    return { kind, coins, shards, starlight, curio, oreId, qty, crit: true, xp };
  }

  if (kind === 'chest') {
    const coins = Math.max(20, Math.round(getZone(s.zone).wage * (2.0 + rng() * 1.1) * factor));
    const shards = rng() < 0.45 + 0.08 * (s.crews?.beacon || 0) ? 1 : 0;
    s.gold += coins;
    s.stats.totalGold += coins;
    s.shards += shards;
    return { kind, coins, shards, oreId: null, qty: 0, crit, xp };
  }
  const tier = rng() < 0.24 + 0.05 * (s.crews?.beacon || 0) ? 2 : rng() < 0.68 ? 1 : 0;
  const oreId = s.zone * 3 + tier;
  const qty = Math.max(1, Math.round((1.5 + s.skills.mine * 0.5) * factor));
  const coins = Math.round(getZone(s.zone).wage * 0.7 * factor);
  s.bag[oreId] = (s.bag[oreId] || 0) + qty;
  s.stats.totalOres += qty;
  discoverOre(s, oreId);
  s.gold += coins;
  s.stats.totalGold += coins;
  if (rng() < 0.4) s.survey = Math.min(6, s.survey + 1);
  return { kind, coins, shards: 0, oreId, qty, crit, xp };
}

export function guideStep(s) {
  const readyOrd = (s.orders || []).filter((o) => {
    const [cur, need] = orderProgress(s, o);
    return cur >= need;
  }).length;
  const readyMile = unclaimedCount(s);
  const expReady = s.expedition && s.expedition.elapsed >= s.expedition.duration;

  if (expReady) {
    return {
      step: 5,
      total: 6,
      title: '奶蛙远征队满载凯旋，快领宝箱与奇珍！',
      sub: '远征带回的珍稀奇珍能永久叠加全局产出倍率',
      cur: 1,
      need: 1,
      action: 'panel-expedition',
      cta: '领取远征',
      target: null,
      thumb: 'misc-chest',
    };
  }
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
      sub: '精炼后的金锭售价高达原矿 2.8 倍，还能用来建造营地奇观',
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
      sub: '矿脉狂热期间全营地 2.5× 超频，还会天降彩虹流星晶！',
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
      title: '有 ' + readyOrd + ' 笔悬赏订单可交付，快领金币与晶片！',
      sub: '战利晶片可用于锻造永久圣物与建造营地奇观',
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
      title: '达成 ' + readyMile + ' 项里程碑，快领永久全局收益加成！',
      sub: '每项里程碑永久叠加全局倍率，后期滚雪球必备',
      cur: 1,
      need: 1,
      action: 'panel-milestones',
      cta: '领取加成',
      target: null,
      thumb: 'misc-gold',
    };
  }
  const curCleared = s.zone === 4 ? s.astral?.cleared || 0 : s.cleared[s.zone];
  if (curCleared < 3) {
    return {
      step: 5,
      total: 6,
      title: '前往古环遗迹击败「' + getZone(s.zone).enemies[curCleared] + '」(' + curCleared + '/3)',
      sub: '首胜掉落大量金币与战利晶片，集齐 3 胜即可开拓下一矿区',
      cur: curCleared,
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
      sub: '全新地貌天气、高价精炼锭与更强守门人等你开拓',
      cur: s.open,
      need: s.zone + 2,
      action: 'panel-regions',
      cta: '启程远行',
      target: 'travel',
      thumb: 'ore-' + ((s.zone + 1) * 3 + 2),
    };
  }
  if (!s.astral?.open) {
    return {
      step: 6,
      total: 6,
      title: '解锁隐藏终极矿区「星穹秘境」或挑战无尽裂隙！',
      sub: '建奇观、爬无尽裂隙、点亮星轨天赋树，无限成长不停歇',
      cur: completedWonders(s),
      need: 4,
      action: 'panel-regions',
      cta: '前往星穹',
      target: null,
      thumb: 'ore-14',
    };
  }
  if (completedWonders(s) < 4) {
    return {
      step: 6,
      total: 6,
      title: '建造四大营地奇观（' + completedWonders(s) + '/4）并冲击无尽裂隙！',
      sub: '当前裂隙最高第 ' + (s.rift?.best || 0) + ' 层 · 每次突破永久增强全局收益',
      cur: completedWonders(s),
      need: 4,
      action: 'panel-wonders',
      cta: '奇观工程',
      target: null,
      thumb: 'wonder-sanctum',
    };
  }
  return {
    step: 6,
    total: 6,
    title: '冲击无尽裂隙第 ' + ((s.rift?.best || 0) + 1) + ' 层，点亮星轨天赋树！',
    sub: '收集全部 28 项 3D 图鉴奇珍，或开启新纪元冲刺终极倍率',
    cur: (s.codex?.curios || []).length,
    need: curios.length,
    action: 'panel-rift',
    cta: '挑战裂隙',
    target: null,
    thumb: 'relic-prism',
  };
}

export function upgrade(s, k) {
  const cap = skillCap(s);
  if (!skills[k] || s.skills[k] >= cap || s.gold < price(s, k)) return false;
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
  return (s.open >= 4 && s.cleared[3] >= 1) || (s.rift?.best || 0) >= 5;
}

export function prestigeStarlightGain(s) {
  return 2 + (s.cleared[3] || 0) + (s.astral?.cleared || 0) * 2 + Math.floor((s.rift?.best || 0) / 3) + completedWonders(s);
}

export function prestige(s) {
  if (!canPrestige(s)) return false;
  const gainedStar = prestigeStarlightGain(s);
  const pioneerLv = s.constellations?.pioneer || 0;
  const keep = {
    shards: s.shards + 6 + s.cleared[3] * 2,
    starlight: (s.starlight || 0) + gainedStar,
    owned: [...s.owned],
    skin: s.skin,
    relics: { ...s.relics },
    constellations: { ...s.constellations },
    wonders: { ...s.wonders },
    codex: {
      ores: [...(s.codex?.ores || [])],
      ingots: [...(s.codex?.ingots || [])],
      curios: [...(s.codex?.curios || [])],
    },
    rift: { ...s.rift },
    claimed: [...s.claimed],
    charters: (s.charters || 0) + 1,
    counts: { ...s.counts },
    stats: { ...s.stats },
    ordersDone: s.ordersDone || 0,
    rail: { ...(s.rail || { funded: 0, built: false }) },
    city: s.city ? restoreCity(JSON.parse(JSON.stringify(s.city))) : freshCity(),
    mobileStick: s.mobileStick || 'auto',
    floatPops: s.floatPops !== false,
    sound: s.sound,
    quality: s.quality,
  };
  const next = fresh(Date.now());
  Object.assign(s, next, keep);
  if (pioneerLv > 0) {
    s.gold += pioneerLv * 500;
    s.crews.miners = pioneerLv;
    s.crews.haulers = pioneerLv;
  }
  ensureOrders(s);
  return { starlight: gainedStar, charters: s.charters };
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
  if (!Number.isInteger(i) || i < 0 || i > 4) return false;
  if (i === 4) {
    if (!s.astral?.open) {
      if (!gate(s, 4)) return false;
      s.gold -= astralZone.cost;
      s.astral = { open: true, cleared: 0 };
    }
    s.zone = 4;
    s.job = null;
    s.progress = 0;
    s.place = null;
    return true;
  }
  if (i > s.open) return false;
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
  if (s.zone === 4) return { hp: 230 + index * 65, attack: 29 + index * 7 };
  return { hp: 48 + s.zone * 32 + index * 13, attack: 8 + s.zone * 4 + index * 3 };
}

export const playerStats = (s) => {
  const sanctumMult = (s.wonders?.sanctum || 0) >= 3 ? 1.35 : 1;
  const crestMult = 1 + 0.18 * (s.relics?.crest || 0);
  const riftDmg = 1 + 0.03 * (s.rift?.best || 0) + 0.25 * (s.constellations?.riftblade || 0);
  return {
    hp: Math.round((80 + 12 * s.skills.armor) * sanctumMult * crestMult),
    attack: Math.round((21 + 5 * s.skills.gun) * sanctumMult * crestMult * riftDmg),
  };
};

export function reward(s, index) {
  if (s.zone === 4) {
    const cur = s.astral?.cleared || 0;
    if (index < 0 || index > cur || index > 2) return null;
    const first = index === cur;
    const base = 6 * (index + 1);
    const coins = Math.round(base * (first ? 75 : 22) * globalMult(s));
    const shards = first ? base + 5 : 3;
    const starlight = first ? 1 + index : 0;
    s.gold += coins;
    s.stats.totalGold += coins;
    s.shards += shards;
    s.starlight = (s.starlight || 0) + starlight;
    s.xp += base * (first ? 28 : 8);
    if (first) s.astral.cleared++;
    return { first, coins, shards, starlight };
  }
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
