// City Life (蛙境大都会) — Sims-style needs, High-Speed Rail, 100万:1 currency exchange,
// step-by-step jobs (Delivery, Brickwork, Milk Tea, Fishing), Bank, Hospital, Housing & 3D Furniture,
// authentic PC Building Simulator, Swimming Pool, Market, and Amusement Park.

export const RAIL_LEVEL = 35;
export const RAIL_COST = 100_000_000; // 1 亿金币
export const CITY_RATE = 1_000_000; // 100 万金币 = 1 城市币

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const cityCoins = (s) => Math.floor((s.gold || 0) / 10_000) / 100;
export const fmtCity = (amt) => {
  const v = Number(amt) || 0;
  return v >= 10000 ? (v / 10000).toFixed(2) + '万 城币' : v.toFixed(2) + ' 城币';
};
export const fmtCityShort = (amt) => {
  const v = Number(amt) || 0;
  return v >= 10000 ? '¥' + (v / 10000).toFixed(2) + '万' : '¥' + v.toFixed(2);
};

export function addCityCoins(s, amt) {
  const delta = Math.round((Number(amt) || 0) * CITY_RATE);
  s.gold = Math.max(0, Math.round((s.gold || 0) + delta));
  if (delta > 0) {
    if (s.stats) s.stats.totalGold = (s.stats.totalGold || 0) + delta;
    if (s.city?.stats) s.city.stats.earnedCity = +(Number(s.city.stats.earnedCity || 0) + amt).toFixed(2);
  }
  return cityCoins(s);
}

export function spendCityCoins(s, amt) {
  const costGold = Math.round((Number(amt) || 0) * CITY_RATE);
  if (costGold < 0 || (s.gold || 0) < costGold) return false;
  s.gold = Math.max(0, Math.round(s.gold - costGold));
  return true;
}

export function freshPcBuild() {
  return {
    case: null,
    mobo: null,
    cpu: null,
    cooler: null,
    ram: null,
    ssd: null,
    gpu: null,
    psu: null,
    thermalPaste: false,
    sideOpen: true,
    cables: { atx24: false, cpu8: false, gpuPcie: false, frontPanel: false },
    booted: false,
    score: 0,
    temp: 38,
  };
}

export function freshCity() {
  return {
    needs: { energy: 100, hunger: 100, mood: 100, health: 100 },
    bank: { deposit: 0, loan: 0, interestProg: 0 },
    house: null,
    furniture: [],
    fish: [],
    aquarium: [],
    plushies: [],
    medkits: 0,
    drinks: 0,
    pcInventory: {},
    myPc: freshPcBuild(),
    delivery: null,
    brick: { carrying: false, laid: 0, streak: 0 },
    tickets: 0,
    pcOrders: generatePcOrders(() => 0.42),
    stats: {
      deliveries: 0,
      teaMade: 0,
      bricksLaid: 0,
      fishCaught: 0,
      pcsBuilt: 0,
      swims: 0,
      gamesPlayed: 0,
      earnedCity: 0,
    },
  };
}

export function restoreCity(raw) {
  const c = freshCity();
  if (!raw || typeof raw !== 'object') return c;
  for (const k of ['energy', 'hunger', 'mood', 'health']) {
    if (Number.isFinite(raw.needs?.[k])) c.needs[k] = clamp(Number(raw.needs[k]), 0, 100);
  }
  c.bank = {
    deposit: Math.max(0, Math.min(1e9, Number(raw.bank?.deposit) || 0)),
    loan: Math.max(0, Math.min(1e7, Number(raw.bank?.loan) || 0)),
    interestProg: Math.max(0, Math.min(120, Number(raw.bank?.interestProg) || 0)),
  };
  if (HOUSES[raw.house]) c.house = raw.house;
  if (Array.isArray(raw.furniture)) {
    c.furniture = [...new Set(raw.furniture.filter((id) => Boolean(FURNITURE[id])))];
  }
  if (Array.isArray(raw.fish)) {
    c.fish = raw.fish
      .slice(0, 60)
      .filter((f) => f && FISH_MAP[f.id])
      .map((f) => ({
        id: f.id,
        name: FISH_MAP[f.id].name,
        weight: Math.max(0.1, Math.min(999, Number(f.weight) || 1)),
        value: Math.max(0.1, Math.min(9999, Number(f.value) || FISH_MAP[f.id].price)),
      }));
  }
  if (Array.isArray(raw.aquarium)) {
    c.aquarium = raw.aquarium.filter((id) => Boolean(FISH_MAP[id])).slice(0, 8);
  }
  if (Array.isArray(raw.plushies)) {
    c.plushies = [...new Set(raw.plushies.filter((id) => Boolean(PLUSHIE_MAP[id])))];
  }
  c.medkits = Math.max(0, Math.min(99, Math.floor(Number(raw.medkits) || 0)));
  c.drinks = Math.max(0, Math.min(99, Math.floor(Number(raw.drinks) || 0)));
  c.tickets = Math.max(0, Math.min(99999, Math.floor(Number(raw.tickets) || 0)));
  if (raw.pcInventory && typeof raw.pcInventory === 'object') {
    for (const [pid, cnt] of Object.entries(raw.pcInventory)) {
      const n = Math.max(0, Math.min(99, Math.floor(Number(cnt) || 0)));
      if (PC_PART_MAP[pid] && n > 0) c.pcInventory[pid] = n;
    }
  }
  if (raw.myPc && typeof raw.myPc === 'object') {
    const bp = freshPcBuild();
    for (const slot of ['case', 'mobo', 'cpu', 'cooler', 'ram', 'ssd', 'gpu', 'psu']) {
      if (raw.myPc[slot] && PC_PART_MAP[raw.myPc[slot]]?.slot === slot) bp[slot] = raw.myPc[slot];
    }
    bp.thermalPaste = Boolean(raw.myPc.thermalPaste);
    bp.sideOpen = raw.myPc.sideOpen !== false;
    for (const ck of ['atx24', 'cpu8', 'gpuPcie', 'frontPanel']) {
      bp.cables[ck] = Boolean(raw.myPc.cables?.[ck]);
    }
    bp.booted = Boolean(raw.myPc.booted);
    bp.score = Math.max(0, Math.floor(Number(raw.myPc.score) || 0));
    bp.temp = clamp(Number(raw.myPc.temp) || 38, 25, 110);
    c.myPc = bp;
  }
  if (raw.delivery && typeof raw.delivery === 'object' && raw.delivery.dropoff) {
    c.delivery = {
      id: String(raw.delivery.id || 'del'),
      title: String(raw.delivery.title || '同城外卖单'),
      pickup: String(raw.delivery.pickup || 'tea'),
      pickupName: String(raw.delivery.pickupName || '啵啵奶茶店'),
      dropoff: String(raw.delivery.dropoff || 'bank'),
      dropoffName: String(raw.delivery.dropoffName || '蛙行金融中心'),
      picked: Boolean(raw.delivery.picked),
      pay: Math.max(0.5, Number(raw.delivery.pay) || 2),
      tip: Math.max(0, Number(raw.delivery.tip) || 1),
      left: Math.max(0, Number(raw.delivery.left) || 60),
      total: Math.max(20, Number(raw.delivery.total) || 90),
    };
  }
  c.brick = {
    carrying: Boolean(raw.brick?.carrying),
    laid: Math.max(0, Math.floor(Number(raw.brick?.laid) || 0)),
    streak: Math.max(0, Math.floor(Number(raw.brick?.streak) || 0)),
  };
  if (Array.isArray(raw.pcOrders) && raw.pcOrders.length) {
    c.pcOrders = raw.pcOrders.slice(0, 3);
  }
  if (raw.stats && typeof raw.stats === 'object') {
    for (const k of Object.keys(c.stats)) {
      c.stats[k] = Math.max(0, Number(raw.stats[k]) || 0);
    }
  }
  return c;
}

// ---------- High-Speed Rail Construction & Travel ----------
export function railStatus(s, curLevel) {
  const rail = s.rail || { funded: 0, built: false };
  const lvOk = curLevel >= RAIL_LEVEL;
  const remain = Math.max(0, RAIL_COST - (rail.funded || 0));
  return {
    built: Boolean(rail.built),
    funded: rail.funded || 0,
    remain,
    pct: Math.min(1, (rail.funded || 0) / RAIL_COST),
    lvOk,
    needLevel: RAIL_LEVEL,
    canFund: !rail.built && lvOk && (s.gold || 0) > 0,
  };
}

export function fundRail(s, curLevel, amount = RAIL_COST) {
  if (!s.rail) s.rail = { funded: 0, built: false };
  if (s.rail.built || curLevel < RAIL_LEVEL) return null;
  const remain = Math.max(0, RAIL_COST - s.rail.funded);
  const pay = Math.min(remain, Math.max(0, Math.floor(amount)), Math.floor(s.gold || 0));
  if (pay <= 0) return null;
  s.gold -= pay;
  s.rail.funded += pay;
  let completed = false;
  if (s.rail.funded >= RAIL_COST) {
    s.rail.funded = RAIL_COST;
    s.rail.built = true;
    completed = true;
  }
  return { paid: pay, funded: s.rail.funded, remain: RAIL_COST - s.rail.funded, completed };
}

export function boardCityTrain(s) {
  if (!s.rail?.built) return null;
  s.cityMode = 'city';
  s.job = null;
  s.progress = 0;
  return { gold: s.gold, city: cityCoins(s) };
}

export function returnFromCity(s) {
  s.cityMode = 'camp';
  if (s.city) {
    s.city.delivery = null;
    s.city.brick.carrying = false;
  }
  return { gold: s.gold, city: cityCoins(s) };
}

export const ENTERABLE_INTERIORS = ['home', 'tea', 'pcshop', 'bank', 'hospital', 'arcade'];

export function enterInterior(s, id) {
  if (!s.rail?.built || !ENTERABLE_INTERIORS.includes(id)) return false;
  if (id === 'home' && !s.city?.house) return false;
  s.cityMode = id;
  return true;
}

export function exitInterior(s) {
  if (!s.rail?.built) return false;
  const from = s.cityMode;
  s.cityMode = 'city';
  return from;
}

// ---------- Sims Needs & Passive City Tick ----------
export function adjustNeeds(s, delta = {}) {
  const n = s.city.needs;
  for (const [k, v] of Object.entries(delta)) {
    if (k in n) n[k] = clamp(n[k] + v, 0, 100);
  }
  return n;
}

export function tickCity(s, dt) {
  if (!s.city || dt <= 0) return { interest: 0, deliveryExpired: false };
  const out = { interest: 0, deliveryExpired: false };

  // Bank interest ticks even while you're back at camp!
  const b = s.city.bank;
  if (b.deposit > 0 || b.loan > 0) {
    b.interestProg = (b.interestProg || 0) + dt;
    const mins = Math.floor(b.interestProg / 60);
    if (mins > 0) {
      b.interestProg -= mins * 60;
      if (b.deposit > 0) {
        const gain = +(b.deposit * 0.008 * Math.min(mins, 60)).toFixed(2);
        if (gain >= 0.01) {
          b.deposit = +(b.deposit + gain).toFixed(2);
          out.interest = gain;
        }
      }
      if (b.loan > 0) {
        const fee = +(b.loan * 0.003 * Math.min(mins, 60)).toFixed(2);
        b.loan = +(b.loan + fee).toFixed(2);
      }
    }
  }

  // Sims needs drift gently only when in the City or Home
  if (s.cityMode === 'city' || s.cityMode === 'home') {
    const n = s.city.needs;
    const homeRelax = s.cityMode === 'home' ? 0.35 : 1;
    n.hunger = clamp(n.hunger - dt * 0.14 * homeRelax, 0, 100);
    n.energy = clamp(n.energy - dt * 0.09 * homeRelax, 0, 100);
    n.mood = clamp(n.mood - dt * 0.06 * homeRelax, 0, 100);
    if (n.hunger <= 8 || n.energy <= 8) {
      n.health = clamp(n.health - dt * 0.18, 10, 100);
    }
    if (s.city.delivery) {
      s.city.delivery.left = Math.max(0, s.city.delivery.left - dt);
      if (s.city.delivery.left <= 0) {
        s.city.delivery = null;
        adjustNeeds(s, { mood: -8 });
        out.deliveryExpired = true;
      }
    }
  }
  return out;
}

// ---------- JOB 1: Food Delivery (3D Run: Pickup -> Dropoff!) ----------
export const DELIVERY_TIERS = [
  {
    id: 'near',
    name: '同街区奶茶快单',
    desc: '去啵啵奶茶店取餐，送到金融中心大厅（耗时短，轻松赚外快）',
    pickup: 'tea',
    pickupName: '啵啵奶茶店',
    dropoff: 'bank',
    dropoffName: '蛙行金融中心',
    pay: 2.4,
    tip: 1.2,
    seconds: 95,
    energy: 8,
  },
  {
    id: 'rush',
    name: '集市热食急单',
    desc: '去烟火露天集市取烤串便当，火速送到青蛙中心医院急诊口',
    pickup: 'market',
    pickupName: '烟火露天集市',
    dropoff: 'hospital',
    dropoffName: '青蛙中心医院',
    pay: 4.5,
    tip: 2.5,
    seconds: 85,
    energy: 12,
  },
  {
    id: 'vip',
    name: '星光游乐场 VIP 专送',
    desc: '去啵啵奶茶店取全家桶，跨越街区送到游乐场大门，报酬丰厚！',
    pickup: 'tea',
    pickupName: '啵啵奶茶店',
    dropoff: 'amusement',
    dropoffName: '星光游乐场',
    pay: 7.2,
    tip: 3.8,
    seconds: 105,
    energy: 15,
  },
  {
    id: 'gamer',
    name: '数码城极客夜宵单',
    desc: '去烟火露天集市取能量套餐，送到极客数码装机城前台',
    pickup: 'market',
    pickupName: '烟火露天集市',
    dropoff: 'pcshop',
    dropoffName: '极客数码装机城',
    pay: 5.4,
    tip: 2.8,
    seconds: 90,
    energy: 11,
  },
];

export function startDelivery(s, tierIdx = 0) {
  const t = DELIVERY_TIERS[tierIdx];
  if (!t || s.city.delivery) return null;
  if (s.city.needs.energy < 10) return { error: '体力不足，先去吃点东西或回家睡一觉吧！' };
  s.city.delivery = {
    id: t.id + '-' + Date.now(),
    title: t.name,
    pickup: t.pickup,
    pickupName: t.pickupName,
    dropoff: t.dropoff,
    dropoffName: t.dropoffName,
    picked: false,
    pay: t.pay,
    tip: t.tip,
    left: t.seconds,
    total: t.seconds,
    energy: t.energy,
  };
  return s.city.delivery;
}

export function pickupDelivery(s) {
  const d = s.city.delivery;
  if (!d || d.picked) return false;
  d.picked = true;
  return true;
}

export function completeDelivery(s) {
  const d = s.city.delivery;
  if (!d || !d.picked) return null;
  const speedRatio = d.left / Math.max(1, d.total);
  const tipEarned = speedRatio > 0.35 ? d.tip : +(d.tip * 0.4).toFixed(2);
  const totalPay = +(d.pay + tipEarned).toFixed(2);
  addCityCoins(s, totalPay);
  adjustNeeds(s, { energy: -(d.energy || 10), hunger: -8, mood: speedRatio > 0.35 ? 4 : -1 });
  s.city.stats.deliveries++;
  s.city.delivery = null;
  return { pay: d.pay, tip: tipEarned, total: totalPay, fast: speedRatio > 0.35 };
}

// ---------- JOB 2: City Construction Brickwork (Carry 3D Bricks -> Lay Wall Mini-game) ----------
export function pickupBrickStack(s) {
  if (s.city.brick.carrying) return { ok: false, reason: 'already' };
  if (s.city.needs.energy < 8) return { ok: false, reason: 'energy' };
  s.city.brick.carrying = true;
  return { ok: true };
}

export function layBrickRound(s, accuracy = 0.85) {
  if (!s.city.brick.carrying) return null;
  s.city.brick.carrying = false;
  const perfect = accuracy >= 0.78;
  const good = accuracy >= 0.48;
  if (perfect) s.city.brick.streak++;
  else if (!good) s.city.brick.streak = 0;
  s.city.brick.laid++;
  s.city.stats.bricksLaid++;
  const streakMult = 1 + Math.min(1.0, s.city.brick.streak * 0.15);
  const base = perfect ? 3.2 : good ? 2.1 : 1.1;
  const pay = +(base * streakMult).toFixed(2);
  addCityCoins(s, pay);
  adjustNeeds(s, { energy: -9, hunger: -7, mood: perfect ? 3 : -2 });
  return { pay, perfect, good, streak: s.city.brick.streak };
}

// ---------- JOB 3: Milk Tea Shop Part-Time (Multi-Step Drink Crafting + Shaker) ----------
export const TEA_TOPPINGS = ['黑糖珍珠', '脆波波', '焦糖布丁', '手工芋圆'];
export const TEA_BASES = ['炭焙乌龙', '四季春茶', '锡兰红茶', '宇治抹茶'];
export const TEA_MILKS = ['厚乳鲜奶', '燕麦奶', '生椰乳', '芝士奶盖'];
export const TEA_SUGARS = ['无糖', '半糖', '全糖'];
export const TEA_ICES = ['去冰', '少冰', '正常冰'];

export function generateTeaOrder(rng = Math.random) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const customers = ['赶地铁的上班蛙', '放学的高中蛙', '逛街的情侣蛙', '美食探店博主蛙', '刚游完泳的运动蛙'];
  return {
    customer: pick(customers),
    topping: pick(TEA_TOPPINGS),
    base: pick(TEA_BASES),
    milk: pick(TEA_MILKS),
    sugar: pick(TEA_SUGARS),
    ice: pick(TEA_ICES),
  };
}

export function gradeTeaOrder(s, order, made, shakeQuality = 0.85) {
  if (s.city.needs.energy < 6) return { error: '体力太低啦，先休息一下！' };
  let matches = 0;
  for (const k of ['topping', 'base', 'milk', 'sugar', 'ice']) {
    if (order[k] === made[k]) matches++;
  }
  const shakeSweet = shakeQuality >= 0.72;
  const stars = matches === 5 && shakeSweet ? 5 : matches >= 4 ? 4 : matches >= 3 ? 3 : matches >= 2 ? 2 : 1;
  const basePay = [0.6, 1.4, 2.5, 3.8, 5.6][stars - 1];
  const tip = shakeSweet && matches === 5 ? 1.8 : shakeSweet ? 0.6 : 0;
  const total = +(basePay + tip).toFixed(2);
  addCityCoins(s, total);
  adjustNeeds(s, { energy: -7, hunger: -4, mood: stars >= 4 ? 5 : -3 });
  s.city.stats.teaMade++;
  return { matches, stars, shakeSweet, basePay, tip, total };
}

// ---------- JOB 4: Coastal Pier Fishing (Cast Power -> Bite -> Tension Reel) ----------
export const FISH_SPECIES = [
  { id: 'crucian', name: '银鳞鲫鱼', rarity: '普通', minPower: 0, price: 1.5, minKg: 0.4, maxKg: 1.2, col: '#94a3b8' },
  { id: 'bass', name: '星湾海鲈', rarity: '普通', minPower: 0.1, price: 2.6, minKg: 0.9, maxKg: 2.5, col: '#60a5fa' },
  { id: 'carp', name: '花斑锦鲤', rarity: '精良', minPower: 0.3, price: 4.8, minKg: 1.4, maxKg: 4.0, col: '#fb923c' },
  { id: 'puffer', name: '黄金河豚', rarity: '精良', minPower: 0.35, price: 5.5, minKg: 0.7, maxKg: 1.8, col: '#facc15' },
  { id: 'arowana', name: '银光龙鱼', rarity: '稀有', minPower: 0.55, price: 9.2, minKg: 2.2, maxKg: 5.5, col: '#38bdf8' },
  { id: 'catfish', name: '翡翠巨鲶', rarity: '稀有', minPower: 0.6, price: 11.5, minKg: 4.0, maxKg: 11.0, col: '#34d399' },
  { id: 'tuna', name: '蓝鳍金枪鱼', rarity: '史诗', minPower: 0.75, price: 18.0, minKg: 12.0, maxKg: 35.0, col: '#818cf8' },
  { id: 'mechfrog', name: '传说霓虹机械鱼', rarity: '传说', minPower: 0.85, price: 32.0, minKg: 5.0, maxKg: 15.0, col: '#f472b6' },
];
export const FISH_MAP = Object.fromEntries(FISH_SPECIES.map((f) => [f.id, f]));

export function rollFish(castPower = 0.6, rng = Math.random) {
  const pool = FISH_SPECIES.filter((f) => castPower >= f.minPower);
  const weights = pool.map((f) => {
    const rarBoost = f.rarity === '传说' ? 0.6 : f.rarity === '史诗' ? 1.4 : f.rarity === '稀有' ? 3 : f.rarity === '精良' ? 5 : 8;
    return rarBoost * (1 + castPower * (f.minPower > 0.5 ? 2.2 : 0.2));
  });
  let sum = weights.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  let pick = pool[0];
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      pick = pool[i];
      break;
    }
  }
  const weight = +(pick.minKg + rng() * (pick.maxKg - pick.minKg)).toFixed(2);
  const sizeMult = 0.85 + ((weight - pick.minKg) / Math.max(0.1, pick.maxKg - pick.minKg)) * 0.45;
  const value = +(pick.price * sizeMult).toFixed(2);
  return { id: pick.id, name: pick.name, rarity: pick.rarity, col: pick.col, weight, value };
}

export function recordCatch(s, fish, toAquarium = false) {
  if (!fish) return false;
  s.city.stats.fishCaught++;
  adjustNeeds(s, { energy: -5, mood: 8, hunger: -3 });
  if (toAquarium && s.city.furniture.includes('aquarium') && s.city.aquarium.length < 8) {
    s.city.aquarium.push(fish.id);
    return { kept: 'aquarium' };
  }
  s.city.fish.push({ id: fish.id, name: fish.name, weight: fish.weight, value: fish.value });
  return { kept: 'bag' };
}

export function sellAllFish(s) {
  if (!s.city.fish.length) return 0;
  const total = +s.city.fish.reduce((sum, f) => sum + (f.value || 1), 0).toFixed(2);
  s.city.fish = [];
  addCityCoins(s, total);
  return total;
}

// ---------- FACILITY: Bank ----------
export function bankDeposit(s, amt) {
  const v = +Number(amt || 0).toFixed(2);
  if (v <= 0 || !spendCityCoins(s, v)) return false;
  s.city.bank.deposit = +(s.city.bank.deposit + v).toFixed(2);
  return true;
}

export function bankWithdraw(s, amt) {
  const v = +Math.min(s.city.bank.deposit, Number(amt || 0)).toFixed(2);
  if (v <= 0) return false;
  s.city.bank.deposit = +(s.city.bank.deposit - v).toFixed(2);
  addCityCoins(s, v);
  return true;
}

export function bankBorrow(s, amt) {
  const maxLoan = 100;
  const room = Math.max(0, maxLoan - s.city.bank.loan);
  const v = +Math.min(room, Number(amt || 0)).toFixed(2);
  if (v <= 0) return false;
  s.city.bank.loan = +(s.city.bank.loan + v).toFixed(2);
  addCityCoins(s, v);
  return true;
}

export function bankRepay(s, amt) {
  const v = +Math.min(s.city.bank.loan, cityCoins(s), Number(amt || 0)).toFixed(2);
  if (v <= 0 || !spendCityCoins(s, v)) return false;
  s.city.bank.loan = Math.max(0, +(s.city.bank.loan - v).toFixed(2));
  return true;
}

// ---------- FACILITY: Hospital ----------
export const HOSPITAL_SERVICES = [
  { id: 'checkup', name: '全科门诊体检', desc: '恢复健康 +35、心情 +10', cost: 2.5, delta: { health: 35, mood: 10 } },
  { id: 'spa', name: '深度理疗与营养点滴', desc: '健康回满 +100、体力 +65、心情 +20', cost: 6.0, delta: { health: 100, energy: 65, mood: 20 } },
  { id: 'medkit', name: '购买随身急救包 ×1', desc: '背包随时使用：恢复健康 +45、体力 +35', cost: 3.5, item: 'medkits' },
  { id: 'drink', name: '购买维生素能量饮 ×1', desc: '背包随时使用：恢复体力 +40、饱腹 +20', cost: 1.8, item: 'drinks' },
];

export function useHospital(s, id) {
  const svc = HOSPITAL_SERVICES.find((x) => x.id === id);
  if (!svc || !spendCityCoins(s, svc.cost)) return null;
  if (svc.delta) adjustNeeds(s, svc.delta);
  if (svc.item) s.city[svc.item] = (s.city[svc.item] || 0) + 1;
  return svc;
}

export function useCityItem(s, kind) {
  if (kind === 'medkits' && s.city.medkits > 0) {
    s.city.medkits--;
    adjustNeeds(s, { health: 45, energy: 35 });
    return true;
  }
  if (kind === 'drinks' && s.city.drinks > 0) {
    s.city.drinks--;
    adjustNeeds(s, { energy: 40, hunger: 20 });
    return true;
  }
  return false;
}

// ---------- FACILITY: Real Estate & 3D Home Furniture ----------
export const HOUSES = {
  studio: { id: 'studio', name: '温馨单身公寓', desc: '精装明亮一居室，告别流浪，回家睡觉免费满回体力！', price: 18, roomW: 11, roomD: 9, floorCol: 0xb98d5c, wallCol: 0xf4ead3 },
  loft: { id: 'loft', name: '河景轻奢复式', desc: '宽敞明亮两室空间，落地窗俯瞰城市霓虹，家居摆放更舒展', price: 55, roomW: 14, roomD: 11, floorCol: 0x9c7248, wallCol: 0xeaf0f6 },
  penthouse: { id: 'penthouse', name: '云端全景大平层', desc: '顶级市中心大平层，回家休息额外回心情 +30', price: 160, roomW: 17, roomD: 13, floorCol: 0x735b49, wallCol: 0xe6e4f2 },
  villa: { id: 'villa', name: '星湾海景独栋别墅', desc: '蛙境大都会终极豪宅！超大室内空间，每次回家休息全属性回满', price: 420, roomW: 20, roomD: 15, floorCol: 0xd9c7a8, wallCol: 0xfaf5e8 },
};

export const FURNITURE = {
  bed1: { id: 'bed1', name: '原木单人床', desc: '摆在家里即可睡觉恢复体力 +70、健康 +15', price: 4.5, pos: [-3.4, -2.5] },
  bed2: { id: 'bed2', name: '云朵双人奢华大床', desc: '升级卧室！一觉睡满体力 +100、心情 +30、健康 +30', price: 14, pos: [-3.4, -2.5] },
  desk: { id: 'desk', name: '人体工学电竞书桌', desc: '必备内设！购买后可在家里摆放你的自组装电脑主机', price: 6.5, pos: [3.2, -2.8] },
  sofa: { id: 'sofa', name: '奶油绒布转角沙发', desc: '回家窝沙发小憩，恢复心情 +25、体力 +20', price: 7.5, pos: [-0.2, 0.8] },
  tv: { id: 'tv', name: '75寸 4K 激光影院电视', desc: '搭配沙发追剧看电影，恢复心情 +40', price: 11, pos: [-0.2, -3.5] },
  rug: { id: 'rug', name: '几何暖绒地毯', desc: '大幅提升客厅温馨质感', price: 3.0, pos: [-0.2, -0.8] },
  plant: { id: 'plant', name: '热带龟背竹大盆栽', desc: '室内天然氧吧，装点角落', price: 2.2, pos: [4.2, 2.2] },
  lamp: { id: 'lamp', name: '暖光设计师落地灯', desc: '柔和氛围光让夜晚更治愈', price: 2.8, pos: [-4.1, 1.5] },
  aquarium: { id: 'aquarium', name: '全景生态水族箱', desc: '可以把海滨钓到的稀有鱼养在家里游来游去！', price: 16, pos: [4.0, 0.0] },
  massage: { id: 'massage', name: '太空零重力按摩椅', desc: '在家一键理疗：健康 +40、体力 +50、心情 +30', price: 24, pos: [-4.0, -0.2] },
  plushShelf: { id: 'plushShelf', name: '娃娃机收藏展示柜', desc: '展示你在游乐场抓到的限定奶蛙玩偶！', price: 5.5, pos: [1.8, -3.5] },
};

export function buyHouse(s, id) {
  const h = HOUSES[id];
  if (!h || s.city.house === id) return false;
  const refund = s.city.house ? +(HOUSES[s.city.house].price * 0.6).toFixed(2) : 0;
  const net = Math.max(0, +(h.price - refund).toFixed(2));
  if (!spendCityCoins(s, net)) return false;
  s.city.house = id;
  adjustNeeds(s, { mood: 35 });
  return { house: h, paid: net, refund };
}

export function buyFurniture(s, id) {
  const f = FURNITURE[id];
  if (!f || !s.city.house || s.city.furniture.includes(id)) return false;
  if (!spendCityCoins(s, f.price)) return false;
  s.city.furniture.push(id);
  adjustNeeds(s, { mood: 12 });
  return f;
}

export function homeAction(s, actId) {
  if (!s.city.house) return null;
  const f = s.city.furniture;
  const h = HOUSES[s.city.house];
  if (actId === 'sleep') {
    const lux = f.includes('bed2') || s.city.house === 'villa';
    const hasBed = f.includes('bed1') || f.includes('bed2');
    adjustNeeds(s, {
      energy: lux ? 100 : hasBed ? 75 : 45,
      mood: lux ? 35 : h.id === 'penthouse' ? 30 : 12,
      health: lux ? 35 : 15,
    });
    return { text: lux ? '在云朵大床上美美睡了一觉，元气满满！' : hasBed ? '睡了个安稳觉，体力大幅恢复！' : '在地板上凑合睡了一觉（买张床睡得更香哦）' };
  }
  if (actId === 'tv' && f.includes('tv')) {
    adjustNeeds(s, { mood: 40, energy: 10 });
    return { text: '在 75 寸大屏上看了场大片，心情极佳！' };
  }
  if (actId === 'sofa' && f.includes('sofa')) {
    adjustNeeds(s, { mood: 25, energy: 22 });
    return { text: '陷进奶油转角沙发放空了半小时，舒服！' };
  }
  if (actId === 'massage' && f.includes('massage')) {
    adjustNeeds(s, { health: 40, energy: 50, mood: 30 });
    return { text: '太空零重力按摩椅全身推拿完毕，浑身舒畅！' };
  }
  if (actId === 'pcGame' && s.city.myPc?.booted) {
    const bonus = Math.min(55, 25 + Math.floor(s.city.myPc.score / 500));
    adjustNeeds(s, { mood: bonus, energy: -8, hunger: -5 });
    return { text: '在自组装高配主机上畅玩 4K 3A 大作（跑分 ' + s.city.myPc.score + '），心情 +' + bonus + '！' };
  }
  if (actId === 'pcRender' && s.city.myPc?.booted) {
    if (s.city.needs.energy < 12) return { error: '体力不足，先休息一下再接单吧！' };
    const pay = +(2.5 + s.city.myPc.score / 1200).toFixed(2);
    addCityCoins(s, pay);
    adjustNeeds(s, { energy: -14, hunger: -8, mood: -4 });
    return { text: '用自装高配主机跑完一单远程 3D 渲染与 AI 算力外包，入账 +' + fmtCity(pay) + '！', pay };
  }
  return null;
}

// ---------- PC BUILDING SIMULATOR (Authentic Hardware Catalog + Validator) ----------
export const PC_PARTS = [
  // Cases
  { id: 'case_micro', slot: 'case', name: '静音实用微塔机箱', price: 3.0, watts: 0, perf: 100, color: '#475569', desc: '扎实钢板，性价比之选' },
  { id: 'case_fish', slot: 'case', name: '全景侧透海景房机箱', price: 7.5, watts: 0, perf: 320, color: '#38bdf8', desc: '双面钢化玻璃 + ARGB 氛围灯' },
  { id: 'case_titan', slot: 'case', name: '蛙皇旗舰全塔水冷箱', price: 15.0, watts: 0, perf: 600, color: '#c084fc', desc: '超大风道，支持顶级 5090 显卡' },
  // Motherboards
  { id: 'mb_h610', slot: 'mobo', socket: 'LGA1700', name: 'H610M 务实主板 (LGA1700)', price: 4.5, watts: 35, perf: 240, desc: '支持 Intel LGA1700 接口 CPU' },
  { id: 'mb_z790', slot: 'mobo', socket: 'LGA1700', name: 'Z790 雕牌超频主板 (LGA1700)', price: 13.5, watts: 55, perf: 950, desc: '18 相豪华供电，支持 Intel 旗舰超频' },
  { id: 'mb_b650', slot: 'mobo', socket: 'AM5', name: 'B650M 战斧主板 (AM5)', price: 6.5, watts: 40, perf: 480, desc: '支持 AMD AM5 锐龙平台' },
  { id: 'mb_x870', slot: 'mobo', socket: 'AM5', name: 'X870E 极光神板 (AM5)', price: 16.0, watts: 60, perf: 1150, desc: 'AM5 顶配旗舰主板，PCIe 5.0 满血' },
  // CPUs
  { id: 'cpu_i5', slot: 'cpu', socket: 'LGA1700', name: 'Core i5-14400F (LGA1700)', price: 7.0, watts: 95, perf: 1400, desc: '10 核甜品处理器 · LGA1700' },
  { id: 'cpu_i9', slot: 'cpu', socket: 'LGA1700', name: 'Core i9-14900K (LGA1700)', price: 22.0, watts: 240, perf: 3800, desc: '24 核高频猛兽（建议配水冷！）· LGA1700' },
  { id: 'cpu_r5', slot: 'cpu', socket: 'AM5', name: 'Ryzen 5 7600X (AM5)', price: 8.5, watts: 105, perf: 1750, desc: '高性价比网游神 U · AM5' },
  { id: 'cpu_r9', slot: 'cpu', socket: 'AM5', name: 'Ryzen 9 9950X (AM5)', price: 25.0, watts: 210, perf: 4300, desc: '16 核全大核生产力王者 · AM5' },
  // Coolers
  { id: 'cool_stock', slot: 'cooler', name: '下压静音风冷', price: 1.5, watts: 5, perf: 150, coolPower: 120, desc: '适合中低功耗 CPU' },
  { id: 'cool_tower', slot: 'cooler', name: '双塔六热管风冷', price: 4.5, watts: 10, perf: 420, coolPower: 220, desc: '压制力出色，稳定冷静' },
  { id: 'cool_aio360', slot: 'cooler', name: '360 霓虹屏显一体水冷', price: 11.0, watts: 22, perf: 900, coolPower: 360, desc: '轻松镇压旗舰 i9/R9 高烤温度' },
  // RAM
  { id: 'ram_16', slot: 'ram', name: '16GB DDR5 5600 普条', price: 3.5, watts: 8, perf: 550, desc: '满足日常办公与主流游戏' },
  { id: 'ram_32', slot: 'ram', name: '32GB DDR5 6400 RGB 双通道', price: 7.5, watts: 12, perf: 1250, desc: '炫彩灯效双通道，丝滑多任务' },
  { id: 'ram_64', slot: 'ram', name: '64GB DDR5 7200 旗舰马甲条', price: 15.0, watts: 16, perf: 2200, desc: 'AI 与 3D 渲染生产力天花板' },
  // SSD
  { id: 'ssd_512', slot: 'ssd', name: '512GB NVMe M.2 固态', price: 2.8, watts: 5, perf: 400, desc: '疾速开机加载' },
  { id: 'ssd_2t', slot: 'ssd', name: '2TB PCIe 4.0 满速固态', price: 7.2, watts: 8, perf: 980, desc: '7400MB/s 读写，大作随便装' },
  { id: 'ssd_4t', slot: 'ssd', name: '4TB PCIe 5.0 散热马甲固态', price: 16.5, watts: 12, perf: 1800, desc: '14000MB/s 巅峰吞吐' },
  // GPUs
  { id: 'gpu_4060', slot: 'gpu', name: 'RTX 4060 甜品卡', price: 12.0, watts: 130, perf: 2600, desc: '1080P 流畅光追，低功耗省电' },
  { id: 'gpu_4070ti', slot: 'gpu', name: 'RTX 4070 Ti Super 战神卡', price: 26.0, watts: 285, perf: 5600, desc: '2K 满帧光追神器' },
  { id: 'gpu_4090', slot: 'gpu', name: 'RTX 4090 24G 旗舰核弹', price: 48.0, watts: 450, perf: 9800, desc: '4K 光追与本地 AI 霸主（需 ≥850W 电源）' },
  { id: 'gpu_5090', slot: 'gpu', name: 'RTX 5090 蛙皇典藏卡', price: 78.0, watts: 575, perf: 15200, desc: '终极算力神卡（强烈建议配 1200W 白金电源！）' },
  // PSUs
  { id: 'psu_550', slot: 'psu', name: '550W 铜牌直出电源', price: 3.2, watts: 550, perf: 100, desc: '额定 550W，适合甜品级配置' },
  { id: 'psu_850', slot: 'psu', name: '850W 金牌全模组电源', price: 8.5, watts: 850, perf: 350, desc: '额定 850W ATX3.0，稳带 4090' },
  { id: 'psu_1200', slot: 'psu', name: '1200W 白金全模组电源', price: 16.5, watts: 1200, perf: 700, desc: '额定 1200W，驾驭一切双烤旗舰' },
];
export const PC_PART_MAP = Object.fromEntries(PC_PARTS.map((p) => [p.id, p]));

export function evaluatePc(build) {
  const issues = [];
  const warnings = [];
  const required = [
    ['case', '机箱'],
    ['psu', '电源'],
    ['mobo', '主板'],
    ['cpu', 'CPU'],
    ['cooler', '散热器'],
    ['ram', '内存条'],
    ['ssd', 'M.2 固态硬盘'],
    ['gpu', '独立显卡'],
  ];
  for (const [k, label] of required) {
    if (!build[k] || !PC_PART_MAP[build[k]]) issues.push('未安装「' + label + '」');
  }
  const mobo = PC_PART_MAP[build.mobo];
  const cpu = PC_PART_MAP[build.cpu];
  const cooler = PC_PART_MAP[build.cooler];
  const gpu = PC_PART_MAP[build.gpu];
  const psu = PC_PART_MAP[build.psu];

  if (mobo && cpu && mobo.socket !== cpu.socket) {
    issues.push('接口不兼容：主板是 ' + mobo.socket + '，而 CPU 是 ' + cpu.socket + '！');
  }
  const cableLabels = {
    atx24: '24Pin 主板供电线',
    cpu8: '8Pin CPU 供电线',
    gpuPcie: 'PCIe 显卡供电线',
    frontPanel: '机箱开机跳线 (F_PANEL)',
  };
  for (const [ck, lbl] of Object.entries(cableLabels)) {
    if (!build.cables?.[ck]) issues.push('未插线：' + lbl);
  }

  let watts = 0;
  let score = 0;
  let value = 0;
  for (const [k] of required) {
    const p = PC_PART_MAP[build[k]];
    if (!p) continue;
    if (k !== 'psu') watts += p.watts || 0;
    score += p.perf || 0;
    value += p.price || 0;
  }
  const psuWatts = psu?.watts || 0;
  if (psu && watts > psuWatts * 0.92) {
    issues.push('电源功率不足：整机满载约 ' + watts + 'W，超过 ' + psuWatts + 'W 电源安全阈值，点亮即重启！');
  }

  // Thermal paste & cooling calculation!
  let temp = 36;
  if (cpu) {
    const coolCap = cooler?.coolPower || 60;
    const pastePenalty = build.thermalPaste ? 0 : 48;
    const loadHeat = Math.max(0, (cpu.watts - coolCap * 0.55) * 0.25);
    temp = Math.round(clamp(38 + loadHeat + pastePenalty, 34, 105));
    if (!build.thermalPaste) {
      issues.push('CPU 过热保护触发（' + temp + '°C）！忘记涂抹散热硅脂了，请先拆下散热器补涂硅脂！');
    } else if (temp >= 88) {
      warnings.push('烤机温度偏高（' + temp + '°C），建议升级双塔风冷或 360 水冷');
    }
  }
  if (build.sideOpen) {
    warnings.push('提示：钢化玻璃侧板尚未拧紧盖上（防尘效果会下降）');
  }

  const ok = issues.length === 0;
  return { ok, issues, warnings, watts, psuWatts, score: ok ? Math.round(score) : 0, temp, value: +value.toFixed(2) };
}

export function buyPcPart(s, partId) {
  const p = PC_PART_MAP[partId];
  if (!p || !spendCityCoins(s, p.price)) return false;
  s.city.pcInventory[partId] = (s.city.pcInventory[partId] || 0) + 1;
  return p;
}

export function installPcPart(s, partId) {
  const p = PC_PART_MAP[partId];
  if (!p || !(s.city.pcInventory[partId] > 0)) return null;
  const pc = s.city.myPc;
  if (p.slot === 'cpu' && !pc.mobo) return { error: '请先安装主板，再安装 CPU！' };
  if (p.slot === 'cooler' && !pc.cpu) return { error: '请先安装 CPU，再安装散热器！' };
  if (p.slot === 'ram' && !pc.mobo) return { error: '请先安装主板，再插内存条！' };
  if (p.slot === 'ssd' && !pc.mobo) return { error: '请先安装主板，再拧入 M.2 固态硬盘！' };
  if (p.slot === 'gpu' && !pc.mobo) return { error: '请先安装主板，再插入显卡！' };
  if (p.slot !== 'case' && !pc.case) return { error: '请先放好机箱！' };
  if (p.slot === 'mobo' && !pc.sideOpen) return { error: '请先拧开玻璃侧板再装硬件！' };
  if (!pc.sideOpen && p.slot !== 'case') return { error: '请先点击拧开侧板螺丝打开机箱！' };

  // Return old part in that slot to inventory
  const prev = pc[p.slot];
  if (prev) s.city.pcInventory[prev] = (s.city.pcInventory[prev] || 0) + 1;
  s.city.pcInventory[partId]--;
  if (s.city.pcInventory[partId] <= 0) delete s.city.pcInventory[partId];
  pc[p.slot] = partId;
  pc.booted = false;
  if (p.slot === 'cpu') pc.thermalPaste = false;
  return { installed: p, swapped: prev };
}

export function removePcPart(s, slot) {
  const pc = s.city.myPc;
  const cur = pc[slot];
  if (!cur) return false;
  if (!pc.sideOpen && slot !== 'case') return false;
  if (slot === 'cpu' && pc.cooler) return false; // must remove cooler before CPU!
  s.city.pcInventory[cur] = (s.city.pcInventory[cur] || 0) + 1;
  pc[slot] = null;
  pc.booted = false;
  if (slot === 'cpu') pc.thermalPaste = false;
  return true;
}

export function generatePcOrders(rng = Math.random) {
  const pool = [
    { id: 'ord_office', title: '程序员蛙的实用主机', minScore: 4500, socket: null, reward: 12.5, desc: '要求：装机通过自检点亮、涂硅脂盖侧板，且 3DMark 跑分 ≥ 4,500' },
    { id: 'ord_gamer', title: '电竞主播蛙的 2K 战神机', minScore: 9500, socket: 'AM5', reward: 26.0, desc: '要求：必须使用 AM5 锐龙平台，点亮通过烤机，跑分 ≥ 9,500' },
    { id: 'ord_creator', title: 'AI 工作室 4K 渲染怪兽', minScore: 16500, socket: null, reward: 52.0, desc: '要求：点亮且温度 < 85°C，3DMark 跑分 ≥ 16,500（超高装机工费！）' },
    { id: 'ord_intel', title: '发烧友的 Intel 旗舰海景房', minScore: 12000, socket: 'LGA1700', reward: 36.0, desc: '要求：使用 LGA1700 平台，点亮并盖紧侧板，跑分 ≥ 12,000' },
  ];
  const pick = [...pool].sort(() => rng() - 0.5).slice(0, 3);
  return pick;
}

export function completePcOrder(s, idx) {
  const ord = s.city.pcOrders?.[idx];
  if (!ord) return null;
  const pc = s.city.myPc;
  const res = evaluatePc(pc);
  if (!res.ok || !pc.booted) return { error: '请先在装机模拟器中完成装机并成功通电点亮跑分！' };
  if (pc.sideOpen) return { error: '客户要求盖紧侧板螺丝才能交付哦！' };
  if (res.score < ord.minScore) return { error: '当前跑分 ' + res.score + ' 未达到客户要求的 ' + ord.minScore + '！' };
  if (ord.socket && PC_PART_MAP[pc.cpu]?.socket !== ord.socket) {
    return { error: '客户指定要 ' + ord.socket + ' 平台 CPU！' };
  }
  // Customer pays full hardware value + juicy labor fee!
  const totalPay = +(res.value + ord.reward).toFixed(2);
  addCityCoins(s, totalPay);
  s.city.myPc = freshPcBuild();
  s.city.stats.pcsBuilt++;
  adjustNeeds(s, { mood: 15, energy: -10 });
  s.city.pcOrders[idx] = generatePcOrders()[0];
  return { hardware: res.value, labor: ord.reward, total: totalPay, title: ord.title };
}

// ---------- ENTERTAINMENT: Market, Swimming Pool, Amusement Park ----------
export const MARKET_FOODS = [
  { id: 'skewer', name: '炭火秘制烤串', desc: '饱腹 +35 · 心情 +12', price: 0.8, delta: { hunger: 35, mood: 12 } },
  { id: 'oden', name: '暖心关东煮拼盘', desc: '饱腹 +45 · 体力 +15 · 健康 +5', price: 1.2, delta: { hunger: 45, energy: 15, health: 5 } },
  { id: 'boba', name: '招牌黑糖波霸奶茶', desc: '心情 +28 · 饱腹 +20 · 体力 +12', price: 1.0, delta: { mood: 28, hunger: 20, energy: 12 } },
  { id: 'seafood', name: '星湾鲜鱼海鲜大餐', desc: '饱腹 +85 · 体力 +45 · 健康 +20 · 心情 +25', price: 3.2, delta: { hunger: 85, energy: 45, health: 20, mood: 25 } },
];

export const PLUSHIES = [
  { id: 'plush_crown', name: '皇冠金蛙玩偶', rarity: '限定', col: '#fbbf24' },
  { id: 'plush_astro', name: '宇航员奶蛙', rarity: '稀有', col: '#60a5fa' },
  { id: 'plush_boba', name: '波霸奶茶熊', rarity: '可爱', col: '#f472b6' },
  { id: 'plush_cat', name: '橘猫抱枕', rarity: '可爱', col: '#fb923c' },
  { id: 'plush_shark', name: '呆萌蓝鲨', rarity: '稀有', col: '#38bdf8' },
  { id: 'plush_dragon', name: '星穹小青龙', rarity: '传说', col: '#34d399' },
];
export const PLUSHIE_MAP = Object.fromEntries(PLUSHIES.map((p) => [p.id, p]));

export function buyMarketFood(s, id) {
  const item = MARKET_FOODS.find((x) => x.id === id);
  if (!item || !spendCityCoins(s, item.price)) return null;
  adjustNeeds(s, item.delta);
  return item;
}

export function finishSwim(s, strokes = 12, perfectBreaths = 3) {
  const prize = +(1.2 + strokes * 0.12 + perfectBreaths * 0.6).toFixed(2);
  addCityCoins(s, prize);
  adjustNeeds(s, { energy: -14, hunger: -10, mood: 32, health: 24 });
  s.city.stats.swims++;
  return { prize, mood: 32, health: 24 };
}

export function rideFerrisWheel(s) {
  if (!spendCityCoins(s, 1.5)) return false;
  adjustNeeds(s, { mood: 45, energy: 10 });
  s.city.stats.gamesPlayed++;
  return true;
}

export function claimClawPrize(s, plushieId) {
  const p = PLUSHIE_MAP[plushieId];
  if (!p) return null;
  const isNew = !s.city.plushies.includes(plushieId);
  if (isNew) s.city.plushies.push(plushieId);
  else addCityCoins(s, 2.2); // duplicate converts to bonus city coins!
  adjustNeeds(s, { mood: 22 });
  s.city.stats.gamesPlayed++;
  return { plushie: p, isNew, dupPay: isNew ? 0 : 2.2 };
}

export function finishBalloonGame(s, hits = 0) {
  const pay = +(hits * 0.45).toFixed(2);
  if (pay > 0) addCityCoins(s, pay);
  s.city.tickets = (s.city.tickets || 0) + hits * 10;
  adjustNeeds(s, { mood: Math.min(35, 8 + hits * 2), energy: -5 });
  s.city.stats.gamesPlayed++;
  return { hits, pay, tickets: hits * 10 };
}
