import {
  zones,
  allZones,
  getZone,
  skills,
  skillCap,
  crews,
  relics,
  wonders,
  constellations,
  expeditions,
  curios,
  milestones,
  qualities,
  qualityLabels,
  themes,
  key,
  fmt,
  level,
  price,
  crewPrice,
  relicPrice,
  constellationCost,
  totalCrews,
  completedWonders,
  codexMult,
  riftMult,
  globalMult,
  feverActive,
  feverReady,
  feverDuration,
  duration,
  smeltDuration,
  mineHopperCap,
  haulHopperCap,
  wage,
  bagTotal,
  ingotTotal,
  saleUnit,
  saleValue,
  ingotValue,
  saleTotal,
  gate,
  fresh,
  restore,
  work,
  rates,
  addFever,
  activateFever,
  collectMineHopper,
  collectHaulHopper,
  queueSmelt,
  stokeSmelter,
  collectIngots,
  canBuildWonder,
  buildWonder,
  startExpedition,
  claimExpedition,
  riftEnemyStats,
  riftReward,
  buyConstellation,
  forage,
  guideStep,
  ensureOrders,
  orderProgress,
  completeOrder,
  upgrade,
  hireCrew,
  buyRelic,
  claimMilestone,
  unclaimedCount,
  canPrestige,
  prestigeStarlightGain,
  prestige,
  sell,
  sellIngot,
  travel,
  enemyStats,
  playerStats,
  reward,
} from './rules.js';
import { icon } from './icons.js';
import { World } from './world.js';
import { drawMap } from './atlas.js';
import { sites, caveSites, citySites, interiorSites } from './terrain.js';
import { getThumb } from './thumbnails.js?v=4';
import { Duel, applyPeerState } from './battle.js';
import { PeerLink } from './link.js';
import {
  cityCoins,
  fmtCity,
  fmtCityShort,
  railStatus,
  HOUSES,
  ENTERABLE_INTERIORS,
  enterInterior,
  exitInterior,
  finishSwim,
} from './cityRules.js';
import { mini, isCityPanel, renderCityPanel, handleCityAction, tickCityMiniGames, onCitySiteUse } from './cityUi.js';

const $ = (id) => document.getElementById(id);
const modal = $('modal');

let state = fresh();
let loadNote = '';
let offline = null;

try {
  const raw = localStorage.getItem(key);
  if (raw) {
    state = restore(JSON.parse(raw));
    const seconds = (Date.now() - state.stamp) / 1000;
    const result = work(state, seconds);
    if (seconds > 30 && (result.cycles || result.coins || result.items || result.smelted || result.expReady)) {
      offline = result;
    }
  }
} catch {
  loadNote = '存档读取失败，当前使用新档';
}
state.stamp = Date.now();
ensureOrders(state);
if (state.hotOre < 0 || Math.floor(state.hotOre / 3) !== state.zone) {
  state.hotOre = state.zone * 3 + Math.floor(Math.random() * 3);
}
if (state.hotIngot < 0) state.hotIngot = state.zone;

let world = null;
let worldReady = false;
let screen = '';
let smeltZonePick = null;
let nearSite = null;
let nearWild = null;
let nearMeteor = null;
let duel = null;
let duelResult = '';
let aimStart = 0;
let guard = false;
let aiTimer = 0;
let shotLock = 0;
let network = null;
let peerSide = 0;
let waitingShot = false;
let signalBusy = false;
let netStatus = '';
let invite = '';
let reply = '';
let saveProblem = false;
let lastPersist = 0;
let notificationTimer = 0;
let lastBoost = 0;
let lastStoke = 0;
let boostCombo = 0;
let lastComboTime = 0;
let hotTimer = 0;
let meteorTimer = 25;
let helpSubdued = false;

const packLink = (code) => location.href.split('#')[0] + '#join=' + code;
const formatOre = (id) => getZone(Math.floor(id / 3)).ore[id % 3];
const badge = (id) => '<span class="tagIcon">' + icon(id) + '</span>';
const thumb = (id, cls = '') => {
  const src = getThumb(id);
  return src ? '<img class="thumb3d ' + cls + '" src="' + src + '" alt="">' : badge('gem');
};
const btn = (action, label, cls = 'secondary', disabled = false, attrs = '') =>
  '<button class="' +
  cls +
  '" data-action="' +
  action +
  '" ' +
  attrs +
  (disabled ? ' disabled' : '') +
  '>' +
  label +
  '</button>';
const row = (lead, name, note, control = '', extraCls = '') =>
  '<div class="row ' +
  extraCls +
  '">' +
  lead +
  '<div class="data"><b>' +
  name +
  '</b><small>' +
  note +
  '</small></div>' +
  control +
  '</div>';
const bar = (v, max) => Math.max(0, Math.min(100, (v / Math.max(1e-6, max)) * 100)) + '%';
const pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
const fmtTime = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? m + '分' + String(r).padStart(2, '0') + '秒' : r + '秒';
};

// Expressive Web Audio synthesizer
let audio;
const scaleNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
function ensureAudio() {
  if (!state.sound) return null;
  try {
    audio ||= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}
function tone(f = 440, dur = 0.12, type = 'sine', vol = 0.04, glide = 1.25) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const t = ctx.currentTime;
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(60, f * glide), t + dur * 0.65);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {}
}
function chord(notes, spacing = 0.055, vol = 0.038) {
  const ctx = ensureAudio();
  if (!ctx) return;
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', vol, 1.03), i * spacing * 1000));
}
function playCoin() {
  tone(987.77, 0.08, 'triangle', 0.04, 1.05);
  setTimeout(() => tone(1318.5, 0.14, 'sine', 0.042, 1.02), 55);
}
function playFever() {
  chord([523.25, 659.25, 783.99, 1046.5, 1318.5], 0.06, 0.046);
}

function toast(s) {
  const el = $('toast');
  if (!el) return;
  el.textContent = s;
  el.classList.add('show');
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function popText(text, cls = 'gold', pos = null) {
  if (state.floatPops === false && cls !== 'dmg') return;
  const layer = $('floatLayer');
  if (!layer) return;
  const p = pos || world?.heroScreen() || { x: 50, y: 45 };
  const el = document.createElement('div');
  el.className = 'floatPop ' + cls;
  el.textContent = text;
  el.style.left = Math.max(12, Math.min(88, p.x + (Math.random() - 0.5) * 4)) + '%';
  el.style.top = Math.max(16, Math.min(80, p.y - 2 + (Math.random() - 0.5) * 3)) + '%';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

function save() {
  state.stamp = Date.now();
  const snap = world?.snapshot();
  if (snap) state.place = snap;
  try {
    localStorage.setItem(key, JSON.stringify(state));
    saveProblem = false;
  } catch {
    saveProblem = true;
  }
  lastPersist = performance.now();
}

function readyOrdersCount() {
  return (state.orders || []).filter((o) => {
    const [cur, need] = orderProgress(state, o);
    return cur >= need;
  }).length;
}

function expIsReady() {
  return Boolean(state.expedition && state.expedition.elapsed >= state.expedition.duration);
}

function updateHudBadges() {
  const orderReady = readyOrdersCount() + unclaimedCount(state);
  const ordDot = $('btnOrders')?.querySelector('.badgeDot');
  if (ordDot) ordDot.hidden = orderReady === 0;

  const hopperAlert =
    (state.hoppers?.mine || 0) >= Math.max(2, Math.floor(mineHopperCap(state) * 0.6)) ||
    (state.hoppers?.haul || 0) >= Math.max(15, Math.floor(haulHopperCap(state) * 0.6));
  const wonderReady = Object.keys(wonders).some((id) => canBuildWonder(state, id));
  const canHire = Object.keys(crews).some((k) => state.crews[k] < crews[k].max && state.gold >= crewPrice(state, k));
  const campDot = $('btnCamp')?.querySelector('.badgeDot');
  if (campDot) campDot.hidden = !(hopperAlert || wonderReady || expIsReady() || (totalCrews(state) < 4 && canHire));

  const smeltAlert =
    (state.smelt?.ready || 0) > 0 || ((state.smelt?.queue || 0) === 0 && (state.bag[state.zone * 3] || 0) >= 3);
  const smDot = $('btnSmelt')?.querySelector('.badgeDot');
  if (smDot) smDot.hidden = !smeltAlert;

  const starBuyable = Object.keys(constellations).some(
    (k) => (state.constellations?.[k] || 0) < constellations[k].max && (state.starlight || 0) >= constellationCost(state, k),
  );
  const bagDot = $('btnBag')?.querySelector('.badgeDot');
  if (bagDot) bagDot.hidden = !starBuyable;
}

const INTERIOR_NAMES = {
  home: '我的3D自宅',
  tea: '啵啵奶茶店 · 内景',
  pcshop: '极客数码装机城 · 内景',
  bank: '蛙行金融中心 · 内景',
  hospital: '青蛙中心医院 · 内景',
  arcade: '星光室内电玩城 · 内景',
};

function wallet() {
  const lv = level(state);
  const prevXp = 30 * (lv - 1) * (lv - 1);
  const nextXp = 30 * lv * lv;
  const inCity = state.cityMode !== 'camp';
  document.body.classList.toggle('in-city', inCity);
  document.body.classList.toggle('in-home', ENTERABLE_INTERIORS.includes(state.cityMode));
  document.body.classList.toggle('force-touch', state.mobileStick === 'on');
  document.body.classList.toggle('hide-touch', state.mobileStick === 'off');

  $('gold').textContent = inCity ? fmtCityShort(cityCoins(state)) : fmt(state.gold);
  $('shards').textContent = fmt(state.shards);
  $('rank').textContent = 'Lv.' + lv;
  $('xpFill').style.width = bar(state.xp - prevXp, nextXp - prevXp);

  // Update Sims-style City Needs HUD bar when in City/Home
  const needsEl = $('cityNeeds');
  if (needsEl) {
    needsEl.hidden = !inCity;
    if (inCity && state.city?.needs) {
      const n = state.city.needs;
      $('needEnergy').style.width = Math.round(n.energy) + '%';
      $('needHunger').style.width = Math.round(n.hunger) + '%';
      $('needMood').style.width = Math.round(n.mood) + '%';
      $('needHealth').style.width = Math.round(n.health) + '%';
      $('needEnergyTxt').textContent = Math.round(n.energy);
      $('needHungerTxt').textContent = Math.round(n.hunger);
      $('needMoodTxt').textContent = Math.round(n.mood);
      $('needHealthTxt').textContent = Math.round(n.health);
    }
  }

  const sp = $('starPill');
  if (sp) {
    sp.hidden = inCity || !(state.starlight > 0 || state.charters > 0);
    $('starlight').textContent = fmt(state.starlight || 0);
  }

  const mult = globalMult(state);
  const mb = $('multBadge');
  if (mb) {
    mb.hidden = inCity || (mult <= 1.01 && !state.charters);
    mb.textContent = (state.charters ? '★' + state.charters + ' ' : '') + '×' + mult.toFixed(2);
  }

  const r = rates(state);
  const parts = [];
  if (r.goldPerSec >= 0.1) parts.push('+' + (r.goldPerSec >= 10 ? fmt(r.goldPerSec) : r.goldPerSec.toFixed(1)) + '金/秒');
  if (r.orePerSec >= 0.05) parts.push('+' + r.orePerSec.toFixed(1) + '矿/秒');
  const rt = $('rateTag');
  if (rt) {
    rt.hidden = inCity || parts.length === 0;
    rt.textContent = parts.join(' · ');
  }

  const qb = $('qualQuick');
  if (qb) qb.textContent = '画质 · ' + (qualityLabels[state.quality]?.name || '高画质');

  document.body.classList.toggle('fever', !inCity && feverActive(state));
  updateHudBadges();
}

function regionUI() {
  const z = getZone(state.zone);
  $('regionName').textContent = duel
    ? duel.mode === 'rift'
      ? '无尽裂隙 · 第 ' + duel.index + ' 层'
      : duel.mode === 'pve'
        ? z.enemies[duel.index]
        : '林间竞技场'
    : state.cityMode === 'home'
      ? HOUSES[state.city?.house]?.name || '我的3D自宅'
      : ENTERABLE_INTERIORS.includes(state.cityMode)
        ? INTERIOR_NAMES[state.cityMode]
        : state.cityMode === 'city'
          ? '蛙境大都会'
          : world?.cavern
            ? z.name + ' · 矿洞'
            : z.name;
}

let currentGuideAction = '';
function guideUI() {
  if (state.cityMode !== 'camp') {
    const c = state.city;
    const d = c.delivery;
    let title = '自由漫步 240m 蛙境大都会，走入 6 座 3D 建筑体验实景生活！';
    let sub = '按 M 打开城市地图一键导航，走近建筑大门可步入 3D 内景';
    let cta = '城市速览';
    let action = 'panel-city-guide';
    let target = null;
    if (state.cityMode === 'home') {
      title = '温馨自宅 · 躺上 3D 卧床休息、摆家具或使用自装 3D 电脑';
      sub = '走到入户大门可回到大街，电脑桌可拉近 3D 机箱镜头';
      cta = '3D家具';
      action = 'panel-homeShop';
    } else if (state.cityMode === 'tea') {
      title = '啵啵奶茶店 3D 吧台：1号备料 → 2号萃茶 → 3号摇茶 → 4号收银台';
      sub = '亲手在 3D 门店走位制作奶茶递给柜台前的顾客奶蛙';
      cta = '去1号台';
      action = 'tea-walk-prep';
    } else if (state.cityMode === 'pcshop') {
      title = '极客数码装机城：走近中央 3D 装机台体验 360° 实景装机！';
      sub = '左侧展柜买 3D 硬件，右侧前台接高薪客户装机委托单';
      cta = '打开装机台';
      action = 'open-pc-3d';
    } else if (ENTERABLE_INTERIORS.includes(state.cityMode)) {
      title = INTERIOR_NAMES[state.cityMode] + ' · 走近内部设施按 E 互动';
      sub = '走到南侧蓝色门垫即可走出建筑回到城市大街';
      cta = '走出大街';
      action = 'city-exit-interior';
    } else if (d) {
      title = d.picked ? '外卖已取餐！骑电驴火速送往「' + d.dropoffName + '」' : '先骑电驴前往「' + d.pickupName + '」取餐！';
      sub = d.title + ' · 顺着金色地面导航前往（剩余 ' + Math.ceil(d.left) + '秒）';
      cta = '查看订单';
      action = 'panel-delivery';
      target = d.picked ? d.dropoff : d.pickup;
    } else if (c.brick?.carrying) {
      title = '正扛着 3D 红砖！快搬到右侧「工地砌墙区」砌高砖墙';
      sub = '完美连击 ×' + c.brick.streak + ' · 砖墙会实时增高';
      cta = '指引砌墙';
      action = 'city-guide-brick';
      target = 'brickWall';
    }
    currentGuideAction = action;
    $('guideStep').textContent = ENTERABLE_INTERIORS.includes(state.cityMode) ? '3D 内景' : '大都会';
    $('guideTitle').textContent = title;
    $('guideSub').textContent = sub;
    $('guideFill').style.width = '100%';
    $('guideBtn').textContent = cta;
    const gThumb = $('guideThumb');
    const gImg = getThumb(state.cityMode === 'tea' ? 'food-boba' : state.cityMode === 'pcshop' ? 'pc-case_fish' : 'city-scooter');
    if (gThumb && gImg && gThumb.dataset.k !== 'city-' + state.cityMode) {
      gThumb.innerHTML = '<img src="' + gImg + '" alt="">';
      gThumb.dataset.k = 'city-' + state.cityMode;
    }
    if (worldReady && !duel && target) world.setGuide(target);
    return;
  }
  const g = guideStep(state);
  currentGuideAction = g.action;
  $('guideStep').textContent = g.step <= 4 ? '新手引导 ' + g.step + '/' + g.total : '开拓目标 ' + g.step + '/' + g.total;
  $('guideTitle').textContent = g.title;
  $('guideSub').textContent = g.sub;
  $('guideFill').style.width = bar(g.cur, g.need);
  $('guideBtn').textContent = g.cta;
  const imgSrc = getThumb(g.thumb);
  const wrap = $('guideThumb');
  if (wrap) {
    const html = imgSrc ? '<img src="' + imgSrc + '" alt="">' : icon('flag', 20);
    if (wrap.dataset.k !== g.thumb + (imgSrc ? '1' : '0')) {
      wrap.innerHTML = html;
      wrap.dataset.k = g.thumb + (imgSrc ? '1' : '0');
    }
  }
  if (worldReady && !duel) {
    if (world.meteor) world.setGuide('meteor');
    else if (g.target) world.setGuide(g.target);
    else world.setGuide(null);
  }
}

function worklineUI() {
  const core = $('workCore');
  if (!core) return;
  const modeKey = state.job || 'idle';
  if (core.dataset.mode !== modeKey) {
    core.dataset.mode = modeKey;
    if (!state.job) {
      core.innerHTML =
        '<button class="workBtn" data-action="quick-mine">' +
        icon('pick', 14) +
        ' 开始采矿</button>' +
        '<button class="workBtn haul" data-action="quick-haul">' +
        icon('brick', 14) +
        ' 去搬砖</button>';
    } else {
      const isMine = state.job === 'mine';
      core.innerHTML =
        '<span>' +
        icon(isMine ? 'pick' : 'brick', 15) +
        '</span><b>' +
        (isMine ? '采矿中' : '搬砖中') +
        '</b><span class="meter"><i id="jobMeter" style="width:' +
        pct(state.progress / duration(state)) +
        '"></i></span>' +
        '<button class="workBtn boost" data-action="boost" title="鼓劲加速并充能共振（F）">' +
        icon('bolt', 14) +
        ' 鼓劲 [F]</button>' +
        '<button class="workBtn ghost" data-action="switch-job" title="切换采矿/搬砖">' +
        icon(isMine ? 'brick' : 'pick', 14) +
        '</button>' +
        '<button class="workBtn ghost" data-action="stop" title="暂停作业">' +
        icon('pause', 13) +
        '</button>';
    }
  }
  semiAlertsUI();
  feverUI();
}

// CLICK-PROOF: Never replaces button DOM nodes — only toggles .hidden and updates textContent!
function semiAlertsUI() {
  const mHop = state.hoppers?.mine || 0;
  const hHop = state.hoppers?.haul || 0;
  const smReady = state.smelt?.ready || 0;

  const bMine = $('alertMine');
  if (bMine) {
    const show = mHop >= Math.max(2, Math.floor(mineHopperCap(state) * 0.45));
    bMine.hidden = !show;
    if (show) {
      const bonus = 35 + 15 * (state.constellations?.hoard || 0);
      bMine.textContent = '📦 收矿 ×' + mHop + ' (+' + bonus + '%)';
    }
  }
  const bHaul = $('alertHaul');
  if (bHaul) {
    const show = hHop >= Math.max(15, Math.floor(haulHopperCap(state) * 0.45));
    bHaul.hidden = !show;
    if (show) {
      const bonus = 1.3 + 0.15 * (state.constellations?.hoard || 0);
      bHaul.textContent = '💰 领赏 +' + fmt(Math.round(hHop * bonus));
    }
  }
  const bIngot = $('alertIngot');
  if (bIngot) {
    bIngot.hidden = smReady <= 0;
    if (smReady > 0) bIngot.textContent = '🔥 取锭 ×' + smReady;
  }
  const bExp = $('alertExp');
  if (bExp) {
    const ready = expIsReady();
    bExp.hidden = !ready;
    if (ready) bExp.textContent = '🧭 远征凯旋！领宝箱';
  }
}

// CLICK-PROOF: Persistent DOM nodes for Fever button and progress bar!
function feverUI() {
  const ready = feverReady(state);
  const triggerBtn = $('feverTriggerBtn');
  const box = $('feverBox');
  if (triggerBtn) triggerBtn.hidden = !ready;
  if (box) box.hidden = ready;
  if (ready) return;
  const fill = $('feverFill'),
    lbl = $('feverLabel');
  if (!fill || !lbl) return;
  if (feverActive(state)) {
    fill.style.width = bar(state.feverTime, feverDuration(state));
    lbl.textContent = '🔥 狂热 ' + Math.ceil(state.feverTime) + 's';
  } else {
    fill.style.width = Math.min(100, Math.round(state.fever || 0)) + '%';
    lbl.textContent = '共振 ' + Math.round(state.fever || 0) + '%';
  }
}

// CLICK-PROOF: Updates live numbers & affordability inside open modals IN-PLACE without ever tearing down buttons!
function syncOpenModal() {
  if (!modal.open || !screen) return;
  const sm = $('smeltProg');
  if (sm && state.smelt.queue > 0) sm.style.width = pct(state.smelt.progress / smeltDuration(state));
  const sq = $('smeltQueueText');
  if (sq) sq.textContent = '正在冶炼「' + getZone(state.smelt.zone).ingot + '」· 剩余 ' + (state.smelt.queue || 0) + ' 块';
  const ep = $('liveExpProg');
  if (ep && state.expedition) {
    ep.style.width = bar(state.expedition.elapsed, state.expedition.duration);
    const et = $('liveExpTime');
    if (et) {
      et.textContent =
        state.expedition.elapsed >= state.expedition.duration
          ? '已凯旋！点击下方按钮领取战利品'
          : '剩余 ' + fmtTime(state.expedition.duration - state.expedition.elapsed);
    }
    const eb = $('liveExpClaim');
    if (eb) eb.disabled = !expIsReady();
  }
  const r = rates(state);
  const cg = $('liveCampGold');
  if (cg) cg.textContent = '+' + (r.goldPerSec >= 10 ? fmt(r.goldPerSec) : r.goldPerSec.toFixed(1)) + '/秒';
  const co = $('liveCampOre');
  if (co) co.textContent = '+' + r.orePerSec.toFixed(2) + '/秒';
  const mh = $('liveMineHop');
  if (mh) mh.textContent = (state.hoppers?.mine || 0) + '/' + mineHopperCap(state);
  const hh = $('liveHaulHop');
  if (hh) hh.textContent = fmt(state.hoppers?.haul || 0) + '/' + fmt(haulHopperCap(state));

  // Dynamically enable/disable cost-tagged buttons in-place without recreating DOM nodes!
  modal.querySelectorAll('button[data-cost-gold]').forEach((b) => {
    const cost = Number(b.dataset.costGold);
    const can = state.gold >= cost;
    if (b.disabled === can) {
      b.disabled = !can;
      b.classList.toggle('primary', can);
      b.classList.toggle('secondary', !can);
    }
  });
  modal.querySelectorAll('button[data-cost-shards]').forEach((b) => {
    const cost = Number(b.dataset.costShards);
    const can = state.shards >= cost;
    if (b.disabled === can) {
      b.disabled = !can;
      b.classList.toggle('primary', can);
      b.classList.toggle('secondary', !can);
    }
  });
  modal.querySelectorAll('button[data-cost-star]').forEach((b) => {
    const cost = Number(b.dataset.costStar);
    const can = (state.starlight || 0) >= cost;
    if (b.disabled === can) {
      b.disabled = !can;
      b.classList.toggle('primary', can);
      b.classList.toggle('secondary', !can);
    }
  });
}

function progressUI() {
  const m = $('jobMeter');
  if (m && state.job) m.style.width = pct(state.progress / duration(state));
  semiAlertsUI();
  feverUI();
  syncOpenModal();
}

function onHud(siteId, wild, meteor) {
  nearSite = siteId;
  nearWild = wild;
  nearMeteor = meteor;
  const el = $('interact');
  const mAct = $('mobileAct');
  if (!el) return;
  if (duel) {
    el.hidden = true;
    return;
  }
  el.classList.remove('wild', 'meteor');
  if (meteor) {
    el.hidden = false;
    el.classList.add('meteor');
    el.querySelector('span').textContent = '敲击彩虹流星陨晶（剩 ' + meteor.hp + ' 击 · 巨量奖励！）';
    if (mAct) mAct.textContent = '敲流星';
    return;
  }
  if (wild) {
    el.hidden = false;
    el.classList.add('wild');
    el.querySelector('span').textContent = wild.kind === 'chest' ? '开启河畔宝箱（左键/E）' : '敲碎发光晶簇（左键/E）';
    if (mAct) mAct.textContent = wild.kind === 'chest' ? '开宝箱' : '敲晶簇';
    return;
  }
  if (!siteId) {
    el.hidden = true;
    if (mAct) mAct.textContent = state.cityMode === 'camp' ? '挥镐' : '交互';
    return;
  }
  const list = world?.interiorId
    ? interiorSites[world.interiorId] || interiorSites.home
    : world?.cityArea
      ? citySites
      : world?.cavern
        ? caveSites
        : sites;
  const s = list[siteId];
  if (!s) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  let actionText = s.action;
  if (siteId === 'mine' && (state.hoppers?.mine || 0) > 0) actionText = '进入矿洞（矿车可收 ×' + state.hoppers.mine + '）';
  else if (siteId === 'haul' && (state.hoppers?.haul || 0) > 0) actionText = '领工钱箱 +' + fmt(Math.round(state.hoppers.haul * 1.3));
  else if (siteId === 'forge' && (state.smelt?.ready || 0) > 0) actionText = '收取精炼金锭 ×' + state.smelt.ready;
  else if (siteId === 'rail') actionText = state.rail?.built ? '乘高铁前往蛙境大都会' : '建设北行高铁 (Lv.35 + 1亿)';
  else if (siteId.startsWith('vein')) {
    const idx = Number(siteId.slice(-1));
    actionText = '定向开采 ' + getZone(state.zone).ore[idx] + '（耗 ' + (idx + 1) + ' 勘探点）';
  }
  el.querySelector('span').textContent = s.name + ' · ' + actionText;
  if (mAct) mAct.textContent = siteId === 'brickPile' ? '抱砖' : siteId === 'rail' || siteId === 'station' ? '高铁' : '交互';
}

function onForage(kind, screenPos) {
  const prevLv = level(state);
  const res = forage(state, kind);
  if (kind === 'meteor') {
    playFever();
    popText(
      '🌠 流星爆发! ' + formatOre(res.oreId) + '×' + res.qty + ' +' + fmt(res.coins) + '金 +' + res.shards + '晶片',
      'crit',
      screenPos,
    );
    toast(
      '敲碎彩虹流星！收获稀有矿与战利晶片' +
        (res.starlight ? ' +' + res.starlight + ' 星辉' : '') +
        (res.curio ? ' · ✨ 发现奇珍「' + res.curio.name + '」!' : ''),
    );
  } else if (res.kind === 'chest') {
    playCoin();
    popText(
      (res.crit ? '暴击 ×2! ' : '') + '+' + fmt(res.coins) + ' 金币' + (res.shards ? ' +' + res.shards + '晶片' : ''),
      res.crit ? 'crit' : 'gold',
      screenPos,
    );
  } else {
    chord([659.25, 880, 1046.5], 0.04, 0.036);
    popText(
      (res.crit ? '暴击! ' : '') + formatOre(res.oreId) + ' ×' + res.qty + '  +' + fmt(res.coins) + '金',
      res.crit ? 'crit' : 'ore',
      screenPos,
    );
  }
  if (feverReady(state)) toast('共振槽已满 100%！点击左下角「🔥 引爆狂热」释放 2.5× 收益！');
  if (level(state) > prevLv) {
    chord([523.25, 659.25, 783.99, 1046.5], 0.06, 0.042);
    world?.celebrate(0x9ff5c4, 22);
    toast('等级提升至 Lv.' + level(state) + '！');
  }
  save();
  wallet();
  guideUI();
  feverUI();
}

function cityCtx() {
  return {
    state,
    openPanel,
    closePanel,
    toast,
    popText,
    playCoin,
    playFever,
    tone,
    world,
    save,
    wallet,
    regionUI,
    worklineUI,
    guideUI,
  };
}

function onUse(siteId) {
  if (duel) return;
  if (onCitySiteUse(siteId, cityCtx())) return;
  if (siteId === 'mine') {
    if ((state.hoppers?.mine || 0) >= 2) {
      doHarvestMine();
      return;
    }
    enterCave(true);
    return;
  }
  if (siteId === 'exit') {
    enterCave(false);
    return;
  }
  if (siteId.startsWith('vein')) {
    prospect(Number(siteId.slice(-1)));
    return;
  }
  if (siteId === 'sign') {
    openPanel('orders');
    return;
  }
  if (siteId === 'travel') {
    openPanel('regions');
    return;
  }
  if (siteId === 'haul') {
    if ((state.hoppers?.haul || 0) >= 15) doHarvestHaul();
    openPanel('haul');
    return;
  }
  if (siteId === 'forge') {
    openPanel('smelt');
    return;
  }
  openPanel(siteId);
}

function enterCave(inside) {
  if (duel) return;
  if (!worldReady) {
    openPanel('lode');
    return;
  }
  if (inside) {
    world.switch(state, 'cave');
    if (state.job !== 'mine') startJob('mine', false);
    toast('进入地下矿洞 · 敲碎发光晶簇或在母脉处消耗勘探点定向开采');
  } else {
    world.returnToField('mine');
    toast('已返回地面营地');
  }
  regionUI();
  worklineUI();
  guideUI();
  save();
}

function startJob(kind, notify = true) {
  syncClock(false);
  if (state.job !== kind) {
    state.job = kind;
    state.progress = 0;
  }
  tone(kind === 'mine' ? 520 : 440);
  save();
  worklineUI();
  wallet();
  guideUI();
  if (notify) toast(kind === 'mine' ? '已开启采矿 · 按 F 鼓劲可快速积攒狂热' : '已开启砖场搬砖 · 按 F 鼓劲加速结算');
}

function doHarvestMine() {
  const res = collectMineHopper(state);
  if (!res) return;
  chord([587.33, 783.99, 1046.5], 0.045, 0.042);
  world?.celebrate(getZone(state.zone).gem, 24);
  world?.syncCamp(state);
  popText('📦 丰收暴击! ' + formatOre(res.last) + ' 等 ×' + res.items, res.rare ? 'rare' : 'ore');
  toast('倾倒矿车完成！暴击收获 ×' + res.items + ' 份矿石');
  save();
  wallet();
  worklineUI();
  guideUI();
  if (modal.open && ['camp', 'bag', 'smelt'].includes(screen)) openPanel(screen);
}

function doHarvestHaul() {
  const res = collectHaulHopper(state);
  if (!res) return;
  playCoin();
  chord([523.25, 659.25, 783.99], 0.045, 0.04);
  world?.celebrate(0xffd85e, 24);
  world?.syncCamp(state);
  popText('💰 领赏 +' + fmt(res.coins) + ' 金币 · 水车超频!', 'crit');
  toast('领取砖场工钱 +' + fmt(res.coins) + ' 金币！水车进入 ' + res.overclock + ' 秒超频运转！');
  save();
  wallet();
  worklineUI();
  guideUI();
  if (modal.open && ['camp', 'haul'].includes(screen)) openPanel(screen);
}

function doCollectIngots() {
  const res = collectIngots(state);
  if (!res) return;
  playFever();
  world?.celebrate(0xffc84d, 26);
  world?.syncCamp(state);
  popText('🔥 收取 ' + res.name + ' ×' + res.count, 'crit');
  toast('出炉！获得「' + res.name + '」×' + res.count + (res.newlyFound ? ' · 📖 解锁新图鉴 (+5% 全局)!' : ''));
  save();
  wallet();
  worklineUI();
  guideUI();
  if (modal.open && ['smelt', 'bag', 'shop', 'orders', 'wonders'].includes(screen)) openPanel(screen);
}

function doClaimExpedition() {
  const res = claimExpedition(state);
  if (!res) return;
  playFever();
  world?.celebrate(0xc084fc, 30);
  popText('🧭 远征凯旋 +' + fmt(res.coins) + '金 +' + res.shards + '晶片', 'crit');
  toast(
    '「' +
      res.name +
      '」满载归来！+' +
      fmt(res.coins) +
      ' 金、+' +
      res.shards +
      ' 晶片' +
      (res.ingotQty ? '、' + res.ingotName + '×' + res.ingotQty : '') +
      (res.starlight ? '、+' + res.starlight + ' 星辉' : '') +
      (res.curio ? ' · ✨ 发现稀有奇珍「' + res.curio.name + '」!' : ''),
  );
  save();
  wallet();
  worklineUI();
  guideUI();
  if (modal.open && ['expedition', 'codex', 'bag', 'camp'].includes(screen)) openPanel(screen);
}

function prospect(i) {
  if (!(i >= 0 && i < 3) || duel) return;
  const cost = i + 1;
  if (state.survey < cost) {
    toast('勘探点不足（' + state.survey + '/' + cost + '）· 每 3 轮采矿获得 1 点');
    if (modal.open && screen === 'lode') openPanel('lode');
    return;
  }
  state.survey -= cost;
  const id = state.zone * 3 + i;
  const n = Math.max(1, Math.round((3 - i) * globalMult(state)));
  state.bag[id] = (state.bag[id] || 0) + n;
  state.stats.totalOres += n;
  addFever(state, 18);
  save();
  chord([587.33, 880, 1174.66], 0.045, 0.04);
  world?.celebrate(getZone(state.zone).gem, 20);
  popText('定向开采 · ' + formatOre(id) + ' ×' + n, i === 2 ? 'rare' : 'ore');
  wallet();
  guideUI();
  feverUI();
  if (modal.open && ['lode', 'bag'].includes(screen)) openPanel(screen);
}

function syncClock(notify = true) {
  const now = Date.now();
  const elapsed = (now - state.stamp) / 1000;
  if (elapsed <= 0.05) return;
  const prevLv = level(state);
  const r = work(state, elapsed);
  state.stamp = now;
  if (r.cycles || r.coins || r.items || r.smelted || r.expReady || r.feverEnded || r.cityInterest || r.deliveryExpired) {
    if (r.cycles) addFever(state, r.cycles * 7);
    if (r.feverEnded) world?.syncCamp(state);
    wallet();
    guideUI();
    semiAlertsUI();
    syncOpenModal();
    world?.syncCamp(state);
    if (!duel && notify && !document.hidden) {
      if (r.deliveryExpired) {
        toast('⏰ 外卖订单超时自动取消了，下次跑快点哦！');
      } else if (r.cityInterest) {
        toast('🏦 蛙行银行存款自动结息 +' + fmtCity(r.cityInterest) + '！');
      } else if (r.expReady) {
        playFever();
        toast('🧭 奶蛙远征队满载凯旋！点击左下角按钮领取奇珍宝箱');
      } else if (r.smelted) {
        playCoin();
        popText('🔥 熔炉出锭 ×' + r.smelted, 'crit');
      } else if (r.items && r.last !== null) {
        popText(formatOre(r.last) + ' ×' + r.items + (r.rare ? ' ✨' : ''), r.rare ? 'rare' : 'ore');
        if (r.rare) chord([783.99, 1046.5, 1318.5], 0.05, 0.036);
      } else if (r.coins >= 8) {
        popText('+' + fmt(r.coins) + ' 金币', 'gold');
      }
    }
    if (level(state) > prevLv && notify) {
      chord([523.25, 659.25, 783.99, 1046.5], 0.06, 0.04);
      world?.celebrate(0x9ff5c4, 22);
      toast('升级！巡林矿工达到 Lv.' + level(state));
    }
    // IMPORTANT: Never call openPanel(screen) here! syncOpenModal() updates live values in-place so buttons NEVER break mid-click!
    save();
  }
}

function dialog(title, kicker, body, page = '') {
  $('modalTitle').textContent = title;
  $('kicker').textContent = kicker;
  $('modalBody').innerHTML = body;
  if (page) modal.dataset.page = page;
  else delete modal.dataset.page;
  if (!modal.open) modal.showModal();
}

function closePanel() {
  if (modal.open) modal.close();
  screen = '';
  world?.setPcBenchCam(false);
  world?.stopFishing3D();
}

modal.addEventListener('close', () => {
  if (modal.open) return;
  if (!duel && network) killNet();
  screen = '';
  world?.setPcBenchCam(false);
  world?.stopFishing3D();
});

function bagRows(trading) {
  const barRows = Object.entries(state.ingots || {})
    .filter(([, n]) => n > 0)
    .map(([zIdx, n]) => {
      const z = +zIdx;
      const hot = state.hotIngot === z;
      const unit = ingotValue(z, 1, state);
      return row(
        thumb('ingot-' + z, 'gold'),
        getZone(z).ingot + ' ×' + fmt(n) + ' <span class="pill">精炼锭</span>' + (hot ? ' <span class="pill hot">热销 +45%</span>' : ''),
        getZone(z).name + '高价精炼产物（可建奇观/交付订单）· 单价 ' + fmt(unit) + ' 金币',
        trading ? btn('sellingot-' + z, '出售 ' + fmt(ingotValue(z, n, state)), 'primary warm') : '',
        'ready',
      );
    })
    .join('');

  const oreRows = Object.entries(state.bag)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => {
      const oid = +id;
      const hot = state.hotOre === oid;
      const unit = saleUnit(oid, state);
      const unitStr = unit < 10 ? unit.toFixed(2) : fmt(unit);
      return row(
        thumb('ore-' + oid, oid % 3 === 2 ? 'rare' : ''),
        formatOre(oid) + ' ×' + fmt(n) + (hot ? ' <span class="pill hot">热销 +45%</span>' : ''),
        getZone(Math.floor(oid / 3)).name + ' · 原矿单价 ' + unitStr + ' 金（已调至 1/50，建议精炼成锭）',
        trading ? btn('sell-' + oid, '出售 ' + fmt(saleValue(oid, n, state))) : '',
      );
    })
    .join('');

  return barRows + oreRows || '<div class="empty">背包还是空的！走出门敲碎路边的发光晶簇，或点击左下角「开始采矿」吧。</div>';
}

function heatValue() {
  return 0.5 - 0.5 * Math.cos((performance.now() / 1350) * Math.PI * 2);
}

function campTabs(active) {
  return (
    '<div class="seg">' +
    btn('panel-camp', '🏗️ 营地设施', active === 'camp' ? 'primary' : 'secondary') +
    btn('panel-wonders', '🏛️ 奇观巨构 (' + completedWonders(state) + '/4)', active === 'wonders' ? 'primary warm' : 'secondary') +
    btn('panel-expedition', '🧭 远征派遣' + (expIsReady() ? ' (凯旋!)' : ''), active === 'expedition' ? 'primary' : 'secondary') +
    '</div>'
  );
}

function openPanel(k) {
  if (duel && !['help', 'profile', 'leave'].includes(k)) {
    closePanel();
    toast('对战进行中');
    return;
  }
  if (k === 'camp' && state.cityMode !== 'camp') k = 'city-guide';
  screen = k;
  if (k === 'pcBench') world?.setPcBenchCam(true);
  else if (world?.activity?.kind === 'pcbench') world.setPcBenchCam(false);
  if (isCityPanel(k) && renderCityPanel(k, state, dialog)) return;
  const z = getZone(state.zone);
  const p = playerStats(state);
  const lv = level(state);
  const r = rates(state);

  if (k === 'camp') {
    const mCap = mineHopperCap(state);
    const hCap = haulHopperCap(state);
    const mHop = state.hoppers?.mine || 0;
    const hHop = state.hoppers?.haul || 0;
    dialog(
      '营地扩建与半自动工坊',
      z.name + ' / CAMP EXPANSION',
      campTabs('camp') +
        '<div class="stats">' +
          '<div><small>实时金币</small><b class="gold" id="liveCampGold">+' + (r.goldPerSec >= 10 ? fmt(r.goldPerSec) : r.goldPerSec.toFixed(1)) + '/秒</b></div>' +
          '<div><small>实时矿石</small><b class="teal" id="liveCampOre">+' + r.orePerSec.toFixed(2) + '/秒</b></div>' +
          '<div><small>全局倍率</small><b class="purple">×' + r.mult.toFixed(2) + '</b></div>' +
        '</div>' +
        (mCap > 0 || hCap > 0
          ? '<div class="notice warm"><strong>半自动收菜加成：</strong>' +
            (mCap > 0 ? '矿车已攒 <b id="liveMineHop">' + mHop + '/' + mCap + '</b>　' : '') +
            (hCap > 0 ? '工钱箱已攒 <b id="liveHaulHop">' + fmt(hHop) + '/' + fmt(hCap) + '</b>' : '') +
            '<div class="dialogControls" style="margin-top:8px">' +
            (mCap > 0 ? btn('harvest-mine', '📦 倾倒收矿', mHop > 0 ? 'primary' : 'secondary', mHop <= 0) : '') +
            (hCap > 0 ? btn('harvest-haul', '💰 领赏并超频', hHop > 0 ? 'primary warm' : 'secondary', hHop <= 0) : '') +
            '</div></div>'
          : '<p class="intro">建造或升级后，<strong>3D 营地中会立刻出现对应矿机、巡逻奶蛙、双烟囱熔炉与冲天晶塔</strong>（Lv.1 / Lv.3 / Lv.6 均有明显外观进化）！</p>') +
        Object.entries(crews)
          .map(([id, v]) => {
            const cur = state.crews[id] || 0;
            const cost = crewPrice(state, id);
            const tierTag = cur >= 6 ? '三阶奇观' : cur >= 3 ? '二阶进阶' : cur >= 1 ? '一阶建成' : '未建造';
            return row(
              thumb('crew-' + id, cur >= 3 ? 'gold' : ''),
              v.name + ' · Lv.' + cur + '/' + v.max + ' <span class="pill tier">' + tierTag + '</span>',
              v.desc,
              btn(
                'crew-' + id,
                cur >= v.max ? '已满级' : icon('coin', 14) + ' ' + fmt(cost),
                state.gold >= cost && cur < v.max ? 'primary' : 'secondary',
                cur >= v.max || state.gold < cost,
                cur < v.max ? 'data-cost-gold="' + cost + '"' : '',
              ),
              state.gold >= cost && cur < v.max ? 'ready' : '',
            );
          })
          .join(''),
    );
  } else if (k === 'wonders') {
    dialog(
      '蛙境奇观巨构工程',
      '终极 3D 地标建筑 / CAMP WONDERS',
      campTabs('wonders') +
        '<p class="intro">消耗金币、各矿区<strong>精炼锭</strong>与战利晶片分 3 期建造巨型 3D 奇观！每期都会让奇观在 3D 村落中拔地而起，竣工赠送 <strong>+2 星辉点数</strong> 与强力质变效果（传承永久保留）。</p>' +
        Object.entries(wonders)
          .map(([id, w]) => {
            const cur = state.wonders?.[id] || 0;
            const done = cur >= 3;
            const req = !done ? w.stages[cur] : null;
            const ok = canBuildWonder(state, id);
            const needText = done
              ? '<span class="pill done">✨ 已竣工 · 永久生效</span>'
              : req.label +
                '：需 ' +
                fmt(req.gold) +
                ' 金 + ' +
                getZone(req.ingotZone).ingot +
                '×' +
                req.ingots +
                '（现有 ' +
                (state.ingots?.[req.ingotZone] || 0) +
                '）+ ' +
                req.shards +
                ' 晶片';
            return row(
              thumb('wonder-' + id, done ? 'gold' : ''),
              w.name + ' · ' + cur + '/3 期' + (done ? ' <span class="pill done">竣工</span>' : ''),
              w.desc + '<br><strong>' + needText + '</strong><div class="miniProg"><i style="width:' + bar(cur, 3) + '"></i></div>',
              btn('wonder-' + id, done ? '已竣工' : '动工建造', ok ? 'primary warm' : 'secondary', done || !ok),
              ok ? 'ready' : '',
            );
          })
          .join('') +
        '<div class="dialogControls">' +
        btn('panel-smelt', '🔥 去熔炉炼精炼锭', 'primary') +
        btn('panel-stars', '✨ 查看星轨天赋树') +
        '</div>',
    );
  } else if (k === 'expedition') {
    const active = state.expedition;
    const activeCfg = active ? expeditions[active.id] : null;
    const ready = expIsReady();
    dialog(
      '奶蛙远征派遣队',
      '探索奇珍与星辉 / EXPEDITIONS',
      campTabs('expedition') +
        (active && activeCfg
          ? '<div class="furnaceBox" style="background:linear-gradient(135deg,#1b2e3d,#2b2048);border-color:#a855f7">' +
              '<div class="furnaceHead">' +
                thumb(activeCfg.thumb, 'rare') +
                '<div class="furnaceMeta">' +
                  '<strong>正在执行：' + activeCfg.name + '（' + getZone(active.zone).name + '）</strong>' +
                  '<small id="liveExpTime">' + (ready ? '已凯旋！点击下方按钮领取战利品' : '剩余 ' + fmtTime(active.duration - active.elapsed)) + ' · 矿脉狂热可加速 1.8×</small>' +
                '</div>' +
              '</div>' +
              '<div class="miniProg" style="margin-top:10px;background:#2f254d"><i id="liveExpProg" style="width:' + bar(active.elapsed, active.duration) + '"></i></div>' +
              '<div class="dialogControls">' +
                '<button id="liveExpClaim" class="primary warm" data-action="claim-expedition"' + (ready ? '' : ' disabled') + '>🧭 领取远征宝箱与奇珍</button>' +
              '</div>' +
            '</div>'
          : '<p class="intro">派遣斥候小队探索隐秘路线，带回高额金币、精炼锭、战利晶片、星辉与稀有<strong>「蛙境奇珍」</strong>！</p>') +
        Object.entries(expeditions)
          .map(([id, e]) => {
            const speed = 1 - Math.min(0.6, 0.18 * (state.constellations?.scoutfleet || 0));
            const dur = Math.max(20, Math.round(e.seconds * speed));
            const locked = lv < e.minLevel;
            const disabled = Boolean(active) || locked;
            return row(
              thumb(e.thumb, 'rare'),
              e.name + ' <span class="pill">' + fmtTime(dur) + '</span>' + (locked ? ' <span class="pill hot">需 Lv.' + e.minLevel + '</span>' : ''),
              e.desc + '<br>基础回报：金币 + ' + e.shards + ' 晶片' + (e.ingots ? ' + ' + e.ingots + ' 精炼锭' : '') + (e.starlight ? ' + ' + e.starlight + ' 星辉' : '') + ' · 奇珍概率 ' + Math.round(e.curioChance * 100) + '%',
              btn('exp-' + id, locked ? '等级不足' : active ? '派遣中' : '立即出发', !disabled ? 'primary' : 'secondary', disabled),
              !disabled ? 'ready' : '',
            );
          })
          .join('') +
        '<div class="dialogControls">' + btn('panel-codex', '📖 查看 3D 奇珍图鉴') + '</div>',
    );
  } else if (k === 'smelt' || k === 'forge') {
    const isForge = k === 'forge';
    const maxZoneUnlocked = state.astral?.open ? 4 : state.open - 1;
    const pickZ = smeltZonePick !== null && smeltZonePick <= maxZoneUnlocked ? smeltZonePick : state.zone;
    const pickZoneObj = getZone(pickZ);
    const baseOreId = pickZ * 3;
    const baseHave = state.bag[baseOreId] || 0;
    const canQueue = Math.floor(baseHave / 3);
    const q = state.smelt.queue || 0;
    const ready = state.smelt.ready || 0;
    const activeSmeltZone = getZone(state.smelt.zone || 0);
    const sCap = skillCap(state);

    dialog(
      isForge ? '河畔铁匠铺 · 枪甲锻造' : '烈焰精炼熔炉',
      '半自动高价冶炼 / SMELTER & FORGE',
      '<div class="seg">' +
        btn('panel-smelt', '🔥 矿石精炼炉' + (ready ? ' (' + ready + '待取)' : ''), isForge ? 'secondary' : 'primary warm') +
        btn('panel-forge', '⚔️ 武器护甲锻造 (上限 Lv.' + sCap + ')', isForge ? 'primary' : 'secondary') +
      '</div>' +
      (isForge
        ? '<p class="intro">强化狙击枪与护甲以征服守门人、星穹秘境与无尽裂隙！（竣工「太阳神铸造坛」可突破技能上限至 Lv.20+）</p>' +
          Object.entries(skills)
            .filter(([id]) => ['gun', 'armor'].includes(id))
            .map(([id, v]) => {
              const cost = price(state, id);
              return row(
                thumb('skill-' + id),
                v.name + ' · Lv.' + state.skills[id] + '/' + sCap,
                v.desc,
                btn(
                  'up-' + id,
                  state.skills[id] >= sCap ? '已满级' : icon('coin', 14) + ' ' + fmt(cost),
                  state.gold >= cost && state.skills[id] < sCap ? 'primary' : 'secondary',
                  state.skills[id] >= sCap || state.gold < cost,
                  state.skills[id] < sCap ? 'data-cost-gold="' + cost + '"' : '',
                ),
              );
            })
            .join('') +
          '<div class="notice">当前战力：生命 <strong>' + p.hp + '</strong> · 狙击基础伤害 <strong>' + p.attack + '</strong></div>'
        : (maxZoneUnlocked > 0
            ? '<div class="seg" style="margin-bottom:8px">' +
              allZones
                .slice(0, maxZoneUnlocked + 1)
                .map((vz, idx) =>
                  btn('smeltzone-' + idx, vz.ingot, pickZ === idx ? 'primary' : 'secondary'),
                )
                .join('') +
              '</div>'
            : '') +
          '<div class="furnaceBox">' +
            '<div class="furnaceHead">' +
              thumb('ingot-' + pickZ, 'gold') +
              '<div class="furnaceMeta">' +
                '<strong>' + pickZoneObj.ingot + '（单价 ' + fmt(ingotValue(pickZ, 1, state)) + ' 金币，原矿 2.8×！）</strong>' +
                '<small>配方：3 份「' + pickZoneObj.ore[0] + '」（现有 ' + fmt(baseHave) + ' 份）→ 1 块「' + pickZoneObj.ingot + '」 · 耗时 ' + smeltDuration(state).toFixed(1) + '秒</small>' +
              '</div>' +
            '</div>' +
            (q > 0
              ? '<div class="miniProg" style="margin-top:10px;background:#5e3c28"><i id="smeltProg" style="width:' + pct(state.smelt.progress / smeltDuration(state)) + '"></i></div>' +
                '<div class="heatBar" title="指针进入中央金色炽热区时点击鼓风，可瞬间加速并暴击双倍出锭！"><i id="heatNeedle"></i></div>' +
                '<div class="dialogControls" style="margin-top:8px">' +
                  btn('stoke-smelt', '🔥 鼓风加炭（中央暴击双倍！）', 'primary warm') +
                  '<span id="smeltQueueText" style="font-size:12px;color:#ffd8a8">正在冶炼「' + activeSmeltZone.ingot + '」· 剩余 ' + q + ' 块</span>' +
                '</div>'
              : '<p style="font-size:12px;color:#f5ccb0;margin-top:10px">投入原矿后熔炉会自动持续冶炼，趁热「鼓风加炭」还能触发双倍出锭！</p>') +
            (q > 0 && state.smelt.zone !== pickZ
              ? '<p style="font-size:12px;color:#ffd8a8;margin-top:6px">炉内当前正在冶炼「' + activeSmeltZone.ingot + '」，完成后即可切换投入「' + pickZoneObj.ingot + '」。</p>'
              : '') +
            '<div class="dialogControls" style="margin-top:10px">' +
              btn('smelt-1', '投入 3 份' + pickZoneObj.ore[0] + '炼 1 块', 'primary', canQueue < 1 || (q > 0 && state.smelt.zone !== pickZ)) +
              btn('smelt-all', '全部投入（×' + canQueue + '）', 'secondary', canQueue < 2 || (q > 0 && state.smelt.zone !== pickZ)) +
              (ready > 0 ? btn('collect-ingots', '✨ 收取出炉「' + activeSmeltZone.ingot + '」×' + ready, 'primary warm') : '') +
            '</div>' +
          '</div>' +
          row(
            thumb('crew-smelter', 'gold'),
            crews.smelter.name + ' · Lv.' + state.crews.smelter + '/' + crews.smelter.max,
            crews.smelter.desc,
            btn(
              'crew-smelter',
              state.crews.smelter >= crews.smelter.max ? '已满级' : icon('coin', 14) + ' ' + fmt(crewPrice(state, 'smelter')),
              state.gold >= crewPrice(state, 'smelter') ? 'primary' : 'secondary',
              state.crews.smelter >= crews.smelter.max || state.gold < crewPrice(state, 'smelter'),
              state.crews.smelter < crews.smelter.max ? 'data-cost-gold="' + crewPrice(state, 'smelter') + '"' : '',
            ),
          )),
    );
  } else if (k === 'orders' || k === 'milestones' || k === 'codex') {
    const readyO = readyOrdersCount();
    const readyM = unclaimedCount(state);
    const totalFound = (state.codex?.ores?.length || 0) + (state.codex?.ingots?.length || 0) + (state.codex?.curios?.length || 0);
    dialog(
      k === 'codex' ? '3D 矿物与奇珍图鉴' : k === 'milestones' ? '开拓里程碑成就' : '悬赏委托与行情',
      '营地公告栏 / CONTRACTS & CODEX',
      '<div class="seg">' +
        btn('panel-orders', '📜 悬赏订单' + (readyO ? ' (' + readyO + ')' : ''), k === 'orders' ? 'primary' : 'secondary') +
        btn('panel-milestones', '🏆 里程碑' + (readyM ? ' (' + readyM + ')' : ''), k === 'milestones' ? 'primary' : 'secondary') +
        btn('panel-codex', '📖 3D 图鉴 (' + totalFound + '/28)', k === 'codex' ? 'primary warm' : 'secondary') +
      '</div>' +
      (k === 'codex'
        ? '<div class="notice">每解锁 1 种矿石 <strong>+3%</strong>、精炼锭 <strong>+5%</strong>、远征奇珍 <strong>+6%~12%</strong> 全局永久收益！当前图鉴加成：<strong>×' + codexMult(state).toFixed(2) + '</strong></div>' +
          '<h3 class="smallhead">矿石图鉴 (' + (state.codex?.ores?.length || 0) + '/15)</h3><div class="codexGrid">' +
          Array.from({ length: 15 }, (_, i) => {
            const ok = (state.codex?.ores || []).includes(i);
            return '<div class="codexCard ' + (ok ? 'found' : 'locked') + '">' +
              '<img src="' + getThumb('ore-' + i) + '" alt="">' +
              '<b>' + (ok ? formatOre(i) : '???') + '</b>' +
              '<small>' + (ok ? '+3% 全局' : getZone(Math.floor(i / 3)).name) + '</small></div>';
          }).join('') +
          '</div><h3 class="smallhead">精炼锭图鉴 (' + (state.codex?.ingots?.length || 0) + '/5)</h3><div class="codexGrid">' +
          allZones.map((vz, i) => {
            const ok = (state.codex?.ingots || []).includes(i);
            return '<div class="codexCard ' + (ok ? 'found' : 'locked') + '">' +
              '<img src="' + getThumb('ingot-' + i) + '" alt="">' +
              '<b>' + (ok ? vz.ingot : '???') + '</b>' +
              '<small>' + (ok ? '+5% 全局' : '熔炉精炼') + '</small></div>';
          }).join('') +
          '</div><h3 class="smallhead">稀有奇珍图鉴 (' + (state.codex?.curios?.length || 0) + '/8 · 远征/流星/裂隙掉落)</h3><div class="codexGrid">' +
          curios.map((c) => {
            const ok = (state.codex?.curios || []).includes(c.id);
            return '<div class="codexCard ' + (ok ? 'found' : 'locked') + '" title="' + (ok ? c.desc : '通过远征、流星或裂隙 Boss 发现') + '">' +
              '<img src="' + getThumb(c.id) + '" alt="">' +
              '<b>' + (ok ? c.name : '未知奇珍') + '</b>' +
              '<small>' + (ok ? '+' + Math.round(c.bonus * 100) + '% 全局' : '待发现') + '</small></div>';
          }).join('') +
          '</div>'
        : k === 'milestones'
          ? '<p class="intro">15 项覆盖全阶段的开拓里程碑，每领取一项都永久叠加全局收益倍率！</p>' +
            milestones
              .map((m) => {
                const done = state.claimed.includes(m.id);
                const ok = m.check(state);
                const [cur, need] = m.progress(state);
                return row(
                  thumb(done ? 'misc-gold' : 'misc-shard', ok && !done ? 'gold' : ''),
                  m.name + ' <span class="pill ' + (done ? 'done' : '') + '">永久 +' + Math.round(m.bonus * 100) + '%</span>',
                  m.desc + '（' + fmt(cur) + '/' + fmt(need) + '）· 奖励 ' + fmt(m.gold) + ' 金 + ' + m.shards + ' 晶片' +
                    '<div class="miniProg"><i style="width:' + bar(cur, need) + '"></i></div>',
                  btn('claim-' + m.id, done ? '已领取' : ok ? '立即领取' : '进行中', ok && !done ? 'primary warm' : 'secondary', done || !ok),
                  ok && !done ? 'ready' : '',
                );
              })
              .join('')
          : '<div class="notice warm">今日热销：<strong>' + formatOre(state.hotOre) + '</strong> 与 <strong>' + getZone(state.hotIngot >= 0 ? state.hotIngot : state.zone).ingot + '</strong>（阿麦收购溢价 <strong>+45%</strong>）· 累计完成 ' + state.ordersDone + ' 单</div>' +
            ensureOrders(state)
              .map((o, idx) => {
                const [cur, need] = orderProgress(state, o);
                const ok = cur >= need;
                const th = o.kind === 'ore' ? 'ore-' + o.oreId : o.kind === 'ingot' ? 'ingot-' + o.oreId : o.kind === 'forage' ? 'misc-chest' : 'skill-mine';
                return row(
                  thumb(th, ok ? 'gold' : ''),
                  o.label + (ok ? ' <span class="pill done">可交付</span>' : ''),
                  '进度 ' + cur + '/' + need + ' · 奖励 <strong>' + fmt(o.gold) + ' 金币 + ' + o.shards + ' 晶片</strong>' +
                    '<div class="miniProg"><i style="width:' + bar(cur, need) + '"></i></div>',
                  btn('order-' + idx, ok ? '交付领奖' : '未完成', ok ? 'primary warm' : 'secondary', !ok),
                  ok ? 'ready' : '',
                );
              })
              .join('') +
            '<div class="dialogControls">' +
              btn('panel-shop', icon('shop', 14) + ' 前往阿麦货摊') +
              btn('panel-smelt', '🔥 精炼熔炉') +
              btn('panel-expedition', '🧭 远征派遣') +
            '</div>'),
    );
  } else if (k === 'map' || k === 'regions') {
    const isRegions = k === 'regions';
    const rs = railStatus(state, lv);
    const inCity = state.cityMode !== 'camp';
    const railTopBanner = inCity
      ? '<div class="cityBanner" style="margin-bottom:10px">' +
          '<strong>蛙境大都会 · 240m 城市实景地图（点击任意地标快速传送）</strong>' +
          '<small>当前资产：' + fmtCity(cityCoins(state)) + '（返营自动按 1:100万 换回金币）</small>' +
          '<div class="dialogControls">' +
            btn('panel-station', '乘高铁返营', 'primary warm') +
            btn('panel-city-guide', '城市速览与骑车', 'secondary') +
            (ENTERABLE_INTERIORS.includes(state.cityMode) ? btn('city-exit-interior', '走出建筑回大街', 'primary') : '') +
          '</div>' +
        '</div>'
      : '<div class="cityBanner" style="margin-bottom:10px">' +
          '<strong>地图北端 · 通往城市的北行高铁专线 ' + (rs.built ? '<span class="pill done">已通车</span>' : '<span class="pill">Lv.35 + 1亿金币</span>') + '</strong>' +
          '<small>' +
            (rs.built
              ? '高铁北站已竣工！去地图上方「北站 · 城市高铁」或点下方直接乘车前往 240m 3D 蛙境大都会！'
              : '建设进度：' + fmt(rs.funded) + ' / 1.00亿 金币（' + Math.round(rs.pct * 100) + '%）· 当前等级 Lv.' + lv + '/35') +
          '</small>' +
          '<div class="dialogControls">' +
            btn('panel-rail', rs.built ? '检票乘高铁去城市' : '投资建设城市高铁', 'primary warm') +
            btn('tp-rail', '传送至北侧站台', 'secondary') +
          '</div>' +
        '</div>';

    if (!isRegions) {
      dialog(
        (inCity ? (ENTERABLE_INTERIORS.includes(state.cityMode) ? INTERIOR_NAMES[state.cityMode] : '蛙境大都会 · 城市地图') : world?.cavern ? '地下矿洞' : z.name) + ' · 勘探图',
        '点击任意路标可快速传送 / ATLAS',
        (!inCity
          ? '<div class="seg">' +
              btn('panel-map', '本地实景图', 'primary') +
              btn('panel-regions', '五大矿区远行', 'secondary') +
              btn('panel-rift', '无尽裂隙 (第' + ((state.rift?.best || 0) + 1) + '层)', 'secondary') +
            '</div>'
          : '') +
        railTopBanner +
        '<div class="chart"><canvas id="fullMap"></canvas><div id="mapPins"></div></div>' +
        '<p class="mapNote">' +
          (inCity
            ? '240m 大都会共五大城区与 6 座可进入 3D 内景建筑，点击任意地标即可快速传送！'
            : '地图最上方为通往城市的北站高铁！青点=发光晶簇，金点=河畔宝箱，粉点=彩虹流星。点击路标一键传送。') +
        '</p>' +
        (!inCity
          ? '<div class="dialogControls">' +
              (world?.cavern
                ? btn('leave-cave', icon('camp', 14) + ' 返回地面营地', 'primary')
                : btn('enter-cave', icon('pick', 14) + ' 传送进松岩矿洞', 'primary')) +
              btn('tp-rail', '北站高铁') +
              btn('tp-shop', '货摊') +
              btn('tp-forge', '熔炉') +
              btn('tp-portal', '竞技场') +
            '</div>'
          : ''),
        'map',
      );
      const canvas = $('fullMap');
      const view = world?.view() || { x: 1, z: 23, yaw: 0, zone: state.zone, area: inCity ? 'city' : 'field', interiorId: state.cityMode, wilds: [] };
      const pins = drawMap(canvas, view);
      const list = view.area === 'interior' || view.area === 'home'
        ? interiorSites[view.interiorId] || interiorSites.home
        : view.area === 'city'
          ? citySites
          : view.area === 'cave'
            ? caveSites
            : sites;
      $('mapPins').innerHTML = Object.entries(pins)
        .map(
          ([id, pt]) =>
            '<button class="chartPin" data-action="tp-' + id + '" style="left:' + pt.left + '%;top:' + pt.top + '%">' +
            icon(list[id].icon, 12) +
            (id.startsWith('vein') ? z.ore[Number(id.slice(-1))] : list[id].name) +
            '</button>',
        )
        .join('');
    } else {
      dialog(
        '五大矿区远行',
        '山口驿站 / FIVE FRONTIER REALMS',
        '<div class="seg">' +
          btn('panel-map', '🗺️ 本地实景图', 'secondary') +
          btn('panel-regions', '🚩 五大矿区远行', 'primary') +
          btn('panel-rift', '🌀 无尽裂隙', 'secondary') +
        '</div>' +
        allZones
          .map((v, i) => {
            const current = i === state.zone;
            const opened = i === 4 ? Boolean(state.astral?.open) : i < state.open;
            const ok = !opened && (i === 4 || i === state.open) && gate(state, i);
            const req =
              i === 4
                ? '通关紫烬深境（或已传承）· 等级 ' + lv + '/' + v.level + ' · ' + fmt(v.cost) + ' 金币'
                : i
                  ? '前区守门人 ' + state.cleared[i - 1] + '/3 · 等级 ' + lv + '/' + v.level + ' · ' + fmt(v.cost) + ' 金币'
                  : '初始营地';
            return row(
              thumb('ore-' + (i * 3 + 2), i === 4 ? 'gold' : 'rare'),
              '0' + (i + 1) + ' · ' + v.name + (i === 4 ? ' <span class="pill tier">终极秘境</span>' : '') + (current ? ' <span class="pill done">当前</span>' : ''),
              v.tag + ' · 基础工钱 ' + v.wage + ' 金 · 特产 ' + v.ore.join(' / ') + ' & ' + v.ingot + (opened ? '' : '<br>解锁条件：' + req),
              btn('travel-' + i, current ? '当前区域' : opened ? '前往' : ok ? '立即解锁' : icon('lock', 13) + ' 未解锁', ok ? 'primary warm' : 'secondary', current || (!opened && !ok)),
              ok ? 'ready' : current ? 'current' : '',
            );
          })
          .join(''),
      );
    }
  } else if (k === 'bag' || k === 'relics' || k === 'stars') {
    dialog(
      k === 'stars' ? '星轨天赋树与开拓传承' : k === 'relics' ? '战利晶片圣物' : '背包仓库与精炼锭',
      '3D 实物图鉴 / INVENTORY & ASTRAL TREE',
      '<div class="seg">' +
        btn('panel-bag', '🎒 矿石与金锭', k === 'bag' ? 'primary' : 'secondary') +
        btn('panel-relics', '💎 晶片圣物 (' + fmt(state.shards) + ')', k === 'relics' ? 'primary' : 'secondary') +
        btn('panel-stars', '✨ 星轨天赋 (' + fmt(state.starlight || 0) + '✦)', k === 'stars' ? 'primary warm' : 'secondary') +
      '</div>' +
      (k === 'stars'
        ? '<div class="starBanner">' +
            '<strong>当前星辉点数：' + fmt(state.starlight || 0) + ' ✦ · 开拓传承星 ×' + (state.charters || 0) + '</strong>' +
            '<small>星辉点数可通过「开拓传承」、击败「无尽裂隙每 5 层领主」、竣工「营地奇观」、完成「星海远航」或「星穹守门人」获得！天赋永久保留。</small>' +
            '<div class="dialogControls" style="margin-top:9px">' +
              btn('do-prestige', canPrestige(state) ? '🌟 立即传承（获得 +' + prestigeStarlightGain(state) + ' ✦ 与 +50% 全局）' : '传承需通关紫烬 1 名守门人或裂隙第 5 层', canPrestige(state) ? 'primary warm' : 'secondary', !canPrestige(state)) +
            '</div>' +
          '</div>' +
          Object.entries(constellations)
            .map(([id, c]) => {
              const cur = state.constellations?.[id] || 0;
              const cost = constellationCost(state, id);
              const can = cur < c.max && (state.starlight || 0) >= cost;
              return row(
                thumb('misc-starlight', cur > 0 ? 'gold' : 'rare'),
                c.name + ' · Lv.' + cur + '/' + c.max,
                c.desc,
                btn('star-' + id, cur >= c.max ? '已满级' : cost + ' ✦', can ? 'primary warm' : 'secondary', cur >= c.max || !can, cur < c.max ? 'data-cost-star="' + cost + '"' : ''),
                can ? 'ready' : '',
              );
            })
            .join('')
        : k === 'relics'
          ? '<p class="intro">使用战利晶片锻造 6 件永久传承圣物，覆盖产出、移速、暴击、离线、熔炉与裂隙战力！</p>' +
            Object.entries(relics)
              .map(([id, v]) => {
                const cur = state.relics[id] || 0;
                const cost = relicPrice(state, id);
                const can = cur < v.max && state.shards >= cost;
                return row(
                  thumb('relic-' + id, 'rare'),
                  v.name + ' · Lv.' + cur + '/' + v.max,
                  v.desc,
                  btn('relic-' + id, cur >= v.max ? '已满级' : icon('gem', 13) + ' ' + cost + ' 晶片', can ? 'primary warm' : 'secondary', cur >= v.max || !can, cur < v.max ? 'data-cost-shards="' + cost + '"' : ''),
                  can ? 'ready' : '',
                );
              })
              .join('')
          : '<div class="stats">' +
              '<div><small>原矿 / 精炼锭</small><b class="teal">' + fmt(bagTotal(state)) + ' / ' + fmt(ingotTotal(state)) + '</b></div>' +
              '<div><small>全部估值</small><b class="gold">' + fmt(saleTotal(state)) + '</b></div>' +
              '<div><small>战利晶片</small><b class="purple">' + fmt(state.shards) + '</b></div>' +
            '</div>' +
            bagRows(false) +
            '<div class="dialogControls">' +
              btn('sell-everything', icon('coin', 15) + ' 一键全售 · ' + fmt(saleTotal(state)), 'primary warm', !saleTotal(state)) +
              btn('panel-smelt', '🔥 精炼升值 (2.8×)', 'primary') +
              btn('panel-shop', '阿麦货摊与换装') +
            '</div>'),
    );
  } else if (k === 'shop') {
    dialog(
      '阿麦的货摊',
      '流动商人 / MARKET & OUTFITS',
      '<p class="intro">「今天 <strong>' + formatOre(state.hotOre) + '</strong> 和 <strong>' + getZone(state.hotIngot >= 0 ? state.hotIngot : state.zone).ingot + '</strong> 暴涨 <strong>+45%</strong>！先炼成金锭再卖更赚！」</p>' +
      bagRows(true) +
      '<div class="dialogControls">' +
        btn('sell-everything', icon('coin', 15) + ' 全部出售 · ' + fmt(saleTotal(state)), 'primary warm', !saleTotal(state)) +
        btn('panel-smelt', '🔥 先去精炼成锭') +
        btn('panel-orders', icon('list', 14) + ' 悬赏订单') +
      '</div>' +
      '<h3 class="smallhead">战利晶片兑换 · 巡林奶蛙装束</h3>' +
      themes
        .map((t, i) =>
          row(
            thumb('skin-' + i),
            t,
            '穿戴后实时更新 3D 奶蛙外观与背包配色',
            btn('skin-' + i, state.skin === i ? '穿戴中' : state.owned.includes(i) ? '穿戴' : i * 4 + ' 晶片', state.owned.includes(i) && state.skin !== i ? 'primary' : 'secondary', state.skin === i || (!state.owned.includes(i) && state.shards < i * 4)),
          ),
        )
        .join(''),
    );
  } else if (k === 'train') {
    const sCap = skillCap(state);
    dialog(
      '草甸训练场',
      '教官青芒 / SKILLS TRAINING',
      '<p class="intro">「熟手看矿脉，老手看节奏。升级手艺后，采矿、野外敲晶、熔炉与搬砖都会全面提速！」（当前上限 Lv.' + sCap + '）</p>' +
      Object.entries(skills)
        .filter(([id]) => ['mine', 'haul', 'speed'].includes(id))
        .map(([id, v]) => {
          const cost = price(state, id);
          return row(
            thumb('skill-' + id),
            v.name + ' · Lv.' + state.skills[id] + '/' + sCap,
            v.desc,
            btn('up-' + id, state.skills[id] >= sCap ? '已满级' : icon('coin', 14) + ' ' + fmt(cost), state.gold >= cost && state.skills[id] < sCap ? 'primary' : 'secondary', state.skills[id] >= sCap || state.gold < cost, state.skills[id] < sCap ? 'data-cost-gold="' + cost + '"' : ''),
            state.gold >= cost && state.skills[id] < sCap ? 'ready' : '',
          );
        })
        .join('') +
      '<div class="notice">每轮采矿 <strong>' + Math.max(1, Math.round((state.skills.mine + 1) * globalMult(state))) + '</strong> 份 · 单轮搬运 <strong>' + fmt(wage(state)) + '</strong> 金币</div>',
    );
  } else if (k === 'haul') {
    const cLv = state.crews.haulers || 0;
    const cCost = crewPrice(state, 'haulers');
    const hHop = state.hoppers?.haul || 0;
    dialog(
      '东岸水车砖场',
      '砖场工头 / BRICKYARD',
      '<p class="intro">「搬砖直接结现钱；雇上水车搬运队后，巡逻奶蛙会把金币存进工钱箱，亲自领赏享额外奖金并超频水车！」</p>' +
      '<div class="stats">' +
        '<div><small>单轮工钱</small><b class="gold">' + fmt(wage(state)) + '</b></div>' +
        '<div><small>待领工钱箱</small><b class="teal" id="liveHaulHop">' + fmt(hHop) + '</b></div>' +
        '<div><small>水车搬运队</small><b>Lv.' + cLv + '</b></div>' +
      '</div>' +
      '<div class="dialogControls">' +
        btn('quick-haul', icon('play', 14) + (state.job === 'haul' ? '正在搬砖中' : '开始搬砖'), 'primary', state.job === 'haul') +
        (hHop > 0 ? btn('harvest-haul', '💰 领赏并超频', 'primary warm') : '') +
        btn('crew-haulers', cLv >= crews.haulers.max ? '搬运队满级' : '扩建搬运队 · ' + fmt(cCost) + ' 金', 'secondary', cLv >= crews.haulers.max || state.gold < cCost, cLv < crews.haulers.max ? 'data-cost-gold="' + cCost + '"' : '') +
      '</div>',
    );
  } else if (k === 'portal' || k === 'rift' || k === 'pvp') {
    const curCleared = state.zone === 4 ? state.astral?.cleared || 0 : state.cleared[state.zone];
    const bestFloor = state.rift?.best || 0;
    const nextFloor = bestFloor + 1;
    const nextEnemy = riftEnemyStats(state, nextFloor);
    dialog(
      k === 'rift' ? '无尽深渊裂隙 · 无限爬塔' : k === 'pvp' ? '双人 PvP 竞技场' : '古环遗迹 · 守门人挑战',
      z.name + ' / ARENA & ENDLESS RIFT',
      '<div class="seg">' +
        btn('panel-portal', '⚔️ 守门人 (' + curCleared + '/3)', k === 'portal' ? 'primary' : 'secondary') +
        btn('panel-rift', '🌀 无尽裂隙 (最高' + bestFloor + '层)', k === 'rift' ? 'primary warm' : 'secondary') +
        btn('panel-pvp', '🤝 双人 PvP', k === 'pvp' ? 'primary' : 'secondary') +
      '</div>' +
      (k === 'rift'
        ? '<div class="riftBanner">' +
            '<h3>🌀 无限攀登 · 当前最高第 ' + bestFloor + ' 层（永久全局收益 ×' + riftMult(state).toFixed(2) + '）</h3>' +
            '<p>每突破 1 层永久增加 <strong>+4% 全局产出</strong> 与 <strong>+3% 狙击伤害</strong>！每逢 <strong>5 / 10 / 15... 层领主 Boss</strong> 首杀必掉 <strong>星辉点数 ✦</strong> 与高概率珍稀奇珍！</p>' +
          '</div>' +
          row(
            thumb('misc-portal', nextEnemy.boss ? 'gold' : 'rare'),
            nextEnemy.name + (nextEnemy.boss ? ' <span class="pill hot">领主 BOSS · 掉星辉!</span>' : ''),
            '生命 ' + fmt(nextEnemy.hp) + ' · 攻击 ' + fmt(nextEnemy.attack) + ' · 首通奖励海量金币、晶片' + (nextEnemy.boss ? '与星辉点数！' : ''),
            btn('rift-' + nextFloor, '挑战第 ' + nextFloor + ' 层', 'primary warm'),
            'ready',
          ) +
          (bestFloor >= 1
            ? row(
                thumb('relic-crest', 'rare'),
                '重刷第 ' + bestFloor + ' 层（刷晶片与金币）',
                '生命 ' + fmt(riftEnemyStats(state, bestFloor).hp) + ' · 攻击 ' + fmt(riftEnemyStats(state, bestFloor).attack),
                btn('rift-' + bestFloor, '再战第 ' + bestFloor + ' 层', 'secondary'),
              )
            : '') +
          '<div class="notice">当前战力：生命 <strong>' + fmt(p.hp) + '</strong> · 狙击基础伤害 <strong>' + fmt(p.attack) + '</strong> · 建议强化武器、圣物「裂隙战徽」与星轨天赋「星轨超载」冲击更高层数！</div>'
        : k === 'pvp'
          ? '<p class="intro">两位真人轮流把握准星时机。双方使用相同的生命与伤害，每人可使用一次 3D 能量护盾。</p>' +
            row(thumb('skin-0'), '同屏对决', '两位玩家共用一台设备，交替出手。', btn('local-duel', '立即开战', 'primary warm')) +
            row(thumb('relic-magnet'), '好友联机', '通过 WebRTC 邀请与回执直连两台设备。', btn('panel-net', '好友房间'))
          : '<p class="intro">依次击败本区三名守门人。首胜掉落大量金币、经验与战利晶片' + (state.zone === 4 ? '及星辉点数' : '') + '！</p>' +
            z.enemies
              .map((n, i) => {
                const es = enemyStats(state, i);
                const unlocked = i <= curCleared;
                return row(
                  thumb('skin-' + ((state.zone + i + 1) % 4), unlocked ? 'gold' : ''),
                  n + (i < curCleared ? ' <span class="pill done">已通关</span>' : ''),
                  '生命 ' + fmt(es.hp) + ' · 攻击 ' + fmt(es.attack) + ' · 首胜丰厚金币与晶片' + (state.zone === 4 ? ' + 星辉' : ''),
                  btn('fight-' + i, !unlocked ? '未解锁' : i < curCleared ? '再战' : '立即挑战', i === curCleared ? 'primary warm' : 'secondary', !unlocked),
                  i === curCleared ? 'ready' : '',
                );
              })
              .join('') +
            '<div class="notice">当前战力：生命 <strong>' + fmt(p.hp) + '</strong> · 狙击基础伤害 <strong>' + fmt(p.attack) + '</strong></div>'),
    );
  } else if (k === 'lode') {
    dialog(
      '矿脉定向勘探',
      z.name + '矿洞 / PROSPECTING',
      '<p class="intro">当前勘探点 <strong>' + state.survey + '/6</strong> · 每完成 3 轮采矿获得 1 点，野外敲碎晶簇也有机会获赠。</p>' +
      z.ore
        .map((n, i) =>
          row(
            thumb('ore-' + (state.zone * 3 + i), i === 2 ? 'rare' : ''),
            n + ' ×' + Math.max(1, Math.round((3 - i) * globalMult(state))),
            '消耗 ' + (i + 1) + ' 勘探点（享受全局倍率加成）',
            btn('prospect-' + i, '立即开采', state.survey >= i + 1 ? 'primary' : 'secondary', state.survey < i + 1),
          ),
        )
        .join(''),
    );
  } else if (k === 'net') {
    netPanel();
  } else if (k === 'profile') {
    const prestigeReady = canPrestige(state);
    dialog(
      '矿工档案与开拓传承',
      '巡林矿工 / PROFILE',
      row(
        '<img class="avatarLarge" src="./assets/avatar.png" alt="">',
        '巡林矿工 · Lv.' + lv + (state.charters ? ' <span class="pill">开拓星 ×' + state.charters + '</span>' : ''),
        '装束「' + themes[state.skin] + '」 · 所在：' + z.name + ' · 全局倍率 ×' + globalMult(state).toFixed(2),
      ) +
      '<div class="stats">' +
        '<div><small>奇观 / 图鉴</small><b class="teal">' + completedWonders(state) + '/4 · ' + ((state.codex?.ores?.length || 0) + (state.codex?.ingots?.length || 0) + (state.codex?.curios?.length || 0)) + '/28</b></div>' +
        '<div><small>无尽裂隙</small><b class="purple">第 ' + (state.rift?.best || 0) + ' 层</b></div>' +
        '<div><small>星辉点数</small><b class="gold">' + fmt(state.starlight || 0) + ' ✦</b></div>' +
      '</div>' +
      '<div class="notice">经验 ' + fmt(state.xp) + ' / ' + fmt(30 * lv * lv) + ' · 累计金币 ' + fmt(state.stats.totalGold) + ' · 远征 ' + (state.counts.expedition || 0) + ' 次 · 生命 ' + fmt(p.hp) + ' · 伤害 ' + fmt(p.attack) + '</div>' +
      '<div class="dialogControls">' +
        btn('panel-stars', '✨ 星轨天赋树', 'primary warm') +
        btn('panel-wonders', '🏛️ 营地奇观') +
        btn('panel-codex', '📖 3D 图鉴') +
        btn('do-prestige', prestigeReady ? '🌟 开启传承 (+' + prestigeStarlightGain(state) + '✦)' : '传承未解锁', prestigeReady ? 'primary' : 'secondary', !prestigeReady) +
      '</div>',
    );
  } else if (k === 'help') {
    dialog(
      '画质设置与游戏菜单',
      'SETTINGS & FIELD GUIDE',
      '<h3 class="smallhead" style="margin-top:0">画面质量（实时生效）</h3>' +
      '<div class="qualGrid">' +
        qualities
          .map(
            (q) =>
              '<button class="qualCard ' + (state.quality === q ? 'active' : '') + '" data-action="quality-' + q + '">' +
              qualityLabels[q].name +
              '<small>' + (q === 'low' ? '无阴影' : q === 'medium' ? '1K阴影' : q === 'high' ? '2K柔影' : '4K极致') + '</small></button>',
          )
          .join('') +
      '</div>' +
      '<div class="notice" style="margin-bottom:12px">' + (qualityLabels[state.quality]?.desc || '') + '</div>' +
      '<h3 class="smallhead">手机/触屏摇杆与界面显示设置</h3>' +
      '<div class="seg">' +
        btn('mobile-stick-auto', '摇杆：自动检测', state.mobileStick === 'auto' ? 'primary' : 'secondary') +
        btn('mobile-stick-on', '摇杆：始终显示', state.mobileStick === 'on' ? 'primary' : 'secondary') +
        btn('mobile-stick-off', '摇杆：隐藏', state.mobileStick === 'off' ? 'primary' : 'secondary') +
      '</div>' +
      '<div class="dialogControls" style="margin-bottom:12px">' +
        btn('toggle-float-pops', state.floatPops !== false ? '头顶获取提示：显示' : '头顶获取提示：已隐藏', state.floatPops !== false ? 'primary' : 'secondary') +
        btn('toggle-sound', icon(state.sound ? 'volume' : 'mute', 15) + (state.sound ? ' 音效：开' : ' 音效：关')) +
        btn('export', icon('saved', 15) + ' 导出存档') +
        btn('import', icon('bag', 15) + ' 导入存档') +
      '</div>' +
      '<input type="file" id="saveFile" accept=".json,application/json" hidden>' +
      '<h3 class="smallhead">全阶段玩法指南</h3>' +
      '<div class="manual">' +
        '<p><strong>前期上手：</strong>WASD 移动 + 拖拽转视角（树叶自动虚化防遮挡），左键/E 敲碎发光晶簇 → 建造半自动营地设施 → 熔炉鼓风炼 2.8 倍高价金锭 → 手动引爆 2.5× 矿脉狂热追彩虹流星！</p>' +
        '<p><strong>中后期防长草内容：</strong>建造 4 座 3D <strong>营地奇观巨构</strong>（分 3 期肉眼可见崛起）、派遣<strong>奶蛙远征队</strong>搜集 28 项 <strong>3D 矿物/奇珍图鉴</strong>、挑战<strong>无尽裂隙无限爬塔</strong>（每 5 层 Boss 掉星辉）、解锁第 5 隐藏矿区<strong>「星穹秘境」</strong>并点亮 8 节点<strong>星轨天赋树</strong>！</p>' +
      '</div>' +
      (saveProblem ? '<div class="notice warm">当前浏览器禁止本地存储，请使用导出功能备份存档。</div>' : '') +
      '<h3 class="smallhead">角色模型署名</h3><p class="intro">奶蛙模型来自 gyz6666 的非商业学习项目，游戏版做了减面与换装。<a href="https://github.com/gyz6666/naiwa-static-model/blob/main/LICENSE.md" target="_blank" rel="noopener">查看来源与许可</a></p>',
    );
  } else if (k === 'leave') {
    dialog(
      '退出本场对战？',
      '竞技场 / ARENA',
      '<p class="intro">本局将结束。已获得的矿石、装备和挑战记录都会保留。</p><div class="dialogControls">' +
        btn('cancel-leave', '继续对战', 'primary') +
        btn('exit-duel', '退出本局') +
      '</div>',
    );
  }
}

function netPanel() {
  dialog(
    '好友联机',
    '双人决斗 / PEER TO PEER',
    '<p class="intro">房主发送邀请，对手打开后生成回执，再把回执发给房主。双方保持此页打开。</p>' +
      (!network
        ? '<div class="dialogControls">' + btn('host', '创建邀请', 'primary') + btn('join', '使用收到的邀请') + '</div>'
        : '') +
      '<label class="fieldLabel" for="signalIn">' + (peerSide === 0 && invite ? '对手的回执' : '收到的邀请或回执') + '</label>' +
      '<textarea id="signalIn" rows="2" placeholder="在这里粘贴"></textarea>' +
      (invite || reply
        ? '<label class="fieldLabel" for="signalOut">' + (reply ? '发给房主的回执' : '发给好友的邀请链接') + '</label>' +
          '<textarea id="signalOut" rows="2" readonly></textarea><div class="dialogControls">' +
          btn('copy-code', '复制' + (reply ? '回执' : '邀请')) +
          (invite ? btn('accept', '连接对手', 'primary', signalBusy) : '') +
          '</div>'
        : '') +
      '<p class="notice" style="margin-top:12px" id="netStatus">' + (netStatus || '跨设备直连需要浏览器支持 WebRTC。') + '</p>' +
      (network ? '<div class="dialogControls">' + btn('reset-net', '重新连接') + '</div>' : ''),
  );
  if ($('signalOut')) $('signalOut').value = reply || packLink(invite);
  if (!invite && !reply && incoming) $('signalIn').value = incoming;
}

let incoming = location.hash.startsWith('#join=') ? location.hash.slice(6) : '';
function killNet() {
  network?.close();
  network = null;
  signalBusy = false;
  invite = '';
  reply = '';
  netStatus = '';
}
function makeLink(side) {
  killNet();
  peerSide = side;
  let link;
  link = new PeerLink(
    () => {
      if (network !== link) return;
      netStatus = '已连接';
      if (side === 0) {
        startDuel('online');
        sendSnapshot();
      }
    },
    (m) => {
      if (network !== link) return;
      if (side === 1 && m.type === 'state' && m.data?.mode === 'online' && Array.isArray(m.data.hp) && m.data.hp.length === 2) {
        if (!duel) startDuel('online');
        const old = duel.last?.id;
        if (!applyPeerState(duel, m.data)) return;
        waitingShot = false;
        if (duel.last && duel.last.id !== old) world?.shoot(duel.last.side, duel.last.quality);
        afterShot();
      } else if (side === 0 && m.type === 'shot' && duel?.mode === 'online' && duel.turn === 1 && duel.winner === null) {
        takeShot(m.q, !!m.guard);
        sendSnapshot();
      } else if (m.type === 'left') {
        endDuel(true);
        toast('好友已离开对战');
      }
    },
    () => {
      if (network !== link) return;
      if (duel?.mode === 'online') {
        if (duel.winner === null) {
          endDuel(true);
          toast('好友连接已断开');
        } else killNet();
      } else {
        killNet();
        netStatus = '连接未能建立，可重新交换邀请或使用同屏模式。';
        if (screen === 'net') netPanel();
      }
    },
  );
  network = link;
  return link;
}
async function signal(actName) {
  if (signalBusy) return;
  const input = $('signalIn')?.value.trim() || incoming;
  try {
    if (actName === 'copy-code') {
      const field = $('signalOut');
      try {
        await navigator.clipboard.writeText(field.value);
        toast('已复制');
      } catch {
        field.select();
        toast('已选中连接码，可手动复制');
      }
      return;
    }
    if (actName === 'reset-net') {
      killNet();
      incoming = '';
      netPanel();
      return;
    }
    if (actName === 'accept') {
      if (!input) throw Error('请先粘贴对方发回的回执');
      if (!network) throw Error('请先创建邀请');
      signalBusy = true;
      await network.accept(input);
      netStatus = '正在直连好友…';
    } else {
      if (actName === 'join' && !input) throw Error('请先粘贴房主的邀请');
      const l = makeLink(actName === 'host' ? 0 : 1);
      signalBusy = true;
      netStatus = '正在收集连接信息…';
      netPanel();
      if (actName === 'host') invite = await l.offer();
      else reply = await l.answer(input);
      netStatus = actName === 'host' ? '邀请已生成，等待好友回执。' : '请将回执发给房主，等待连接。';
    }
  } catch (e) {
    if (actName !== 'accept') killNet();
    netStatus = '连接提示 · ' + (e.message || '浏览器未提供点对点连接');
  } finally {
    signalBusy = false;
    if (screen === 'net' && !duel) netPanel();
  }
}
function sendSnapshot() {
  network?.send({ type: 'state', data: duel });
}

function startDuel(mode, index = 0) {
  if (duel) return;
  const curCleared = state.zone === 4 ? state.astral?.cleared || 0 : state.cleared[state.zone];
  if (mode === 'pve' && (index > curCleared || index < 0 || index > 2)) return;
  if (mode === 'rift' && index < 1) return;
  closePanel();
  duel = new Duel(state, mode, index);
  duelResult = '';
  waitingShot = false;
  guard = false;
  shotLock = performance.now() + 420;
  aimStart = performance.now();
  document.body.classList.add('battling');
  world?.switch(state, mode === 'pve' ? String(index + 1) : mode === 'rift' ? 'rift' : 'pvp', mode === 'rift' ? { floor: index } : null);
  world?.setDuelGuard(duel.guarded);
  regionUI();
  battleUI();
}
function aimValue() {
  const period =
    duel?.mode === 'rift'
      ? Math.max(1050, 1650 - duel.index * 22)
      : duel?.mode === 'pve'
        ? 1800 - state.zone * 85 - duel.index * 45
        : 1530;
  return 0.5 - 0.5 * Math.cos(((performance.now() - aimStart) / period) * Math.PI * 2);
}
function isMyTurn() {
  return (
    duel &&
    duel.winner === null &&
    !waitingShot &&
    (duel.mode === 'local' || (duel.mode === 'pve' || duel.mode === 'rift' ? duel.turn === 0 : duel.turn === peerSide))
  );
}
function fire() {
  if (!isMyTurn() || performance.now() < shotLock) return;
  const q = 1 - Math.abs(aimValue() - 0.5) * 2;
  if (duel.mode === 'online' && peerSide === 1) {
    network?.send({ type: 'shot', q, guard });
    waitingShot = true;
    guard = false;
    battleUI();
    return;
  }
  takeShot(q, guard);
  if (duel?.mode === 'online') sendSnapshot();
}
function takeShot(q, shield) {
  if (!duel || duel.winner !== null) return;
  const old = duel.turn;
  duel.shoot(q, shield);
  world?.shoot(old, duel.last.quality);
  world?.setDuelGuard(duel.guarded);
  const pos = old === 0 ? world?.foeScreen() : world?.heroScreen();
  popText((duel.last.quality > 0.91 ? '精准! -' : '-') + duel.last.damage, duel.last.quality > 0.91 ? 'crit' : 'dmg', pos);
  tone(q > 0.9 ? 740 : 210, 0.16, q > 0.9 ? 'triangle' : 'sawtooth', 0.048, 0.6);
  afterShot();
}
function afterShot() {
  guard = false;
  shotLock = performance.now() + 460;
  aimStart = performance.now();
  if (duel.mode === 'local' && duel.winner === null) world?.setCombatSide(duel.turn);
  if (duel.winner !== null && !duelResult) {
    if (duel.mode === 'rift') {
      if (duel.winner === 0) {
        const r = riftReward(state, duel.index);
        duelResult =
          (r.first ? '首通第 ' + r.floor + ' 层！' : '重刷通关 · ') +
          '+' + fmt(r.coins) + ' 金 +' + r.shards + ' 晶片' +
          (r.starlight ? ' +' + r.starlight + ' 星辉✦' : '') +
          (r.curio ? ' · 奇珍「' + r.curio.name + '」' : '') +
          (r.dbl ? '（双倍掉落!）' : '');
        playFever();
      } else duelResult = '强化狙击枪、圣物「裂隙战徽」或星轨天赋后再来冲层！';
    } else if (duel.mode === 'pve') {
      if (duel.winner === 0) {
        const r = reward(state, duel.index);
        duelResult =
          (r.first ? '首胜奖励' : '重赛奖励') +
          ' · +' + fmt(r.coins) + ' 金 +' + r.shards + ' 晶片' +
          (r.starlight ? ' +' + r.starlight + ' 星辉✦' : '');
        playFever();
      } else duelResult = '可以去铁匠铺强化枪甲，再来挑战！';
    } else {
      state.counts.pvp++;
      duelResult = '双人公平对决已完成';
      chord([523.25, 659.25, 783.99], 0.06, 0.04);
    }
    save();
    wallet();
    guideUI();
  }
  battleUI();
  clearTimeout(aiTimer);
  if ((duel.mode === 'pve' || duel.mode === 'rift') && duel.turn === 1 && duel.winner === null)
    aiTimer = setTimeout(
      () => takeShot(0.3 + Math.random() * (0.42 + state.zone * 0.05), duel.hp[1] < duel.max[1] * 0.48),
      920,
    );
}
function battleUI() {
  const hud = $('battleHud');
  const d = duel;
  if (!hud) return;
  if (!d) {
    hud.hidden = true;
    return;
  }
  hud.hidden = false;
  const log = d.last
    ? d.names[d.last.side] + (d.last.quality > 0.91 ? ' 精准暴击' : ' 命中') + ' · ' + d.last.damage + ' 伤害' + (d.last.shield ? '（护盾减伤）' : '')
    : '游标进入金色中心时点击「射击」或按空格！';
  const over = d.winner !== null;
  const me = isMyTurn();
  hud.innerHTML =
    '<div class="hpbox">' +
    d.names
      .map(
        (n, i) =>
          '<div><strong>' + n + (d.guarded[i] ? ' 🛡' : '') + '</strong><small>' + d.hp[i] + ' / ' + d.max[i] + '</small><div class="hpbar ' + (i ? 'red' : '') + '"><i style="width:' + bar(d.hp[i], d.max[i]) + '"></i></div></div>',
      )
      .join('') +
    '</div><div class="battleLog">回合 ' + d.round + ' · ' + log + '</div>' +
    (over
      ? '<div class="result">' + (d.mode === 'pve' || d.mode === 'rift' ? (d.winner === 0 ? '🏆 挑战胜利！' : '挑战落败') : d.names[d.winner] + '胜利') + '</div>' +
        '<p style="font-size:12.5px;color:#ffeab8;margin:4px 0 10px">' + duelResult + '</p>' +
        '<div class="battleFoot">' +
          btn('finish', '返回世界', 'primary') +
          (d.mode === 'rift' && d.winner === 0 ? btn('rift-next', '直冲第 ' + (d.index + 1) + ' 层！', 'primary warm') : '') +
          (d.mode === 'pve' ? btn('next-fight', '挑战列表', 'secondary') : '') +
        '</div>'
      : '<div class="aim"><i id="needle"></i></div><div class="battleFoot"><span>' + (me ? d.names[d.turn] + '的回合 · 空格射击' : '等待对手出手…') + '</span>' +
        btn('guard', icon('shield', 14) + (guard ? '已启护盾' : '护盾 ×' + (d.shield[d.turn] ? 1 : 0)), 'secondary', !me || !d.shield[d.turn]) +
        btn('fire', icon('crosshair', 14) + '射击', 'primary', !me) +
        btn('panel-leave', '撤退', 'secondary') +
      '</div>');
}
function endDuel(remote = false) {
  clearTimeout(aiTimer);
  if (duel?.mode === 'online') {
    if (!remote) network?.send({ type: 'left' });
    killNet();
  }
  duel = null;
  duelResult = '';
  guard = false;
  document.body.classList.remove('battling');
  closePanel();
  battleUI();
  world?.returnFromBattle();
  regionUI();
  worklineUI();
  guideUI();
}

function doBoost() {
  const now = performance.now();
  if (!state.job || now - lastBoost < 190) return;
  lastBoost = now;
  if (now - lastComboTime < 1400) boostCombo = Math.min(scaleNotes.length - 1, boostCombo + 1);
  else boostCombo = 0;
  lastComboTime = now;

  syncClock(false);
  const boostPower = 0.95 * (1 + 0.3 * (state.relics?.boots || 0));
  const r = work(state, boostPower);
  addFever(state, 12 + (state.crews?.beacon || 0));
  tone(scaleNotes[boostCombo], 0.11, 'triangle', 0.042, 1.05);
  world?.celebrate(state.job === 'mine' ? getZone(state.zone).gem : 0xffe074, 7);

  if (r.cycles || r.items || r.coins) {
    if (r.items && r.last !== null) popText(formatOre(r.last) + ' ×' + r.items, r.rare ? 'rare' : 'ore');
    else if (r.coins) popText('+' + fmt(r.coins) + ' 金币', 'gold');
  }
  if (feverReady(state)) toast('共振槽已满！点击左下角「🔥 引爆狂热 2.5×」释放黄金爆发！');
  save();
  progressUI();
  wallet();
  guideUI();
}

function triggerFeverNow() {
  if (!activateFever(state)) return;
  playFever();
  world?.celebrate(0xffe066, 36);
  world?.syncCamp(state);
  const met = world?.spawnMeteor();
  popText('🔥 矿脉狂热 2.5× 启动！', 'crit');
  toast(met ? '🔥 矿脉狂热启动！山谷天降彩虹流星晶，快顺着金色指引去敲碎！' : '🔥 矿脉狂热 2.5× 启动！全营地超频运转！');
  save();
  wallet();
  worklineUI();
  guideUI();
}

async function act(a) {
  if (handleCityAction(a, cityCtx())) return;
  if (a === 'toggle-float-pops') {
    state.floatPops = state.floatPops === false;
    save();
    openPanel('help');
    toast(state.floatPops ? '已开启头顶获取飘字提示' : '已隐藏头顶获取飘字提示（画面更清爽）');
    return;
  }
  if (a === 'open-pc-3d') {
    if (state.cityMode !== 'pcshop' && !(state.cityMode === 'home' && state.city.furniture.includes('desk'))) {
      if (enterInterior(state, 'pcshop')) {
        world?.switch(state, 'pcshop');
        regionUI();
        worklineUI();
        wallet();
        guideUI();
        save();
      }
    }
    world?.setPcBenchCam(true);
    openPanel('pcBench');
    return;
  }
  if (a.startsWith('mobile-stick-')) {
    state.mobileStick = a.slice(13);
    save();
    wallet();
    openPanel('help');
    toast('触控摇杆模式：' + (state.mobileStick === 'on' ? '始终显示' : state.mobileStick === 'off' ? '已隐藏' : '自动检测'));
    return;
  }
  if (a === 'toggle-guide-mini') {
    $('guideCard')?.classList.toggle('collapsed');
    return;
  }
  if (a.startsWith('panel-')) {
    openPanel(a.slice(6));
    return;
  }
  if (a === 'focus-wild') {
    world?.setGuide('wild');
    toast('已开启金色地面指引！用 WASD 走近发光晶簇，按 E 或左键敲碎');
    return;
  }
  if (a === 'boost-or-mine') {
    if (!state.job) startJob('mine');
    else doBoost();
    return;
  }
  if (a === 'trigger-fever') {
    triggerFeverNow();
    return;
  }
  if (a === 'harvest-mine') {
    doHarvestMine();
    return;
  }
  if (a === 'harvest-haul') {
    doHarvestHaul();
    return;
  }
  if (a === 'collect-ingots') {
    doCollectIngots();
    return;
  }
  if (a === 'claim-expedition') {
    doClaimExpedition();
    return;
  }
  if (a.startsWith('exp-')) {
    const id = a.slice(4);
    if (startExpedition(state, id)) {
      chord([440, 587.33, 880], 0.05, 0.04);
      toast('奶蛙斥候小队已出发执行「' + expeditions[id].name + '」！');
    }
  } else if (a.startsWith('wonder-')) {
    const id = a.slice(7);
    const res = buildWonder(state, id);
    if (res) {
      playFever();
      world?.syncCamp(state, 'wonder-' + id);
      toast(
        res.completed
          ? '🏛️ 奇观「' + res.name + '」正式竣工！永久效果激活，获赠 +' + res.starlight + ' 星辉点数✦！'
          : '🏗️ 「' + res.name + '」第 ' + res.stage + ' 期建设完成！3D 营地中已拔地而起！',
      );
    }
  } else if (a.startsWith('star-')) {
    const id = a.slice(5);
    if (buyConstellation(state, id)) {
      playFever();
      world?.celebrate(0x7ef7ff, 26);
      toast('✨ 已点亮星轨天赋「' + constellations[id].name + '」Lv.' + state.constellations[id]);
    }
  } else if (a.startsWith('smeltzone-')) {
    smeltZonePick = +a.slice(10);
    openPanel('smelt');
    return;
  } else if (a === 'smelt-1' || a === 'smelt-all') {
    const maxZ = state.astral?.open ? 4 : state.open - 1;
    const zPick = smeltZonePick !== null && smeltZonePick <= maxZ ? smeltZonePick : state.zone;
    const added = queueSmelt(state, a === 'smelt-1' ? 1 : 999, zPick);
    if (added > 0) {
      tone(580, 0.14, 'triangle', 0.04);
      world?.syncCamp(state);
      toast('已投入熔炉炼制 ×' + added + ' 块！趁热点击「鼓风加炭」可暴击双倍出锭');
    }
  } else if (a === 'stoke-smelt') {
    const now = performance.now();
    if (now - lastStoke < 220) return;
    lastStoke = now;
    const q = 1 - Math.abs(heatValue() - 0.5) * 2;
    const res = stokeSmelter(state, q);
    if (res) {
      if (res.sweet) {
        chord([659.25, 880, 1174.66], 0.04, 0.042);
        world?.celebrate(0xff9b3d, 16);
        toast(
          res.bonus > 0
            ? '🔥 炽热暴击！完美双倍出锭 ×' + (res.forged + res.bonus) + '！'
            : res.forged > 0
              ? '🔥 炽热鼓风！成功炼出 ×' + res.forged + ' 块！'
              : '🔥 炽热火候！熔炉进度大幅推进！',
        );
      } else {
        tone(340, 0.1, 'triangle', 0.035);
        toast(res.forged > 0 ? '熔炉完成 ×' + res.forged + ' 块！' : '炉火加旺！指针居中时鼓风可暴击双倍');
      }
      world?.syncCamp(state);
    }
  } else if (a === 'quick-mine') {
    startJob('mine');
    return;
  } else if (a === 'quick-haul') {
    startJob('haul');
    if (modal.open && screen === 'haul') openPanel('haul');
    return;
  } else if (a === 'switch-job') {
    startJob(state.job === 'mine' ? 'haul' : 'mine');
    return;
  } else if (a === 'stop') {
    syncClock(false);
    state.job = null;
    state.progress = 0;
    save();
    worklineUI();
    wallet();
    return;
  } else if (a === 'boost') {
    doBoost();
    return;
  } else if (a === 'enter-cave') {
    closePanel();
    enterCave(true);
    return;
  } else if (a === 'leave-cave') {
    closePanel();
    enterCave(false);
    return;
  } else if (a.startsWith('tp-')) {
    const id = a.slice(3);
    closePanel();
    if (ENTERABLE_INTERIORS.includes(state.cityMode) && citySites[id]) {
      exitInterior(state);
      world?.switch(state, 'city', { x: citySites[id].x, z: citySites[id].z, yaw: 0.035 });
      regionUI();
      worklineUI();
    } else if (world?.cavern && !caveSites[id]) {
      world.returnToField(id);
      regionUI();
      worklineUI();
    } else world?.teleport(id);
    save();
    const curInt = world?.interiorId ? interiorSites[world.interiorId] : null;
    toast('已传送至 ' + (sites[id]?.name || caveSites[id]?.name || citySites[id]?.name || curInt?.[id]?.name || id));
    return;
  } else if (a.startsWith('guide-')) {
    const id = a.slice(6);
    closePanel();
    if (world?.cavern && !caveSites[id]) {
      world.returnToField('mine');
      regionUI();
    }
    world?.setGuide(id);
    toast('金色指引线已指向「' + (sites[id]?.name || id) + '」，跟过去或按 M 一键传送');
    return;
  } else if (a === 'cycle-quality') {
    const idx = (qualities.indexOf(state.quality) + 1) % qualities.length;
    state.quality = qualities[idx];
    world?.applyQuality(state.quality, true);
    tone(600);
    save();
    wallet();
    toast('画质已切换为：' + qualityLabels[state.quality].name);
    return;
  } else if (a.startsWith('quality-')) {
    const q = a.slice(8);
    if (qualities.includes(q) && state.quality !== q) {
      state.quality = q;
      world?.applyQuality(q, true);
      tone(620);
      toast('画质已切换为：' + qualityLabels[q].name);
    }
  } else if (a.startsWith('prospect-')) {
    prospect(+a.slice(9));
    return;
  } else if (a === 'sell-everything') {
    const g1 = sell(state);
    const g2 = sellIngot(state);
    const total = g1 + g2;
    if (total) {
      playCoin();
      popText('+' + fmt(total) + ' 金币', 'gold');
      toast('全部出售完成！入账 +' + fmt(total) + ' 金币');
    }
  } else if (a.startsWith('sellingot-')) {
    const g = sellIngot(state, +a.slice(10));
    if (g) {
      playCoin();
      popText('+' + fmt(g) + ' 金币', 'crit');
      toast('售出精炼锭 +' + fmt(g) + ' 金币！');
    }
  } else if (a.startsWith('sell-')) {
    const arg = a.slice(5);
    const g = sell(state, arg === 'all' ? undefined : +arg);
    if (g) {
      playCoin();
      popText('+' + fmt(g) + ' 金币', 'gold');
      toast('交易完成 +' + fmt(g) + ' 金币');
    }
  } else if (a.startsWith('up-')) {
    const k = a.slice(3);
    if (upgrade(state, k)) {
      chord([523.25, 659.25, 783.99], 0.045, 0.036);
      world?.celebrate(0xffe082, 16);
      toast(skills[k].name + ' 升至 Lv.' + state.skills[k]);
    }
  } else if (a.startsWith('crew-')) {
    const k = a.slice(5);
    if (hireCrew(state, k)) {
      playFever();
      world?.syncCamp(state, k);
      const lv = state.crews[k];
      const evo = lv === 3 || lv === 6 ? ' · ✨ 3D 建筑外观进阶！' : ' · 已在 3D 营地中建成！';
      toast(crews[k].name + ' Lv.' + lv + evo);
    }
  } else if (a.startsWith('relic-')) {
    const k = a.slice(6);
    if (buyRelic(state, k)) {
      playFever();
      world?.celebrate(0xd9a8ff, 22);
      toast('已锻造永久圣物「' + relics[k].name + '」Lv.' + state.relics[k]);
    }
  } else if (a.startsWith('order-')) {
    const idx = +a.slice(6);
    const res = completeOrder(state, idx);
    if (res) {
      playCoin();
      chord([587.33, 783.99, 1046.5], 0.05, 0.04);
      world?.celebrate(0xffde75, 22);
      popText('订单完成 +' + fmt(res.gold) + '金 +' + res.shards + '晶片', 'crit');
      toast('交付成功！+' + fmt(res.gold) + ' 金币，+' + res.shards + ' 战利晶片');
    }
  } else if (a.startsWith('claim-')) {
    const m = claimMilestone(state, a.slice(6));
    if (m) {
      playFever();
      world?.celebrate(0xffe178, 24);
      popText('里程碑 +' + Math.round(m.bonus * 100) + '% 全局倍率！', 'crit');
      toast('达成「' + m.name + '」！全局收益永久 +' + Math.round(m.bonus * 100) + '%');
    }
  } else if (a === 'toggle-sound') {
    state.sound = !state.sound;
    if (state.sound) tone(620);
  } else if (a === 'do-prestige') {
    const res = prestige(state);
    if (res) {
      playFever();
      state.hotOre = Math.floor(Math.random() * 3);
      state.hotIngot = 0;
      smeltZonePick = 0;
      world?.switch(state, 'field');
      regionUI();
      worklineUI();
      closePanel();
      toast('🌟 新纪元开启！获得 +' + res.starlight + ' 星辉✦，开拓星 ×' + res.charters + '！');
    }
  } else if (a.startsWith('skin-')) {
    const i = +a.slice(5);
    if (!state.owned.includes(i)) {
      if (state.shards < i * 4) return;
      state.shards -= i * 4;
      state.owned.push(i);
    }
    state.skin = i;
    world?.refreshOutfit();
    tone(660);
    toast('已换上「' + themes[i] + '」装束');
  } else if (a.startsWith('travel-')) {
    syncClock(false);
    if (travel(state, +a.slice(7))) {
      state.hotOre = state.zone * 3 + Math.floor(Math.random() * 3);
      state.hotIngot = state.zone;
      smeltZonePick = state.zone;
      state.orders = [];
      ensureOrders(state);
      world?.switch(state, 'field');
      regionUI();
      worklineUI();
      closePanel();
      playFever();
      toast('抵达「' + getZone(state.zone).name + '」！');
    }
  } else if (a.startsWith('fight-')) {
    startDuel('pve', +a.slice(6));
    return;
  } else if (a === 'rift-next') {
    const next = (duel?.index || 0) + 1;
    endDuel();
    startDuel('rift', next);
    return;
  } else if (a.startsWith('rift-')) {
    startDuel('rift', +a.slice(5));
    return;
  } else if (a === 'local-duel') {
    startDuel('local');
    return;
  } else if (a === 'fire') {
    fire();
    return;
  } else if (a === 'guard') {
    if (isMyTurn() && duel.shield[duel.turn]) {
      guard = !guard;
      tone(480);
      battleUI();
    }
    return;
  } else if (a === 'cancel-leave') {
    closePanel();
    return;
  } else if (['finish', 'next-fight', 'exit-duel'].includes(a)) {
    const wasRift = duel?.mode === 'rift';
    endDuel();
    if (a === 'next-fight') openPanel(wasRift ? 'rift' : 'portal');
    return;
  } else if (['host', 'join', 'accept', 'copy-code', 'reset-net'].includes(a)) {
    await signal(a);
    return;
  } else if (a === 'export') {
    syncClock(false);
    save();
    const b = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(b);
    const el = document.createElement('a');
    el.href = u;
    el.download = '蛙境矿业-存档.json';
    el.click();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
    toast('存档已导出');
    return;
  } else if (a === 'import') {
    if (duel) {
      toast('请先结束当前对战再导入');
      return;
    }
    const f = $('saveFile');
    f.onchange = async () => {
      try {
        const file = f.files[0];
        if (!file || file.size > 150000) throw Error();
        const s = restore(JSON.parse(await file.text()));
        work(s, (Date.now() - s.stamp) / 1000);
        ensureOrders(s);
        state = s;
        state.stamp = Date.now();
        if (state.hotOre < 0) state.hotOre = state.zone * 3;
        save();
        world?.applyQuality(state.quality, false);
        world?.resume(state);
        regionUI();
        wallet();
        guideUI();
        worklineUI();
        closePanel();
        toast('存档已恢复');
      } catch {
        toast('无法读取此存档文件');
      }
    };
    f.click();
    return;
  }

  save();
  wallet();
  guideUI();
  worklineUI();
  if (modal.open && screen) openPanel(screen);
}

// Event bindings
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.action) {
    void act(b.dataset.action);
    return;
  }
  switch (b.id) {
    case 'profile':
      openPanel('profile');
      break;
    case 'miniButton':
      openPanel('map');
      break;
    case 'settings':
      openPanel('help');
      break;
    case 'dismiss':
      closePanel();
      break;
    case 'interact':
      world?.use();
      break;
    case 'mobileAct':
      if (nearSite || nearWild || nearMeteor) world?.use();
      else world?.swingAction();
      break;
    case 'jump':
      world?.jump();
      break;
    case 'guideBtn':
      if (currentGuideAction) void act(currentGuideAction);
      break;
  }
});

// Multi-stage Fishing Reel hold button (mouse + mobile touch)
modal.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#fishReelBtn')) {
    e.preventDefault();
    mini.fishHolding = true;
  }
});
window.addEventListener('pointerup', () => {
  mini.fishHolding = false;
});
window.addEventListener('pointercancel', () => {
  mini.fishHolding = false;
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && modal.open && screen === 'fishing' && mini.fishPhase === 'reeling') {
    e.preventDefault();
    mini.fishHolding = true;
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') mini.fishHolding = false;
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closePanel();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.code === 'Escape') {
    if (modal.open) closePanel();
    else openPanel('help');
    return;
  }
  if (modal.open) return;
  if (duel) {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      fire();
    }
    return;
  }
  if (/^Key[WASD]$/.test(e.code) && !helpSubdued) {
    helpSubdued = true;
    $('keyHelp')?.classList.add('subdued');
  }
  if (e.repeat) return;
  switch (e.code) {
    case 'KeyE':
      world?.use();
      break;
    case 'KeyF':
      if (feverReady(state)) triggerFeverNow();
      else if (!state.job) startJob('mine');
      else doBoost();
      break;
    case 'KeyC':
      openPanel('camp');
      break;
    case 'KeyR':
      openPanel('smelt');
      break;
    case 'KeyQ':
      openPanel('orders');
      break;
    case 'KeyB':
      openPanel('bag');
      break;
    case 'KeyM':
      openPanel('map');
      break;
  }
});

// Boot UI & main loop
document.querySelectorAll('[data-i]').forEach((el) => (el.innerHTML = icon(el.dataset.i)));
wallet();
regionUI();
worklineUI();
save();

let renderedMeter = 0;
let lastTickNow = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  const dt = Math.min(0.1, Math.max(0, (now - lastTickNow) / 1000));
  lastTickNow = now;
  if (duel && $('needle')) $('needle').style.left = pct(aimValue());
  if (modal.open && screen === 'smelt' && $('heatNeedle')) $('heatNeedle').style.left = pct(heatValue());
  tickCityMiniGames(dt, now, { screen, modalOpen: modal.open, state, openPanel, toast, playFever, tone, save, wallet, world });
  if (now - renderedMeter > 120) {
    renderedMeter = now;
    syncClock(true);
    progressUI();
    hotTimer += 0.12;
    if (hotTimer > 90) {
      hotTimer = 0;
      const next = state.zone * 3 + Math.floor(Math.random() * 3);
      state.hotOre = next;
      state.hotIngot = state.zone;
      if (!duel && !modal.open && state.cityMode === 'camp') toast('市场行情刷新 · 「' + formatOre(next) + '」热销 +45%！');
    }
    if (worldReady && !duel && state.cityMode === 'camp' && !world.cavern && !world.meteor) {
      meteorTimer -= 0.12;
      if (meteorTimer <= 0) {
        meteorTimer = (state.wonders?.observatory || 0) >= 3 ? 34 : 68;
        if (world.spawnMeteor()) {
          chord([659.25, 880, 1174.66, 1567.98], 0.055, 0.042);
          toast('🌠 彩虹流星晶降落在山谷中！顺着金色指引赶去敲碎赢大奖！');
          guideUI();
        }
      }
    }
    if (now - lastPersist > 3800) save();
  }
}
requestAnimationFrame(tick);

function flush() {
  syncClock(false);
  save();
}
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
  else {
    syncClock(false);
    wallet();
    guideUI();
    progressUI();
  }
});

if (loadNote) toast(loadNote);
else if (offline) {
  const parts = [];
  if (offline.coins) parts.push('+' + fmt(offline.coins) + ' 金币');
  if (offline.items) parts.push('+' + fmt(offline.items) + ' 矿石');
  if (offline.smelted) parts.push('+' + offline.smelted + ' 精炼锭');
  if (offline.expReady) parts.push('远征队已凯旋');
  toast('欢迎回来！离线收益：' + parts.join(' · '));
}

function onActivityUpdate(act) {
  const hud = $('activityHud');
  if (!hud) return;
  if (!act || act.kind === 'fish' || act.kind === 'pcbench') {
    hud.hidden = true;
    return;
  }
  hud.hidden = false;
  if (act.kind === 'ferris') {
    const p = Math.min(100, Math.round((act.elapsed / act.duration) * 100));
    hud.innerHTML =
      '<div class="actRow"><strong>星光摩天轮 3D 高空观景中 · 进度 ' + p + '%</strong>' +
      '<button class="secondary" data-action="stop-activity">提前下舱</button></div>' +
      '<div class="miniProg" style="height:8px;margin-top:6px"><i style="width:' + p + '%"></i></div>';
  } else if (act.kind === 'swim') {
    const p = Math.round((act.step / act.total) * 100);
    hud.innerHTML =
      '<div class="actRow"><strong>3D 泳道实景赛道 · 已穿浮环 ' + act.step + ' / ' + act.total + '</strong>' +
      '<button class="secondary" data-action="stop-activity">结束泳赛</button></div>' +
      '<div class="miniProg" style="height:8px;margin-top:6px"><i style="width:' + p + '%"></i></div>';
  } else {
    const p = Math.min(100, Math.round((act.elapsed / act.duration) * 100));
    hud.innerHTML =
      '<div class="actRow"><strong>' + (act.extra?.label || '3D 实景互动进行中…') + ' ' + p + '%</strong></div>' +
      '<div class="miniProg" style="height:8px;margin-top:6px"><i style="width:' + p + '%"></i></div>';
  }
}

function onActivityDone(kind, extra) {
  if (kind === 'swim') {
    const res = finishSwim(state, 14, 3);
    playFever();
    save();
    wallet();
    popText('3D 泳赛完赛 +' + fmtCityShort(res.prize), 'crit');
    toast('3D 泳道赛道全环通过！奖金 +' + fmtCity(res.prize) + '，心情 +32，健康 +24！');
  } else if (kind === 'ferris') {
    playFever();
    toast('星光摩天轮 25 米高空环游完成，视野开阔心情极佳！');
  } else if (kind === 'scan') {
    playFever();
    toast('3D 全息激光体检扫描完成，健康与精力已大幅恢复！');
  } else if (kind === 'sleep') {
    playCoin();
    toast(extra?.msg || '美美睡了一觉，体力已恢复！');
  } else if (kind === 'eat') {
    playCoin();
    toast('美味享用完毕，饱腹与心情大幅提升！');
  }
}

try {
  world = new World($('world'), $('worldLabels'), {
    hud: onHud,
    use: onUse,
    note: toast,
    forage: onForage,
    activityUpdate: onActivityUpdate,
    activityDone: onActivityDone,
    meteorHit: (hp, pos) => {
      tone(760 + (3 - hp) * 140, 0.14, 'triangle', 0.048);
      popText('流星裂纹！还差 ' + hp + ' 击', 'rare', pos);
    },
    swing: () => {
      if (state.job) doBoost();
      else tone(310, 0.07, 'sine', 0.024, 0.8);
    },
  });
  await world.init(state);
  worldReady = true;
  guideUI();
  if (duel) world.switch(state, duel.mode === 'pve' ? String(duel.index + 1) : 'pvp');
  $('loading').hidden = true;
} catch (err) {
  console.warn('3D scene unavailable', err);
  world = null;
  $('world').style.background = 'center / cover url("./assets/camp.webp")';
  $('loading').hidden = true;
  toast('当前设备不支持 WebGL，已切换为营地静态视图');
}
if (incoming) openPanel('net');
